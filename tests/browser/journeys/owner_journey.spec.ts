import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { normalizePhone } from '#helpers/phone'
import Payment from '#models/payment'
import User from '#models/user'
import {
  axeViolations,
  billOrder,
  moveOrder,
  placeOrderFor,
  seedShopWithoutOrders,
  signInAsStaff,
} from './journey_helpers.js'

test.group(
  'Journey: owner, a cancelled paid order to the reports (OWN-3, OWN-5, OWN-11, OWN-12)',
  (group) => {
    group.each.setup(async () => {
      await limiter.clear(['memory'])
      await (
        await testUtils.db().truncate()
      )()
      await seedShopWithoutOrders()
      return testUtils.db().truncate()
    })

    test('cancel with refund due, reconcile the refund, read the report and export it', async ({
      visit,
      assert,
    }) => {
      // A paid order still in the workshop: the customer and staff journeys bring it here.
      const staff = await User.findByOrFail('phone', normalizePhone('081312345678'))
      const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
      const order = await placeOrderFor(customer, 'owner-journey')
      const bill = await billOrder(order, staff)
      const payment = await Payment.create({
        orderId: order.id,
        billId: bill.id,
        method: PaymentMethod.QRIS,
        channel: 'QRIS',
        status: PaymentStatus.PAID,
        amount: bill.total,
        settledAmount: bill.total,
        reference: 'BYR-OWNER-JOURNEY',
      })
      await moveOrder(order, OrderStatus.IN_CLEANING, customer)

      const page = await visit('/staf/masuk')
      await signInAsStaff(page, '081298765432')
      await page.waitForURL('**/admin')
      assert.deepEqual(await axeViolations(page), [], 'owner summary')

      // 1. Cancel a paid order: the money is owed back (OWN-3, PAY-7).
      await page.goto(`/admin/pesanan/${order.id}`)
      await page.getByRole('button', { name: 'Batalkan Pesanan' }).click()
      await page.locator('#owner-cancel-reason').fill('Sepatu tidak bisa dicuci, uang dikembalikan')
      assert.deepEqual(await axeViolations(page), [], 'cancel dialog')
      await page
        .locator('[data-slot="dialog-content"]')
        .getByRole('button', { name: 'Batalkan pesanan' })
        .click()
      await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })
      await payment.refresh()
      assert.equal(payment.status, PaymentStatus.REFUND_DUE)

      // 2. Reconciliation: the refund is marked done (OWN-5).
      await page.goto('/admin/rekonsiliasi')
      await page.getByText('Perlu refund').first().waitFor()
      assert.deepEqual(await axeViolations(page), [], 'reconciliation')
      await page.getByRole('button', { name: 'Tandai sudah refund' }).first().click()
      await page.locator('#reconcile-note').fill('Sudah ditransfer kembali ke pelanggan')
      await page.getByRole('button', { name: 'Simpan' }).click()
      await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })
      await page.getByText('Sudah dikembalikan').first().waitFor()
      await payment.refresh()
      assert.equal(payment.status, PaymentStatus.REFUNDED)

      // 3. The report and its Excel export, a download rather than a page (OWN-11, OWN-12).
      await page.goto('/admin/laporan')
      assert.deepEqual(await axeViolations(page), [], 'reports')
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('link', { name: 'Ekspor Excel' }).click(),
      ])
      assert.match(download.suggestedFilename(), /\.xlsx$/)
      assert.isNull(await download.failure())
    })
  }
)
