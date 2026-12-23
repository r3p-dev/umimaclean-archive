import { inject } from '@adonisjs/core'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import { Exception } from '@adonisjs/core/exceptions'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import limiter from '@adonisjs/limiter/services/main'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { ActivityCategory } from '#enums/activity_category_enum'
import { ItemKind, ItemKindLabel } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource, OrderSourceLabel } from '#enums/order_source_enum'
import { OrderStage, OrderStageOf, OrderStatus, OrderStatusLabel } from '#enums/order_status_enum'
import { PaymentMethodLabel, type PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus, PaymentStatusLabel } from '#enums/payment_status_enum'
import { PhotoKind, PhotoKindLabel } from '#enums/photo_kind_enum'
import { ReturnMethod, ReturnMethodLabel } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import { shortJakartaTime, ZONE } from '#helpers/opening_hours'
import { cancelledByShopText, orderReceivedText, whatsappMessageUrl } from '#helpers/order_messages'
import { signalOrderChanged } from '#helpers/order_signals'
import { maskPhone, normalizePhone } from '#helpers/phone'
import { fieldError } from '#helpers/validation'
import ActivityLog from '#models/activity_log'
import CustomerAddress from '#models/customer_address'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import Payment from '#models/payment'
import PickupSlot from '#models/pickup_slot'
import User from '#models/user'
import AccountService from '#services/account_service'
import AddressService from '#services/address_service'
import AreaService from '#services/area_service'
import PickupSlotService from '#services/pickup_slot_service'
import ProofPhotoService from '#services/proof_photo_service'
import WhatsAppService from '#services/whatsapp_service'
import type { OrderDraft } from '#validators/order_validator'

export const SLOT_FULL_MESSAGE = 'Slot ini sudah penuh. Pilih slot lain.'
const SLOT_UNAVAILABLE_MESSAGE = 'Slot ini tidak tersedia. Pilih slot lain.'
const DATE_UNAVAILABLE_MESSAGE = 'Tanggal ini tidak bisa dipilih. Pilih tanggal lain.'
const UNLOCK_FAILED_MESSAGE = '4 digit terakhir nomor tidak cocok.'

const UNLOCK_MAX_IP_FAILURES = 5
const UNLOCK_MAX_ORDER_15M_FAILURES = 5
const UNLOCK_MAX_ORDER_24H_FAILURES = 20

function unlockWaitMessage(seconds: number) {
  return `Coba lagi dalam ${Math.max(1, Math.ceil(seconds / 60))} menit.`
}

type Transition = { actor: User | null; note?: string }

export interface WalkInDeliveryAddressInput {
  addressText: string
  details?: string | null
  lat: number
  lng: number
  street?: string | null
  kelurahan?: string | null
}

export interface WalkInOrderInput {
  phone: string
  name?: string | null
  shoeCount: number
  bagCount: number
  helmetCount: number
  returnMethod: ReturnMethod
  deliveryAddressId?: number | null
  deliveryAddress?: WalkInDeliveryAddressInput | null
  note?: string | null
  photos: MultipartFile[]
  requestKey: string
}

export type OwnerOrderListItem = {
  id: number
  number: string
  status: OrderStatus
  statusLabel: string
  stage: OrderStage
  source: OrderSource
  sourceLabel: string
  customerId: number
  customerName: string
  customerPhoneMasked: string
  isRegisteredCustomer: boolean
  billTotal: number | null
  paymentStatus: PaymentStatus | null
  paymentStatusLabel: string | null
  createdAtIso: string
  createdAtLabel: string
  shortCreatedAtLabel: string
}

export type OwnerOrderListPage = {
  items: OwnerOrderListItem[]
  filteredCustomer: { id: number; fullName: string } | null
  stageCounts: { all: number } & Record<OrderStage, number>
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

export type OwnerOrderDetail = {
  id: number
  number: string
  status: OrderStatus
  statusLabel: string
  stage: OrderStage
  source: OrderSource
  sourceLabel: string
  returnMethod: ReturnMethod
  returnMethodLabel: string
  note: string | null
  canCancel: boolean
  tripStaffName: string | null
  pickupScheduleLabel: string | null
  deliveredToName: string | null
  createdAtLabel: string
  customer: {
    id: number
    fullName: string
    phoneMasked: string
    isRegistered: boolean
  }
  addresses: Array<{
    id: number
    kind: string
    label: string
    recipientName: string
    recipientPhoneMasked: string
    addressText: string
    kecamatan: string
    city: string
  }>
  declaredItems: Array<{
    id: number
    itemKind: ItemKind
    itemKindLabel: string
    type: string
    brand: string | null
    size: string
  }>
  inspectedItems: Array<{
    id: number
    itemKind: ItemKind
    itemKindLabel: string
    name: string
    size: string | null
    conditionNote: string | null
  }>
  activeBill: {
    id: number
    total: number
    lines: Array<{
      id: number
      orderItemId: number
      serviceName: string
      serviceType: string
      listedPrice: number
      chargedPrice: number
    }>
  } | null
  payments: Array<{
    id: number
    method: string
    methodLabel: string
    channel: string | null
    status: PaymentStatus
    statusLabel: string
    amount: number
    settledAmount: number | null
    paidAtLabel: string | null
    createdAtLabel: string
    note: string | null
    recordedByName: string | null
  }>
  events: Array<{
    id: number
    status: OrderStatus
    statusLabel: string
    actorName: string
    note: string | null
    createdAtLabel: string
    shortCreatedAtLabel: string
  }>
  photos: Array<{
    id: number
    kind: PhotoKind
    kindLabel: string
    createdAtLabel: string
    hasFile: boolean
  }>
  customerHistoryCount: number
  customerHistory: Array<{
    id: number
    number: string
    status: OrderStatus
    statusLabel: string
    stage: OrderStage
    sourceLabel: string
    billTotal: number | null
    createdAtLabel: string
  }>
}

export type OwnerCancelResult = {
  orderId: number
  orderNumber: string
  ok: boolean
  message: string
  whatsappUrl: string | null
}

const VALID_STAGES = new Set<string>(Object.values(OrderStage))
const VALID_SOURCES = new Set<string>(Object.values(OrderSource))

function statusesForStage(stage: OrderStage): OrderStatus[] {
  return (Object.entries(OrderStageOf) as Array<[OrderStatus, OrderStage]>)
    .filter(([, entryStage]) => entryStage === stage)
    .map(([status]) => status)
}

function parseOrderSearchId(search: string): number | null {
  const match = /^(?:umc-)?0*(\d+)$/i.exec(search.trim())
  if (!match) {
    return null
  }
  const parsed = Number(match[1])
  // Guard PostgreSQL int4 range so phone-number searches (e.g. 081234567890) never overflow orders.id.
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 2_147_483_647 ? parsed : null
}

// Orders (ORD-1…ORD-3, CUST-4, CUST-6, STAFF-12, STAFF-13). `transitionOrder` is the only writer
// of an order's status after it is placed (docs/ARCHITECTURE.md §5).
@inject()
export default class OrderService {
  constructor(
    protected accountService: AccountService,
    protected addressService: AddressService,
    protected areaService: AreaService,
    protected pickupSlotService: PickupSlotService,
    protected proofPhotos: ProofPhotoService,
    protected whatsapp: WhatsAppService
  ) {}

  // ORD-3, ORD-4: locks the order, refuses a change the table does not allow (409), writes the
  // status and appends the timeline event; a change by staff or the owner also goes to the
  // activity log. Called inside the transaction of the flow that makes the change.
  async transitionOrder(
    order: Order,
    status: OrderStatus,
    { actor, note }: Transition,
    transaction: TransactionClientContract
  ) {
    const locked = await Order.query({ client: transaction })
      .where('id', order.id)
      .forUpdate()
      .firstOrFail()
    if (!locked.canTransitionTo(status)) {
      throw new Exception(
        `Pesanan ${locked.number()} tidak bisa diubah dari "${OrderStatusLabel[locked.status]}" ke "${OrderStatusLabel[status]}".`,
        { status: 409 }
      )
    }
    const updates: Partial<Order> = { status }
    if (status === OrderStatus.CANCELLED) {
      updates.tripStaffId = null
      updates.tripArrivedAt = null
    }
    await locked.useTransaction(transaction).merge(updates).save()
    await OrderEvent.create(
      { orderId: locked.id, status, actorId: actor?.id ?? null, note: note ?? null },
      { client: transaction }
    )
    if (actor?.canAccessStaff()) {
      await ActivityLog.create(
        {
          userId: actor.id,
          orderId: locked.id,
          category: ActivityCategory.ORDER,
          action: 'orders.status',
          description: `${locked.number()}: ${OrderStatusLabel[status]}`,
          isSensitive: false,
        },
        { client: transaction }
      )
    }
    order.status = status
    signalOrderChanged(
      locked.id,
      { status, channels: ['order', 'staff_queues', 'admin_orders'] },
      transaction
    )
    return locked
  }

  // CUST-5: checks a draft before saving it to the session; `placeOnlineOrder` re-checks under a
  // lock when the customer confirms.
  async validateDraft(user: User, draft: OrderDraft, now: DateTime = DateTime.now()) {
    const pickupAddress = await this.addressService.findAddressOf(user, draft.pickupAddressId)
    const deliveryAddress = await this.addressService.findAddressOf(user, draft.deliveryAddressId)
    await this.#refuseOutsideArea(pickupAddress, 'pickupAddressId', 'penjemputan')
    await this.#refuseOutsideArea(deliveryAddress, 'deliveryAddressId', 'pengantaran')

    const date = draft.pickupDate.toISODate()!
    const dates = await this.pickupSlotService.listPickupDates(now)
    if (!dates.includes(date)) {
      fieldError('pickupDate', DATE_UNAVAILABLE_MESSAGE, 'dateUnavailable')
    }

    const slots = await this.pickupSlotService.listSlotsForDate(date)
    const chosen = slots.find((entry) => entry.slot.id === draft.pickupSlotId)
    if (!chosen || !chosen.slot.isActive) {
      fieldError('pickupSlotId', SLOT_UNAVAILABLE_MESSAGE, 'slotUnavailable')
    }
    if (!chosen.isAvailable) {
      fieldError('pickupSlotId', SLOT_FULL_MESSAGE, 'slotFull')
    }
  }

  // CUST-5: declared items from an order owned by the customer, for "Pesan lagi" (`/pesan?ulang=:id`).
  async listRepeatItems(user: User, orderId: number) {
    const order = await Order.query()
      .where('id', orderId)
      .where('user_id', user.id)
      .preload('items')
      .firstOrFail()
    return order.items
      .filter(
        (item) =>
          item.phase === OrderItemPhase.DECLARED &&
          (item.itemKind === ItemKind.SHOE || item.itemKind === ItemKind.BAG)
      )
      .map((item) => ({
        itemKind: item.itemKind,
        brand: item.brand ?? '',
        type: item.type ?? '',
        size: item.size ?? '',
      }))
  }

  // CUST-6: places an online order from a checked draft. Re-checks both addresses against the
  // active areas (AREA-4), the date (SLOT-1) and, with the slot row locked, its capacity (SLOT-3),
  // then creates the order at `awaiting_pickup` with copies of the addresses (CUST-4), the declared
  // items and the first timeline event. A second submit with the same `requestKey` returns the
  // first order. The "order received" message goes after the commit (MSG-1.1).
  async placeOnlineOrder(
    user: User,
    draft: OrderDraft,
    requestKey: string,
    now: DateTime = DateTime.now()
  ) {
    const repeated = await Order.findBy({ userId: user.id, requestKey })
    if (repeated) {
      return repeated
    }

    const pickupAddress = await this.addressService.findAddressOf(user, draft.pickupAddressId)
    const deliveryAddress = await this.addressService.findAddressOf(user, draft.deliveryAddressId)
    await this.#refuseOutsideArea(pickupAddress, 'pickupAddressId', 'penjemputan')
    await this.#refuseOutsideArea(deliveryAddress, 'deliveryAddressId', 'pengantaran')

    const date = draft.pickupDate.toISODate()!
    const dates = await this.pickupSlotService.listPickupDates(now)
    if (!dates.includes(date)) {
      fieldError('pickupDate', DATE_UNAVAILABLE_MESSAGE, 'dateUnavailable')
    }

    const placed = await db.transaction(async (transaction) => {
      // Two customers taking the last place wait for each other here (SLOT-3), and so do two
      // submits of the same form.
      const slot = await PickupSlot.query({ client: transaction })
        .where('id', draft.pickupSlotId)
        .forUpdate()
        .first()
      const sameSubmit = await Order.query({ client: transaction })
        .where('user_id', user.id)
        .where('request_key', requestKey)
        .first()
      if (sameSubmit) {
        return { order: sameSubmit, isNew: false }
      }
      if (
        !slot ||
        !slot.isActive ||
        slot.weekday !== DateTime.fromISO(date, { zone: ZONE }).weekday
      ) {
        fieldError('pickupSlotId', SLOT_UNAVAILABLE_MESSAGE, 'slotUnavailable')
      }
      const taken = await this.pickupSlotService.countTakenPlaces(slot.id, date, transaction)
      if (taken >= slot.capacity) {
        fieldError('pickupSlotId', SLOT_FULL_MESSAGE, 'slotFull')
      }

      const order = await Order.create(
        {
          userId: user.id,
          status: OrderStatus.AWAITING_PICKUP,
          pickupDate: DateTime.fromISO(date),
          pickupSlotId: slot.id,
          pickupStartsAt: slot.startsAt,
          pickupEndsAt: slot.endsAt,
          note: draft.note ?? null,
          requestKey,
        },
        { client: transaction }
      )
      await OrderAddress.createMany(
        [
          this.#copyAddress(order, pickupAddress, OrderAddressKind.PICKUP),
          this.#copyAddress(order, deliveryAddress, OrderAddressKind.DELIVERY),
        ],
        { client: transaction }
      )
      await OrderItem.createMany(
        draft.items.map((item) => ({
          orderId: order.id,
          itemKind: item.itemKind,
          brand: item.brand ?? null,
          type: item.type,
          size: item.size,
        })),
        { client: transaction }
      )
      // The first status is written with the order; every change after it goes through
      // `transitionOrder`.
      await OrderEvent.create(
        { orderId: order.id, status: OrderStatus.AWAITING_PICKUP, actorId: user.id },
        { client: transaction }
      )
      signalOrderChanged(
        order.id,
        { status: OrderStatus.AWAITING_PICKUP, channels: ['staff_queues', 'admin_orders'] },
        transaction
      )
      return { order, isNew: true }
    })

    if (placed.isNew) {
      await this.#sendOrderReceived(user, placed.order)
    }
    return placed.order
  }

  // CUST-8: customer cancels while `awaiting_pickup`, with a 3–200 char reason; sends no message.
  async cancelOrderByCustomer(user: User, orderId: number, reason: string) {
    return db.transaction(async (transaction) => {
      const locked = await Order.query({ client: transaction })
        .where('id', orderId)
        .forUpdate()
        .firstOrFail()
      if (locked.userId !== user.id) {
        throw new Exception('Akses ditolak.', { status: 403 })
      }
      if (locked.status !== OrderStatus.AWAITING_PICKUP) {
        throw new Exception('Pesanan hanya bisa dibatalkan sebelum kurir berangkat.', {
          status: 409,
        })
      }
      return this.transitionOrder(
        locked,
        OrderStatus.CANCELLED,
        { actor: user, note: reason },
        transaction
      )
    })
  }

  // GUEST-4, GUEST-5: verifies the 4 last digits of the order's phone number.
  // Limits: 5 wrong tries per 15 minutes per IP and per order, 20 per order per 24 hours.
  // Refusals never reveal whether an order exists: one query and one message for every wrong try.
  async verifyUnlockDigits(
    orderId: number,
    digits: string,
    ip: string,
    failedMessage = UNLOCK_FAILED_MESSAGE
  ) {
    const ipLimiter = limiter.use({ requests: UNLOCK_MAX_IP_FAILURES, duration: '15 mins' })
    const order15mLimiter = limiter.use({
      requests: UNLOCK_MAX_ORDER_15M_FAILURES,
      duration: '15 mins',
    })
    const order24hLimiter = limiter.use({
      requests: UNLOCK_MAX_ORDER_24H_FAILURES,
      duration: '24 hours',
    })

    const ipKey = `unlock_ip_${ip}`
    const order15mKey = `unlock_order_15m_${orderId}`
    const order24hKey = `unlock_order_24h_${orderId}`

    const ipState = await ipLimiter.get(ipKey)
    if (ipState && ipState.remaining <= 0) {
      fieldError(
        'digits',
        `Terlalu banyak percobaan. ${unlockWaitMessage(ipState.availableIn)}`,
        'throttle'
      )
    }
    const order15mState = await order15mLimiter.get(order15mKey)
    if (order15mState && order15mState.remaining <= 0) {
      fieldError(
        'digits',
        `Terlalu banyak percobaan. ${unlockWaitMessage(order15mState.availableIn)}`,
        'throttle'
      )
    }
    const order24hState = await order24hLimiter.get(order24hKey)
    if (order24hState && order24hState.remaining <= 0) {
      fieldError(
        'digits',
        `Terlalu banyak percobaan. ${unlockWaitMessage(order24hState.availableIn)}`,
        'throttle'
      )
    }

    const order = await Order.query()
      .join('users', 'users.id', 'orders.user_id')
      .where('orders.id', orderId)
      .select('orders.*', 'users.phone as customer_phone')
      .first()
    const phone = order?.$extras.customer_phone as string | null | undefined
    if (!order || !phone || phone.slice(-4) !== digits) {
      await ipLimiter.increment(ipKey)
      await order15mLimiter.increment(order15mKey)
      await order24hLimiter.increment(order24hKey)
      fieldError('digits', failedMessage, 'invalidDigits')
    }

    return order
  }

  // STAFF-12, GUEST-7: lookup existing customer by phone for walk-in auto-fill.
  async lookupWalkInCustomerByPhone(rawPhone: string) {
    const phone = normalizePhone(rawPhone)
    if (!phone) {
      return { found: false as const, phone: '' }
    }

    const user = await User.query().where('phone', phone).where('role', Role.CUSTOMER).first()

    if (!user) {
      return { found: false as const, phone }
    }

    const addresses = await CustomerAddress.query()
      .where('user_id', user.id)
      .orderBy('is_primary', 'desc')
      .orderBy('id', 'desc')
    const primary = addresses.find((a) => a.isPrimary) ?? addresses[0] ?? null
    return {
      found: true as const,
      userId: user.id,
      name: user.fullName,
      phone: user.phone,
      primaryAddress: primary
        ? {
            id: primary.id,
            label: primary.label,
            recipientName: primary.recipientName,
            recipientPhone: primary.recipientPhone,
            addressText: primary.addressText,
            details: primary.details,
            lat: primary.lat,
            lng: primary.lng,
            street: primary.street,
            kelurahan: primary.kelurahan,
            kecamatan: primary.kecamatan,
            city: primary.city,
          }
        : null,
    }
  }

  // STAFF-12, STAFF-13, GUEST-7: create a walk-in order at `in_inspection` with 1–3 intake photos.
  // Sends no WhatsApp message (MSG-1.1 walk-in goes only after counter payment).
  async placeWalkInOrder(
    actor: User,
    input: WalkInOrderInput
  ): Promise<{ order: Order; created: boolean }> {
    const totalItems = input.shoeCount + input.bagCount + input.helmetCount
    if (totalItems < 1 || totalItems > 60) {
      fieldError('shoeCount', 'Total barang walk-in harus antara 1 sampai 60.', 'items.range')
    }
    if (input.photos.length < 1 || input.photos.length > 3) {
      fieldError('photos', 'Ambil 1 sampai 3 foto penerimaan barang.', 'photos.range')
    }

    const phone = normalizePhone(input.phone)
    const existingCustomer = await User.query().where('phone', phone).first()
    if (existingCustomer && existingCustomer.role !== Role.CUSTOMER) {
      fieldError('phone', 'Nomor ini dipakai akun staf atau pemilik.', 'role')
    }

    const trimmedName = input.name?.trim() ?? ''
    if (!existingCustomer && !trimmedName) {
      fieldError('name', 'Nama pelanggan wajib diisi.', 'name.required')
    }

    let savedDeliveryAddress: CustomerAddress | null = null
    let typedDeliveryAddress: {
      addressText: string
      details: string | null
      lat: number
      lng: number
      street: string | null
      kelurahan: string | null
      kecamatan: string
      city: string
    } | null = null

    if (input.returnMethod === ReturnMethod.DELIVERY) {
      if (input.deliveryAddressId) {
        if (!existingCustomer) {
          fieldError('deliveryAddressId', 'Alamat tersimpan hanya untuk akun terdaftar.', 'address')
        }
        savedDeliveryAddress = await this.addressService.findAddressOf(
          existingCustomer!,
          input.deliveryAddressId
        )
        await this.#refuseOutsideArea(savedDeliveryAddress, 'deliveryAddressId', 'antar')
      } else if (input.deliveryAddress) {
        const coverage = await this.areaService.checkCoverage(
          input.deliveryAddress.lat,
          input.deliveryAddress.lng
        )
        if (!coverage.isCovered || !coverage.district) {
          fieldError(
            'deliveryAddress',
            'Titik alamat antar di luar area layanan. Geser pin ke dalam area layanan.',
            'area.outside'
          )
        }
        typedDeliveryAddress = {
          addressText: input.deliveryAddress.addressText.trim(),
          details: input.deliveryAddress.details?.trim() || null,
          lat: input.deliveryAddress.lat,
          lng: input.deliveryAddress.lng,
          street: input.deliveryAddress.street?.trim() || null,
          kelurahan: input.deliveryAddress.kelurahan?.trim() || null,
          kecamatan: coverage.district!.name,
          city: coverage.district!.city,
        }
      } else {
        fieldError('deliveryAddress', 'Alamat antar wajib diisi.', 'address.required')
      }
    }

    const storedPaths: string[] = []
    try {
      return await db.transaction(async (trx) => {
        const customer = await this.accountService.getOrCreateWalkInCustomer(
          { name: trimmedName, phone },
          trx
        )

        const existing = await Order.query({ client: trx })
          .where('user_id', customer.id)
          .where('request_key', input.requestKey)
          .first()
        if (existing) {
          return { order: existing, created: false }
        }

        const order = await Order.create(
          {
            userId: customer.id,
            status: OrderStatus.IN_INSPECTION,
            source: OrderSource.WALK_IN,
            returnMethod: input.returnMethod,
            pickupDate: null,
            pickupSlotId: null,
            pickupStartsAt: null,
            pickupEndsAt: null,
            note: input.note?.trim() || null,
            requestKey: input.requestKey,
          },
          { client: trx }
        )

        if (input.returnMethod === ReturnMethod.DELIVERY) {
          if (savedDeliveryAddress) {
            await OrderAddress.create(
              this.#copyAddress(order, savedDeliveryAddress, OrderAddressKind.DELIVERY),
              { client: trx }
            )
          } else if (typedDeliveryAddress) {
            await OrderAddress.create(
              {
                orderId: order.id,
                kind: OrderAddressKind.DELIVERY,
                label: 'Alamat antar',
                recipientName: customer.fullName,
                recipientPhone: customer.phone,
                addressText: typedDeliveryAddress.addressText,
                details: typedDeliveryAddress.details,
                lat: typedDeliveryAddress.lat,
                lng: typedDeliveryAddress.lng,
                street: typedDeliveryAddress.street,
                kelurahan: typedDeliveryAddress.kelurahan,
                kecamatan: typedDeliveryAddress.kecamatan,
                city: typedDeliveryAddress.city,
              },
              { client: trx }
            )
          }
        }

        const itemRows: Array<{
          orderId: number
          phase: OrderItemPhase
          itemKind: ItemKind
          type: string
        }> = []
        const counts: Array<[ItemKind, number, string]> = [
          [ItemKind.SHOE, input.shoeCount, 'Sepatu'],
          [ItemKind.BAG, input.bagCount, 'Tas'],
          [ItemKind.HELMET, input.helmetCount, 'Helm'],
        ]
        for (const [kind, count, defaultType] of counts) {
          for (let i = 0; i < count; i += 1) {
            itemRows.push({
              orderId: order.id,
              phase: OrderItemPhase.DECLARED,
              itemKind: kind,
              type: defaultType,
            })
          }
        }
        await OrderItem.createMany(itemRows, { client: trx })

        for (const file of input.photos) {
          const photo = await this.proofPhotos.storeUploadedPhoto(
            order,
            actor,
            PhotoKind.INTAKE,
            file,
            trx
          )
          storedPaths.push(photo.diskPath)
        }

        await OrderEvent.create(
          {
            orderId: order.id,
            status: OrderStatus.IN_INSPECTION,
            actorId: actor.id,
            note: 'Pesanan walk-in diterima di toko',
          },
          { client: trx }
        )

        await ActivityLog.create(
          {
            userId: actor.id,
            orderId: order.id,
            category: ActivityCategory.ORDER,
            action: 'orders.walk_in',
            description: `${order.number()}: pesanan walk-in diterima`,
            isSensitive: false,
          },
          { client: trx }
        )

        signalOrderChanged(
          order.id,
          { status: OrderStatus.IN_INSPECTION, channels: ['staff_queues', 'admin_orders'] },
          trx
        )

        return { order, created: true }
      })
    } catch (error) {
      for (const diskPath of storedPaths) {
        await this.proofPhotos.removeStoredFile(diskPath)
      }
      throw error
    }
  }

  async #refuseOutsideArea(address: CustomerAddress, field: string, use: string) {
    const coverage = await this.areaService.checkCoverage(address.lat, address.lng)
    if (!coverage.isCovered) {
      fieldError(
        field,
        `Alamat ${use} "${address.label}" di luar area layanan. Ubah titiknya di Alamat atau pilih alamat lain.`,
        'area.outside'
      )
    }
  }

  #copyAddress(order: Order, address: CustomerAddress, kind: OrderAddressKind) {
    return {
      orderId: order.id,
      kind,
      label: address.label,
      recipientName: address.recipientName,
      recipientPhone: address.recipientPhone,
      addressText: address.addressText,
      details: address.details,
      lat: address.lat,
      lng: address.lng,
      street: address.street,
      kelurahan: address.kelurahan,
      kecamatan: address.kecamatan,
      city: address.city,
    }
  }

  // MSG-1.1. A failed or crashing send is logged and never fails the order (MSG-3).
  async #sendOrderReceived(user: User, order: Order) {
    try {
      await this.whatsapp.sendMessage(
        user.phone,
        orderReceivedText(user.fullName, {
          id: order.id,
          number: order.number(),
          pickupDate: order.pickupDate!,
          pickupStartsAt: order.pickupStartsAt!,
          pickupEndsAt: order.pickupEndsAt!,
        }),
        'order_received'
      )
    } catch (error) {
      logger.error({ err: error, orderId: order.id }, 'Order received message failed')
    }
  }

  /**
   * Lists all orders for the owner console with stage, source, normalized phone / order-number /
   * name search, and server-side pagination (OWN-3).
   */
  async listOwnerOrders(options: {
    stage?: string | null
    source?: string | null
    search?: string | null
    customerId?: number | null
    page?: number
    perPage?: number
  }): Promise<OwnerOrderListPage> {
    const page = Math.max(1, options.page ?? 1)
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 25))
    const stage =
      options.stage && VALID_STAGES.has(options.stage) ? (options.stage as OrderStage) : null
    const source =
      options.source && VALID_SOURCES.has(options.source) ? (options.source as OrderSource) : null
    const search = options.search?.trim() ?? ''
    const filteredCustomerRecord =
      options.customerId && Number.isInteger(options.customerId) && options.customerId > 0
        ? await User.query().select('id', 'fullName').where('id', options.customerId).first()
        : null
    const filteredCustomer = filteredCustomerRecord
      ? { id: filteredCustomerRecord.id, fullName: filteredCustomerRecord.fullName }
      : null

    const nowJakarta = DateTime.now().setZone(ZONE)
    // Shared base query with customer, source & search filters (ignoring stage) so stageCounts and list always agree.
    const baseQuery = Order.query()
    if (filteredCustomer) {
      baseQuery.where('user_id', filteredCustomer.id)
    }
    if (source) {
      baseQuery.where('source', source)
    }
    if (search.length > 0) {
      const orderIdMatch = parseOrderSearchId(search)
      const normalizedPhone = normalizePhone(search)
      baseQuery.where((builder) => {
        builder.whereHas('user', (userQuery) => {
          userQuery.whereILike('full_name', `%${search}%`)
          if (normalizedPhone.length >= 3) {
            userQuery.orWhere('phone', 'like', `%${normalizedPhone}%`)
          }
        })
        if (orderIdMatch !== null) {
          builder.orWhere('orders.id', orderIdMatch)
        }
      })
    }

    const stageRows = await baseQuery
      .clone()
      .select('status')
      .count('* as total')
      .groupBy('status')
      .pojo<{ status: OrderStatus; total: string | number }>()

    const stageCounts: { all: number } & Record<OrderStage, number> = {
      all: 0,
      [OrderStage.JEMPUT]: 0,
      [OrderStage.PERIKSA]: 0,
      [OrderStage.BAYAR]: 0,
      [OrderStage.CUCI]: 0,
      [OrderStage.ANTAR]: 0,
      [OrderStage.SELESAI]: 0,
      [OrderStage.BATAL]: 0,
    }
    for (const row of stageRows) {
      const count = Number(row.total ?? 0)
      stageCounts.all += count
      stageCounts[OrderStageOf[row.status]] += count
    }

    const listQuery = baseQuery
      .clone()
      .preload('user')
      .preload('bills', (billQuery) => {
        billQuery.whereNull('replacedAt').orderBy('id', 'desc')
      })
      .preload('payments', (paymentQuery) => {
        paymentQuery.orderBy('id', 'desc')
      })
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')

    if (stage) {
      listQuery.whereIn('status', statusesForStage(stage))
    }

    const paginated = await listQuery.paginate(page, perPage)
    const items: OwnerOrderListItem[] = paginated.all().map((order) => {
      const activeBill = order.bills[0] ?? null
      const latestPayment =
        order.payments.find((p) => p.status === PaymentStatus.PAID) ?? order.payments[0] ?? null
      const createdJakarta = order.createdAt.setZone(ZONE).setLocale('id')
      const orderSource = order.source as OrderSource
      return {
        id: order.id,
        number: order.number(),
        status: order.status,
        statusLabel: OrderStatusLabel[order.status],
        stage: OrderStageOf[order.status],
        source: orderSource,
        sourceLabel: OrderSourceLabel[orderSource],
        customerId: order.userId,
        customerName: order.user.fullName,
        customerPhoneMasked: maskPhone(order.user.phone),
        isRegisteredCustomer: order.user.isRegistered(),
        billTotal: activeBill ? activeBill.total : null,
        paymentStatus: latestPayment ? (latestPayment.status as PaymentStatus) : null,
        paymentStatusLabel: latestPayment
          ? PaymentStatusLabel[latestPayment.status as PaymentStatus]
          : null,
        createdAtIso: order.createdAt.toISO() ?? '',
        createdAtLabel: createdJakarta.toFormat('d LLL yyyy, HH.mm'),
        shortCreatedAtLabel: shortJakartaTime(createdJakarta, nowJakarta, {
          includeDayForToday: true,
          includeTimeForYesterday: true,
        }),
      }
    })

    return {
      items,
      filteredCustomer,
      stageCounts,
      meta: {
        total: paginated.total,
        perPage: paginated.perPage,
        currentPage: paginated.currentPage,
        lastPage: paginated.lastPage,
      },
    }
  }

  /**
   * Loads full order detail plus the customer's past order history for `/admin/pesanan/:id` (OWN-3).
   */
  async getOwnerOrderDetail(orderId: number): Promise<OwnerOrderDetail> {
    const order = await Order.query()
      .where('id', orderId)
      .preload('user')
      .preload('tripStaff')
      .preload('addresses')
      .preload('items', (q) => q.orderBy('id', 'asc'))
      .preload('events', (q) =>
        q.preload('actor').orderBy('createdAt', 'desc').orderBy('id', 'desc')
      )
      .preload('photos', (q) => q.orderBy('id', 'asc'))
      .preload('bills', (q) =>
        q.preload('lines', (lq) => lq.orderBy('id', 'asc')).orderBy('id', 'desc')
      )
      .preload('payments', (q) => q.preload('recordedBy').orderBy('id', 'desc'))
      .firstOrFail()

    const historyQuery = Order.query().where('userId', order.userId).whereNot('id', order.id)
    const historyCountRow = await historyQuery.clone().count('* as total').first()
    const customerHistoryCount = Number(historyCountRow?.$extras.total ?? 0)
    const historyRows = await historyQuery
      .clone()
      .preload('bills', (q) => q.whereNull('replacedAt').orderBy('id', 'desc'))
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .limit(5)

    const activeBill = order.bills.find((b) => b.replacedAt === null) ?? null
    const pickupScheduleLabel =
      order.pickupDate && order.pickupStartsAt && order.pickupEndsAt
        ? `${order.pickupDate.setZone(ZONE).setLocale('id').toFormat('cccc, d LLL yyyy')}, ${order.pickupStartsAt.slice(0, 5)}–${order.pickupEndsAt.slice(0, 5)}`
        : null

    const orderSource = order.source as OrderSource
    const returnMethod = order.returnMethod as ReturnMethod

    return {
      id: order.id,
      number: order.number(),
      status: order.status,
      statusLabel: OrderStatusLabel[order.status],
      stage: OrderStageOf[order.status],
      source: orderSource,
      sourceLabel: OrderSourceLabel[orderSource],
      returnMethod,
      returnMethodLabel: ReturnMethodLabel[returnMethod],
      note: order.note,
      canCancel: order.status !== OrderStatus.COMPLETED && order.status !== OrderStatus.CANCELLED,
      tripStaffName: order.tripStaff?.fullName ?? null,
      pickupScheduleLabel,
      deliveredToName: order.deliveredToName,
      createdAtLabel: order.createdAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm'),
      customer: {
        id: order.user.id,
        fullName: order.user.fullName,
        phoneMasked: maskPhone(order.user.phone),
        isRegistered: order.user.isRegistered(),
      },
      addresses: order.addresses.map((address) => ({
        id: address.id,
        kind: address.kind,
        label: address.label,
        recipientName: address.recipientName,
        recipientPhoneMasked: maskPhone(address.recipientPhone),
        addressText: address.addressText,
        kecamatan: address.kecamatan,
        city: address.city,
      })),
      declaredItems: order.items
        .filter((item) => item.phase === OrderItemPhase.DECLARED)
        .map((item) => ({
          id: item.id,
          itemKind: item.itemKind,
          itemKindLabel: ItemKindLabel[item.itemKind],
          type: item.type ?? '',
          brand: item.brand,
          size: item.size ?? '',
        })),
      inspectedItems: order.items
        .filter((item) => item.phase === OrderItemPhase.INSPECTED)
        .map((item) => ({
          id: item.id,
          itemKind: item.itemKind,
          itemKindLabel: ItemKindLabel[item.itemKind],
          name: item.name ?? item.type ?? '',
          size: item.size || null,
          conditionNote: item.conditionNote,
        })),
      activeBill: activeBill
        ? {
            id: activeBill.id,
            total: activeBill.total,
            lines: activeBill.lines.map((line) => ({
              id: line.id,
              orderItemId: line.orderItemId,
              serviceName: line.serviceName,
              serviceType: line.serviceType,
              listedPrice: line.listedPrice,
              chargedPrice: line.chargedPrice,
            })),
          }
        : null,
      payments: order.payments.map((payment) => ({
        id: payment.id,
        method: payment.method,
        methodLabel: PaymentMethodLabel[payment.method as PaymentMethod] ?? payment.method,
        channel: payment.channel,
        status: payment.status as PaymentStatus,
        statusLabel: PaymentStatusLabel[payment.status as PaymentStatus],
        amount: payment.amount,
        settledAmount: payment.settledAmount,
        paidAtLabel: payment.paidAt
          ? payment.paidAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm')
          : null,
        createdAtLabel: payment.createdAt
          .setZone(ZONE)
          .setLocale('id')
          .toFormat('d LLL yyyy, HH.mm'),
        note: payment.note,
        recordedByName: payment.recordedBy?.fullName ?? null,
      })),
      events: order.events.map((event) => {
        const createdJakarta = event.createdAt.setZone(ZONE).setLocale('id')
        return {
          id: event.id,
          status: event.status,
          statusLabel: OrderStatusLabel[event.status],
          actorName: event.actor?.fullName ?? 'Sistem',
          note: event.note,
          createdAtLabel: createdJakarta.toFormat('d LLL yyyy, HH.mm'),
          shortCreatedAtLabel: shortJakartaTime(createdJakarta, DateTime.now().setZone(ZONE), {
            includeDayForToday: true,
            includeTimeForYesterday: true,
            includeTimeForOlder: true,
          }),
        }
      }),
      photos: order.photos.map((photo) => ({
        id: photo.id,
        kind: photo.kind,
        kindLabel: PhotoKindLabel[photo.kind],
        createdAtLabel: photo.createdAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm'),
        hasFile: photo.prunedAt === null && photo.diskPath !== null,
      })),
      customerHistoryCount,
      customerHistory: historyRows.map((row) => ({
        id: row.id,
        number: row.number(),
        status: row.status,
        statusLabel: OrderStatusLabel[row.status],
        stage: OrderStageOf[row.status],
        sourceLabel: OrderSourceLabel[row.source as OrderSource],
        billTotal: row.bills[0]?.total ?? null,
        createdAtLabel: row.createdAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm'),
      })),
    }
  }

  /**
   * Owner-only cancellation from any status except `completed` or `cancelled` (ORD-3, OWN-3).
   * Clears active trips, marks `paid` payments `refund_due` (PAY-7), cancels live QRIS after
   * commit (PAY-4), and sends MSG-1.5 only if the customer was already told about the order.
   */
  async cancelOrderByOwner(
    owner: User,
    orderId: number,
    reason: string
  ): Promise<OwnerCancelResult> {
    if (!owner.canAccessAdmin()) {
      throw new Exception('Hanya pemilik yang dapat membatalkan pesanan ini.', { status: 403 })
    }

    // Lazy imports break circular DI/ESM cycles with PaymentService and TripService (D127).
    const { default: PaymentService } = await import('#services/payment_service')
    const { default: TripService } = await import('#services/trip_service')
    const paymentService = await app.container.make(PaymentService)

    const { orderNumber, customerPhone, shouldNotify } = await db.transaction(
      async (transaction) => {
        const locked = await Order.query({ client: transaction })
          .where('id', orderId)
          .preload('user')
          .forUpdate()
          .firstOrFail()

        if (locked.status === OrderStatus.COMPLETED || locked.status === OrderStatus.CANCELLED) {
          throw new Exception(
            `Pesanan ${locked.number()} sudah ${OrderStatusLabel[locked.status].toLowerCase()} dan tidak bisa dibatalkan.`,
            { status: 409 }
          )
        }

        const paidPayments = await Payment.query({ client: transaction })
          .where('order_id', locked.id)
          .where('status', PaymentStatus.PAID)
          .forUpdate()

        // Decide MSG-1.5 eligibility BEFORE moving paid payments to refund_due.
        const notify = locked.source === OrderSource.ONLINE || paidPayments.length > 0

        await this.transitionOrder(
          locked,
          OrderStatus.CANCELLED,
          { actor: owner, note: reason },
          transaction
        )

        for (const paidPayment of paidPayments) {
          await paymentService.transitionPayment(
            paidPayment,
            PaymentStatus.REFUND_DUE,
            { actor: owner, note: reason },
            transaction
          )
        }

        return {
          orderNumber: locked.number(),
          customerPhone: locked.user?.phone ?? null,
          shouldNotify: notify,
        }
      }
    )

    TripService.clearPlanCache()
    await paymentService.cancelLiveQrisPayments(orderId, reason, owner)

    let whatsappUrl: string | null = null
    if (shouldNotify && customerPhone) {
      const text = cancelledByShopText({ id: orderId, number: orderNumber }, reason)
      if (this.whatsapp.isEnabled()) {
        try {
          await this.whatsapp.sendMessage(customerPhone, text, 'cancelled_by_shop')
        } catch (error) {
          logger.error({ err: error, orderId }, 'Cancelled-by-shop message failed')
        }
      } else {
        whatsappUrl = whatsappMessageUrl(customerPhone, text)
      }
    }

    return {
      orderId,
      orderNumber,
      ok: true,
      message: `${orderNumber} dibatalkan.`,
      whatsappUrl,
    }
  }

  /**
   * Cancels multiple orders one-by-one so each order commits with its own QRIS cleanup and
   * per-order notification outcome (OWN-3, MSG-1.5).
   */
  async bulkCancelOrdersByOwner(
    owner: User,
    orderIds: number[],
    reason: string
  ): Promise<OwnerCancelResult[]> {
    const uniqueIds = [...new Set(orderIds)]
    const results: OwnerCancelResult[] = []

    for (const id of uniqueIds) {
      try {
        results.push(await this.cancelOrderByOwner(owner, id, reason))
      } catch (error) {
        results.push({
          orderId: id,
          orderNumber: `UMC-${String(id).padStart(5, '0')}`,
          ok: false,
          message:
            error instanceof Exception || error instanceof Error
              ? error.message
              : 'Gagal membatalkan pesanan.',
          whatsappUrl: null,
        })
      }
    }

    return results
  }

  /**
   * Moves multiple orders all-or-nothing, strictly limited to `picked_up -> in_inspection`
   * and `ready_for_collection -> completed` (OWN-3).
   */
  async bulkMoveOrdersByOwner(
    owner: User,
    orderIds: number[],
    targetStatus: typeof OrderStatus.IN_INSPECTION | typeof OrderStatus.COMPLETED
  ): Promise<number> {
    if (!owner.canAccessAdmin()) {
      throw new Exception('Hanya pemilik yang dapat memindahkan pesanan.', { status: 403 })
    }

    const expectedSource =
      targetStatus === OrderStatus.IN_INSPECTION
        ? OrderStatus.PICKED_UP
        : targetStatus === OrderStatus.COMPLETED
          ? OrderStatus.READY_FOR_COLLECTION
          : null

    if (!expectedSource) {
      throw new Exception('Tujuan pindah massal tidak diizinkan.', { status: 409 })
    }

    const uniqueIds = [...new Set(orderIds)]
    const { default: TripService } = await import('#services/trip_service')

    const movedCount = await db.transaction(async (transaction) => {
      const lockedOrders = await Order.query({ client: transaction })
        .whereIn('id', uniqueIds)
        .forUpdate()

      if (lockedOrders.length !== uniqueIds.length) {
        throw new Exception('Sebagian pesanan tidak ditemukan.', { status: 404 })
      }

      const invalid = lockedOrders.find((order) => order.status !== expectedSource)
      if (invalid) {
        throw new Exception(
          `Pesanan ${invalid.number()} berstatus "${OrderStatusLabel[invalid.status]}", harus "${OrderStatusLabel[expectedSource]}".`,
          { status: 409 }
        )
      }

      for (const order of lockedOrders) {
        await this.transitionOrder(order, targetStatus, { actor: owner }, transaction)
      }

      return lockedOrders.length
    })

    TripService.clearPlanCache()
    return movedCount
  }

  /**
   * Lists the signed-in staff member's own order work from the last 7 Asia/Jakarta days,
   * paginated server-side (STAFF-16, D164).
   */
  async listStaffHistory(
    actorId: number,
    options: { page?: number; perPage?: number } = {}
  ): Promise<{
    items: {
      id: number
      orderId: number
      orderNumber: string
      orderSource: OrderSource
      orderSourceLabel: string
      status: OrderStatus
      statusLabel: string
      note: string | null
      customerName: string
      itemCount: number
      returnMethod: ReturnMethod
      createdAtIso: string
      dayLabel: string
      timeLabel: string
    }[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }> {
    const page = Math.max(1, options.page ?? 1)
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 25))
    const since = DateTime.now()
      .setZone('Asia/Jakarta')
      .minus({ days: 6 })
      .startOf('day')
      .toJSDate()

    const paginated = await OrderEvent.query()
      .where('actor_id', actorId)
      .where('created_at', '>=', since)
      .preload('order', (order) => order.preload('user').preload('items'))
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .paginate(page, perPage)

    const today = DateTime.now().setZone('Asia/Jakarta').startOf('day')
    const items = paginated.all().map((event) => {
      const jakarta = event.createdAt.setZone('Asia/Jakarta')
      const source = event.order.source as OrderSource
      const daysAgo = today.diff(jakarta.startOf('day'), 'days').days
      // Inspected items once there are any, the declared ones before that.
      const inspected = event.order.items.filter((item) => item.phase === OrderItemPhase.INSPECTED)
      return {
        id: event.id,
        orderId: event.orderId,
        orderNumber: event.order.number(),
        orderSource: source,
        orderSourceLabel: OrderSourceLabel[source],
        status: event.status as OrderStatus,
        statusLabel: OrderStatusLabel[event.status as OrderStatus],
        note: event.note,
        customerName: event.order.customerName(),
        itemCount: inspected.length || event.order.items.length,
        returnMethod: event.order.returnMethod as ReturnMethod,
        createdAtIso: event.createdAt.toISO() ?? '',
        dayLabel:
          daysAgo === 0
            ? 'Hari ini'
            : daysAgo === 1
              ? 'Kemarin'
              : jakarta.setLocale('id').toFormat('d LLL'),
        timeLabel: jakarta.toFormat('HH.mm'),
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
}
