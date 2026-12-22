import { rm } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PhotoKind } from '#enums/photo_kind_enum'
import { ZONE } from '#helpers/opening_hours'
import { normalizePhone } from '#helpers/phone'
import ActivityLog from '#models/activity_log'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import PickupSlot from '#models/pickup_slot'
import User from '#models/user'
import ProofPhotoService from '#services/proof_photo_service'
import RoutingService from '#services/routing_service'
import TripService from '#services/trip_service'
import { fakeRouting } from '../helpers/fake_routing_service.js'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'
import { saveScreenshot, saveViewportScreenshot } from '../helpers/screenshots.js'

const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '1440', width: 1440, height: 900 },
] as const

async function axeViolations(page: ConstructorParameters<typeof AxeBuilder>[0]['page']) {
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return axe.violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`
  )
}

async function createTripOrder(user: User, status: OrderStatus, requestKey: string) {
  const slot = await PickupSlot.query().where('is_active', true).firstOrFail()
  const order = await Order.create({
    userId: user.id,
    status,
    pickupDate: DateTime.now().setZone(ZONE).plus({ days: 1 }),
    pickupSlotId: slot.id,
    pickupStartsAt: slot.startsAt,
    pickupEndsAt: slot.endsAt,
    note: 'Hubungi sebelum tiba',
    requestKey,
  })
  await OrderAddress.createMany(
    [OrderAddressKind.PICKUP, OrderAddressKind.DELIVERY].map((kind) => ({
      orderId: order.id,
      kind,
      label: 'Rumah',
      recipientName: user.fullName,
      recipientPhone: user.phone,
      addressText: 'Jalan Dipatiukur No. 35',
      details: 'Dekat gerbang',
      lat: -6.8891,
      lng: 107.6142,
      street: 'Jalan Dipatiukur',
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
    actorId: user.id,
  })
  return order
}

test.group('Staff trips browser flow (M6 stop 2)', (group) => {
  const createdOrderIds: number[] = []

  group.each.setup(async () => {
    await testUtils.db().seed()
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
  })

  group.each.teardown(async () => {
    app.container.swap(RoutingService, () => fakeRouting)
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
    if (createdOrderIds.length > 0) {
      await Order.query().whereIn('id', createdOrderIds).delete()
      createdOrderIds.length = 0
    }
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  test('staff home, pickup & delivery queues, and active tasks render cleanly at 360 and 1440 px', async ({
    assert,
    visit,
  }) => {
    // The real routing service with OSRM_URL empty (.env.test): the queue's unoptimized fallback.
    app.container.swap(RoutingService, () => new RoutingService())
    const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
    const pickup1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, 'm6-b-p1')
    const pickup2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, 'm6-b-p2')
    const delivery1 = await createTripOrder(customer, OrderStatus.READY_FOR_DELIVERY, 'm6-b-d1')
    createdOrderIds.push(pickup1.id, pickup2.id, delivery1.id)

    const page = await visit('/staf/masuk')

    // Simulate GPS permission denied in browser so shop origin fallback is exercised (STAFF-6).
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition: (_success: unknown, error?: (err: { code: number }) => void) => {
            error?.({ code: 1 })
          },
        },
        configurable: true,
      })
    })

    await page.getByLabel('Nomor WhatsApp').fill('081312345678')
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/staf')

    // 1. Staff home (/staf)
    await page.getByText('Tugas berikutnya').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-home-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    // 2. Pickup queue (/staf/jemput) with GPS denied and OSRM unconfigured
    await page.goto('/staf/jemput')
    await page.getByText('Toko (tanpa GPS)').waitFor({ state: 'visible' })
    await page.getByText('Urutan belum dioptimasi').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-pickup-queue-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    // 3. Start pickup -> active pickup (/staf/jemput/tugas)
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/jemput/tugas')
    await page.getByText('Buka di Google Maps').waitFor({ state: 'visible' })
    await page.getByText('perkiraan garis lurus').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-pickup-active-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    // 4. Delivery queue (/staf/antar)
    await page.goto('/staf/antar')
    await page.getByText('Toko (tanpa GPS)').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-delivery-queue-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    // 5. Start delivery -> active delivery (/staf/antar/tugas)
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/antar/tugas')
    await page.getByRole('button', { name: 'Sudah tiba' }).waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-delivery-active-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])
  })

  test('completes pickup with photo, skips with reason, and completes delivery with recipient name end-to-end', async ({
    assert,
    visit,
  }) => {
    const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
    const pickup1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, 'm6-e2e-p1')
    const pickup2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, 'm6-e2e-p2')
    const delivery1 = await createTripOrder(customer, OrderStatus.READY_FOR_DELIVERY, 'm6-e2e-d1')
    createdOrderIds.push(pickup1.id, pickup2.id, delivery1.id)

    const page = await visit('/staf/masuk')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition: (_success: unknown, error?: (err: { code: number }) => void) => {
            error?.({ code: 1 })
          },
        },
        configurable: true,
      })
    })

    await page.getByLabel('Nomor WhatsApp').fill('081312345678')
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/staf')

    // 1. Start pickup1 -> verifies MSG-1.2
    await page.goto('/staf/jemput')
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/jemput/tugas')

    const messages = fakeWhatsApp.getDispatchedMessages()
    assert.lengthOf(messages, 1)
    assert.equal(messages[0].kind, 'courier_en_route')
    assert.include(messages[0].text, pickup1.number())
    assert.include(messages[0].text, `/pesanan/${pickup1.id}`)

    // 2. Arrived -> logged to timeline and activity_logs
    await page.getByRole('button', { name: 'Sudah tiba' }).click()
    await page.getByText(/Tiba \d{2}\.\d{2}/).waitFor({ state: 'visible' })
    const arrivedLog = await ActivityLog.query()
      .where('action', 'trips.arrived')
      .orderBy('id', 'desc')
      .first()
    assert.include(arrivedLog?.description ?? '', pickup1.number())

    await page.setViewportSize({ width: 360, height: 800 })
    await saveScreenshot(page, 'stop9-fix1-pickup-arrived-360.png')

    // 3. Finish pickup1 with proof photo
    await page.getByRole('button', { name: 'Selesai jemput' }).click()
    await page.locator('#proof-photo').setInputFiles({
      name: 'pickup.jpg',
      mimeType: 'image/jpeg',
      buffer: VALID_JPEG,
    })
    await page.getByRole('button', { name: 'Simpan, barang sudah dijemput' }).click()
    await page.waitForURL('**/staf/jemput')

    await pickup1.refresh()
    assert.equal(pickup1.status, OrderStatus.PICKED_UP)
    const pickupPhotos = await OrderPhoto.query().where('order_id', pickup1.id)
    assert.lengthOf(pickupPhotos, 1)
    assert.equal(pickupPhotos[0].kind, PhotoKind.PICKUP)

    // 4. Start pickup2 -> open skip panel -> skip with reason & note
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/jemput/tugas')
    await page.getByRole('button', { name: 'Lewati tugas ini' }).click()
    await page.getByText('Lewati, kembalikan ke antrean').waitFor({ state: 'visible' })
    await page.getByText('Lewati tugas ini').scrollIntoViewIfNeeded()
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveViewportScreenshot(page, `staff-skip-dialog-${vp.name}.png`)
    }

    await page.getByLabel('Pelanggan tidak ada di lokasi').check()
    await page.getByLabel('Catatan (opsional)').fill('Rumah kosong')
    await page.getByRole('button', { name: 'Lewati, kembalikan ke antrean' }).click()
    await page.waitForURL('**/staf/jemput')
    await page.getByText('Dilewati hari ini').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-pickup-skipped-${vp.name}.png`)
    }

    await pickup2.refresh()
    assert.equal(pickup2.status, OrderStatus.AWAITING_PICKUP)
    const skipEvent = await OrderEvent.query()
      .where('order_id', pickup2.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.include(skipEvent.note ?? '', 'Pelanggan tidak ada di lokasi')
    assert.include(skipEvent.note ?? '', 'Rumah kosong')

    // 5. Delivery: start -> arrived -> finish with photo & receiverName
    await page.goto('/staf/antar')
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/antar/tugas')

    await page.getByRole('button', { name: 'Sudah tiba' }).click()
    await page.getByText(/Tiba \d{2}\.\d{2}/).waitFor({ state: 'visible' })

    await page.getByRole('button', { name: 'Selesai antar' }).click()
    await page.locator('#proof-photo').setInputFiles({
      name: 'delivery.jpg',
      mimeType: 'image/jpeg',
      buffer: VALID_JPEG,
    })
    await page.getByLabel('Nama penerima').fill('Ibu Siti')
    await page.getByRole('button', { name: 'Simpan, barang sudah diantar' }).click()
    await page.waitForURL('**/staf/antar')
    await page.getByText('Tidak ada antrean antar').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `staff-delivery-finished-${vp.name}.png`)
    }

    await delivery1.refresh()
    assert.equal(delivery1.status, OrderStatus.COMPLETED)
    assert.equal(delivery1.deliveredToName, 'Ibu Siti')
    const deliveryEvent = await OrderEvent.query()
      .where('order_id', delivery1.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.equal(deliveryEvent.status, OrderStatus.COMPLETED)
    assert.include(deliveryEvent.note ?? '', 'Ibu Siti')
    const deliveryPhotos = await OrderPhoto.query().where('order_id', delivery1.id)
    assert.lengthOf(deliveryPhotos, 1)
    assert.equal(deliveryPhotos[0].kind, PhotoKind.DELIVERY)
  })
})
