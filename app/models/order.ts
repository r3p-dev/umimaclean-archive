import { belongsTo, column, hasMany, scope } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { OrderSchema } from '#database/schema'
import { ORDER_TRANSITIONS, OrderStatus, PICKUP_PENDING_STATUSES } from '#enums/order_status_enum'
import Bill from '#models/bill'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import Payment from '#models/payment'
import User from '#models/user'

// PostgreSQL returns a `time` as "09:00:00"; the app speaks "09:00" (D103).
const clock = { consume: (value: string | null) => (value ? value.slice(0, 5) : null) }

export default class Order extends OrderSchema {
  @column(clock)
  declare pickupStartsAt: string | null

  @column(clock)
  declare pickupEndsAt: string | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'tripStaffId' })
  declare tripStaff: BelongsTo<typeof User>

  @hasMany(() => OrderAddress)
  declare addresses: HasMany<typeof OrderAddress>

  @hasMany(() => OrderItem)
  declare items: HasMany<typeof OrderItem>

  @hasMany(() => OrderEvent)
  declare events: HasMany<typeof OrderEvent>

  @hasMany(() => OrderPhoto)
  declare photos: HasMany<typeof OrderPhoto>

  @hasMany(() => Bill)
  declare bills: HasMany<typeof Bill>

  @hasMany(() => Payment)
  declare payments: HasMany<typeof Payment>

  // Orders that take a place in their slot (SLOT-3): a cancelled order frees its place, a skipped
  // pickup keeps it (M5a decision 5).
  static holdingSlotPlace = scope((query) => {
    query.whereNot('status', OrderStatus.CANCELLED)
  })

  // Orders whose pickup has not happened yet (M5a decision 1).
  static pickupPending = scope((query) => {
    query.whereIn('status', [...PICKUP_PENDING_STATUSES])
  })

  // CUST-9: customer's orders, newest first, filtered by status group and order number search.
  static forCustomerList(
    userId: number,
    filter: 'semua' | 'aktif' | 'selesai' | 'dibatalkan',
    search: string
  ) {
    const query = this.query()
      .where('user_id', userId)
      .preload('items')
      .preload('bills', (bills) => bills.whereNull('replaced_at'))
      .preload('events', (events) => events.where('status', OrderStatus.COMPLETED))
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')

    if (filter === 'aktif') {
      query.whereNotIn('status', [OrderStatus.COMPLETED, OrderStatus.CANCELLED])
    } else if (filter === 'selesai') {
      query.where('status', OrderStatus.COMPLETED)
    } else if (filter === 'dibatalkan') {
      query.where('status', OrderStatus.CANCELLED)
    }

    const trimmed = search.trim()
    if (trimmed) {
      query.whereRaw("('UMC-' || lpad(id::text, 5, '0')) ILIKE ?", [`%${trimmed}%`])
    }

    return query
  }

  static async countCustomerFilters(userId: number) {
    const rows = await this.query().where('user_id', userId).select('status')
    let aktif = 0
    let selesai = 0
    let dibatalkan = 0
    for (const row of rows) {
      if (row.status === OrderStatus.COMPLETED) {
        selesai += 1
      } else if (row.status === OrderStatus.CANCELLED) {
        dibatalkan += 1
      } else {
        aktif += 1
      }
    }
    return { semua: rows.length, aktif, selesai, dibatalkan }
  }

  static findDetail(orderId: number) {
    return this.query()
      .where('id', orderId)
      .preload('addresses')
      .preload('items', (items) => items.orderBy('id', 'asc'))
      .preload('events', (events) => events.orderBy('created_at', 'asc').orderBy('id', 'asc'))
      .firstOrFail()
  }

  // ORD-1: the id, zero-padded, everywhere the order is named.
  number() {
    return `UMC-${String(this.id).padStart(5, '0')}`
  }

  // ORD-3.
  canTransitionTo(status: OrderStatus) {
    return ORDER_TRANSITIONS[this.status].includes(status)
  }

  customerName(): string {
    return this.user?.fullName ?? 'Pelanggan'
  }
}
