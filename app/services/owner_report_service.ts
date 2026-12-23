import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { ActivityCategory, ActivityCategoryLabel } from '#enums/activity_category_enum'
import { CostCategory, CostCategoryLabel } from '#enums/cost_category_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod, PaymentMethodLabel } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { Role, STAFF_ROLES } from '#enums/role_enum'
import { formatRupiah } from '#helpers/money'
import { ZONE } from '#helpers/opening_hours'
import { maskPhone } from '#helpers/phone'
import ActivityLog from '#models/activity_log'
import OperatingCost from '#models/operating_cost'
import { initialsFromName } from '#models/user'
import type User from '#models/user'
import PaymentService, { type ReconciliationSummary } from '#services/payment_service'
import SettingService from '#services/setting_service'

export type ActivityLogItem = {
  id: number
  actorName: string
  actorInitials: string
  actorRole: string | null
  category: string
  categoryLabel: string
  action: string
  description: string
  isSensitive: boolean
  orderId: number | null
  orderNumber: string | null
  createdAtIso: string
  createdAtLabel: string
  shortTimeLabel: string
}

export type ActivityLogPage = {
  items: ActivityLogItem[]
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

export type ServiceReportRow = {
  serviceName: string
  itemCount: number
  totalRevenue: number
}

export type OwnerSummary = {
  today: {
    revenue: number
    paidTransactions: number
    ordersCreated: number
    ordersOnline: number
    ordersWalkIn: number
    averagePerTransaction: number
  }
  reconciliation: ReconciliationSummary
  weeklyRevenue: DailyRevenueRow[]
  servicesReport: ServiceReportRow[]
  inactiveCustomers: {
    count: number
    thresholdDays: number
  }
  latestActivity: ActivityLogItem[]
}

export type CustomerSegment = 'new' | 'active' | 'inactive'

export type OwnerCustomerRow = {
  id: number
  fullName: string
  phoneMasked: string
  isRegistered: boolean
  area: string | null
  paidOrderCount: number
  totalSpent: number
  moneyHeld: number
  firstPaidAtIso: string | null
  firstPaidAtLabel: string | null
  lastPaidAtIso: string | null
  lastPaidAtLabel: string | null
  lastRemindedAtIso: string | null
  lastRemindedAtLabel: string | null
  segment: CustomerSegment | null
  segmentLabel: string
}

export type OwnerCustomerListPage = {
  items: OwnerCustomerRow[]
  thresholdDays: number
  segmentCounts: {
    all: number
    inactive: number
    active: number
    new: number
    none: number
  }
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

export type DailyRevenueRow = {
  date: string
  dateLabel: string
  revenue: number
  transactions: number
}

export type PaymentMixRow = {
  method: PaymentMethod
  label: string
  count: number
  amount: number
}

export type OperatingCostRow = {
  id: number
  category: CostCategory
  categoryLabel: string
  note: string
  amount: number
  costDate: string
  costDateLabel: string
}

export type OwnerReport = {
  period: {
    startDate: string
    endDate: string
  }
  totals: {
    revenue: number
    moneyReceived: number
    paidTransactions: number
    operatingCosts: number
    profit: number
  }
  dailyRevenue: DailyRevenueRow[]
  topServices: ServiceReportRow[]
  paymentMix: PaymentMixRow[]
  operatingCosts: OperatingCostRow[]
}

const VALID_CATEGORIES = new Set<string>(Object.values(ActivityCategory))

function formatOrderNumber(orderId: number | null): string | null {
  if (orderId === null) {
    return null
  }
  return `UMC-${String(orderId).padStart(5, '0')}`
}

function shortActivityTime(createdJakarta: DateTime, nowJakarta: DateTime): string {
  const todayStart = nowJakarta.startOf('day')
  const yesterdayStart = todayStart.minus({ days: 1 })
  if (createdJakarta >= todayStart) {
    return createdJakarta.toFormat('HH.mm')
  }
  if (createdJakarta >= yesterdayStart) {
    return 'Kemarin'
  }
  return createdJakarta.toFormat('d LLL')
}

@inject()
export default class OwnerReportService {
  constructor(
    private settingService: SettingService,
    private paymentService: PaymentService
  ) {}

  /**
   * Lists staff and owner activity logs (OWN-1), excluding customer actions.
   */
  async listActivityLogs(options: {
    category?: string | null
    page?: number
    perPage?: number
  }): Promise<ActivityLogPage> {
    const page = Math.max(1, options.page ?? 1)
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 25))
    const category =
      options.category && VALID_CATEGORIES.has(options.category) ? options.category : null

    const query = ActivityLog.query()
      .where((builder) => {
        builder.whereNull('user_id').orWhereIn(
          'user_id',
          db
            .from('users')
            .select('id')
            .whereIn('role', [...STAFF_ROLES])
        )
      })
      .preload('user', (userQuery) => {
        userQuery.select('id', 'fullName', 'role')
      })
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')

    if (category) {
      query.where('category', category)
    }

    const nowJakarta = DateTime.now().setZone(ZONE)
    const paginated = await query.paginate(page, perPage)
    const items: ActivityLogItem[] = paginated.all().map((log) => {
      const createdJakarta = log.createdAt.setZone(ZONE).setLocale('id')
      const actorName = log.user?.fullName ?? 'Staf Dihapus'
      return {
        id: log.id,
        actorName,
        actorInitials: log.user ? log.user.initials() : initialsFromName(actorName),
        actorRole: log.user?.role ?? null,
        category: log.category,
        categoryLabel: ActivityCategoryLabel[log.category as ActivityCategory] ?? log.category,
        action: log.action,
        description: log.description,
        isSensitive: log.isSensitive,
        orderId: log.orderId,
        orderNumber: formatOrderNumber(log.orderId),
        createdAtIso: log.createdAt.toISO() ?? '',
        createdAtLabel: createdJakarta.toFormat('d LLL yyyy, HH.mm'),
        shortTimeLabel: shortActivityTime(createdJakarta, nowJakarta),
      }
    })

    return {
      items,
      meta: {
        total: paginated.total,
        perPage: paginated.perPage,
        currentPage: paginated.currentPage,
        lastPage: paginated.lastPage,
      },
    }
  }

  /**
   * Computes owner dashboard summary metrics (OWN-2) using Asia/Jakarta day boundaries.
   */
  async getSummary(now: DateTime = DateTime.now()): Promise<OwnerSummary> {
    const jakartaNow = now.setZone(ZONE)
    const todayStart = jakartaNow.startOf('day')
    const tomorrowStart = todayStart.plus({ days: 1 })
    const monthStart = jakartaNow.startOf('month')

    const todayStartDate = todayStart.toJSDate()
    const tomorrowStartDate = tomorrowStart.toJSDate()
    const monthStartDate = monthStart.toJSDate()

    const paymentStats = await db
      .from('payments')
      .where('status', PaymentStatus.PAID)
      .where('paid_at', '>=', todayStartDate)
      .where('paid_at', '<', tomorrowStartDate)
      .count('* as paidTransactions')
      .sum('amount as revenue')
      .first()

    const orderStats = await db
      .from('orders')
      .whereNot('status', OrderStatus.CANCELLED)
      .where('created_at', '>=', todayStartDate)
      .where('created_at', '<', tomorrowStartDate)
      .select(
        db.raw('COUNT(*) as "ordersCreated"'),
        db.raw('COUNT(*) FILTER (WHERE source = ?) as "ordersOnline"', [OrderSource.ONLINE]),
        db.raw('COUNT(*) FILTER (WHERE source = ?) as "ordersWalkIn"', [OrderSource.WALK_IN])
      )
      .first()

    const serviceRows = await db
      .from('bill_lines')
      .innerJoin('bills', 'bills.id', 'bill_lines.bill_id')
      .innerJoin('payments', 'payments.order_id', 'bills.order_id')
      .whereNull('bills.replaced_at')
      .where('payments.status', PaymentStatus.PAID)
      .where('payments.paid_at', '>=', monthStartDate)
      .where('payments.paid_at', '<', tomorrowStartDate)
      .groupBy('bill_lines.service_name')
      .select('bill_lines.service_name as serviceName')
      .count('* as itemCount')
      .sum('bill_lines.charged_price as totalRevenue')
      .orderBy('totalRevenue', 'desc')
      .orderBy('itemCount', 'desc')
      .limit(5)

    const thresholdDays = await this.settingService.getInactiveCustomerDays()
    const reconciliation = await this.paymentService.getReconciliationSummary(now)
    const weeklyRevenue = await this.queryDailyRevenue(todayStart.minus({ days: 6 }), todayStart)

    const revenue = Number(paymentStats?.revenue ?? 0)
    const paidTransactions = Number(paymentStats?.paidTransactions ?? 0)
    const ordersCreated = Number(orderStats?.ordersCreated ?? 0)
    const ordersOnline = Number(orderStats?.ordersOnline ?? 0)
    const ordersWalkIn = Number(orderStats?.ordersWalkIn ?? 0)
    const averagePerTransaction = paidTransactions > 0 ? Math.round(revenue / paidTransactions) : 0

    const servicesReport: ServiceReportRow[] = serviceRows.map((row) => ({
      serviceName: String(row.serviceName),
      itemCount: Number(row.itemCount ?? 0),
      totalRevenue: Number(row.totalRevenue ?? 0),
    }))

    const inactiveCutoff = jakartaNow.minus({ days: thresholdDays }).toJSDate()
    // Includes passwordless walk-in customer accounts (D124) that have a paid payment; OWN-14 reminds them.
    const inactiveSubquery = db
      .from('users')
      .innerJoin('orders', 'orders.user_id', 'users.id')
      .innerJoin('payments', 'payments.order_id', 'orders.id')
      .where('users.role', Role.CUSTOMER)
      .where('payments.status', PaymentStatus.PAID)
      .groupBy('users.id')
      .havingRaw('MAX(payments.paid_at) < ?', [inactiveCutoff])
      .select('users.id')

    const inactiveCountRow = await db
      .from(inactiveSubquery.as('inactive_customers'))
      .count('* as total')
      .first()

    const latestActivity = await this.listActivityLogs({ page: 1, perPage: 10 })

    return {
      today: {
        revenue,
        paidTransactions,
        ordersCreated,
        ordersOnline,
        ordersWalkIn,
        averagePerTransaction,
      },
      reconciliation,
      weeklyRevenue,
      servicesReport,
      inactiveCustomers: {
        count: Number(inactiveCountRow?.total ?? 0),
        thresholdDays,
      },
      latestActivity: latestActivity.items,
    }
  }

  /**
   * Lists customers with paid-order aggregates, money held, primary area, segments, and server-side
   * search/filter/pagination (OWN-6, D126, D131).
   */
  async listCustomers(options: {
    search?: string | null
    segment?: string | null
    thresholdDays?: number | null
    page?: number
    perPage?: number
    now?: DateTime
  }): Promise<OwnerCustomerListPage> {
    const jakartaNow = (options.now ?? DateTime.now()).setZone(ZONE)
    const defaultThreshold = await this.settingService.getInactiveCustomerDays()
    const thresholdDays =
      options.thresholdDays && [30, 60, 90, 180].includes(options.thresholdDays)
        ? options.thresholdDays
        : defaultThreshold

    const inactiveCutoff = jakartaNow.minus({ days: thresholdDays }).toJSDate()
    const newCutoff = jakartaNow.minus({ days: 30 }).toJSDate()

    const page = Math.max(1, options.page ?? 1)
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 25))
    const search = options.search?.trim() ?? ''
    const segment =
      options.segment && ['all', 'inactive', 'active', 'new', 'none'].includes(options.segment)
        ? options.segment
        : 'all'

    const statsSubquery = db
      .from('orders')
      .innerJoin('payments', 'payments.order_id', 'orders.id')
      .groupBy('orders.user_id')
      .select('orders.user_id as user_id')
      .select(
        db.raw(`COUNT(*) FILTER (WHERE payments.status = ?) as paid_order_count`, [
          PaymentStatus.PAID,
        ])
      )
      .select(
        db.raw(
          `COALESCE(SUM(payments.amount) FILTER (WHERE payments.status = ?), 0) as total_spent`,
          [PaymentStatus.PAID]
        )
      )
      .select(
        db.raw(
          `COALESCE(SUM(payments.amount) FILTER (WHERE payments.status IN (?, ?)), 0) as money_held`,
          [PaymentStatus.REFUND_DUE, PaymentStatus.AMOUNT_MISMATCH]
        )
      )
      .select(
        db.raw(`MIN(payments.paid_at) FILTER (WHERE payments.status = ?) as first_paid_at`, [
          PaymentStatus.PAID,
        ])
      )
      .select(
        db.raw(`MAX(payments.paid_at) FILTER (WHERE payments.status = ?) as last_paid_at`, [
          PaymentStatus.PAID,
        ])
      )

    function buildBaseQuery() {
      const query = db
        .from('users')
        .with('stats', statsSubquery)
        .leftJoin('stats', 'stats.user_id', 'users.id')
        .leftJoin('customer_addresses', (join) => {
          join
            .on('customer_addresses.user_id', 'users.id')
            .andOnVal('customer_addresses.is_primary', true)
        })
        .where('users.role', Role.CUSTOMER)

      if (search.length > 0) {
        const digits = search.replace(/\D/g, '')
        const normalizedDigits = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
        query.where((builder) => {
          builder.whereILike('users.full_name', `%${search}%`)
          if (digits.length > 0) {
            builder
              .orWhere('users.phone', 'like', `%${digits}%`)
              .orWhere('users.phone', 'like', `%${normalizedDigits}%`)
          }
        })
      }

      return query
    }

    const countsRow = await db
      .from('users')
      .with('stats', statsSubquery)
      .leftJoin('stats', 'stats.user_id', 'users.id')
      .where('users.role', Role.CUSTOMER)
      .select(db.raw('COUNT(*) as all_count'))
      .select(
        db.raw(
          'COUNT(*) FILTER (WHERE stats.last_paid_at IS NOT NULL AND stats.last_paid_at < ?) as inactive_count',
          [inactiveCutoff]
        )
      )
      .select(
        db.raw(
          'COUNT(*) FILTER (WHERE stats.last_paid_at IS NOT NULL AND stats.last_paid_at >= ? AND stats.first_paid_at < ?) as active_count',
          [inactiveCutoff, newCutoff]
        )
      )
      .select(
        db.raw(
          'COUNT(*) FILTER (WHERE stats.first_paid_at IS NOT NULL AND stats.first_paid_at >= ?) as new_count',
          [newCutoff]
        )
      )
      .select(db.raw('COUNT(*) FILTER (WHERE stats.first_paid_at IS NULL) as none_count'))
      .first()

    const filteredQuery = buildBaseQuery()
    if (segment === 'inactive') {
      filteredQuery
        .whereNotNull('stats.last_paid_at')
        .where('stats.last_paid_at', '<', inactiveCutoff)
    } else if (segment === 'active') {
      filteredQuery
        .whereNotNull('stats.last_paid_at')
        .where('stats.last_paid_at', '>=', inactiveCutoff)
        .where('stats.first_paid_at', '<', newCutoff)
    } else if (segment === 'new') {
      filteredQuery
        .whereNotNull('stats.first_paid_at')
        .where('stats.first_paid_at', '>=', newCutoff)
    } else if (segment === 'none') {
      filteredQuery.whereNull('stats.first_paid_at')
    }

    const totalRow = await filteredQuery.clone().count('* as total').first()
    const total = Number(totalRow?.total ?? 0)
    const lastPage = Math.max(1, Math.ceil(total / perPage))
    const currentPage = Math.min(page, lastPage)

    const rows = await filteredQuery
      .select(
        'users.id',
        'users.full_name as fullName',
        'users.phone',
        'users.is_active as isRegistered',
        'users.last_reminded_at as lastRemindedAt',
        'customer_addresses.kecamatan as area',
        db.raw('COALESCE(stats.paid_order_count, 0) as "paidOrderCount"'),
        db.raw('COALESCE(stats.total_spent, 0) as "totalSpent"'),
        db.raw('COALESCE(stats.money_held, 0) as "moneyHeld"'),
        'stats.first_paid_at as firstPaidAt',
        'stats.last_paid_at as lastPaidAt'
      )
      .orderByRaw('stats.last_paid_at DESC NULLS LAST')
      .orderBy('users.id', 'desc')
      .limit(perPage)
      .offset((currentPage - 1) * perPage)

    const items: OwnerCustomerRow[] = rows.map((row) => {
      const firstPaid = row.firstPaidAt
        ? DateTime.fromJSDate(new Date(row.firstPaidAt)).setZone(ZONE).setLocale('id')
        : null
      const lastPaid = row.lastPaidAt
        ? DateTime.fromJSDate(new Date(row.lastPaidAt)).setZone(ZONE).setLocale('id')
        : null
      const lastReminded = row.lastRemindedAt
        ? DateTime.fromJSDate(new Date(row.lastRemindedAt)).setZone(ZONE).setLocale('id')
        : null

      let rowSegment: CustomerSegment | null = null
      let segmentLabel = 'Belum ada pesanan lunas'
      if (firstPaid && lastPaid) {
        if (firstPaid.toJSDate() >= newCutoff) {
          rowSegment = 'new'
          segmentLabel = 'Baru (30 hari)'
        } else if (lastPaid.toJSDate() < inactiveCutoff) {
          rowSegment = 'inactive'
          segmentLabel = 'Tidak aktif'
        } else {
          rowSegment = 'active'
          segmentLabel = 'Aktif'
        }
      }

      return {
        id: Number(row.id),
        fullName: String(row.fullName),
        phoneMasked: maskPhone(String(row.phone)),
        isRegistered: Boolean(row.isRegistered),
        area: row.area ? String(row.area) : null,
        paidOrderCount: Number(row.paidOrderCount ?? 0),
        totalSpent: Number(row.totalSpent ?? 0),
        moneyHeld: Number(row.moneyHeld ?? 0),
        firstPaidAtIso: firstPaid?.toISO() ?? null,
        firstPaidAtLabel: firstPaid ? firstPaid.toFormat('d LLL yyyy') : null,
        lastPaidAtIso: lastPaid?.toISO() ?? null,
        lastPaidAtLabel: lastPaid ? lastPaid.toFormat('d LLL yyyy') : null,
        lastRemindedAtIso: lastReminded?.toISO() ?? null,
        lastRemindedAtLabel: lastReminded ? lastReminded.toFormat('d LLL yyyy, HH.mm') : null,
        segment: rowSegment,
        segmentLabel,
      }
    })

    return {
      items,
      thresholdDays,
      segmentCounts: {
        all: Number(countsRow?.all_count ?? 0),
        inactive: Number(countsRow?.inactive_count ?? 0),
        active: Number(countsRow?.active_count ?? 0),
        new: Number(countsRow?.new_count ?? 0),
        none: Number(countsRow?.none_count ?? 0),
      },
      meta: {
        total,
        perPage,
        currentPage,
        lastPage,
      },
    }
  }

  private async queryDailyRevenue(start: DateTime, end: DateTime): Promise<DailyRevenueRow[]> {
    const startJs = start.toJSDate()
    const endExclusiveJs = end.plus({ days: 1 }).toJSDate()

    const dailyRows = await db
      .from('payments')
      .where('status', PaymentStatus.PAID)
      .where('paid_at', '>=', startJs)
      .where('paid_at', '<', endExclusiveJs)
      .groupByRaw("(paid_at AT TIME ZONE 'Asia/Jakarta')::date")
      .select(db.raw("to_char((paid_at AT TIME ZONE 'Asia/Jakarta')::date, 'YYYY-MM-DD') as day"))
      .count('* as transactions')
      .sum('amount as revenue')

    const dailyMap = new Map<string, { revenue: number; transactions: number }>()
    for (const row of dailyRows) {
      dailyMap.set(String(row.day), {
        revenue: Number(row.revenue ?? 0),
        transactions: Number(row.transactions ?? 0),
      })
    }

    const dailyRevenue: DailyRevenueRow[] = []
    let cursor = start
    while (cursor <= end && dailyRevenue.length < 366) {
      const iso = cursor.toISODate()!
      const hit = dailyMap.get(iso)
      dailyRevenue.push({
        date: iso,
        dateLabel: cursor.setLocale('id').toFormat('d LLL'),
        revenue: hit?.revenue ?? 0,
        transactions: hit?.transactions ?? 0,
      })
      cursor = cursor.plus({ days: 1 })
    }

    return dailyRevenue
  }

  /**
   * Computes revenue, top services, payment mix, operating costs, and profit for an Asia/Jakarta
   * date range using the same paid-payment rule as getSummary (OWN-11, D126, D133).
   */
  async getReport(options: {
    startDate?: string | null
    endDate?: string | null
    now?: DateTime
  }): Promise<OwnerReport> {
    const jakartaNow = (options.now ?? DateTime.now()).setZone(ZONE)
    const defaultEnd = jakartaNow.toISODate()!
    const defaultStart = jakartaNow.minus({ days: 29 }).toISODate()!

    const parsedStart = options.startDate
      ? DateTime.fromISO(options.startDate, { zone: ZONE })
      : null
    const parsedEnd = options.endDate ? DateTime.fromISO(options.endDate, { zone: ZONE }) : null

    let start = parsedStart?.isValid
      ? parsedStart.startOf('day')
      : DateTime.fromISO(defaultStart, { zone: ZONE }).startOf('day')
    let end = parsedEnd?.isValid
      ? parsedEnd.startOf('day')
      : DateTime.fromISO(defaultEnd, { zone: ZONE }).startOf('day')

    if (start > end) {
      const swap = start
      start = end
      end = swap
    }

    const startDateStr = start.toISODate()!
    const endDateStr = end.toISODate()!
    const startJs = start.toJSDate()
    const endExclusiveJs = end.plus({ days: 1 }).toJSDate()

    const dailyRevenue = await this.queryDailyRevenue(start, end)

    const serviceRows = await db
      .from('bill_lines')
      .innerJoin('bills', 'bills.id', 'bill_lines.bill_id')
      .innerJoin('payments', 'payments.order_id', 'bills.order_id')
      .whereNull('bills.replaced_at')
      .where('payments.status', PaymentStatus.PAID)
      .where('payments.paid_at', '>=', startJs)
      .where('payments.paid_at', '<', endExclusiveJs)
      .groupBy('bill_lines.service_name')
      .select('bill_lines.service_name as serviceName')
      .count('* as itemCount')
      .sum('bill_lines.charged_price as totalRevenue')
      .orderBy('totalRevenue', 'desc')
      .orderBy('itemCount', 'desc')
      .limit(10)

    const topServices: ServiceReportRow[] = serviceRows.map((row) => ({
      serviceName: String(row.serviceName),
      itemCount: Number(row.itemCount ?? 0),
      totalRevenue: Number(row.totalRevenue ?? 0),
    }))

    const mixRows = await db
      .from('payments')
      .where('status', PaymentStatus.PAID)
      .where('paid_at', '>=', startJs)
      .where('paid_at', '<', endExclusiveJs)
      .groupBy('method')
      .select('method')
      .count('* as count')
      .sum('amount as amount')

    const mixMap = new Map<string, { count: number; amount: number }>()
    for (const row of mixRows) {
      mixMap.set(String(row.method), {
        count: Number(row.count ?? 0),
        amount: Number(row.amount ?? 0),
      })
    }

    const paymentMix: PaymentMixRow[] = [PaymentMethod.QRIS, PaymentMethod.CASH].map((method) => {
      const hit = mixMap.get(method)
      return {
        method,
        label: PaymentMethodLabel[method],
        count: hit?.count ?? 0,
        amount: hit?.amount ?? 0,
      }
    })

    const costModels = await OperatingCost.query()
      .where('cost_date', '>=', startDateStr)
      .where('cost_date', '<=', endDateStr)
      .orderBy('cost_date', 'desc')
      .orderBy('id', 'desc')

    const operatingCosts: OperatingCostRow[] = costModels.map((cost) => {
      const costDateIso = cost.costDate.toISODate()!
      return {
        id: cost.id,
        category: cost.category,
        categoryLabel: CostCategoryLabel[cost.category] ?? cost.category,
        note: cost.note,
        amount: cost.amount,
        costDate: costDateIso,
        costDateLabel: cost.costDate.setLocale('id').toFormat('d LLL yyyy'),
      }
    })

    const totalRevenue = paymentMix.reduce((sum, item) => sum + item.amount, 0)
    const paidTransactions = paymentMix.reduce((sum, item) => sum + item.count, 0)
    const totalOperatingCosts = operatingCosts.reduce((sum, item) => sum + item.amount, 0)

    return {
      period: {
        startDate: startDateStr,
        endDate: endDateStr,
      },
      totals: {
        revenue: totalRevenue,
        moneyReceived: totalRevenue,
        paidTransactions,
        operatingCosts: totalOperatingCosts,
        profit: totalRevenue - totalOperatingCosts,
      },
      dailyRevenue,
      topServices,
      paymentMix,
      operatingCosts,
    }
  }

  async createOperatingCost(
    actor: User,
    data: { category: CostCategory; note: string; amount: number; costDate: string }
  ): Promise<OperatingCost> {
    const costDate = DateTime.fromISO(data.costDate, { zone: ZONE })
    return db.transaction(async (transaction) => {
      const cost = await OperatingCost.create(
        {
          category: data.category,
          note: data.note,
          amount: data.amount,
          costDate,
          recordedById: actor.id,
        },
        { client: transaction }
      )

      await ActivityLog.create(
        {
          userId: actor.id,
          category: ActivityCategory.COST,
          action: 'cost.create',
          description: `Mencatat biaya ${CostCategoryLabel[data.category]} ${formatRupiah(data.amount)} (${data.note})`,
          isSensitive: false,
        },
        { client: transaction }
      )

      return cost
    })
  }

  async updateOperatingCost(
    actor: User,
    costId: number,
    data: { category: CostCategory; note: string; amount: number; costDate: string }
  ): Promise<OperatingCost> {
    const costDate = DateTime.fromISO(data.costDate, { zone: ZONE })
    return db.transaction(async (transaction) => {
      const cost = await OperatingCost.query({ client: transaction })
        .where('id', costId)
        .forUpdate()
        .firstOrFail()

      const previousSummary = `${CostCategoryLabel[cost.category]} ${formatRupiah(cost.amount)}`
      cost.category = data.category
      cost.note = data.note
      cost.amount = data.amount
      cost.costDate = costDate
      await cost.useTransaction(transaction).save()

      await ActivityLog.create(
        {
          userId: actor.id,
          category: ActivityCategory.COST,
          action: 'cost.update',
          description: `Mengubah biaya (${previousSummary} → ${CostCategoryLabel[data.category]} ${formatRupiah(data.amount)}: ${data.note})`,
          isSensitive: false,
        },
        { client: transaction }
      )

      return cost
    })
  }

  async deleteOperatingCost(actor: User, costId: number): Promise<void> {
    await db.transaction(async (transaction) => {
      const cost = await OperatingCost.query({ client: transaction })
        .where('id', costId)
        .forUpdate()
        .firstOrFail()

      const summary = `${CostCategoryLabel[cost.category]} ${formatRupiah(cost.amount)} (${cost.note})`
      await cost.useTransaction(transaction).delete()

      await ActivityLog.create(
        {
          userId: actor.id,
          category: ActivityCategory.COST,
          action: 'cost.delete',
          description: `Menghapus biaya ${summary}`,
          isSensitive: true,
        },
        { client: transaction }
      )
    })
  }
}
