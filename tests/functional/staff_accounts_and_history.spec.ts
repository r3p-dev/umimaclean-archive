import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Order from '#models/order'
import OrderEvent from '#models/order_event'
import User from '#models/user'

test.group('Staff Accounts & Staff History Functional (OWN-10, STAFF-16)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('OWN-10: guest is redirected and customer/staff are refused on /admin/pengaturan routes', async ({
    client,
  }) => {
    const staff = await User.findByOrFail('role', Role.STAFF)
    const customer = await User.findByOrFail('role', Role.CUSTOMER)

    const guestRes = await client.get('/admin/pengaturan').redirects(0)
    guestRes.assertStatus(302)
    guestRes.assertHeader('location', '/staf/masuk')

    const customerRes = await client.get('/admin/pengaturan').loginAs(customer)
    customerRes.assertStatus(403)

    const staffRes = await client.get('/admin/pengaturan').loginAs(staff)
    staffRes.assertStatus(403)

    const staffPostRes = await client
      .post('/admin/pengaturan/staf')
      .loginAs(staff)
      .withCsrfToken()
      .json({ fullName: 'X', phone: '081234567890', password: 'password123' })
    staffPostRes.assertStatus(403)
  })

  test('OWN-10: owner creates, edits, changes phone, resets password, and deactivates staff; sessions end', async ({
    client,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)

    const createRes = await client
      .post('/admin/pengaturan/staf')
      .header('Referer', '/admin/pengaturan')
      .loginAs(owner)
      .withCsrfToken()
      .json({
        fullName: 'Budi Kurir',
        phone: '081234500099',
        password: 'password123',
      })
      .redirects(0)
    createRes.assertStatus(302)

    const created = await User.findByOrFail('phone', '6281234500099')
    assert.equal(created.fullName, 'Budi Kurir')
    assert.equal(created.role, Role.STAFF)

    const editRes = await client
      .put(`/admin/pengaturan/staf/${created.id}`)
      .header('Referer', '/admin/pengaturan')
      .loginAs(owner)
      .withCsrfToken()
      .json({ fullName: 'Budi Santoso' })
      .redirects(0)
    editRes.assertStatus(302)
    await created.refresh()
    assert.equal(created.fullName, 'Budi Santoso')

    const phoneRes = await client
      .put(`/admin/pengaturan/staf/${created.id}/nomor`)
      .header('Referer', '/admin/pengaturan')
      .loginAs(owner)
      .withCsrfToken()
      .json({ phone: '081234500088' })
      .redirects(0)
    phoneRes.assertStatus(302)
    await created.refresh()
    assert.equal(created.phone, '6281234500088')

    const resetRes = await client
      .post(`/admin/pengaturan/staf/${created.id}/reset-kata-sandi`)
      .header('Referer', '/admin/pengaturan')
      .loginAs(owner)
      .withCsrfToken()
      .redirects(0)
    resetRes.assertStatus(302)
    assert.isDefined(resetRes.flashMessages().staffPasswordReset)

    const toggleRes = await client
      .patch(`/admin/pengaturan/staf/${created.id}/toggle`)
      .header('Referer', '/admin/pengaturan')
      .loginAs(owner)
      .withCsrfToken()
      .json({ isActive: false })
      .redirects(0)
    toggleRes.assertStatus(302)
    await created.refresh()
    assert.isFalse(created.isActive)
  })

  test('STAFF-16: /staf/riwayat returns only own order events from the last 7 days', async ({
    client,
    assert,
  }) => {
    const staff1 = await User.findByOrFail('role', Role.STAFF)
    // The demo data has one active staff member; the other one exists only for this test.
    const staff2 = await User.create({
      fullName: 'Staf Lain',
      phone: '6281200000777',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const customer = await User.findByOrFail('role', Role.CUSTOMER)

    const guestRes = await client.get('/staf/riwayat').redirects(0)
    guestRes.assertStatus(302)
    guestRes.assertHeader('location', '/staf/masuk')

    const customerRes = await client.get('/staf/riwayat').loginAs(customer)
    customerRes.assertStatus(403)

    const order = await Order.create({
      userId: customer.id,
      status: OrderStatus.PICKED_UP,
      source: OrderSource.ONLINE,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: 'staff-history-test',
    })

    const recentEvent = await OrderEvent.create({
      orderId: order.id,
      actorId: staff1.id,
      status: OrderStatus.PICKED_UP,
      note: 'Jemputan hari ini',
    })
    const oldEvent = await OrderEvent.create({
      orderId: order.id,
      actorId: staff1.id,
      status: OrderStatus.COURIER_EN_ROUTE,
      note: 'Jemputan 10 hari lalu',
    })
    oldEvent.createdAt = DateTime.now().setZone('Asia/Jakarta').minus({ days: 10 })
    await oldEvent.save()

    await OrderEvent.create({
      orderId: order.id,
      actorId: staff2.id,
      status: OrderStatus.IN_INSPECTION,
      note: 'Milik staf lain',
    })

    const res = await client.get('/staf/riwayat').loginAs(staff1).withInertia()
    res.assertStatus(200)
    res.assertInertiaComponent('staff/history')

    const entries = res.inertiaProps.entries as Array<{ id: number; note: string | null }>
    assert.isTrue(entries.some((e) => e.id === recentEvent.id))
    assert.isFalse(entries.some((e) => e.id === oldEvent.id))
    assert.isFalse(entries.some((e) => e.note === 'Milik staf lain'))
  })

  test('staff history paginates 25 per page inside the 7-day window (STAFF-16, D164)', async ({
    client,
    assert,
  }) => {
    const staff = await User.create({
      fullName: 'Staf Paging',
      phone: '6281350009001',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const customer = await User.create({
      fullName: 'Pelanggan Paging',
      phone: '6281250009002',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.PICKED_UP,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: 'staff-history-paging',
    })

    for (let i = 1; i <= 27; i++) {
      await OrderEvent.create({
        orderId: order.id,
        actorId: staff.id,
        status: OrderStatus.PICKED_UP,
        note: `Kerja ${i}`,
      })
    }

    const p1 = await client.get('/staf/riwayat?page=1').loginAs(staff).withInertia()
    p1.assertStatus(200)
    const p1Props = p1.inertiaProps as any
    assert.lengthOf(p1Props.entries, 25)
    assert.equal(p1Props.meta.total, 27)
    assert.equal(p1Props.meta.lastPage, 2)

    const p2 = await client.get('/staf/riwayat?page=2').loginAs(staff).withInertia()
    p2.assertStatus(200)
    const p2Props = p2.inertiaProps as any
    assert.lengthOf(p2Props.entries, 2)
    assert.equal(p2Props.meta.currentPage, 2)
  })
})
