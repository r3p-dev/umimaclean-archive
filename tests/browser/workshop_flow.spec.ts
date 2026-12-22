import { rm } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import { ServiceType } from '#enums/service_type_enum'
import { ZONE } from '#helpers/opening_hours'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import PickupSlot from '#models/pickup_slot'
import Service from '#models/service'
import User from '#models/user'
import ProofPhotoService from '#services/proof_photo_service'
import env from '#start/env'
import { saveScreenshot } from '../helpers/screenshots.js'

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

test.group('Workshop browser flow (STAFF-8, STAFF-9, MSG-1.3)', (group) => {
  const createdOrderIds: number[] = []
  const createdUserIds: number[] = []

  group.each.setup(async () => {
    await testUtils.db().seed()
  })

  group.each.teardown(async () => {
    if (createdOrderIds.length > 0) {
      await Order.query().whereIn('id', createdOrderIds).delete()
      createdOrderIds.length = 0
    }
    if (createdUserIds.length > 0) {
      await User.query().whereIn('id', createdUserIds).delete()
      createdUserIds.length = 0
    }
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  test('staff starts inspection, saves bill, sees wa.me button when WHATSAPP_ENABLED=false, and passes axe', async ({
    assert,
    visit,
  }) => {
    const previous = env.get('WHATSAPP_ENABLED', true)
    env.set('WHATSAPP_ENABLED', false)
    try {
      const staff = await User.findByOrFail('phone', '6281312345678')
      const customer = await User.create({
        fullName: 'Rina Workshop',
        phone: '6281100000599',
        password: 'password123',
        role: Role.CUSTOMER,
        isActive: true,
      })
      createdUserIds.push(customer.id)
      const slot = await PickupSlot.query().where('is_active', true).firstOrFail()
      const order = await Order.create({
        userId: customer.id,
        status: OrderStatus.PICKED_UP,
        pickupDate: DateTime.now().setZone(ZONE).plus({ days: 1 }),
        pickupSlotId: slot.id,
        pickupStartsAt: slot.startsAt,
        pickupEndsAt: slot.endsAt,
        note: 'Noda di bagian tumit',
        requestKey: 'browser-wk-1',
      })
      createdOrderIds.push(order.id)
      await OrderItem.create({
        orderId: order.id,
        phase: OrderItemPhase.DECLARED,
        itemKind: ItemKind.SHOE,
        brand: 'Nike',
        type: 'Air Force 1',
        size: '42',
      })

      const page = await visit('/staf/masuk')
      await page.getByLabel('Nomor WhatsApp').fill(staff.phone)
      await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
      await page.getByRole('button', { name: 'Masuk' }).click()
      await page.waitForURL('**/staf')

      await page.goto('/staf/proses')
      await page.getByText(order.number()).waitFor({ state: 'visible' })

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await saveScreenshot(page, `proses-antrean-${vp.name}.png`)
      }
      assert.deepEqual(await axeViolations(page), [])

      await page.getByRole('button', { name: 'Mulai periksa' }).first().click()
      await page.getByText('Kata pelanggan').locator('visible=true').waitFor({ state: 'visible' })

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await saveScreenshot(page, `proses-periksa-${vp.name}.png`)
      }
      assert.deepEqual(await axeViolations(page), [])

      // Inspection starts empty (no main service preselected) and refuses saving until picked.
      await page.getByText('—', { exact: true }).waitFor({ state: 'visible' })
      await page.getByRole('button', { name: 'Simpan & kirim tagihan' }).click()
      await page.getByRole('alert').filter({ hasText: 'Pilih layanan utama' }).waitFor()

      // Bag size + material pills auto-select "Tas <size> · <material>" only once BOTH are picked.
      await page.getByRole('button', { name: 'Tas', exact: true }).click()
      await page.getByRole('button', { name: 'Medium', exact: true }).click()
      assert.equal(await page.getByText('Layanan utama otomatis').count(), 0)
      await page.getByRole('button', { name: 'Kulit', exact: true }).click()
      await page.getByText('Tas Medium · kulit').waitFor({ state: 'visible' })
      await page.getByRole('button', { name: 'Sepatu', exact: true }).click()
      await page.getByRole('button', { name: /Mild ·/ }).click()

      await page.getByRole('button', { name: 'Simpan & kirim tagihan' }).click()
      await page
        .getByRole('link', { name: 'Kirim tagihan via WhatsApp' })
        .waitFor({ state: 'visible' })

      await page.goto('/staf/proses')
      await page.getByRole('button', { name: /Bayar/ }).click()
      await page.getByRole('button', { name: `Aksi lain ${order.number()}` }).click()
      await page.getByRole('menuitem', { name: 'Kirim tagihan WA' }).waitFor({ state: 'visible' })
    } finally {
      env.set('WHATSAPP_ENABLED', previous)
    }
  })

  test('staff washes with proof photo, prints label & receipt, hands over in store, and passes axe', async ({
    assert,
    visit,
  }) => {
    const staff = await User.findByOrFail('phone', '6281312345678')
    const customer = await User.create({
      fullName: 'Budi Cuci',
      phone: '6281100000598',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    createdUserIds.push(customer.id)
    const slot = await PickupSlot.query().where('is_active', true).firstOrFail()
    const order = await Order.create({
      userId: customer.id,
      status: OrderStatus.IN_CLEANING,
      returnMethod: ReturnMethod.STORE,
      pickupDate: DateTime.now().setZone(ZONE).plus({ days: 1 }),
      pickupSlotId: slot.id,
      pickupStartsAt: slot.startsAt,
      pickupEndsAt: slot.endsAt,
      requestKey: 'browser-wk-2',
    })
    createdOrderIds.push(order.id)

    const inspected = await OrderItem.create({
      orderId: order.id,
      phase: OrderItemPhase.INSPECTED,
      itemKind: ItemKind.SHOE,
      name: 'New Balance 550',
      size: '43',
      conditionNote: 'Kotor di lidah sepatu',
    })
    const main = await Service.query()
      .whereNull('deleted_at')
      .where('is_active', true)
      .where('type', ServiceType.MAIN)
      .firstOrFail()
    const bill = await Bill.create({
      orderId: order.id,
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

    const page = await visit('/staf/masuk')
    await page.getByLabel('Nomor WhatsApp').fill(staff.phone)
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/staf')

    await page.goto(`/staf/proses/${order.id}/cuci`)
    await page.getByText('New Balance 550').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `proses-cuci-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    await page.locator('input[name="photo"]').setInputFiles({
      name: 'cuci.jpg',
      mimeType: 'image/jpeg',
      buffer: VALID_JPEG,
    })
    await page.getByRole('button', { name: 'Selesai, siap diambil' }).click()
    await page.getByRole('button', { name: /Diambil/ }).waitFor({ state: 'visible' })

    // Label & receipt print pages.
    await page.goto(`/staf/cetak/${order.id}/label`)
    await page.getByText('LUNAS').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `cetak-label-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    await page.goto(`/staf/cetak/${order.id}/struk`)
    await page.getByText('STRUK PEMBAYARAN').waitFor({ state: 'visible' })
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `cetak-struk-${vp.name}.png`)
    }
    assert.deepEqual(await axeViolations(page), [])

    // Hand over in store from /staf/proses Diambil filter.
    await page.goto('/staf/proses')
    await page.getByRole('button', { name: /Diambil/ }).click()
    await page.getByText(order.number()).waitFor({ state: 'visible' })
    await page.getByRole('button', { name: 'Serahkan' }).first().click()
    await page.getByText('Tidak ada pesanan siap diambil di toko.').waitFor({ state: 'visible' })
  })
})
