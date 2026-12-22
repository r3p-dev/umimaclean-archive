import { rm } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { Role } from '#enums/role_enum'
import { SkipReason } from '#enums/skip_reason_enum'
import { ZONE } from '#helpers/opening_hours'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import User from '#models/user'
import ProofPhotoService from '#services/proof_photo_service'
import TripService from '#services/trip_service'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'

const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])

test.group('Staff trips routes & authorization (STAFF-2..STAFF-7, PHOTO-1)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
    return testUtils.db().wrapInGlobalTransaction()
  })

  group.each.teardown(async () => {
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  async function createActors() {
    const customer = await User.create({
      fullName: 'Pelanggan Uji',
      phone: '6281100000401',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const staff1 = await User.create({
      fullName: 'Staf Satu',
      phone: '6281100000402',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const staff2 = await User.create({
      fullName: 'Staf Dua',
      phone: '6281100000403',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const owner = await User.create({
      fullName: 'Owner Uji',
      phone: '6281100000404',
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    return { customer, staff1, staff2, owner }
  }

  async function createOrder(customer: User, status: OrderStatus, key: string) {
    const order = await Order.create({
      userId: customer.id,
      status,
      pickupDate: DateTime.now().setZone(ZONE).startOf('day'),
      pickupSlotId: null,
      pickupStartsAt: '09:00',
      pickupEndsAt: '12:00',
      note: 'Pagar hitam',
      requestKey: key,
    })
    await OrderAddress.createMany(
      [OrderAddressKind.PICKUP, OrderAddressKind.DELIVERY].map((kind) => ({
        orderId: order.id,
        kind,
        label: 'Rumah',
        recipientName: customer.fullName,
        recipientPhone: customer.phone,
        addressText: 'Jl. Dipatiukur No. 10',
        details: null,
        lat: -6.89,
        lng: 107.61,
        street: 'Jl. Dipatiukur',
        kelurahan: 'Lebakgede',
        kecamatan: 'Coblong',
        city: 'Kota Bandung',
      }))
    )
    await OrderItem.create({
      orderId: order.id,
      itemKind: ItemKind.SHOE,
      brand: 'Nike',
      type: 'Air Force 1',
      size: '42',
    })
    await OrderEvent.create({
      orderId: order.id,
      status,
      actorId: customer.id,
    })
    return order
  }

  test('blocks guests and customers from all staff trip routes (STAFF-3)', async ({ client }) => {
    const { customer, staff1, owner } = await createActors()
    const pickup = await createOrder(customer, OrderStatus.AWAITING_PICKUP, 'auth-p1')

    for (const path of [
      '/staf',
      '/staf/jemput',
      '/staf/jemput/tugas',
      '/staf/antar',
      '/staf/antar/tugas',
    ]) {
      const guestRes = await client.get(path).redirects(0)
      guestRes.assertStatus(302)

      const customerRes = await client.get(path).loginAs(customer)
      customerRes.assertStatus(403)

      const staffRes = await client.get(path).loginAs(staff1)
      staffRes.assertStatus(200)

      const ownerRes = await client.get(path).loginAs(owner)
      ownerRes.assertStatus(200)
    }

    const customerPost = await client
      .post(`/staf/jemput/${pickup.id}/mulai`)
      .withCsrfToken()
      .loginAs(customer)
    customerPost.assertStatus(403)
  })

  test('pickup start, arrived, skip, and finish with proof photo + team lock (STAFF-3..STAFF-5, PHOTO-1, MSG-1.2)', async ({
    assert,
    client,
  }) => {
    const { customer, staff1, staff2 } = await createActors()
    const order1 = await createOrder(customer, OrderStatus.AWAITING_PICKUP, 'p-act-1')
    const order2 = await createOrder(customer, OrderStatus.AWAITING_PICKUP, 'p-act-2')

    // Start order1 as staff1.
    const startRes = await client
      .post(`/staf/jemput/${order1.id}/mulai`)
      .withCsrfToken()
      .loginAs(staff1)
      .redirects(0)
    startRes.assertStatus(302)
    startRes.assertHeader('location', '/staf/jemput/tugas')
    assert.lengthOf(fakeWhatsApp.getDispatchedMessages(), 1)

    // Second staff cannot start another pickup while order1 is active.
    const conflictRes = await client
      .post(`/staf/jemput/${order2.id}/mulai`)
      .withCsrfToken()
      .loginAs(staff2)
    conflictRes.assertStatus(409)

    // Second staff cannot mark arrived on staff1's trip.
    const otherArrived = await client
      .post(`/staf/jemput/${order1.id}/tiba`)
      .withCsrfToken()
      .loginAs(staff2)
    otherArrived.assertStatus(403)

    // Staff1 marks arrived once.
    const arrivedRes = await client
      .post(`/staf/jemput/${order1.id}/tiba`)
      .withCsrfToken()
      .loginAs(staff1)
      .redirects(0)
    arrivedRes.assertStatus(302)

    // Staff1 skips order1 with a reason.
    const skipRes = await client
      .post(`/staf/jemput/${order1.id}/lewati`)
      .withCsrfToken()
      .form({ reason: SkipReason.NOT_HOME, note: 'Gerbang dikunci' })
      .loginAs(staff1)
      .redirects(0)
    skipRes.assertStatus(302)
    skipRes.assertHeader('location', '/staf/jemput')

    await order1.refresh()
    assert.equal(order1.status, OrderStatus.AWAITING_PICKUP)
    assert.isNull(order1.tripStaffId)

    // Staff2 can now start order2 and finish it with a proof photo (after marking arrived).
    await client
      .post(`/staf/jemput/${order2.id}/mulai`)
      .withCsrfToken()
      .loginAs(staff2)
      .redirects(0)

    await client.post(`/staf/jemput/${order2.id}/tiba`).withCsrfToken().loginAs(staff2).redirects(0)

    // Missing photo fails validation (redirect back with errors).
    const noPhotoRes = await client
      .post(`/staf/jemput/${order2.id}/selesai`)
      .withCsrfToken()
      .loginAs(staff2)
      .redirects(0)
    noPhotoRes.assertStatus(302)

    const finishRes = await client
      .post(`/staf/jemput/${order2.id}/selesai`)
      .withCsrfToken()
      .file('photo', VALID_JPEG, { filename: 'pickup.jpg', contentType: 'image/jpeg' })
      .loginAs(staff2)
      .redirects(0)
    finishRes.assertStatus(302)
    finishRes.assertHeader('location', '/staf/jemput')

    await order2.refresh()
    assert.equal(order2.status, OrderStatus.PICKED_UP)
    const photos = await OrderPhoto.query().where('order_id', order2.id)
    assert.lengthOf(photos, 1)

    assert.isTrue(app.inTest)
  })

  test('delivery finish requires receiverName and proof photo (STAFF-4)', async ({
    assert,
    client,
  }) => {
    const { customer, staff1 } = await createActors()
    const delivery = await createOrder(customer, OrderStatus.READY_FOR_DELIVERY, 'd-act-1')

    const startRes = await client
      .post(`/staf/antar/${delivery.id}/mulai`)
      .withCsrfToken()
      .loginAs(staff1)
      .redirects(0)
    startRes.assertStatus(302)
    startRes.assertHeader('location', '/staf/antar/tugas')

    const arrivedRes = await client
      .post(`/staf/antar/${delivery.id}/tiba`)
      .withCsrfToken()
      .loginAs(staff1)
      .redirects(0)
    arrivedRes.assertStatus(302)

    const finishRes = await client
      .post(`/staf/antar/${delivery.id}/selesai`)
      .withCsrfToken()
      .field('receiverName', 'Ibu Siti')
      .file('photo', VALID_JPEG, { filename: 'delivery.jpg', contentType: 'image/jpeg' })
      .loginAs(staff1)
      .redirects(0)
    finishRes.assertStatus(302)
    finishRes.assertHeader('location', '/staf/antar')

    await delivery.refresh()
    assert.equal(delivery.status, OrderStatus.COMPLETED)
    assert.equal(delivery.deliveredToName, 'Ibu Siti')
  })

  test('finishing a trip before marking arrived is refused with 409 (STAFF-4)', async ({
    assert,
    client,
  }) => {
    const { customer, staff1 } = await createActors()
    const order = await createOrder(customer, OrderStatus.AWAITING_PICKUP, 'p-no-arrive')

    await client.post(`/staf/jemput/${order.id}/mulai`).withCsrfToken().loginAs(staff1).redirects(0)

    const earlyFinish = await client
      .post(`/staf/jemput/${order.id}/selesai`)
      .withCsrfToken()
      .file('photo', VALID_JPEG, { filename: 'pickup.jpg', contentType: 'image/jpeg' })
      .loginAs(staff1)
      .redirects(0)
    earlyFinish.assertStatus(409)
    assert.include(earlyFinish.text(), 'Tandai sudah tiba dulu sebelum menyelesaikan tugas.')

    await order.refresh()
    assert.equal(order.status, OrderStatus.COURIER_EN_ROUTE)
    assert.isNull(order.tripArrivedAt)
  })
})
