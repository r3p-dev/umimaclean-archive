import type { ApiClient } from '@japa/api-client'
import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { PhotoKind } from '#enums/photo_kind_enum'
import { Role } from '#enums/role_enum'
import { ServiceType } from '#enums/service_type_enum'
import { ZONE } from '#helpers/opening_hours'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import Payment from '#models/payment'
import PickupSlot from '#models/pickup_slot'
import Service from '#models/service'
import User from '#models/user'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'
import { visitRedirect } from '../helpers/inertia.js'

function submitTrack(client: ApiClient, number: string, digits: string) {
  return client
    .post('/lacak')
    .withInertia()
    .header('Referer', '/lacak')
    .json({ number, digits })
    .withCsrfToken()
    .redirects(0)
}

function createUser(phone: string, role: Role = Role.CUSTOMER) {
  return User.create({
    fullName: 'Rina Wulandari',
    phone,
    password: 'password123',
    role,
    isActive: true,
  })
}

async function createSampleOrder(
  user: User,
  status: OrderStatus,
  requestKey: string,
  createdAt?: DateTime
) {
  const slot = await PickupSlot.query().where('is_active', true).firstOrFail()
  const order = await Order.create({
    userId: user.id,
    status,
    pickupDate: DateTime.now().setZone(ZONE).plus({ days: 1 }),
    pickupSlotId: slot.id,
    pickupStartsAt: slot.startsAt,
    pickupEndsAt: slot.endsAt,
    requestKey,
    createdAt: createdAt ?? DateTime.now(),
  })
  await OrderAddress.createMany([
    {
      orderId: order.id,
      kind: OrderAddressKind.PICKUP,
      label: 'Rumah',
      recipientName: user.fullName,
      recipientPhone: user.phone,
      addressText: 'Jalan Dipatiukur No. 35',
      details: null,
      lat: -6.881768,
      lng: 107.61421,
      street: 'Jalan Dipatiukur',
      kelurahan: 'Lebakgede',
      kecamatan: 'Coblong',
      city: 'Kota Bandung',
    },
    {
      orderId: order.id,
      kind: OrderAddressKind.DELIVERY,
      label: 'Rumah',
      recipientName: user.fullName,
      recipientPhone: user.phone,
      addressText: 'Jalan Dipatiukur No. 35',
      details: null,
      lat: -6.881768,
      lng: 107.61421,
      street: 'Jalan Dipatiukur',
      kelurahan: 'Lebakgede',
      kecamatan: 'Coblong',
      city: 'Kota Bandung',
    },
  ])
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
    actorId: user.id,
  })
  return order
}

test.group(
  'Customer order pages /pesanan, /pesanan/:id, cancel (CUST-7, CUST-8, CUST-9, ORD-4)',
  (group) => {
    group.each.setup(async () => {
      await limiter.clear(['memory'])
      await testUtils.db().seed()
      return testUtils.db().wrapInGlobalTransaction()
    })

    test('guests are sent to sign in and staff are refused on /pesanan and cancel (CUST-8, CUST-9)', async ({
      client,
    }) => {
      const customer = await createUser('6281200000700')
      const order = await createSampleOrder(customer, OrderStatus.AWAITING_PICKUP, 'auth-check')
      const staff = await createUser('6281200000701', Role.STAFF)

      const guest = await client.get('/pesanan').redirects(0)
      guest.assertStatus(302)
      guest.assertHeader('location', '/masuk')

      const refused = await client.get('/pesanan').loginAs(staff)
      refused.assertStatus(403)

      const cancelGuest = await client
        .post(`/pesanan/${order.id}/batal`)
        .json({ reason: 'Salah jadwal' })
        .withCsrfToken()
        .redirects(0)
      cancelGuest.assertStatus(302)
      cancelGuest.assertHeader('location', '/masuk')

      const cancelStaff = await client
        .post(`/pesanan/${order.id}/batal`)
        .json({ reason: 'Salah jadwal' })
        .withCsrfToken()
        .loginAs(staff)
      cancelStaff.assertStatus(403)
    })

    test('GET /pesanan lists own orders newest first with status filter and order number search (CUST-9)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200000702')
      const other = await createUser('6281200000703')

      const active = await createSampleOrder(
        owner,
        OrderStatus.AWAITING_PICKUP,
        'list-active',
        DateTime.now().minus({ hours: 2 })
      )
      const finished = await createSampleOrder(
        owner,
        OrderStatus.COMPLETED,
        'list-finished',
        DateTime.now().minus({ hours: 1 })
      )
      const cancelled = await createSampleOrder(
        owner,
        OrderStatus.CANCELLED,
        'list-cancelled',
        DateTime.now()
      )
      await createSampleOrder(other, OrderStatus.AWAITING_PICKUP, 'list-other')

      const all = await client.get('/pesanan').withInertia().loginAs(owner)
      all.assertStatus(200)
      assert.deepEqual(
        (all.inertiaProps.orders as { id: number }[]).map((row) => row.id),
        [cancelled.id, finished.id, active.id]
      )
      assert.deepEqual(all.inertiaProps.counts, {
        semua: 3,
        aktif: 1,
        selesai: 1,
        dibatalkan: 1,
      })

      const onlyActive = await client.get('/pesanan?status=aktif').withInertia().loginAs(owner)
      assert.deepEqual(
        (onlyActive.inertiaProps.orders as { id: number }[]).map((row) => row.id),
        [active.id]
      )

      const onlyFinished = await client.get('/pesanan?status=selesai').withInertia().loginAs(owner)
      assert.deepEqual(
        (onlyFinished.inertiaProps.orders as { id: number }[]).map((row) => row.id),
        [finished.id]
      )

      const onlyCancelled = await client
        .get('/pesanan?status=dibatalkan')
        .withInertia()
        .loginAs(owner)
      assert.deepEqual(
        (onlyCancelled.inertiaProps.orders as { id: number }[]).map((row) => row.id),
        [cancelled.id]
      )

      const searched = await client
        .get(`/pesanan?q=${encodeURIComponent(active.number())}`)
        .withInertia()
        .loginAs(owner)
      assert.deepEqual(
        (searched.inertiaProps.orders as { id: number }[]).map((row) => row.id),
        [active.id]
      )
    })

    test('GET /pesanan/:id shows own order detail directly and unlock form to non-owners (CUST-7, GUEST-4)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200000704')
      const other = await createUser('6281200000705')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'detail-own')

      const own = await client.get(`/pesanan/${order.id}`).withInertia().loginAs(owner)
      own.assertStatus(200)
      own.assertInertiaComponent('customer/orders/show')
      const prop = own.inertiaProps.order as {
        id: number
        number: string
        canCancel: boolean
        addresses: unknown[]
        items: unknown[]
        events: unknown[]
      }
      assert.equal(prop.id, order.id)
      assert.equal(prop.number, order.number())
      assert.isTrue(prop.canCancel)
      assert.isTrue(own.inertiaProps.isOwner as boolean)
      assert.lengthOf(prop.addresses, 2)
      assert.lengthOf(prop.items, 1)
      assert.lengthOf(prop.events, 1)

      const guest = await client.get(`/pesanan/${order.id}`).withInertia()
      guest.assertStatus(200)
      guest.assertInertiaComponent('customer/orders/unlock')

      const otherCustomer = await client.get(`/pesanan/${order.id}`).withInertia().loginAs(other)
      otherCustomer.assertStatus(200)
      otherCustomer.assertInertiaComponent('customer/orders/unlock')

      const missing = await client.get('/pesanan/999999').withInertia()
      missing.assertStatus(200)
      missing.assertInertiaComponent('customer/orders/unlock')
    })

    test('POST /pesanan/:id/unlock unlocks for that session without revealing existence (GUEST-4, GUEST-5, GUEST-6)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200008391')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'unlock-route-1')

      // Wrong digits vs missing order give the exact same validation error.
      const wrong = await client
        .post(`/pesanan/${order.id}/unlock`)
        .withInertia()
        .header('Referer', `/pesanan/${order.id}`)
        .header('X-Forwarded-For', '10.30.0.1')
        .json({ digits: '0000' })
        .withCsrfToken()
        .redirects(0)
      wrong.assertStatus(302)
      const wrongPage = await visitRedirect(client, wrong)

      const missing = await client
        .post('/pesanan/999999/unlock')
        .withInertia()
        .header('Referer', '/pesanan/999999')
        .header('X-Forwarded-For', '10.30.0.2')
        .json({ digits: '0000' })
        .withCsrfToken()
        .redirects(0)
      missing.assertStatus(302)
      const missingPage = await visitRedirect(client, missing)
      assert.deepEqual(wrongPage.inertiaProps.errors, missingPage.inertiaProps.errors)

      // Right 4 digits unlock for this session only, showing detail with isOwner: false.
      const ok = await client
        .post(`/pesanan/${order.id}/unlock`)
        .withInertia()
        .header('X-Forwarded-For', '10.30.0.3')
        .json({ digits: '8391' })
        .withCsrfToken()
        .redirects(0)
      ok.assertStatus(302)
      ok.assertHeader('location', `/pesanan/${order.id}`)

      const unlocked = await visitRedirect(client, ok)
      unlocked.assertInertiaComponent('customer/orders/show')
      assert.isFalse(unlocked.inertiaProps.isOwner as boolean)

      // A separate session without the unlock still sees the unlock form.
      const freshSession = await client.get(`/pesanan/${order.id}`).withInertia()
      freshSession.assertInertiaComponent('customer/orders/unlock')
    })

    test('POST /lacak unlocks the order for every way to write its number (GUEST-14)', async ({
      client,
    }) => {
      const owner = await createUser('6281200007890')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'track-right')
      const padded = String(order.id).padStart(5, '0')

      const form = await client.get('/lacak').withInertia()
      form.assertStatus(200)
      form.assertInertiaComponent('auth/track')

      for (const number of [`UMC-${padded}`, `umc ${padded}`, padded, String(order.id)]) {
        const response = await submitTrack(client, number, '7890')
        response.assertStatus(302)
        response.assertHeader('location', `/pesanan/${order.id}`)
        const detail = await visitRedirect(client, response)
        detail.assertInertiaComponent('customer/orders/show')
      }
    })

    test('POST /lacak answers an unknown number, a wrong pair and an invalid number alike (GUEST-14)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200007891')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'track-wrong')

      const wrongPair = await submitTrack(client, String(order.id), '0000')
      const unknown = await submitTrack(client, '999999999', '0000')
      const invalid = await submitTrack(client, 'abc', '0000')
      const empty = await submitTrack(client, '', '0000')

      const page = await visitRedirect(client, wrongPair)
      assert.deepEqual(page.inertiaProps.errors, {
        digits: 'Nomor pesanan atau 4 angka tidak cocok. Cek lagi struk kamu.',
      })
      for (const other of [unknown, invalid, empty]) {
        assert.equal(other.status(), wrongPair.status())
        assert.equal(other.header('location'), wrongPair.header('location'))
        const { input: otherInput, ...otherFlash } = other.flashMessages()
        const { input: wrongInput, ...wrongFlash } = wrongPair.flashMessages()
        assert.deepEqual(otherFlash, wrongFlash)
        assert.sameMembers(Object.keys(otherInput ?? {}), Object.keys(wrongInput ?? {}))
        const otherPage = await visitRedirect(client, other)
        assert.deepEqual(otherPage.inertiaProps.errors, page.inertiaProps.errors)
      }
    })

    test('POST /lacak refuses the 6th try after 5 wrong ones (GUEST-5, GUEST-14)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200007892')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'track-limit')

      for (let attempt = 0; attempt < 5; attempt += 1) {
        await submitTrack(client, String(order.id), '0000')
      }
      const blocked = await visitRedirect(
        client,
        await submitTrack(client, String(order.id), '7892')
      )
      assert.match(
        (blocked.inertiaProps.errors as { digits: string }).digits,
        /^Terlalu banyak percobaan\./
      )
    })

    test('GET /pesanan/:id shows the itemized bill, payment and proof photos (CUST-7, GUEST-6, PHOTO-2)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200008392')
      const other = await createUser('6281200000709')
      const order = await createSampleOrder(owner, OrderStatus.IN_CLEANING, 'detail-billed')
      const inspected = await OrderItem.create({
        orderId: order.id,
        phase: OrderItemPhase.INSPECTED,
        itemKind: ItemKind.SHOE,
        name: 'Nike Air Force 1',
        size: '42',
      })
      const service = await Service.query().where('type', ServiceType.MAIN).firstOrFail()
      const line = {
        orderItemId: inspected.id,
        serviceId: service.id,
        serviceName: 'Hard',
        serviceType: ServiceType.MAIN,
        listedPrice: 70_000,
        chargedPrice: 70_000,
      }
      const replaced = await Bill.create({
        orderId: order.id,
        total: 50_000,
        replacedAt: DateTime.now(),
      })
      await BillLine.create({ ...line, billId: replaced.id, chargedPrice: 50_000 })
      const bill = await Bill.create({ orderId: order.id, total: 70_000 })
      const billLine = await BillLine.create({ ...line, billId: bill.id })
      await Payment.create({
        orderId: order.id,
        billId: bill.id,
        method: PaymentMethod.QRIS,
        status: PaymentStatus.PAID,
        amount: 70_000,
        reference: 'BYR-TEST-DETAIL',
      })
      const photo = {
        orderId: order.id,
        uploadedById: owner.id,
        kind: PhotoKind.PICKUP,
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
      }
      const kept = await OrderPhoto.create({ ...photo, diskPath: `orders/${order.id}/kept.jpg` })
      await OrderPhoto.create({
        ...photo,
        diskPath: `orders/${order.id}/pruned.jpg`,
        prunedAt: DateTime.now(),
      })

      const own = await client.get(`/pesanan/${order.id}`).withInertia().loginAs(owner)
      const detail = own.inertiaProps.order as {
        billTotal: number
        paidMethod: string
        billedItems: unknown[]
        photos: { id: number; kindLabel: string }[]
      }
      assert.equal(detail.billTotal, 70_000)
      assert.equal(detail.paidMethod, 'QRIS')
      assert.deepEqual(detail.billedItems, [
        {
          id: inspected.id,
          itemKind: 'shoe',
          name: 'Nike Air Force 1',
          size: '42',
          lines: [{ id: billLine.id, serviceName: 'Hard', isAddon: false, price: 70_000 }],
        },
      ])
      // A pruned photo has no file to show (PHOTO-3).
      assert.deepEqual(
        detail.photos.map((row) => [row.id, row.kindLabel]),
        [[kept.id, 'Penjemputan']]
      )

      const refused = await client.get(`/pesanan/${order.id}`).withInertia().loginAs(other)
      refused.assertInertiaComponent('customer/orders/unlock')
      assert.notProperty(refused.inertiaProps, 'order')

      // An unlocked guest gets the same bill and photos.
      const unlock = await client
        .post(`/pesanan/${order.id}/unlock`)
        .withInertia()
        .header('X-Forwarded-For', '10.30.0.4')
        .json({ digits: '8392' })
        .withCsrfToken()
        .redirects(0)
      const guest = await visitRedirect(client, unlock)
      guest.assertInertiaComponent('customer/orders/show')
      const guestDetail = guest.inertiaProps.order as typeof detail
      assert.equal(guestDetail.billTotal, 70_000)
      assert.deepEqual(guestDetail.photos, detail.photos)
    })

    test('POST /pesanan/:id/batal cancels awaiting_pickup with reason and sends no message (CUST-8, ORD-4)', async ({
      client,
      assert,
    }) => {
      fakeWhatsApp.clear()
      const owner = await createUser('6281200000706')
      const other = await createUser('6281200000707')
      const order = await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, 'cancel-ok')

      // Another customer cannot cancel it.
      const stolen = await client
        .post(`/pesanan/${order.id}/batal`)
        .withInertia()
        .json({ reason: 'Salah jadwal' })
        .withCsrfToken()
        .loginAs(other)
        .redirects(0)
      stolen.assertStatus(403)

      // Short reason is refused with validation error.
      const tooShort = await client
        .post(`/pesanan/${order.id}/batal`)
        .withInertia()
        .header('Referer', `/pesanan/${order.id}`)
        .json({ reason: 'no' })
        .withCsrfToken()
        .loginAs(owner)
        .redirects(0)
      tooShort.assertStatus(302)
      const errorsPage = await visitRedirect(client, tooShort)
      assert.isDefined((errorsPage.inertiaProps.errors as Record<string, string>)?.reason)

      // Valid cancellation transitions to cancelled, records event with reason, sends no WA message.
      const ok = await client
        .post(`/pesanan/${order.id}/batal`)
        .withInertia()
        .json({ reason: 'Salah jadwal penjemputan' })
        .withCsrfToken()
        .loginAs(owner)
        .redirects(0)
      ok.assertStatus(302)
      ok.assertHeader('location', `/pesanan/${order.id}`)

      await order.refresh()
      assert.equal(order.status, OrderStatus.CANCELLED)
      const events = await OrderEvent.query().where('order_id', order.id).orderBy('id', 'asc')
      assert.lengthOf(events, 2)
      assert.equal(events[1].status, OrderStatus.CANCELLED)
      assert.equal(events[1].note, 'Salah jadwal penjemputan')
      assert.lengthOf(fakeWhatsApp.getDispatchedMessages(), 0)
    })

    test('POST /pesanan/:id/batal refuses orders past awaiting_pickup (CUST-8)', async ({
      client,
    }) => {
      const owner = await createUser('6281200000708')
      const order = await createSampleOrder(owner, OrderStatus.COURIER_EN_ROUTE, 'cancel-late')

      const response = await client
        .post(`/pesanan/${order.id}/batal`)
        .json({ reason: 'Ingin membatalkan' })
        .withCsrfToken()
        .loginAs(owner)
      response.assertStatus(409)
    })

    test('GET /beranda caps activeOrders at 5 and recentOrders at 3 with total counts (CUST-1)', async ({
      client,
      assert,
    }) => {
      const owner = await createUser('6281200000799')
      for (let i = 0; i < 6; i++) {
        await createSampleOrder(owner, OrderStatus.AWAITING_PICKUP, `home-active-${i}`)
      }
      for (let i = 0; i < 4; i++) {
        await createSampleOrder(owner, OrderStatus.COMPLETED, `home-done-${i}`)
      }

      const response = await client.get('/beranda').loginAs(owner).withInertia()
      response.assertStatus(200)
      response.assertInertiaComponent('customer/dashboard')
      const props = response.inertiaProps as any
      assert.lengthOf(props.activeOrders, 5)
      assert.equal(props.activeCount, 6)
      assert.lengthOf(props.recentOrders, 3)
      assert.equal(props.completedCount, 4)
    })
  }
)
