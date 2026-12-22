import { inject } from '@adonisjs/core'
import { ActivityCategory } from '#enums/activity_category_enum'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import { Exception } from '@adonisjs/core/exceptions'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PhotoKind } from '#enums/photo_kind_enum'
import { Role } from '#enums/role_enum'
import { type SkipReason, SkipReasonLabel } from '#enums/skip_reason_enum'
import { type GeoPoint, estimateStraightLineRoute, haversineMeters } from '#helpers/geo'
import { ZONE, displayTime } from '#helpers/opening_hours'
import { courierOnTheWayText } from '#helpers/order_messages'
import ActivityLog from '#models/activity_log'
import Order from '#models/order'
import type OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import type User from '#models/user'
import OrderService from '#services/order_service'
import RoutingService from '#services/routing_service'
import ProofPhotoService from '#services/proof_photo_service'
import SettingService from '#services/setting_service'
import WhatsAppService from '#services/whatsapp_service'

export type TripQueue = 'pickup' | 'delivery'

type QueueConfig = {
  waitingStatus: OrderStatus
  activeStatus: OrderStatus
  finishedStatus: OrderStatus
  addressKind: OrderAddressKind
  photoKind: PhotoKind
  label: string
}

const QUEUE_CONFIG: Record<TripQueue, QueueConfig> = {
  pickup: {
    waitingStatus: OrderStatus.AWAITING_PICKUP,
    activeStatus: OrderStatus.COURIER_EN_ROUTE,
    finishedStatus: OrderStatus.PICKED_UP,
    addressKind: OrderAddressKind.PICKUP,
    photoKind: PhotoKind.PICKUP,
    label: 'jemput',
  },
  delivery: {
    waitingStatus: OrderStatus.READY_FOR_DELIVERY,
    activeStatus: OrderStatus.IN_DELIVERY,
    finishedStatus: OrderStatus.COMPLETED,
    addressKind: OrderAddressKind.DELIVERY,
    photoKind: PhotoKind.DELIVERY,
    label: 'antar',
  },
}

const WORKSHOP_STATUSES: readonly OrderStatus[] = [
  OrderStatus.PICKED_UP,
  OrderStatus.IN_INSPECTION,
  OrderStatus.AWAITING_PAYMENT,
  OrderStatus.IN_CLEANING,
  OrderStatus.READY_FOR_COLLECTION,
]

export type QueueStopEntry = {
  order: Order
  address: OrderAddress
  isSkippedToday: boolean
  estimatedSecondsFromPrevious: number | null
  estimatedMetersFromPrevious: number | null
  isEstimate: boolean
}

export type QueueBlock = {
  key: string
  label: string
  isOverdue: boolean
  stops: QueueStopEntry[]
}

export type QueuePlanResult = {
  queue: TripQueue
  origin: GeoPoint
  originSource: 'gps' | 'shop'
  isOptimized: boolean
  activeTrip: Order | null
  blocks: QueueBlock[]
}

export type StaffNextAction =
  | { kind: 'active_pickup'; orderId: number; orderNumber: string }
  | { kind: 'active_delivery'; orderId: number; orderNumber: string }
  | { kind: 'pickup_queue'; count: number }
  | { kind: 'workshop_queue'; count: number }
  | { kind: 'delivery_queue'; count: number }

export type StaffHomeSummary = {
  counts: {
    pickup: number
    workshop: number
    delivery: number
  }
  activePickup: Order | null
  activeDelivery: Order | null
  nextAction: StaffNextAction | null
}

type CachedPlan = {
  signature: string
  origin: GeoPoint
  originSource: 'gps' | 'shop'
  expiresAt: number
  isOptimized: boolean
  blocks: QueueBlock[]
}

const PLAN_CACHE_TTL_MS = 5 * 60 * 1000
const ORIGIN_DRIFT_THRESHOLD_METERS = 200

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const record = error as { code?: unknown; cause?: { code?: unknown } }
  return record.code === '23505' || record.cause?.code === '23505'
}

// Courier trips (STAFF-2..STAFF-7, MSG-1.2). Enforces one active pickup and one active delivery
// across the whole team (DB partial unique index + row lock), orders queues via OSRM `/table`
// with greedy nearest-neighbor, and caches each staff member's plan in memory.
@inject()
export default class TripService {
  protected static planCache = new Map<string, CachedPlan>()

  static clearPlanCache() {
    TripService.planCache.clear()
  }

  constructor(
    protected orderService: OrderService,
    protected routing: RoutingService,
    protected proofPhotos: ProofPhotoService,
    protected settings: SettingService,
    protected whatsapp: WhatsAppService
  ) {}

  async getStaffHomeSummary(staff: User): Promise<StaffHomeSummary> {
    // One query after another: queries inside a transaction share one connection (D141).
    const pickupCountRow = await Order.query()
      .whereIn('status', [OrderStatus.AWAITING_PICKUP, OrderStatus.COURIER_EN_ROUTE])
      .count('* as total')
      .first()
    const workshopCountRow = await Order.query()
      .whereIn('status', [...WORKSHOP_STATUSES])
      .count('* as total')
      .first()
    const deliveryCountRow = await Order.query()
      .whereIn('status', [OrderStatus.READY_FOR_DELIVERY, OrderStatus.IN_DELIVERY])
      .count('* as total')
      .first()
    const activePickup = await Order.query()
      .where('status', OrderStatus.COURIER_EN_ROUTE)
      .preload('tripStaff')
      .preload('addresses')
      .preload('events', (events) => events.orderBy('created_at', 'asc').orderBy('id', 'asc'))
      .first()
    const activeDelivery = await Order.query()
      .where('status', OrderStatus.IN_DELIVERY)
      .preload('tripStaff')
      .preload('addresses')
      .preload('events', (events) => events.orderBy('created_at', 'asc').orderBy('id', 'asc'))
      .first()

    const counts = {
      pickup: Number(pickupCountRow?.$extras.total ?? 0),
      workshop: Number(workshopCountRow?.$extras.total ?? 0),
      delivery: Number(deliveryCountRow?.$extras.total ?? 0),
    }

    let nextAction: StaffNextAction | null = null
    if (activePickup && activePickup.tripStaffId === staff.id) {
      nextAction = {
        kind: 'active_pickup',
        orderId: activePickup.id,
        orderNumber: activePickup.number(),
      }
    } else if (activeDelivery && activeDelivery.tripStaffId === staff.id) {
      nextAction = {
        kind: 'active_delivery',
        orderId: activeDelivery.id,
        orderNumber: activeDelivery.number(),
      }
    } else if (counts.pickup > 0) {
      nextAction = { kind: 'pickup_queue', count: counts.pickup }
    } else if (counts.workshop > 0) {
      nextAction = { kind: 'workshop_queue', count: counts.workshop }
    } else if (counts.delivery > 0) {
      nextAction = { kind: 'delivery_queue', count: counts.delivery }
    }

    return {
      counts,
      activePickup,
      activeDelivery,
      nextAction,
    }
  }

  // The first stop of this staff member's queue plan (STAFF-6) as the queue page last cached it, for
  // the Beranda band: no route call of its own. Nothing when the plan has expired or that order has
  // left the queue since.
  async cachedFirstStop(
    staff: User,
    queue: TripQueue
  ): Promise<{ block: QueueBlock; stop: QueueStopEntry } | null> {
    const cached = TripService.planCache.get(`${staff.id}:${queue}`)
    const block = cached && cached.expiresAt > Date.now() ? cached.blocks[0] : undefined
    const stop = block?.stops[0]
    if (!block || !stop) {
      return null
    }
    const current = await Order.find(stop.order.id)
    return current?.status === QUEUE_CONFIG[queue].waitingStatus ? { block, stop } : null
  }

  async listQueue(
    staff: User,
    queue: TripQueue,
    options: { staffPosition?: GeoPoint | null; forceRefresh?: boolean; now?: DateTime } = {}
  ): Promise<QueuePlanResult> {
    const config = QUEUE_CONFIG[queue]
    const now = (options.now ?? DateTime.now()).setZone(ZONE)
    const todayIso = now.toISODate()!
    const startOfToday = now.startOf('day')

    const origin = await this.#resolveOrigin(options.staffPosition)
    const originSource: 'gps' | 'shop' = options.staffPosition ? 'gps' : 'shop'

    const activeTrip = await Order.query()
      .where('status', config.activeStatus)
      .preload('tripStaff')
      .preload('addresses')
      .first()
    const waitingOrders = await Order.query()
      .where('status', config.waitingStatus)
      .preload('addresses')
      .preload('items')
      .preload('events', (events) => events.orderBy('created_at', 'asc').orderBy('id', 'asc'))
      .orderBy('pickup_date', 'asc')
      .orderBy('pickup_starts_at', 'asc')
      .orderBy('id', 'asc')

    const signature = [
      queue,
      todayIso,
      ...waitingOrders.map(
        (order) => `${order.id}:${order.updatedAt.toMillis()}:${order.events.length}`
      ),
    ].join('|')

    const cacheKey = `${staff.id}:${queue}`
    const cached = TripService.planCache.get(cacheKey)
    if (
      cached &&
      !options.forceRefresh &&
      cached.signature === signature &&
      cached.originSource === originSource &&
      cached.expiresAt > Date.now() &&
      haversineMeters(cached.origin, origin) <= ORIGIN_DRIFT_THRESHOLD_METERS
    ) {
      return {
        queue,
        origin: cached.origin,
        originSource: cached.originSource,
        isOptimized: cached.isOptimized,
        activeTrip,
        blocks: cached.blocks,
      }
    }

    const { blocks, isOptimized } =
      queue === 'pickup'
        ? await this.#buildPickupBlocks(waitingOrders, origin, todayIso, startOfToday)
        : await this.#buildDeliveryBlocks(waitingOrders, origin, startOfToday)

    TripService.planCache.set(cacheKey, {
      signature,
      origin,
      originSource,
      expiresAt: Date.now() + PLAN_CACHE_TTL_MS,
      isOptimized,
      blocks,
    })

    return {
      queue,
      origin,
      originSource,
      isOptimized,
      activeTrip,
      blocks,
    }
  }

  async getActiveTrip(
    staff: User,
    queue: TripQueue,
    options: { staffPosition?: GeoPoint | null } = {}
  ) {
    const config = QUEUE_CONFIG[queue]
    const order = await Order.query()
      .where('status', config.activeStatus)
      .preload('tripStaff')
      .preload('user')
      .preload('addresses')
      .preload('items')
      .preload('photos')
      .first()

    if (!order) {
      return null
    }

    const address = order.addresses.find((entry) => entry.kind === config.addressKind)
    if (!address) {
      throw new Exception('Alamat tugas tidak ditemukan.', { status: 500 })
    }

    const origin = await this.#resolveOrigin(options.staffPosition)
    const destination: GeoPoint = { lat: address.lat, lng: address.lng }
    const routeResult = await this.routing.route(origin, destination)
    const route = routeResult
      ? { ...routeResult, isEstimate: false as const }
      : estimateStraightLineRoute(origin, destination)

    return {
      queue,
      order,
      address,
      origin,
      originSource: options.staffPosition ? ('gps' as const) : ('shop' as const),
      destination,
      route,
      canAct: order.tripStaffId === staff.id || staff.role === Role.ADMIN,
      hasArrived: order.tripArrivedAt !== null,
    }
  }

  // STAFF-3, MSG-1.2: starts a pickup or delivery trip, holding the single team-wide active slot.
  async startTrip(staff: User, queue: TripQueue, orderId: number): Promise<Order> {
    const config = QUEUE_CONFIG[queue]

    let started: Order
    try {
      started = await db.transaction(async (transaction) => {
        const existingActive = await Order.query({ client: transaction })
          .where('status', config.activeStatus)
          .preload('tripStaff')
          .first()
        if (existingActive) {
          const holder = existingActive.tripStaff?.fullName ?? 'staf lain'
          throw new Exception(
            `Tugas ${config.label} sedang dipegang oleh ${holder} (${existingActive.number()}).`,
            { status: 409 }
          )
        }

        const locked = await Order.query({ client: transaction })
          .where('id', orderId)
          .preload('user')
          .forUpdate()
          .firstOrFail()

        if (locked.status !== config.waitingStatus) {
          throw new Exception(
            `Pesanan ${locked.number()} tidak berada di antrean ${config.label}.`,
            { status: 409 }
          )
        }

        await this.orderService.transitionOrder(
          locked,
          config.activeStatus,
          { actor: staff },
          transaction
        )
        await locked
          .useTransaction(transaction)
          .merge({ tripStaffId: staff.id, tripArrivedAt: null })
          .save()

        return locked
      })
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new Exception(`Tugas ${config.label} sedang dipegang oleh staf lain.`, {
          status: 409,
        })
      }
      throw error
    }

    this.#invalidateQueueCache(queue)

    if (queue === 'pickup') {
      await this.#sendCourierOnTheWay(started)
    }

    return started
  }

  // STAFF-4: marks arrival once per active trip, logged to timeline and activity_logs.
  async markArrived(staff: User, queue: TripQueue, orderId: number): Promise<Order> {
    const config = QUEUE_CONFIG[queue]

    return db.transaction(async (transaction) => {
      const locked = await Order.query({ client: transaction })
        .where('id', orderId)
        .forUpdate()
        .firstOrFail()

      if (locked.status !== config.activeStatus) {
        throw new Exception(`Pesanan ${locked.number()} tidak sedang dalam perjalanan.`, {
          status: 409,
        })
      }
      this.#authorizeTripActor(staff, locked)

      if (locked.tripArrivedAt !== null) {
        throw new Exception('Kedatangan sudah dicatat untuk tugas ini.', { status: 409 })
      }

      const now = DateTime.now()
      await locked.useTransaction(transaction).merge({ tripArrivedAt: now }).save()

      await OrderEvent.create(
        {
          orderId: locked.id,
          status: locked.status,
          actorId: staff.id,
          note: 'Kurir tiba di lokasi.',
        },
        { client: transaction }
      )
      await ActivityLog.create(
        {
          userId: staff.id,
          orderId: locked.id,
          category: ActivityCategory.ORDER,
          action: 'trips.arrived',
          description: `${locked.number()}: Kurir tiba di lokasi`,
          isSensitive: false,
        },
        { client: transaction }
      )

      return locked
    })
  }

  // STAFF-4, PHOTO-1: finishes an active trip with a required proof photo (and receiver name for
  // delivery).
  async finishTrip(
    staff: User,
    queue: TripQueue,
    orderId: number,
    photoFile: MultipartFile,
    receiverName?: string
  ): Promise<Order> {
    const config = QUEUE_CONFIG[queue]
    let storedDiskPath: string | null = null

    try {
      const finished = await db.transaction(async (transaction) => {
        const locked = await Order.query({ client: transaction })
          .where('id', orderId)
          .forUpdate()
          .firstOrFail()

        if (locked.status !== config.activeStatus) {
          throw new Exception(`Pesanan ${locked.number()} tidak sedang dalam perjalanan.`, {
            status: 409,
          })
        }
        this.#authorizeTripActor(staff, locked)

        if (locked.tripArrivedAt === null) {
          throw new Exception('Tandai sudah tiba dulu sebelum menyelesaikan tugas.', {
            status: 409,
          })
        }

        const photo = await this.proofPhotos.storeUploadedPhoto(
          locked,
          staff,
          config.photoKind,
          photoFile,
          transaction
        )
        storedDiskPath = photo.diskPath

        const trimmedReceiver = receiverName?.trim()
        const note =
          queue === 'delivery' && trimmedReceiver ? `Diterima oleh: ${trimmedReceiver}` : undefined

        await this.orderService.transitionOrder(
          locked,
          config.finishedStatus,
          { actor: staff, note },
          transaction
        )

        const updates: Partial<Order> = {
          tripStaffId: null,
          tripArrivedAt: null,
        }
        if (queue === 'delivery' && trimmedReceiver) {
          updates.deliveredToName = trimmedReceiver
        }
        await locked.useTransaction(transaction).merge(updates).save()

        return locked
      })

      this.#invalidateQueueCache(queue)
      return finished
    } catch (error) {
      if (storedDiskPath) {
        await this.proofPhotos.removeStoredFile(storedDiskPath)
      }
      throw error
    }
  }

  // STAFF-4, STAFF-5: skips an active trip with a listed reason and optional note, returning the
  // order to its queue and recording the reason on the timeline.
  async skipTrip(
    staff: User,
    queue: TripQueue,
    orderId: number,
    reason: SkipReason,
    note?: string
  ): Promise<Order> {
    const config = QUEUE_CONFIG[queue]

    const skipped = await db.transaction(async (transaction) => {
      const locked = await Order.query({ client: transaction })
        .where('id', orderId)
        .forUpdate()
        .firstOrFail()

      if (locked.status !== config.activeStatus) {
        throw new Exception(`Pesanan ${locked.number()} tidak sedang dalam perjalanan.`, {
          status: 409,
        })
      }
      this.#authorizeTripActor(staff, locked)

      const reasonLabel = SkipReasonLabel[reason]
      const trimmedNote = note?.trim()
      const eventNote = trimmedNote
        ? `Dilewati (${reasonLabel}): ${trimmedNote}`
        : `Dilewati: ${reasonLabel}`

      await this.orderService.transitionOrder(
        locked,
        config.waitingStatus,
        { actor: staff, note: eventNote },
        transaction
      )
      await locked
        .useTransaction(transaction)
        .merge({ tripStaffId: null, tripArrivedAt: null })
        .save()

      return locked
    })

    this.#invalidateQueueCache(queue)
    return skipped
  }

  #authorizeTripActor(staff: User, order: Order) {
    if (order.tripStaffId !== staff.id && staff.role !== Role.ADMIN) {
      throw new Exception(
        'Hanya staf yang memegang tugas ini atau pemilik yang dapat mengubahnya.',
        {
          status: 403,
        }
      )
    }
  }

  async #resolveOrigin(staffPosition?: GeoPoint | null): Promise<GeoPoint> {
    if (staffPosition) {
      return staffPosition
    }
    const store = await this.settings.getStoreSettings()
    return { lat: store.lat, lng: store.lng }
  }

  #invalidateQueueCache(queue: TripQueue) {
    const suffix = `:${queue}`
    for (const key of TripService.planCache.keys()) {
      if (key.endsWith(suffix)) {
        TripService.planCache.delete(key)
      }
    }
  }

  #isSkippedToday(order: Order, queueStatus: OrderStatus, startOfToday: DateTime): boolean {
    return order.events.some(
      (event, index) => index > 0 && event.status === queueStatus && event.createdAt >= startOfToday
    )
  }

  async #buildPickupBlocks(
    orders: Order[],
    origin: GeoPoint,
    todayIso: string,
    startOfToday: DateTime
  ): Promise<{ blocks: QueueBlock[]; isOptimized: boolean }> {
    const grouped = new Map<string, { label: string; isOverdue: boolean; orders: Order[] }>()

    for (const order of orders) {
      const dateIso = order.pickupDate!.setZone(ZONE).toISODate()!
      const isOverdue = dateIso < todayIso
      const key = isOverdue ? 'overdue' : `${dateIso}|${order.pickupStartsAt}|${order.pickupEndsAt}`

      let group = grouped.get(key)
      if (!group) {
        const label = isOverdue
          ? 'Terlambat'
          : `${order.pickupDate!.setZone(ZONE).setLocale('id').toFormat('cccc, d LLL')}, ${displayTime(order.pickupStartsAt!)}–${displayTime(order.pickupEndsAt!)}`
        group = { label, isOverdue, orders: [] }
        grouped.set(key, group)
      }
      group.orders.push(order)
    }

    const blocks: QueueBlock[] = []
    let isOptimized = true

    for (const [key, group] of grouped.entries()) {
      const ordered = await this.#orderBlockStops(
        group.orders,
        origin,
        OrderAddressKind.PICKUP,
        OrderStatus.AWAITING_PICKUP,
        startOfToday
      )
      if (!ordered.isOptimized) {
        isOptimized = false
      }
      blocks.push({
        key,
        label: group.label,
        isOverdue: group.isOverdue,
        stops: ordered.stops,
      })
    }

    return { blocks, isOptimized }
  }

  async #buildDeliveryBlocks(
    orders: Order[],
    origin: GeoPoint,
    startOfToday: DateTime
  ): Promise<{ blocks: QueueBlock[]; isOptimized: boolean }> {
    if (orders.length === 0) {
      return { blocks: [], isOptimized: true }
    }
    const ordered = await this.#orderBlockStops(
      orders,
      origin,
      OrderAddressKind.DELIVERY,
      OrderStatus.READY_FOR_DELIVERY,
      startOfToday
    )
    return {
      isOptimized: ordered.isOptimized,
      blocks: [
        {
          key: 'delivery',
          label: 'Siap Diantar',
          isOverdue: false,
          stops: ordered.stops,
        },
      ],
    }
  }

  async #orderBlockStops(
    orders: Order[],
    origin: GeoPoint,
    addressKind: OrderAddressKind,
    queueStatus: OrderStatus,
    startOfToday: DateTime
  ): Promise<{ stops: QueueStopEntry[]; isOptimized: boolean }> {
    const entries: QueueStopEntry[] = []
    for (const order of orders) {
      const address = order.addresses.find((entry) => entry.kind === addressKind)
      if (!address) {
        continue
      }
      entries.push({
        order,
        address,
        isSkippedToday: this.#isSkippedToday(order, queueStatus, startOfToday),
        estimatedSecondsFromPrevious: null,
        estimatedMetersFromPrevious: null,
        isEstimate: false,
      })
    }

    const normal = entries.filter((entry) => !entry.isSkippedToday)
    const skippedToday = entries.filter((entry) => entry.isSkippedToday)

    const orderedNormal = await this.#orderGreedyNearest(origin, normal)
    const lastOrigin =
      orderedNormal.stops.length > 0
        ? {
            lat: orderedNormal.stops.at(-1)!.address.lat,
            lng: orderedNormal.stops.at(-1)!.address.lng,
          }
        : origin
    const orderedSkipped = await this.#orderGreedyNearest(lastOrigin, skippedToday)

    return {
      stops: [...orderedNormal.stops, ...orderedSkipped.stops],
      isOptimized: orderedNormal.isOptimized && orderedSkipped.isOptimized,
    }
  }

  async #orderGreedyNearest(
    origin: GeoPoint,
    stops: QueueStopEntry[]
  ): Promise<{ stops: QueueStopEntry[]; isOptimized: boolean }> {
    if (stops.length === 0) {
      return { stops: [], isOptimized: true }
    }
    if (stops.length === 1) {
      const target = { lat: stops[0].address.lat, lng: stops[0].address.lng }
      const matrix = await this.routing.table([origin, target])
      const duration = matrix?.durations?.[0]?.[1]
      const distance = matrix?.distances?.[0]?.[1]
      if (typeof duration === 'number' && typeof distance === 'number') {
        return {
          stops: [
            {
              ...stops[0],
              estimatedSecondsFromPrevious: Math.round(duration),
              estimatedMetersFromPrevious: Math.round(distance),
              isEstimate: false,
            },
          ],
          isOptimized: true,
        }
      }
      const fallback = estimateStraightLineRoute(origin, target)
      return {
        stops: [
          {
            ...stops[0],
            estimatedSecondsFromPrevious: fallback.durationSeconds,
            estimatedMetersFromPrevious: fallback.distanceMeters,
            isEstimate: true,
          },
        ],
        isOptimized: false,
      }
    }

    const points: GeoPoint[] = [
      origin,
      ...stops.map((entry) => ({ lat: entry.address.lat, lng: entry.address.lng })),
    ]
    const matrix = await this.routing.table(points)
    if (
      !matrix ||
      matrix.durations.length !== points.length ||
      matrix.distances.length !== points.length
    ) {
      let prev = origin
      return {
        stops: stops.map((entry) => {
          const target = { lat: entry.address.lat, lng: entry.address.lng }
          const fallback = estimateStraightLineRoute(prev, target)
          prev = target
          return {
            ...entry,
            estimatedSecondsFromPrevious: fallback.durationSeconds,
            estimatedMetersFromPrevious: fallback.distanceMeters,
            isEstimate: true,
          }
        }),
        isOptimized: false,
      }
    }

    const remaining = new Set<number>(stops.map((_, index) => index))
    const ordered: QueueStopEntry[] = []
    let currentMatrixIndex = 0
    let prevPoint = origin

    while (remaining.size > 0) {
      let bestStopIndex: number | null = null
      let bestDuration = Number.POSITIVE_INFINITY
      let bestDistance: number | null = null

      for (const stopIndex of remaining) {
        const matrixIndex = stopIndex + 1
        const duration = matrix.durations[currentMatrixIndex]?.[matrixIndex]
        const distance = matrix.distances[currentMatrixIndex]?.[matrixIndex]
        if (typeof duration === 'number' && duration < bestDuration) {
          bestDuration = duration
          bestDistance = typeof distance === 'number' ? distance : null
          bestStopIndex = stopIndex
        }
      }

      if (bestStopIndex === null) {
        // Fallback for disconnected/null OSRM cell: append remaining in scheduled order.
        for (const stopIndex of remaining) {
          const entry = stops[stopIndex]
          const target = { lat: entry.address.lat, lng: entry.address.lng }
          const fallback = estimateStraightLineRoute(prevPoint, target)
          prevPoint = target
          ordered.push({
            ...entry,
            estimatedSecondsFromPrevious: fallback.durationSeconds,
            estimatedMetersFromPrevious: fallback.distanceMeters,
            isEstimate: true,
          })
        }
        return { stops: ordered, isOptimized: false }
      }

      remaining.delete(bestStopIndex)
      const picked = stops[bestStopIndex]
      const target = { lat: picked.address.lat, lng: picked.address.lng }
      const fallback = bestDistance === null ? estimateStraightLineRoute(prevPoint, target) : null
      prevPoint = target
      ordered.push({
        ...picked,
        estimatedSecondsFromPrevious: Math.round(bestDuration),
        estimatedMetersFromPrevious:
          bestDistance !== null ? Math.round(bestDistance) : fallback!.distanceMeters,
        isEstimate: bestDistance === null,
      })
      currentMatrixIndex = bestStopIndex + 1
    }

    return { stops: ordered, isOptimized: true }
  }

  // MSG-1.2: sent after commit; failures are logged and never fail the trip start (MSG-3).
  async #sendCourierOnTheWay(order: Order) {
    try {
      await this.whatsapp.sendMessage(
        order.user.phone,
        courierOnTheWayText({ id: order.id, number: order.number() }),
        'courier_en_route'
      )
    } catch (error) {
      logger.error({ err: error, orderId: order.id }, 'Courier on the way message failed')
    }
  }
}
