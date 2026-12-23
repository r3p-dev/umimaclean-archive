import { AxeBuilder } from '@axe-core/playwright'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import { ServiceType } from '#enums/service_type_enum'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import Payment from '#models/payment'
import Service from '#models/service'
import User from '#models/user'
import PaymentService from '#services/payment_service'
import env from '#start/env'
import { saveScreenshot } from '../helpers/screenshots.js'

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '1440', width: 1440, height: 900 },
] as const

let seq = 0

async function seedBrowserOrder(status: OrderStatus) {
  seq += 1
  const customer = await User.create({
    fullName: 'Pelanggan Browser',
    phone: `628120004${String(seq).padStart(4, '0')}`,
    password: 'password123',
    role: Role.CUSTOMER,
    isActive: true,
  })
  const staff = await User.create({
    fullName: 'Staf Browser',
    phone: `628130004${String(seq).padStart(4, '0')}`,
    password: 'password123',
    role: Role.STAFF,
    isActive: true,
  })
  const service = await Service.create({
    name: `Deep Clean ${seq}`,
    description: 'Layanan uji pembayaran browser',
    type: ServiceType.MAIN,
    itemKinds: [ItemKind.SHOE],
    price: 75_000,
    isStartingFrom: false,
    estimatedDays: 3,
    isActive: true,
    displayOrder: 1,
  })
  const order = await Order.create({
    userId: customer.id,
    source: OrderSource.ONLINE,
    status,
    returnMethod: ReturnMethod.DELIVERY,
    pickupDate: DateTime.fromISO('2030-01-08'),
    pickupStartsAt: '09:00',
    pickupEndsAt: '12:00',
    requestKey: `pay-browser-${seq}`,
  })
  const item = await OrderItem.create({
    orderId: order.id,
    phase: OrderItemPhase.INSPECTED,
    itemKind: ItemKind.SHOE,
    name: 'New Balance 550',
    type: 'Sneakers',
    size: '42',
  })
  const bill = await Bill.create({
    orderId: order.id,
    total: 75_000,
    createdById: staff.id,
  })
  await BillLine.create({
    billId: bill.id,
    orderItemId: item.id,
    serviceId: service.id,
    serviceName: service.name,
    serviceType: ServiceType.MAIN,
    listedPrice: 75_000,
    chargedPrice: 75_000,
  })

  return { customer, staff, order, bill }
}

test.group('Payments browser flows (CUST-10, CUST-11, STAFF-14)', (group) => {
  const originalFetch = globalThis.fetch
  const createdOrderIds: number[] = []
  const createdUserIds: number[] = []
  const createdServiceIds: number[] = []

  group.each.teardown(async () => {
    globalThis.fetch = originalFetch
    env.set('BELIBAYAR_API_KEY', '')
    env.set('BELIBAYAR_SECRET', '')
    env.set('BELIBAYAR_SANDBOX', true)
    if (createdOrderIds.length > 0) {
      await Order.query().whereIn('id', createdOrderIds).delete()
      createdOrderIds.length = 0
    }
    if (createdUserIds.length > 0) {
      await User.query().whereIn('id', createdUserIds).delete()
      createdUserIds.length = 0
    }
    if (createdServiceIds.length > 0) {
      await Service.query().whereIn('id', createdServiceIds).delete()
      createdServiceIds.length = 0
    }
  })

  test('customer pays via QRIS and views receipt on completed order', async ({
    visit,
    browserContext,
    assert,
  }) => {
    env.set('BELIBAYAR_API_KEY', 'byr_test_browser')
    env.set('BELIBAYAR_SECRET', 'browser_secret')
    const { customer, staff, order } = await seedBrowserOrder(OrderStatus.AWAITING_PAYMENT)
    createdOrderIds.push(order.id)
    createdUserIds.push(customer.id, staff.id)

    globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? '{}'))
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            reference: parsed.reference,
            transaction_id: 'QR-BRW-1',
            qr_content: '0002010102120216UMIMACLEANQRIS53033605405750005802ID6304ABCD',
            qr_url: 'https://link.belibayar.id/v1/qris/QR-BRW-1.png',
            status: 'pending',
            expired_at: Math.floor(DateTime.now().plus({ minutes: 15 }).toSeconds()),
          },
        }),
        { status: 200 }
      )
    }) as typeof fetch

    await browserContext.loginAs(customer)
    const page = await visit(`/pesanan/${order.id}/bayar`)
    await page.getByRole('button', { name: 'Bayar' }).click()
    await page.getByAltText(`Kode QRIS untuk pesanan ${order.number()}`).waitFor()

    const recordEvidence = Boolean(env.get('EVIDENCE_MILESTONE'))
    if (recordEvidence) {
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize(viewport)
        const scrollWidth = (await page.evaluate('document.documentElement.scrollWidth')) as number
        assert.isAtMost(scrollWidth, viewport.width)
        const axe = await new AxeBuilder({ page }).analyze()
        assert.deepEqual(axe.violations, [])
        await saveScreenshot(page, `bayar-qris-${viewport.name}.png`)
      }
      await page.setViewportSize({ width: 1280, height: 720 })
    }

    // Completed order receipt
    const completed = await seedBrowserOrder(OrderStatus.COMPLETED)
    createdOrderIds.push(completed.order.id)
    createdUserIds.push(completed.customer.id, completed.staff.id)
    await Payment.create({
      orderId: completed.order.id,
      billId: completed.bill.id,
      method: PaymentMethod.CASH,
      channel: 'Tunai',
      status: PaymentStatus.PAID,
      amount: completed.bill.total,
      settledAmount: completed.bill.total,
      cashReceived: 100_000,
      changeAmount: 25_000,
      paidAt: DateTime.now(),
    })

    await browserContext.loginAs(completed.customer)
    const receiptPage = await visit(`/pesanan/${completed.order.id}/struk`)
    await receiptPage.getByRole('heading', { name: new RegExp(completed.order.number()) }).waitFor()

    if (recordEvidence) {
      for (const viewport of VIEWPORTS) {
        await receiptPage.setViewportSize(viewport)
        const scrollWidth = (await receiptPage.evaluate(
          'document.documentElement.scrollWidth'
        )) as number
        assert.isAtMost(scrollWidth, viewport.width)
        const axe = await new AxeBuilder({ page: receiptPage }).analyze()
        assert.deepEqual(axe.violations, [])
        await saveScreenshot(receiptPage, `struk-${viewport.name}.png`)
      }
      await receiptPage.setViewportSize({ width: 1280, height: 720 })
    }
  })

  test('QRIS answer without qr_content shows qr_url as a link, not an image (D140)', async ({
    visit,
    browserContext,
    assert,
  }) => {
    env.set('BELIBAYAR_API_KEY', 'byr_test_browser')
    env.set('BELIBAYAR_SECRET', 'browser_secret')
    const { customer, staff, order } = await seedBrowserOrder(OrderStatus.AWAITING_PAYMENT)
    createdOrderIds.push(order.id)
    createdUserIds.push(customer.id, staff.id)
    const qrUrl = 'https://link.belibayar.id/v1/qris/QR-BRW-2.png'

    globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? '{}'))
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            reference: parsed.reference,
            transaction_id: 'QR-BRW-2',
            qr_url: qrUrl,
            status: 'pending',
            expired_at: Math.floor(DateTime.now().plus({ minutes: 15 }).toSeconds()),
          },
        }),
        { status: 200 }
      )
    }) as typeof fetch

    await browserContext.loginAs(customer)
    const page = await visit(`/pesanan/${order.id}/bayar`)
    await page.getByRole('button', { name: 'Bayar' }).click()
    const link = page.getByRole('link', { name: 'Buka gambar kode QRIS' })
    await link.waitFor()
    assert.equal(await link.getAttribute('href'), qrUrl)
    // The image host stays out of img-src: no request may load it into the page.
    assert.equal(await page.locator(`img[src="${qrUrl}"]`).count(), 0)
  })

  test('staff records cash payment on /staf/proses Bayar tab', async ({
    visit,
    browserContext,
    assert,
  }) => {
    const { customer, staff, order } = await seedBrowserOrder(OrderStatus.AWAITING_PAYMENT)
    createdOrderIds.push(order.id)
    createdUserIds.push(customer.id, staff.id)
    await browserContext.loginAs(staff)

    const page = await visit('/staf/proses')
    await page.getByRole('button', { name: /^Bayar \(/ }).click()
    await page.getByRole('button', { name: 'Terima tunai' }).first().click()
    await page
      .getByRole('heading', { name: new RegExp(`Terima Tunai ${order.number()}`) })
      .waitFor()

    const recordEvidence = Boolean(env.get('EVIDENCE_MILESTONE'))
    if (recordEvidence) {
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize(viewport)
        const axe = await new AxeBuilder({ page }).analyze()
        assert.deepEqual(axe.violations, [])
        await saveScreenshot(page, `staf-terima-tunai-${viewport.name}.png`)
      }
      await page.setViewportSize({ width: 1280, height: 720 })
    }

    await page.getByRole('button', { name: 'Simpan Pembayaran' }).click()
    await page
      .getByRole('heading', { name: new RegExp(`Terima Tunai ${order.number()}`) })
      .waitFor({ state: 'detached' })
    await page.getByText(/Pembayaran tunai .* diterima/).waitFor()
    const refreshed = await Order.findOrFail(order.id)
    assert.equal(refreshed.status, OrderStatus.IN_CLEANING)
  })

  test('pay page turns Lunas live via Transmit when QRIS settles without manual reload (PAY-2, D122)', async ({
    visit,
    browserContext,
    assert,
  }) => {
    const { customer, order, bill } = await seedBrowserOrder(OrderStatus.AWAITING_PAYMENT)
    createdOrderIds.push(order.id)
    createdUserIds.push(customer.id)

    env.set('BELIBAYAR_API_KEY', 'byr_test_key')
    env.set('BELIBAYAR_SECRET', 'byr_test_secret')

    const payment = await Payment.create({
      orderId: order.id,
      billId: bill.id,
      method: PaymentMethod.QRIS,
      channel: 'QRIS',
      status: PaymentStatus.PENDING,
      amount: bill.total,
      reference: `BYR-LIVE-${order.id}`,
      qrContent: '00020101021226580016ID.CO.QRIS.WWW01189360000000000000000',
      expiresAt: DateTime.now().plus({ minutes: 10 }),
    })

    await browserContext.loginAs(customer)
    const page = await visit(`/pesanan/${order.id}/bayar`)
    await page.getByRole('img', { name: new RegExp(`QRIS.*${order.number()}`) }).waitFor()

    // Give EventSource + subscription a moment to establish.
    await page.waitForTimeout(400)

    // Stub Belibayar inquiry fetch so PaymentService.applyQrisStatus settles the pending QRIS.
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            reference: payment.reference,
            status: 'paid',
            amount: bill.total,
            transaction_id: 'TXN-LIVE-QRIS',
            paid_at: DateTime.now().toISO(),
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch

    const paymentService = await app.container.make(PaymentService)
    const inquiry = await paymentService.inquiryStatus(payment.reference!)
    await paymentService.applyQrisStatus(payment.reference!, inquiry)

    // Page must reload live via Transmit `orders/:id/payment` and show "Pembayaran Lunas".
    await page.getByRole('heading', { name: 'Pembayaran Lunas' }).waitFor({ timeout: 5000 })
    const refreshed = await Order.findOrFail(order.id)
    assert.equal(refreshed.status, OrderStatus.IN_CLEANING)
  })
})
