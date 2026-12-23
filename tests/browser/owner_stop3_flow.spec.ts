import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Bill from '#models/bill'
import Order from '#models/order'
import Payment from '#models/payment'
import User from '#models/user'
import { saveScreenshot } from '../helpers/screenshots.js'

const VIEWPORTS = [
  { name: '360', width: 360, height: 780 },
  { name: '1440', width: 1440, height: 900 },
] as const

test.group('Owner Stop 3 Browser Flow (OWN-4, OWN-5)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('owner views reconciliation flags on /admin/rekonsiliasi, marks refund_due refunded, and corrects a payment on /admin/pesanan/:id', async ({
    visit,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    owner.password = 'password123'
    owner.isActive = true
    await owner.save()

    const customer = await User.create({
      fullName: 'Rina Rekonsiliasi',
      phone: '6289922001122',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })

    const fixtures: Array<{
      key: string
      orderStatus: OrderStatus
      paymentStatus: PaymentStatus
      settledAmount?: number
      expiresAt?: DateTime
    }> = [
      {
        key: 'b-recon-refund',
        orderStatus: OrderStatus.CANCELLED,
        paymentStatus: PaymentStatus.REFUND_DUE,
      },
      {
        key: 'b-recon-mismatch',
        orderStatus: OrderStatus.AWAITING_PAYMENT,
        paymentStatus: PaymentStatus.AMOUNT_MISMATCH,
        settledAmount: 55_000,
      },
      {
        key: 'b-recon-cancel-failed',
        orderStatus: OrderStatus.CANCELLED,
        paymentStatus: PaymentStatus.CANCEL_FAILED,
      },
      {
        key: 'b-recon-paid-waiting',
        orderStatus: OrderStatus.AWAITING_PAYMENT,
        paymentStatus: PaymentStatus.PAID,
        settledAmount: 60_000,
      },
      {
        key: 'b-recon-expired',
        orderStatus: OrderStatus.AWAITING_PAYMENT,
        paymentStatus: PaymentStatus.PENDING,
        expiresAt: DateTime.now().minus({ hours: 1 }),
      },
    ]

    let mismatchOrderId = 0
    for (const fixture of fixtures) {
      const order = await Order.create({
        userId: customer.id,
        source: OrderSource.ONLINE,
        status: fixture.orderStatus,
        returnMethod: ReturnMethod.DELIVERY,
        requestKey: fixture.key,
      })
      const bill = await Bill.create({
        orderId: order.id,
        createdById: owner.id,
        total: 60_000,
      })
      await Payment.create({
        orderId: order.id,
        billId: bill.id,
        method: PaymentMethod.QRIS,
        channel: 'QRIS',
        status: fixture.paymentStatus,
        amount: 60_000,
        settledAmount: fixture.settledAmount ?? null,
        reference: `BYR-${fixture.key.toUpperCase()}`,
        expiresAt: fixture.expiresAt ?? null,
      })
      if (fixture.paymentStatus === PaymentStatus.AMOUNT_MISMATCH) {
        mismatchOrderId = order.id
      }
    }

    const page = await visit('/staf/masuk')
    await page.locator('input[name="phone"]').fill(owner.phone)
    await page.locator('input[name="password"]').fill('password123')
    await page.locator('button[type="submit"]').click()
    await page.waitForURL('**/admin')

    await page.goto('/admin/rekonsiliasi')
    await page.waitForLoadState('networkidle')

    await page.assertExists('h1:has-text("Rekonsiliasi")')
    await page.assertExists('text=Refund perlu')
    await page.assertExists('text=Nominal beda')
    await page.assertExists('text=Gagal batal')
    await page.assertExists('text=Lunas menunggu')
    await page.assertExists('text=Kedaluwarsa')

    const reconAxe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(reconAxe.violations, [])

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await saveScreenshot(page, `owner_reconciliation_${viewport.name}.png`)
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('button', { name: 'Catat refund' }).first().click()
    await page.locator('#reconciliation-note').fill('Sudah ditransfer kembali ke pelanggan')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })
    await page.waitForLoadState('networkidle')
    await page.assertExists('text=Perlu dicek (4)')

    // Also test OWN-4 payment correction UI on /admin/pesanan/:id
    await page.goto(`/admin/pesanan/${mismatchOrderId}`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Koreksi' }).first().click()
    await page.locator('#correct-payment-channel').fill('Transfer BCA')
    await page.locator('#correct-payment-reason').fill('Koreksi kanal pembayaran')
    await page.getByRole('button', { name: 'Simpan Koreksi' }).click()
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })
    await page.waitForLoadState('networkidle')
    await page.assertExists('text=Transfer BCA')
  })
})
