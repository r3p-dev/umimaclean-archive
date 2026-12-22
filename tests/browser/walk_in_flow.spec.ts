import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderItem from '#models/order_item'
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

test.group('Walk-in browser flow (STAFF-12, STAFF-13, STAFF-15)', (group) => {
  const createdOrderIds: number[] = []
  const createdUserIds: number[] = []
  let tmpDir: string

  group.each.setup(async () => {
    await testUtils.db().seed()
    tmpDir = path.resolve('tmp/test-walkin-browser-photos')
    await mkdir(tmpDir, { recursive: true })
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
    await rm(tmpDir, { recursive: true, force: true })
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  test('staff fills walk-in form, draft survives reload (STAFF-15), submits to inspection, and passes axe', async ({
    visit,
    assert,
  }) => {
    const staff = await User.create({
      fullName: 'Staf Kasir Browser',
      phone: '6281300009201',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    createdUserIds.push(staff.id)

    const photoPath = path.join(tmpDir, 'intake-browser.jpg')
    await writeFile(photoPath, VALID_JPEG)

    const page = await visit('/staf/masuk')
    await page.getByLabel('Nomor WhatsApp').fill('081300009201')
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/staf')

    await page.goto('/staf/transaksi')
    await page.waitForSelector('h1:has-text("Transaksi baru")')

    const recordEvidence = Boolean(env.get('EVIDENCE_MILESTONE'))
    if (recordEvidence) {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.waitForTimeout(150)
        await saveScreenshot(page, `walk-in-form-${vp.name}.png`)
      }
      await page.setViewportSize({ width: 1440, height: 900 })
    }

    assert.deepEqual(await axeViolations(page), [])

    // Verify automatic debounced customer lookup on a complete valid number (no button).
    const existingCustomer = await User.findByOrFail('phone', '6282111223344')
    await page.getByLabel('Nomor WhatsApp').fill('082111223344')
    await page.getByText(`Akun ditemukan:`).waitFor({ state: 'visible' })
    assert.equal(await page.getByLabel('Nama pelanggan').inputValue(), existingCustomer.fullName)
    if (recordEvidence) {
      await page.setViewportSize({ width: 360, height: 800 })
      await saveScreenshot(page, 'stop11-fix1-walk-in-found-360.png')
      await page.setViewportSize({ width: 1440, height: 900 })
    }

    // Changing to an unknown number clears the found state and allows typing a new name.
    await page.getByLabel('Nomor WhatsApp').fill('081234569201')
    await page.getByText('Akun ditemukan:').waitFor({ state: 'hidden' })
    await page.getByLabel('Nama pelanggan').fill('Tamu Browser')
    await page.getByRole('button', { name: 'Tambah Helm' }).click()
    await page.getByLabel(/Catatan/).fill('Sol agak lepas')

    // STAFF-15: reload preserves text/number fields in localStorage.
    await page.reload()
    await page.waitForSelector('h1:has-text("Transaksi baru")')
    assert.equal(await page.getByLabel('Nama pelanggan').inputValue(), 'Tamu Browser')
    assert.equal(await page.getByLabel('Jumlah Helm').innerText(), '1')
    assert.equal(await page.getByLabel(/Catatan/).inputValue(), 'Sol agak lepas')

    await page.locator('#intake-photos').setInputFiles(photoPath)
    await page.getByRole('button', { name: 'Simpan & lanjut periksa' }).click()
    await page.waitForURL(/\/staf\/proses\/\d+\/periksa$/)

    const walkInCustomer = await User.findByOrFail('phone', '6281234569201')
    const created = await Order.query()
      .where('source', OrderSource.WALK_IN)
      .where('user_id', walkInCustomer.id)
      .firstOrFail()
    createdOrderIds.push(created.id)
    assert.equal(created.status, OrderStatus.IN_INSPECTION)

    const draftAfterSubmit = await page.evaluate(() =>
      (
        globalThis as unknown as { localStorage: { getItem: (key: string) => string | null } }
      ).localStorage.getItem('umima_walk_in_draft_v1')
    )
    assert.isNull(draftAfterSubmit)

    // Inspection -> pick main services (empty by default, D157 fix1) -> save bill
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: /Mild ·/ }).click()
    await page.getByRole('button', { name: /Helmet Spa Reguler/ }).click()
    await page.getByRole('button', { name: 'Simpan & kirim tagihan' }).click()
    await page.waitForURL(new RegExp(`/staf/transaksi/${created.id}/bayar$`))
    await page
      .getByRole('button', { name: 'Terima pembayaran tunai' })
      .waitFor({ state: 'visible' })
    assert.deepEqual(await axeViolations(page), [])

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `walk-in-pay-cash-${vp.name}.png`)
    }

    // Pay by cash -> paid state
    await page.getByLabel('Uang diterima').fill('100000')
    await page.getByRole('button', { name: 'Terima pembayaran tunai' }).click()
    await page.getByText('Pembayaran Lunas').waitFor({ state: 'visible' })
    assert.deepEqual(await axeViolations(page), [])

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await saveScreenshot(page, `walk-in-pay-paid-${vp.name}.png`)
    }

    await created.refresh()
    assert.equal(created.status, OrderStatus.IN_CLEANING)
  })

  test('staff shows QRIS on walk-in bayar page and passes axe (STAFF-14, PAY-1)', async ({
    assert,
    visit,
  }) => {
    const originalFetch = globalThis.fetch
    const prevKey = env.get('BELIBAYAR_API_KEY')
    const prevSecret = env.get('BELIBAYAR_SECRET')
    env.set('BELIBAYAR_API_KEY', 'byr_test_browser_key')
    env.set('BELIBAYAR_SECRET', 'browser_test_secret')

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('api.belibayar.id') && url.includes('/payment/charge')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { reference: string }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              reference: body.reference,
              transaction_id: 'trx-browser-qris-1',
              qr_content: '000201010212BROWSERQRIS',
              qr_url: 'https://cdn.belibayar.id/qr/browser.png',
              status: 'pending',
              expired_at: Math.floor(DateTime.now().plus({ minutes: 15 }).toSeconds()),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return originalFetch(input, init)
    }) as typeof fetch

    try {
      const staff = await User.findByOrFail('phone', '6281312345678')
      const walkInUser = await User.create({
        fullName: 'Tamu QRIS Browser',
        phone: '6281234569202',
        password: 'walkin-unshared-password',
        role: Role.CUSTOMER,
        isActive: false,
      })
      createdUserIds.push(walkInUser.id)
      const walkInOrder = await Order.create({
        userId: walkInUser.id,
        status: OrderStatus.AWAITING_PAYMENT,
        source: OrderSource.WALK_IN,
        returnMethod: ReturnMethod.STORE,
        requestKey: 'browser-walkin-qris-1',
      })
      createdOrderIds.push(walkInOrder.id)
      const item = await OrderItem.create({
        orderId: walkInOrder.id,
        phase: OrderItemPhase.INSPECTED,
        itemKind: ItemKind.SHOE,
        brand: 'Adidas',
        type: 'Samba',
        name: 'Adidas Samba',
        size: '42',
      })
      const service = await Service.query().where('is_active', true).firstOrFail()
      const bill = await Bill.create({
        orderId: walkInOrder.id,
        total: service.price,
        createdById: staff.id,
        replacedAt: null,
      })
      await BillLine.create({
        billId: bill.id,
        orderItemId: item.id,
        serviceId: service.id,
        serviceName: service.name,
        serviceType: service.type,
        listedPrice: service.price,
        chargedPrice: service.price,
      })

      const page = await visit('/staf/masuk')
      await page.getByLabel('Nomor WhatsApp').fill(staff.phone)
      await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
      await page.getByRole('button', { name: 'Masuk' }).click()
      await page.waitForURL('**/staf')

      await page.goto(`/staf/transaksi/${walkInOrder.id}/bayar`)
      await page.getByRole('button', { name: 'QRIS' }).click()
      await page.getByRole('button', { name: 'Tampilkan QRIS' }).click()
      await page.getByText('Pindai QRIS').waitFor({ state: 'visible' })
      assert.deepEqual(await axeViolations(page), [])

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await saveScreenshot(page, `walk-in-pay-qris-${vp.name}.png`)
      }
    } finally {
      globalThis.fetch = originalFetch
      env.set('BELIBAYAR_API_KEY', prevKey ?? '')
      env.set('BELIBAYAR_SECRET', prevSecret ?? '')
    }
  })
})
