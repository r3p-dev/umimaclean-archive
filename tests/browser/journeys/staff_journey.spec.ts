import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { normalizePhone } from '#helpers/phone'
import Order from '#models/order'
import User from '#models/user'
import env from '#start/env'
import { saveViewportScreenshot } from '#tests/helpers/screenshots'
import {
  axeViolations,
  moveOrder,
  placeOrderFor,
  seedShopWithoutOrders,
  signInAsStaff,
  VALID_JPEG,
} from './journey_helpers.js'

const PHOTO = { name: 'bukti.jpg', mimeType: 'image/jpeg', buffer: VALID_JPEG }

test.group(
  'Journey: staff, one order through the shop (STAFF-1, STAFF-3, STAFF-4, STAFF-7…STAFF-10, STAFF-12…STAFF-14)',
  (group) => {
    group.each.setup(async () => {
      await limiter.clear(['memory'])
      await (
        await testUtils.db().truncate()
      )()
      await seedShopWithoutOrders()
      return testUtils.db().truncate()
    })
    group.each.teardown(() => {
      env.set('WHATSAPP_ENABLED', true)
    })

    test('pickup trip, inspection, washing, delivery, then a walk-in paid in cash', async ({
      visit,
      assert,
    }) => {
      // The thesis runs without WhatsApp sending (D118): staff share messages through wa.me links.
      env.set('WHATSAPP_ENABLED', false)
      const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
      const order = await placeOrderFor(customer, 'staff-journey')

      const page = await visit('/staf/masuk')
      await signInAsStaff(page, '081312345678')
      await page.waitForURL('**/staf')
      assert.deepEqual(await axeViolations(page), [], 'staff home')

      // 1. Pickup trip: start, arrive, finish with a proof photo (STAFF-3, STAFF-4, STAFF-7).
      await page.goto('/staf/jemput')
      assert.deepEqual(await axeViolations(page), [], 'pickup queue')
      await page.getByRole('button', { name: 'Mulai' }).first().click()
      await page.waitForURL('**/staf/jemput/tugas')
      await page.locator('.maplibregl-canvas').waitFor()
      const chatLink = page.getByRole('link', { name: 'WhatsApp' }).first()
      assert.match((await chatLink.getAttribute('href')) ?? '', /^https:\/\/wa\.me\//)
      assert.deepEqual(await axeViolations(page), [], 'pickup task')
      await page.getByRole('button', { name: 'Sudah tiba' }).click()
      await page.getByText(/Tiba \d{2}\.\d{2}/).waitFor()
      await page.getByRole('button', { name: 'Selesai jemput' }).click()
      await page.locator('#proof-photo').setInputFiles(PHOTO)
      await page.getByRole('button', { name: 'Simpan, barang sudah dijemput' }).click()
      await page.waitForURL('**/staf/jemput')
      await order.refresh()
      assert.equal(order.status, OrderStatus.PICKED_UP)

      // 2. Inspection and bill; the bill goes out through a wa.me link (STAFF-8, STAFF-9).
      await page.goto('/staf/proses')
      await page.getByRole('button', { name: 'Mulai periksa' }).first().click()
      await page.getByText('Kata pelanggan').locator('visible=true').waitFor()
      assert.deepEqual(await axeViolations(page), [], 'inspection')
      await page.getByRole('button', { name: /Mild ·/ }).click()
      await page.getByRole('button', { name: 'Simpan & kirim tagihan' }).click()
      const billLink = page.getByRole('link', { name: 'Kirim tagihan via WhatsApp' })
      await billLink.waitFor()
      assert.match((await billLink.getAttribute('href')) ?? '', /^https:\/\/wa\.me\//)
      await order.refresh()
      assert.equal(order.status, OrderStatus.AWAITING_PAYMENT)

      // 3. The customer pays online (the customer journey); then washing with its photo (STAFF-10).
      await moveOrder(order, OrderStatus.IN_CLEANING, customer)
      await page.goto(`/staf/proses/${order.id}/cuci`)
      assert.deepEqual(await axeViolations(page), [], 'washing')
      await page.locator('input[name="photo"]').setInputFiles(PHOTO)
      await page.getByRole('button', { name: /Selesai, siap/ }).click()
      await page.waitForURL('**/staf/proses')
      await order.refresh()
      assert.equal(order.status, OrderStatus.READY_FOR_DELIVERY)

      // 4. Delivery trip: start, arrive, finish with a photo and the receiver's name (STAFF-3, STAFF-4).
      await page.goto('/staf/antar')
      await page.getByRole('button', { name: 'Mulai' }).first().click()
      await page.waitForURL('**/staf/antar/tugas')
      await page.getByRole('button', { name: 'Sudah tiba' }).click()
      await page.getByText(/Tiba \d{2}\.\d{2}/).waitFor()
      await page.getByRole('button', { name: 'Selesai antar' }).click()
      await page.locator('#proof-photo').setInputFiles(PHOTO)
      await page.getByLabel('Nama penerima').fill('Ibu Siti')
      assert.deepEqual(await axeViolations(page), [], 'delivery task')
      await page.getByRole('button', { name: 'Simpan, barang sudah diantar' }).click()
      await page.waitForURL('**/staf/antar')
      await order.refresh()
      assert.equal(order.status, OrderStatus.COMPLETED)

      // 5. A walk-in: intake, inspection, cash at the counter (STAFF-12…STAFF-14).
      await page.goto('/staf/transaksi')
      await page.getByRole('heading', { name: 'Transaksi baru' }).waitFor()
      assert.deepEqual(await axeViolations(page), [], 'walk-in form')
      await page.getByLabel('Nomor WhatsApp').fill('081234560777')
      await page.getByLabel('Nama pelanggan').fill('Tamu Perjalanan')
      await page.getByRole('button', { name: 'Tambah Helm' }).click()
      await page.locator('#intake-photos').setInputFiles(PHOTO)
      await page.getByRole('button', { name: 'Simpan & lanjut periksa' }).click()
      await page.waitForURL(/\/staf\/proses\/\d+\/periksa$/)
      // The walk-in starts with 1 shoe plus the 1 helmet added above; pick a main service for both.
      await page.getByRole('button', { name: /Mild ·/ }).click()
      await page.getByRole('button', { name: /Helmet Spa Reguler/ }).click()
      await page.getByRole('button', { name: 'Simpan & kirim tagihan' }).click()
      await page.waitForURL(/\/staf\/transaksi\/\d+\/bayar$/)
      assert.deepEqual(await axeViolations(page), [], 'walk-in pay')
      // Too little cash is refused on the page, under the field, before anything is sent.
      await page.getByLabel('Uang diterima').fill('1000')
      await page.getByRole('button', { name: 'Terima pembayaran tunai' }).click()
      await page.getByText('Uang tunai yang diterima kurang dari total tagihan.').waitFor()
      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        await saveViewportScreenshot(page, `walk-in-short-cash-${width}.png`)
      }
      await page.getByLabel('Uang diterima').fill('100000')
      await page.getByRole('button', { name: 'Terima pembayaran tunai' }).click()
      await page.getByText('Pembayaran Lunas').waitFor()
      const walkIn = await Order.query().where('source', OrderSource.WALK_IN).firstOrFail()
      assert.equal(walkIn.status, OrderStatus.IN_CLEANING)
    })
  }
)
