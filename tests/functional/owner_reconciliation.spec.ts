import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Bill from '#models/bill'
import Order from '#models/order'
import Payment from '#models/payment'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import User from '#models/user'
import OwnerReportService from '#services/owner_report_service'

let seq = 0

function nextPhone(prefix: string): string {
  seq += 1
  return `${prefix}${String(seq).padStart(4, '0')}`
}

test.group('Owner payment correction & reconciliation routes (OWN-4, OWN-5)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('guest, customer, and staff are refused on /admin/rekonsiliasi* and payment correction', async ({
    client,
  }) => {
    const customer = await User.create({
      fullName: 'Pelanggan',
      phone: nextPhone('628123000'),
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const staff = await User.create({
      fullName: 'Staf',
      phone: nextPhone('628133000'),
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PAYMENT,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('k')}`,
    })
    const bill = await Bill.create({ orderId: order.id, createdById: staff.id, total: 60_000 })
    const payment = await Payment.create({
      orderId: order.id,
      billId: bill.id,
      method: PaymentMethod.QRIS,
      status: PaymentStatus.REFUND_DUE,
      amount: 60_000,
    })

    const guestList = await client.get('/admin/rekonsiliasi').redirects(0)
    guestList.assertStatus(302)
    guestList.assertHeader('location', '/staf/masuk')

    const customerList = await client.get('/admin/rekonsiliasi').loginAs(customer)
    customerList.assertStatus(403)
    const staffList = await client.get('/admin/rekonsiliasi').loginAs(staff)
    staffList.assertStatus(403)

    const staffCorrect = await client
      .post(`/admin/pesanan/${order.id}/pembayaran/${payment.id}/koreksi`)
      .withCsrfToken()
      .loginAs(staff)
      .json({ reason: 'Tidak boleh' })
    staffCorrect.assertStatus(403)

    const staffRefund = await client
      .post(`/admin/rekonsiliasi/${payment.id}/refund`)
      .withCsrfToken()
      .loginAs(staff)
      .json({ note: 'Tidak boleh' })
    staffRefund.assertStatus(403)
  })

  test('owner views reconciliation, resolves refund_due, and corrects order payment (OWN-4, OWN-5)', async ({
    client,
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Pemilik',
      phone: nextPhone('628113000'),
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const customer = await User.create({
      fullName: 'Pelanggan',
      phone: nextPhone('628123001'),
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PAYMENT,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('k')}`,
    })
    const bill = await Bill.create({ orderId: order.id, createdById: owner.id, total: 60_000 })
    const failedPayment = await Payment.create({
      orderId: order.id,
      billId: bill.id,
      method: PaymentMethod.CASH,
      status: PaymentStatus.FAILED,
      amount: 60_000,
    })
    const refundPayment = await Payment.create({
      orderId: order.id,
      billId: bill.id,
      method: PaymentMethod.QRIS,
      status: PaymentStatus.REFUND_DUE,
      amount: 60_000,
      reference: 'BYR-FUNC-REFUND',
    })

    const reconRes = await client.get('/admin/rekonsiliasi').loginAs(owner).withInertia()
    reconRes.assertStatus(200)
    reconRes.assertInertiaComponent('admin/reconciliation')

    const refundRes = await client
      .post(`/admin/rekonsiliasi/${refundPayment.id}/refund`)
      .withCsrfToken()
      .loginAs(owner)
      .json({ note: 'Refund manual selesai' })
      .redirects(0)
    refundRes.assertStatus(302)
    const refunded = await Payment.findOrFail(refundPayment.id)
    assert.equal(refunded.status, PaymentStatus.REFUNDED)

    const correctRes = await client
      .post(`/admin/pesanan/${order.id}/pembayaran/${failedPayment.id}/koreksi`)
      .withCsrfToken()
      .loginAs(owner)
      .json({
        method: PaymentMethod.CASH,
        channel: 'Tunai',
        amount: 60_000,
        markAsPaid: true,
        reason: 'Uang tunai diterima',
      })
      .redirects(0)
    correctRes.assertStatus(302)
    const paid = await Payment.findOrFail(failedPayment.id)
    assert.equal(paid.status, PaymentStatus.PAID)
    const updatedOrder = await Order.findOrFail(order.id)
    assert.equal(updatedOrder.status, OrderStatus.IN_CLEANING)
  })

  test('filter=cek shows flagged payment from page 2 of semua and matches dashboard summary (OWN-2, OWN-5)', async ({
    client,
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Pemilik Filter',
      phone: nextPhone('628114000'),
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const customer = await User.create({
      fullName: 'Pelanggan Filter',
      phone: nextPhone('628124000'),
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.CANCELLED,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('kf')}`,
    })
    const bill = await Bill.create({ orderId: order.id, createdById: owner.id, total: 60_000 })

    // Create 1 older flagged payment (lands on page 2 of `semua`) plus 26 newer clean PAID payments.
    const flagged = await Payment.create({
      orderId: order.id,
      billId: bill.id,
      method: PaymentMethod.QRIS,
      status: PaymentStatus.REFUND_DUE,
      amount: 60_000,
    })
    flagged.createdAt = DateTime.now().minus({ days: 5 })
    await flagged.save()

    for (let i = 0; i < 26; i++) {
      const cleanOrder = await Order.create({
        userId: customer.id,
        source: OrderSource.ONLINE,
        status: OrderStatus.IN_CLEANING,
        returnMethod: ReturnMethod.DELIVERY,
        requestKey: `req-clean-${i}-${nextPhone('kc')}`,
      })
      const cleanBill = await Bill.create({
        orderId: cleanOrder.id,
        createdById: owner.id,
        total: 60_000,
      })
      await Payment.create({
        orderId: cleanOrder.id,
        billId: cleanBill.id,
        method: PaymentMethod.QRIS,
        status: PaymentStatus.PAID,
        amount: 60_000,
      })
    }

    const reportService = await app.container.make(OwnerReportService)
    const summary = await reportService.getSummary()

    const semuaP1 = await client
      .get('/admin/rekonsiliasi?filter=semua&page=1')
      .loginAs(owner)
      .withInertia()
    semuaP1.assertStatus(200)
    const semuaProps = (semuaP1.inertiaProps as any).reconciliation
    assert.equal(semuaProps.filter, 'semua')
    assert.equal(semuaProps.flaggedCount, summary.reconciliation.total)
    assert.lengthOf(semuaProps.items, 25)
    assert.isFalse(semuaProps.items.some((item: any) => item.id === flagged.id))

    const cekRes = await client.get('/admin/rekonsiliasi').loginAs(owner).withInertia()
    cekRes.assertStatus(200)
    const cekProps = (cekRes.inertiaProps as any).reconciliation
    assert.equal(cekProps.filter, 'cek')
    assert.equal(cekProps.flaggedCount, summary.reconciliation.total)
    assert.isTrue(cekProps.items.some((item: any) => item.id === flagged.id))
  })
})
