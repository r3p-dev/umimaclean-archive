import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Order from '#models/order'
import User from '#models/user'

let seq = 0

function nextPhone(prefix: string): string {
  seq += 1
  return `${prefix}${String(seq).padStart(4, '0')}`
}

test.group('Owner orders routes (OWN-3)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('guest, customer, and staff are refused on all /admin/pesanan* routes', async ({
    client,
  }) => {
    const customer = await User.create({
      fullName: 'Pelanggan',
      phone: nextPhone('628122000'),
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const staff = await User.create({
      fullName: 'Staf',
      phone: nextPhone('628132000'),
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PICKUP,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('k')}`,
    })

    for (const path of ['/admin/pesanan', `/admin/pesanan/${order.id}`]) {
      const guestRes = await client.get(path).redirects(0)
      guestRes.assertStatus(302)
      guestRes.assertHeader('location', '/staf/masuk')

      const customerRes = await client.get(path).loginAs(customer)
      customerRes.assertStatus(403)
      const staffRes = await client.get(path).loginAs(staff)
      staffRes.assertStatus(403)
    }

    const cancelStaffRes = await client
      .post(`/admin/pesanan/${order.id}/batal`)
      .withCsrfToken()
      .loginAs(staff)
      .form({ reason: 'Tidak boleh' })
    cancelStaffRes.assertStatus(403)

    const bulkCancelStaffRes = await client
      .post('/admin/pesanan/batal-massal')
      .withCsrfToken()
      .loginAs(staff)
      .form({ orderIds: [order.id], reason: 'Tidak boleh' })
    bulkCancelStaffRes.assertStatus(403)

    const bulkMoveStaffRes = await client
      .post('/admin/pesanan/pindah-massal')
      .withCsrfToken()
      .loginAs(staff)
      .form({ orderIds: [order.id], targetStatus: OrderStatus.IN_INSPECTION })
    bulkMoveStaffRes.assertStatus(403)
  })

  test('owner views order list, detail with customer history, and executes single/bulk cancel & bulk move', async ({
    client,
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Pemilik',
      phone: nextPhone('628112000'),
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const walkInCustomer = await User.create({
      fullName: 'Pelanggan Walk-in',
      phone: nextPhone('628122001'),
      password: 'walkin-unshared-password',
      role: Role.CUSTOMER,
      isActive: false,
    })

    const order1 = await Order.create({
      userId: walkInCustomer.id,
      source: OrderSource.WALK_IN,
      status: OrderStatus.PICKED_UP,
      returnMethod: ReturnMethod.STORE,
      requestKey: `req-${nextPhone('k')}`,
    })
    const order2 = await Order.create({
      userId: walkInCustomer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PICKUP,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('k')}`,
    })

    const listRes = await client.get('/admin/pesanan').loginAs(owner).withInertia()
    listRes.assertStatus(200)
    listRes.assertInertiaComponent('admin/orders/index')

    const showRes = await client.get(`/admin/pesanan/${order1.id}`).loginAs(owner).withInertia()
    showRes.assertStatus(200)
    showRes.assertInertiaComponent('admin/orders/show')
    const showProps = showRes.inertiaProps as {
      order: {
        customer: { isRegistered: boolean }
        customerHistory: Array<{ id: number }>
      }
    }
    assert.isFalse(showProps.order.customer.isRegistered)
    assert.lengthOf(showProps.order.customerHistory, 1)
    assert.equal(showProps.order.customerHistory[0].id, order2.id)

    const moveRes = await client
      .post('/admin/pesanan/pindah-massal')
      .withCsrfToken()
      .loginAs(owner)
      .json({ orderIds: [order1.id], targetStatus: OrderStatus.IN_INSPECTION })
      .redirects(0)
    moveRes.assertStatus(302)
    const movedOrder = await Order.findOrFail(order1.id)
    assert.equal(movedOrder.status, OrderStatus.IN_INSPECTION)

    const cancelRes = await client
      .post(`/admin/pesanan/${order2.id}/batal`)
      .withCsrfToken()
      .loginAs(owner)
      .form({ reason: 'Dibatalkan oleh pemilik lewat tes' })
      .redirects(0)
    cancelRes.assertStatus(302)
    const cancelledOrder = await Order.findOrFail(order2.id)
    assert.equal(cancelledOrder.status, OrderStatus.CANCELLED)
  })

  test('stageCounts reflects source and search filters while ignoring the stage filter (OWN-3)', async ({
    client,
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Owner Counts',
      phone: '6281200008001',
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const onlineCustomer = await User.create({
      fullName: 'Online Counts Customer',
      phone: '6281200008002',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const walkInCustomer = await User.create({
      fullName: 'Walkin Unique Name',
      phone: '6281200008003',
      password: 'walkin-unshared-password',
      role: Role.CUSTOMER,
      isActive: false,
    })

    await Order.createMany([
      {
        userId: onlineCustomer.id,
        source: OrderSource.ONLINE,
        status: OrderStatus.AWAITING_PICKUP,
        returnMethod: ReturnMethod.DELIVERY,
        requestKey: 'counts-online-jemput',
      },
      {
        userId: onlineCustomer.id,
        source: OrderSource.ONLINE,
        status: OrderStatus.IN_CLEANING,
        returnMethod: ReturnMethod.DELIVERY,
        requestKey: 'counts-online-cuci',
      },
      {
        userId: walkInCustomer.id,
        source: OrderSource.WALK_IN,
        status: OrderStatus.IN_INSPECTION,
        returnMethod: ReturnMethod.STORE,
        requestKey: 'counts-walkin-periksa',
      },
    ])

    const allRes = await client.get('/admin/pesanan').loginAs(owner).withInertia()
    allRes.assertStatus(200)
    const allCounts = (allRes.inertiaProps as any).orders.stageCounts
    assert.equal(allCounts.all, 3)
    assert.equal(allCounts.jemput, 1)
    assert.equal(allCounts.cuci, 1)
    assert.equal(allCounts.periksa, 1)

    const onlineRes = await client
      .get('/admin/pesanan?source=online&stage=jemput')
      .loginAs(owner)
      .withInertia()
    onlineRes.assertStatus(200)
    const onlineProps = onlineRes.inertiaProps as any
    assert.equal(onlineProps.orders.stageCounts.all, 2)
    assert.equal(onlineProps.orders.stageCounts.jemput, 1)
    assert.equal(onlineProps.orders.stageCounts.cuci, 1)
    assert.equal(onlineProps.orders.stageCounts.periksa, 0)
    assert.equal(onlineProps.orders.meta.total, 1)

    const searchRes = await client
      .get('/admin/pesanan?search=Walkin%20Unique&stage=cuci')
      .loginAs(owner)
      .withInertia()
    searchRes.assertStatus(200)
    const searchProps = searchRes.inertiaProps as any
    assert.equal(searchProps.orders.stageCounts.all, 1)
    assert.equal(searchProps.orders.stageCounts.periksa, 1)
    assert.equal(searchProps.orders.stageCounts.cuci, 0)
    assert.equal(searchProps.orders.meta.total, 0)
  })

  test('detail caps customer history at 5 with count and index filters strictly by pelanggan user id (OWN-3)', async ({
    client,
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Owner History',
      phone: '6281200008101',
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const customerA = await User.create({
      fullName: 'Nama Sama Persis',
      phone: '6281200008102',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const customerB = await User.create({
      fullName: 'Nama Sama Persis',
      phone: '6281200008103',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })

    const createdA = await Order.createMany(
      Array.from({ length: 8 }, (_, idx) => ({
        userId: customerA.id,
        source: idx % 2 === 0 ? OrderSource.ONLINE : OrderSource.WALK_IN,
        status: idx < 2 ? OrderStatus.AWAITING_PICKUP : OrderStatus.COMPLETED,
        returnMethod: ReturnMethod.DELIVERY,
        requestKey: `hist-a-${idx}`,
      }))
    )
    await Order.create({
      userId: customerB.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PICKUP,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: 'hist-b-0',
    })

    // (a) Detail caps customerHistory at 5 rows and reports 7 other orders.
    const showRes = await client
      .get(`/admin/pesanan/${createdA[0].id}`)
      .loginAs(owner)
      .withInertia()
    showRes.assertStatus(200)
    const showProps = showRes.inertiaProps as any
    assert.lengthOf(showProps.order.customerHistory, 5)
    assert.equal(showProps.order.customerHistoryCount, 7)

    // (b) Index filtered by pelanggan=<customerA.id> excludes customerB even with the same fullName.
    const filteredRes = await client
      .get(`/admin/pesanan?pelanggan=${customerA.id}`)
      .loginAs(owner)
      .withInertia()
    filteredRes.assertStatus(200)
    const filteredProps = filteredRes.inertiaProps as any
    assert.equal(filteredProps.orders.meta.total, 8)
    assert.equal(filteredProps.orders.stageCounts.all, 8)
    assert.equal(filteredProps.orders.stageCounts.jemput, 2)
    assert.equal(filteredProps.orders.stageCounts.selesai, 6)
    assert.equal(filteredProps.orders.filteredCustomer.id, customerA.id)
    assert.isTrue(filteredProps.orders.items.every((item: any) => item.customerId === customerA.id))

    // Invalid and unknown pelanggan values are ignored without an error page.
    const invalidRes = await client
      .get('/admin/pesanan?pelanggan=bukan-angka')
      .loginAs(owner)
      .withInertia()
    invalidRes.assertStatus(200)
    const invalidProps = invalidRes.inertiaProps as any
    assert.equal(invalidProps.orders.meta.total, 9)
    assert.isNull(invalidProps.orders.filteredCustomer)

    const unknownRes = await client
      .get('/admin/pesanan?pelanggan=99999999')
      .loginAs(owner)
      .withInertia()
    unknownRes.assertStatus(200)
    const unknownProps = unknownRes.inertiaProps as any
    assert.equal(unknownProps.orders.meta.total, 9)
    assert.isNull(unknownProps.orders.filteredCustomer)
  })
})
