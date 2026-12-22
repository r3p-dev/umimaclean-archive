import { rm } from 'node:fs/promises'
import { test } from '@japa/runner'
import { appUrl } from '#config/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PhotoKind } from '#enums/photo_kind_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import { ServiceType } from '#enums/service_type_enum'
import { ZONE } from '#helpers/opening_hours'
import ActivityLog from '#models/activity_log'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import PickupSlot from '#models/pickup_slot'
import Service from '#models/service'
import User from '#models/user'
import ProofPhotoService from '#services/proof_photo_service'
import env from '#start/env'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'

const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])

test.group('Workshop queue & inspection (STAFF-8, STAFF-9, SVC-3, MSG-1.3)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    fakeWhatsApp.clear()
    return testUtils.db().wrapInGlobalTransaction()
  })

  group.each.teardown(async () => {
    fakeWhatsApp.clear()
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  async function createActors() {
    const customer = await User.create({
      fullName: 'Pelanggan Workshop',
      phone: '6281100000501',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const staff = await User.create({
      fullName: 'Staf Workshop',
      phone: '6281100000502',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    return { customer, staff }
  }

  async function createPickedUpOrder(
    customer: User,
    key: string,
    status: OrderStatus = OrderStatus.PICKED_UP
  ) {
    const slot = await PickupSlot.query().where('is_active', true).firstOrFail()
    const order = await Order.create({
      userId: customer.id,
      status,
      pickupDate: DateTime.now().setZone(ZONE).plus({ days: 1 }),
      pickupSlotId: slot.id,
      pickupStartsAt: slot.startsAt,
      pickupEndsAt: slot.endsAt,
      note: 'Sol agak menguning',
      requestKey: key,
    })
    await OrderItem.create({
      orderId: order.id,
      phase: OrderItemPhase.DECLARED,
      itemKind: ItemKind.SHOE,
      brand: 'Nike',
      type: 'Air Force 1',
      size: '42',
    })
    return order
  }

  test('guests and customers cannot access workshop routes', async ({ client }) => {
    const { customer } = await createActors()
    const order = await createPickedUpOrder(customer, 'wk-auth-1')

    const guestRes = await client.get('/staf/proses').redirects(0)
    guestRes.assertStatus(302)

    const custQueueRes = await client.get('/staf/proses').loginAs(customer)
    custQueueRes.assertStatus(403)

    const custInspectRes = await client.get(`/staf/proses/${order.id}/periksa`).loginAs(customer)
    custInspectRes.assertStatus(403)
  })

  test('STAFF-8: workshop queue returns orders in workshop statuses oldest first', async ({
    assert,
    client,
  }) => {
    const { customer, staff } = await createActors()
    const older = await createPickedUpOrder(customer, 'wk-old', OrderStatus.PICKED_UP)
    const newer = await createPickedUpOrder(customer, 'wk-new', OrderStatus.PICKED_UP)

    const response = await client.get('/staf/proses').withInertia().loginAs(staff)

    response.assertStatus(200)
    const periksa = response.inertiaProps.periksa as Array<{ id: number }>
    const olderIdx = periksa.findIndex((row) => row.id === older.id)
    const newerIdx = periksa.findIndex((row) => row.id === newer.id)
    assert.isAbove(olderIdx, -1)
    assert.isAbove(newerIdx, olderIdx)
  })

  test('STAFF-9, SVC-3, MSG-1.3: start, inspect with raised mulai-dari price, replace bill on re-inspect, and keep declared items', async ({
    assert,
    client,
  }) => {
    const previous = env.get('WHATSAPP_ENABLED', true)
    env.set('WHATSAPP_ENABLED', true)
    try {
      const { customer, staff } = await createActors()
      const order = await createPickedUpOrder(customer, 'wk-inspect-1')

      const startingMain = await Service.query()
        .whereNull('deleted_at')
        .where('is_active', true)
        .where('type', ServiceType.MAIN)
        .where('is_starting_from', true)
        .firstOrFail()

      const addon = await Service.query()
        .whereNull('deleted_at')
        .where('is_active', true)
        .where('type', ServiceType.ADDON)
        .firstOrFail()

      const startRes = await client
        .post(`/staf/proses/${order.id}/periksa/mulai`)
        .withCsrfToken()
        .loginAs(staff)
        .redirects(0)
      startRes.assertStatus(302)

      await order.refresh()
      assert.equal(order.status, OrderStatus.IN_INSPECTION)

      const raisedMainPrice = startingMain.price + 15000
      const saveRes = await client
        .post(`/staf/proses/${order.id}/periksa`)
        .withCsrfToken()
        .loginAs(staff)
        .json({
          items: [
            {
              itemKind: ItemKind.SHOE,
              name: 'Nike Air Force 1 putih',
              size: '42',
              conditionNote: 'Kotor berat di midsole',
              mainServiceId: startingMain.id,
              mainChargedPrice: raisedMainPrice,
              addons: [{ serviceId: addon.id }],
            },
          ],
        })
        .redirects(0)
      saveRes.assertStatus(302)

      await order.refresh()
      assert.equal(order.status, OrderStatus.AWAITING_PAYMENT)

      const items = await OrderItem.query().where('order_id', order.id).orderBy('id', 'asc')
      assert.lengthOf(
        items.filter((i) => i.phase === OrderItemPhase.DECLARED),
        1
      )
      const inspected = items.filter((i) => i.phase === OrderItemPhase.INSPECTED)
      assert.lengthOf(inspected, 1)
      assert.equal(inspected[0].name, 'Nike Air Force 1 putih')

      const activeBill = await Bill.query()
        .where('order_id', order.id)
        .whereNull('replaced_at')
        .preload('lines')
        .firstOrFail()
      assert.equal(activeBill.total, raisedMainPrice + addon.price)
      assert.lengthOf(activeBill.lines, 2)

      // SVC-3: changing catalog price later does not alter the existing bill line.
      const originalCatalogPrice = startingMain.price
      await startingMain.merge({ price: originalCatalogPrice + 50000 }).save()
      await activeBill.load('lines')
      const mainLine = activeBill.lines.find((l) => l.serviceType === ServiceType.MAIN)!
      assert.equal(mainLine.listedPrice, originalCatalogPrice)
      assert.equal(mainLine.chargedPrice, raisedMainPrice)

      // Activity log recorded the price raise.
      const inspectLog = await ActivityLog.query()
        .where('order_id', order.id)
        .where('action', 'workshop.inspect')
        .firstOrFail()
      assert.include(inspectLog.description, 'Kenaikan harga')

      // MSG-1.3 sent once.
      const sent = fakeWhatsApp.getDispatchedMessages()
      assert.lengthOf(sent, 1)
      assert.equal(sent[0].kind, 'bill')
      assert.include(sent[0].text, order.number())

      // Re-inspection while awaiting_payment replaces the bill and keeps status awaiting_payment.
      const reinspectRes = await client
        .post(`/staf/proses/${order.id}/periksa`)
        .withCsrfToken()
        .loginAs(staff)
        .json({
          items: [
            {
              itemKind: ItemKind.SHOE,
              name: 'Nike Air Force 1 putih',
              size: '42',
              mainServiceId: startingMain.id,
              mainChargedPrice: startingMain.price,
              addons: [],
            },
          ],
        })
        .redirects(0)
      reinspectRes.assertStatus(302)

      await order.refresh()
      assert.equal(order.status, OrderStatus.AWAITING_PAYMENT)

      const allBills = await Bill.query().where('order_id', order.id).orderBy('id', 'asc')
      assert.lengthOf(allBills, 2)
      assert.isNotNull(allBills[0].replacedAt)
      assert.isNull(allBills[1].replacedAt)
      assert.equal(allBills[1].total, startingMain.price)

      const events = await OrderEvent.query().where('order_id', order.id).orderBy('id', 'asc')
      assert.isTrue(events.some((e) => e.note?.includes('tagihan diganti')))
    } finally {
      env.set('WHATSAPP_ENABLED', previous)
    }
  })

  test('STAFF-9 refuses lowering a mulai-dari service below its listed price', async ({
    client,
  }) => {
    const { customer, staff } = await createActors()
    const order = await createPickedUpOrder(customer, 'wk-min-price', OrderStatus.IN_INSPECTION)
    const startingMain = await Service.query()
      .whereNull('deleted_at')
      .where('is_active', true)
      .where('type', ServiceType.MAIN)
      .where('is_starting_from', true)
      .firstOrFail()

    const res = await client
      .post(`/staf/proses/${order.id}/periksa`)
      .withCsrfToken()
      .loginAs(staff)
      .header('Accept', 'application/json')
      .json({
        items: [
          {
            itemKind: ItemKind.SHOE,
            name: 'Sepatu kulit',
            size: '41',
            mainServiceId: startingMain.id,
            mainChargedPrice: startingMain.price - 1000,
          },
        ],
      })
    res.assertStatus(422)
  })

  test('D118: when WHATSAPP_ENABLED=false, MSG-1.3 does not call Fonnte and exposes wa.me links', async ({
    assert,
    client,
  }) => {
    const previous = env.get('WHATSAPP_ENABLED', true)
    env.set('WHATSAPP_ENABLED', false)
    try {
      const { customer, staff } = await createActors()
      const order = await createPickedUpOrder(customer, 'wk-d118', OrderStatus.IN_INSPECTION)
      const main = await Service.query()
        .whereNull('deleted_at')
        .where('is_active', true)
        .where('type', ServiceType.MAIN)
        .firstOrFail()

      await client
        .post(`/staf/proses/${order.id}/periksa`)
        .withCsrfToken()
        .loginAs(staff)
        .json({
          items: [
            {
              itemKind: ItemKind.SHOE,
              name: 'Nike Air Force 1',
              size: '42',
              mainServiceId: main.id,
              mainChargedPrice: main.price,
            },
          ],
        })
        .redirects(0)

      assert.lengthOf(fakeWhatsApp.getDispatchedMessages(), 0)

      const inspectPage = await client
        .get(`/staf/proses/${order.id}/periksa`)
        .withInertia()
        .loginAs(staff)
      inspectPage.assertStatus(200)
      assert.include(String(inspectPage.inertiaProps.whatsappUrl), 'https://wa.me/')

      const queuePage = await client.get('/staf/proses').withInertia().loginAs(staff)
      queuePage.assertStatus(200)
      const bayar = queuePage.inertiaProps.bayar as Array<{
        id: number
        whatsappUrl: string | null
      }>
      const row = bayar.find((r) => r.id === order.id)
      assert.isNotNull(row?.whatsappUrl)
      assert.include(String(row?.whatsappUrl), 'https://wa.me/')
    } finally {
      env.set('WHATSAPP_ENABLED', previous)
    }
  })

  test('STAFF-10: washing requires proof photo, marks items washed, and routes by returnMethod', async ({
    assert,
    client,
  }) => {
    const { customer, staff } = await createActors()
    const deliveryOrder = await createPickedUpOrder(
      customer,
      'wk-wash-del',
      OrderStatus.IN_CLEANING
    )
    const storeOrder = await createPickedUpOrder(customer, 'wk-wash-store', OrderStatus.IN_CLEANING)
    await storeOrder.merge({ returnMethod: ReturnMethod.STORE }).save()

    const inspectedDelivery = await OrderItem.create({
      orderId: deliveryOrder.id,
      phase: OrderItemPhase.INSPECTED,
      itemKind: ItemKind.SHOE,
      name: 'Nike Air Force 1 putih',
      size: '42',
    })
    const inspectedStore = await OrderItem.create({
      orderId: storeOrder.id,
      phase: OrderItemPhase.INSPECTED,
      itemKind: ItemKind.SHOE,
      name: 'Vans Old Skool',
      size: '41',
    })

    // Missing photo is refused (422).
    const noPhotoRes = await client
      .post(`/staf/proses/${deliveryOrder.id}/cuci`)
      .withCsrfToken()
      .loginAs(staff)
      .header('Accept', 'application/json')
    noPhotoRes.assertStatus(422)

    // With photo -> deliveryOrder moves to ready_for_delivery.
    const washDelRes = await client
      .post(`/staf/proses/${deliveryOrder.id}/cuci`)
      .withCsrfToken()
      .loginAs(staff)
      .file('photo', VALID_JPEG, { filename: 'cuci.jpg', contentType: 'image/jpeg' })
      .redirects(0)
    washDelRes.assertStatus(302)

    await deliveryOrder.refresh()
    await inspectedDelivery.refresh()
    assert.equal(deliveryOrder.status, OrderStatus.READY_FOR_DELIVERY)
    assert.isNotNull(inspectedDelivery.washedAt)

    const photo = await OrderPhoto.query()
      .where('order_id', deliveryOrder.id)
      .where('kind', PhotoKind.WASHING)
      .firstOrFail()
    assert.equal(photo.kind, PhotoKind.WASHING)

    // With photo -> storeOrder moves to ready_for_collection.
    const washStoreRes = await client
      .post(`/staf/proses/${storeOrder.id}/cuci`)
      .withCsrfToken()
      .loginAs(staff)
      .file('photo', VALID_JPEG, { filename: 'cuci-store.jpg', contentType: 'image/jpeg' })
      .redirects(0)
    washStoreRes.assertStatus(302)

    await storeOrder.refresh()
    await inspectedStore.refresh()
    assert.equal(storeOrder.status, OrderStatus.READY_FOR_COLLECTION)
    assert.isNotNull(inspectedStore.washedAt)
  })

  test('STAFF-11: handover completes ready_for_collection order; label and receipt enforce auth and status', async ({
    assert,
    client,
  }) => {
    const { customer, staff } = await createActors()
    const unpaidOrder = await createPickedUpOrder(
      customer,
      'wk-unpaid-print',
      OrderStatus.AWAITING_PAYMENT
    )
    const collectOrder = await createPickedUpOrder(
      customer,
      'wk-collect-1',
      OrderStatus.READY_FOR_COLLECTION
    )
    await collectOrder.merge({ returnMethod: ReturnMethod.STORE }).save()

    const inspected = await OrderItem.create({
      orderId: collectOrder.id,
      phase: OrderItemPhase.INSPECTED,
      itemKind: ItemKind.SHOE,
      name: 'Adidas Samba',
      size: '42',
    })
    const main = await Service.query()
      .whereNull('deleted_at')
      .where('is_active', true)
      .where('type', ServiceType.MAIN)
      .firstOrFail()
    const bill = await Bill.create({
      orderId: collectOrder.id,
      total: main.price,
      createdById: staff.id,
      replacedAt: null,
    })
    await BillLine.create({
      billId: bill.id,
      orderItemId: inspected.id,
      serviceId: main.id,
      serviceName: main.name,
      serviceType: main.type,
      listedPrice: main.price,
      chargedPrice: main.price,
    })

    // Customers cannot access print pages or handover.
    const custLabel = await client.get(`/staf/cetak/${collectOrder.id}/label`).loginAs(customer)
    custLabel.assertStatus(403)

    // Receipt refused before payment (awaiting_payment).
    const unpaidReceipt = await client.get(`/staf/cetak/${unpaidOrder.id}/struk`).loginAs(staff)
    unpaidReceipt.assertStatus(409)

    // Label & receipt accessible to staff.
    const labelRes = await client
      .get(`/staf/cetak/${collectOrder.id}/label`)
      .withInertia()
      .loginAs(staff)
    labelRes.assertStatus(200)
    assert.equal((labelRes.inertiaProps.label as { number: string }).number, collectOrder.number())

    const receiptRes = await client
      .get(`/staf/cetak/${collectOrder.id}/struk`)
      .withInertia()
      .loginAs(staff)
    receiptRes.assertStatus(200)
    const receipt = receiptRes.inertiaProps.receipt as {
      total: number
      trackUrl: string
      trackAddress: string
    }
    assert.equal(receipt.total, main.price)
    // GUEST-9: the QR holds the order link, the text the short address without a scheme.
    assert.equal(receipt.trackUrl, `${appUrl}/pesanan/${collectOrder.id}`)
    assert.equal(receipt.trackAddress, `${new URL(appUrl).host}/lacak`)

    // Handover moves ready_for_collection -> completed.
    const handoverRes = await client
      .post(`/staf/proses/${collectOrder.id}/serahkan`)
      .withCsrfToken()
      .loginAs(staff)
      .redirects(0)
    handoverRes.assertStatus(302)

    await collectOrder.refresh()
    assert.equal(collectOrder.status, OrderStatus.COMPLETED)
  })

  test('refuses saving an inspection item without a main service (STAFF-9)', async ({
    assert,
    client,
  }) => {
    const { customer, staff } = await createActors()
    const order = await createPickedUpOrder(customer, 'wk-no-main', OrderStatus.IN_INSPECTION)

    const res = await client
      .post(`/staf/proses/${order.id}/periksa`)
      .withCsrfToken()
      .loginAs(staff)
      .json({
        items: [
          {
            itemKind: ItemKind.SHOE,
            name: 'Nike Air Force 1',
            size: '42',
            mainServiceId: null,
          },
        ],
      })
      .redirects(0)
    res.assertStatus(302)

    await order.refresh()
    assert.equal(order.status, OrderStatus.IN_INSPECTION)
    const bills = await Bill.query().where('order_id', order.id)
    assert.lengthOf(bills, 0)
  })
})
