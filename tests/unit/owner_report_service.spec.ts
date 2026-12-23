import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { ActivityCategory } from '#enums/activity_category_enum'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import { ServiceType } from '#enums/service_type_enum'
import { ZONE } from '#helpers/opening_hours'
import ActivityLog from '#models/activity_log'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import Payment from '#models/payment'
import Service from '#models/service'
import Setting from '#models/setting'
import User from '#models/user'
import OwnerReportService from '#services/owner_report_service'
import PaymentService from '#services/payment_service'

let seq = 0

function nextPhone(prefix: string): string {
  seq += 1
  return `${prefix}${String(seq).padStart(4, '0')}`
}

async function createCustomer(options: { isActive?: boolean } = {}) {
  return User.create({
    fullName: `Pelanggan ${seq + 1}`,
    phone: nextPhone('628120010'),
    password: 'password123',
    role: Role.CUSTOMER,
    isActive: options.isActive ?? true,
  })
}

async function createOrderWithPaidPayment(options: {
  customer: User
  staff: User
  service: Service
  paidAt: DateTime
  orderCreatedAt?: DateTime
  amount: number
  isReplacedBill?: boolean
}) {
  const order = await Order.create({
    userId: options.customer.id,
    source: OrderSource.ONLINE,
    status: OrderStatus.IN_CLEANING,
    pickupDate: options.paidAt,
    pickupStartsAt: '09:00',
    pickupEndsAt: '12:00',
    returnMethod: ReturnMethod.DELIVERY,
    requestKey: `req-${nextPhone('k')}`,
    createdAt: options.orderCreatedAt ?? options.paidAt,
  })

  const item = await OrderItem.create({
    orderId: order.id,
    phase: OrderItemPhase.INSPECTED,
    itemKind: ItemKind.SHOE,
    type: 'Sneakers',
    size: '42',
  })

  if (options.isReplacedBill) {
    const oldBill = await Bill.create({
      orderId: order.id,
      createdById: options.staff.id,
      total: 999_000,
      replacedAt: options.paidAt,
    })
    await BillLine.create({
      billId: oldBill.id,
      orderItemId: item.id,
      serviceId: options.service.id,
      serviceName: 'Layanan Lama Diganti',
      serviceType: ServiceType.MAIN,
      listedPrice: 999_000,
      chargedPrice: 999_000,
    })
  }

  const activeBill = await Bill.create({
    orderId: order.id,
    createdById: options.staff.id,
    total: options.amount,
    replacedAt: null,
  })

  await BillLine.create({
    billId: activeBill.id,
    orderItemId: item.id,
    serviceId: options.service.id,
    serviceName: options.service.name,
    serviceType: ServiceType.MAIN,
    listedPrice: options.service.price,
    chargedPrice: options.amount,
  })

  await Payment.create({
    orderId: order.id,
    billId: activeBill.id,
    method: PaymentMethod.CASH,
    status: PaymentStatus.PAID,
    amount: options.amount,
    paidAt: options.paidAt,
    recordedById: options.staff.id,
  })

  return order
}

test.group('OwnerReportService (OWN-1, OWN-2)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('listActivityLogs excludes customer actions, filters by category, and paginates (OWN-1)', async ({
    assert,
  }) => {
    const owner = await User.create({
      fullName: 'Pemilik Uji',
      phone: nextPhone('628110010'),
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const staff = await User.create({
      fullName: 'Staf Uji',
      phone: nextPhone('628130010'),
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const customer = await createCustomer()

    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.WALK_IN,
      status: OrderStatus.IN_INSPECTION,
      returnMethod: ReturnMethod.STORE,
      requestKey: `req-${nextPhone('k')}`,
    })

    await ActivityLog.createMany([
      {
        userId: customer.id,
        orderId: order.id,
        category: ActivityCategory.ORDER,
        action: 'customer.should_not_appear',
        description: 'Aksi pelanggan tidak boleh tampil',
        isSensitive: false,
      },
      {
        userId: staff.id,
        orderId: order.id,
        category: ActivityCategory.ORDER,
        action: 'orders.status',
        description: `${order.number()}: Sedang Diperiksa`,
        isSensitive: false,
      },
      {
        userId: owner.id,
        orderId: null,
        category: ActivityCategory.SERVICE,
        action: 'service.delete',
        description: 'Menghapus layanan "Uji"',
        isSensitive: true,
      },
    ])

    const service = await app.container.make(OwnerReportService)

    const all = await service.listActivityLogs({ page: 1, perPage: 1 })
    assert.equal(all.meta.total, 2)
    assert.equal(all.meta.lastPage, 2)
    assert.equal(all.items.length, 1)
    assert.notInclude(
      all.items.map((item) => item.action),
      'customer.should_not_appear'
    )

    const filtered = await service.listActivityLogs({
      category: ActivityCategory.ORDER,
      page: 1,
      perPage: 25,
    })
    assert.equal(filtered.meta.total, 1)
    assert.equal(filtered.items[0].orderId, order.id)
    assert.equal(filtered.items[0].orderNumber, order.number())
    assert.equal(filtered.items[0].categoryLabel, 'Pesanan')

    const sensitiveOnly = await service.listActivityLogs({
      category: ActivityCategory.SERVICE,
      page: 1,
      perPage: 25,
    })
    assert.equal(sensitiveOnly.meta.total, 1)
    assert.isTrue(sensitiveOnly.items[0].isSensitive)
  })

  test('getSummary computes Asia/Jakarta today numbers, active-bill services report, and inactive customers including walk-ins (OWN-2)', async ({
    assert,
  }) => {
    const staff = await User.create({
      fullName: 'Staf Ringkasan',
      phone: nextPhone('628130020'),
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const customerActive = await createCustomer()
    const customerInactiveRegistered = await createCustomer()
    const customerInactiveWalkIn = await createCustomer({ isActive: false })

    const mild = await Service.create({
      name: 'Mild Uji',
      type: ServiceType.MAIN,
      itemKinds: [ItemKind.SHOE],
      price: 60_000,
      isStartingFrom: false,
      estimatedDays: 3,
      description: 'Mild',
      isActive: true,
      displayOrder: 1,
    })
    const medium = await Service.create({
      name: 'Medium Uji',
      type: ServiceType.MAIN,
      itemKinds: [ItemKind.SHOE],
      price: 65_000,
      isStartingFrom: false,
      estimatedDays: 3,
      description: 'Medium',
      isActive: true,
      displayOrder: 2,
    })

    // Fixed reference time: 2026-12-10 14:00 Asia/Jakarta
    const now = DateTime.fromObject(
      { year: 2026, month: 12, day: 10, hour: 14, minute: 0 },
      { zone: ZONE }
    )
    // Early morning in Jakarta (00:30 WIB = 17:30 UTC previous day) -> still today in Jakarta!
    const earlyToday = now.startOf('day').plus({ minutes: 30 })
    // Late yesterday in Jakarta (23:30 WIB previous day) -> NOT today in Jakarta!
    const lateYesterday = now.startOf('day').minus({ minutes: 30 })
    // 75 days ago -> inactive under default 60-day threshold
    const seventyFiveDaysAgo = now.minus({ days: 75 })

    await createOrderWithPaidPayment({
      customer: customerActive,
      staff,
      service: mild,
      paidAt: earlyToday,
      amount: 60_000,
      isReplacedBill: true,
    })
    await createOrderWithPaidPayment({
      customer: customerActive,
      staff,
      service: medium,
      paidAt: lateYesterday,
      amount: 65_000,
    })
    // Registered customer whose only paid order was 75 days ago -> inactive
    await createOrderWithPaidPayment({
      customer: customerInactiveRegistered,
      staff,
      service: mild,
      paidAt: seventyFiveDaysAgo,
      amount: 60_000,
    })
    // Passwordless walk-in customer (D124) whose only paid order was 75 days ago -> also inactive
    await createOrderWithPaidPayment({
      customer: customerInactiveWalkIn,
      staff,
      service: mild,
      paidAt: seventyFiveDaysAgo,
      amount: 60_000,
    })

    // Cancelled order created today should NOT count in ordersCreated
    await Order.create({
      userId: customerActive.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.CANCELLED,
      pickupDate: now,
      pickupStartsAt: '09:00',
      pickupEndsAt: '12:00',
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: `req-${nextPhone('k')}`,
      createdAt: earlyToday,
    })

    const service = await app.container.make(OwnerReportService)
    const summary = await service.getSummary(now)

    assert.equal(summary.today.revenue, 60_000)
    assert.equal(summary.today.paidTransactions, 1)
    assert.equal(summary.today.ordersCreated, 1)
    assert.equal(summary.today.averagePerTransaction, 60_000)

    // Services report covers the current calendar month in Asia/Jakarta
    assert.equal(summary.servicesReport.length, 2)
    assert.equal(summary.servicesReport[0].serviceName, 'Medium Uji')
    assert.equal(summary.servicesReport[0].totalRevenue, 65_000)
    assert.equal(summary.servicesReport[1].serviceName, 'Mild Uji')
    assert.equal(summary.servicesReport[1].totalRevenue, 60_000)

    // Both registered and passwordless walk-in inactive customers are counted
    assert.equal(summary.inactiveCustomers.thresholdDays, 60)
    assert.equal(summary.inactiveCustomers.count, 2)

    // Custom threshold in settings (90 days) drops those 75-day-old customers out of inactive count
    await Setting.updateOrCreate({ key: 'inactive_customer_days' }, { value: { days: 90 } })
    const summary90 = await service.getSummary(now)
    assert.equal(summary90.inactiveCustomers.thresholdDays, 90)
    assert.equal(summary90.inactiveCustomers.count, 0)
  })

  test('dashboard reconciliation counts match listReconciliationPayments flags (OWN-2, OWN-5)', async ({
    assert,
  }) => {
    await testUtils.db().seed()
    const now = DateTime.now().setZone(ZONE)
    const reportService = await app.container.make(OwnerReportService)
    const paymentService = await app.container.make(PaymentService)

    const summary = await reportService.getSummary(now)
    const reconciliationPage = await paymentService.listReconciliationPayments({
      page: 1,
      perPage: 100,
      now,
    })
    const flagged = reconciliationPage.items.filter((item) => item.flags.length > 0)

    assert.equal(summary.reconciliation.total, flagged.length)
    assert.equal(
      summary.reconciliation.refundDue,
      flagged.filter((item) => item.flags.includes('refund_due')).length
    )
    assert.equal(
      summary.reconciliation.amountMismatch,
      flagged.filter((item) => item.flags.includes('amount_mismatch')).length
    )
    assert.equal(
      summary.reconciliation.cancelFailed,
      flagged.filter((item) => item.flags.includes('cancel_failed')).length
    )
    assert.equal(
      summary.reconciliation.paidOrderWaiting,
      flagged.filter((item) => item.flags.includes('paid_order_waiting')).length
    )
    assert.equal(
      summary.reconciliation.pendingExpired,
      flagged.filter((item) => item.flags.includes('pending_expired')).length
    )
  })
})
