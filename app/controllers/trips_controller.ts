import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { ItemKindLabel } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { Role } from '#enums/role_enum'
import { SkipReasonLabel } from '#enums/skip_reason_enum'
import type { GeoPoint } from '#helpers/geo'
import { mapTiles } from '#helpers/map'
import { ZONE, displayTime } from '#helpers/opening_hours'
import { courierOnTheWayText, orderReceivedText, whatsappMessageUrl } from '#helpers/order_messages'
import { fieldError } from '#helpers/validation'
import type Order from '#models/order'
import TripService, { type TripQueue } from '#services/trip_service'
import WhatsAppService from '#services/whatsapp_service'
import {
  finishDeliveryValidator,
  queueLocationQueryValidator,
  skipTripValidator,
} from '#validators/trip_validator'

function itemSummary(order: Order): string {
  const counts = new Map<string, number>()
  for (const item of order.items) {
    const label = ItemKindLabel[item.itemKind]
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([label, count]) => `${count} ${label.toLowerCase()}`)
    .join(', ')
}

// A trip on its way for the Beranda list: who it is for, who holds it and when it left (the last
// departure; an arrival is the same status with a note).
function activeSummary(order: Order | null, queue: TripQueue, userId: number) {
  if (!order) {
    return null
  }
  const departure = order.events.findLast((event) => event.status === order.status && !event.note)
  const address = order.addresses.find(
    (entry) =>
      entry.kind === (queue === 'pickup' ? OrderAddressKind.PICKUP : OrderAddressKind.DELIVERY)
  )
  return {
    orderId: order.id,
    orderNumber: order.number(),
    status: order.status,
    recipientName: address?.recipientName ?? 'Pelanggan',
    holderName: order.tripStaff?.fullName ?? 'Staf',
    isHeldByMe: order.tripStaffId === userId,
    departedAt: departure ? departure.createdAt.setZone(ZONE).toFormat('HH.mm') : null,
  }
}

@inject()
export default class TripsController {
  constructor(
    protected trips: TripService,
    protected whatsapp: WhatsAppService
  ) {}

  async home({ auth, inertia }: HttpContext) {
    const user = auth.user!
    const summary = await this.trips.getStaffHomeSummary(user)
    const queue =
      summary.nextAction?.kind === 'pickup_queue'
        ? 'pickup'
        : summary.nextAction?.kind === 'delivery_queue'
          ? 'delivery'
          : null
    const first = queue ? await this.trips.cachedFirstStop(user, queue) : null

    return inertia.render('staff/dashboard', {
      counts: summary.counts,
      activePickup: activeSummary(summary.activePickup, 'pickup', user.id),
      activeDelivery: activeSummary(summary.activeDelivery, 'delivery', user.id),
      nextAction: summary.nextAction,
      // The band's details, from the plan the queue page cached (STAFF-6, D153).
      nextStop: first
        ? {
            recipientName: first.stop.address.recipientName,
            kecamatan: first.stop.address.kecamatan,
            blockLabel: first.block.label,
            estimatedMinutes:
              first.stop.estimatedSecondsFromPrevious !== null
                ? Math.max(1, Math.round(first.stop.estimatedSecondsFromPrevious / 60))
                : null,
            distanceMeters: first.stop.estimatedMetersFromPrevious,
            isEstimate: first.stop.isEstimate,
          }
        : null,
    })
  }

  async pickupIndex(ctx: HttpContext) {
    return this.#renderQueue(ctx, 'pickup')
  }

  async deliveryIndex(ctx: HttpContext) {
    return this.#renderQueue(ctx, 'delivery')
  }

  async pickupActive(ctx: HttpContext) {
    return this.#renderActive(ctx, 'pickup')
  }

  async deliveryActive(ctx: HttpContext) {
    return this.#renderActive(ctx, 'delivery')
  }

  async startPickup(ctx: HttpContext) {
    return this.#start(ctx, 'pickup')
  }

  async startDelivery(ctx: HttpContext) {
    return this.#start(ctx, 'delivery')
  }

  async arrivedPickup(ctx: HttpContext) {
    return this.#arrived(ctx, 'pickup')
  }

  async arrivedDelivery(ctx: HttpContext) {
    return this.#arrived(ctx, 'delivery')
  }

  async finishPickup(ctx: HttpContext) {
    return this.#finish(ctx, 'pickup')
  }

  async finishDelivery(ctx: HttpContext) {
    return this.#finish(ctx, 'delivery')
  }

  async skipPickup(ctx: HttpContext) {
    return this.#skip(ctx, 'pickup')
  }

  async skipDelivery(ctx: HttpContext) {
    return this.#skip(ctx, 'delivery')
  }

  async #parseLocation(request: HttpContext['request']): Promise<{
    staffPosition: GeoPoint | null
    forceRefresh: boolean
  }> {
    try {
      const qs = await queueLocationQueryValidator.validate(request.qs())
      const staffPosition =
        typeof qs.lat === 'number' && typeof qs.lng === 'number'
          ? { lat: qs.lat, lng: qs.lng }
          : null
      return { staffPosition, forceRefresh: qs.refresh === true }
    } catch {
      return { staffPosition: null, forceRefresh: false }
    }
  }

  async #renderQueue({ auth, request, inertia }: HttpContext, queue: TripQueue) {
    const user = auth.user!
    const { staffPosition, forceRefresh } = await this.#parseLocation(request)
    const plan = await this.trips.listQueue(user, queue, { staffPosition, forceRefresh })

    return inertia.render('staff/trips/queue', {
      queue,
      origin: plan.origin,
      originSource: plan.originSource,
      isOptimized: plan.isOptimized,
      activeTrip: plan.activeTrip
        ? {
            orderId: plan.activeTrip.id,
            orderNumber: plan.activeTrip.number(),
            holderName: plan.activeTrip.tripStaff?.fullName ?? 'Staf',
            isHeldByMe: plan.activeTrip.tripStaffId === user.id,
            canAct: plan.activeTrip.tripStaffId === user.id || user.role === Role.ADMIN,
          }
        : null,
      blocks: plan.blocks.map((block) => ({
        key: block.key,
        label: block.label,
        isOverdue: block.isOverdue,
        stops: block.stops.map((stop) => ({
          orderId: stop.order.id,
          orderNumber: stop.order.number(),
          pickupDateLabel: stop.order.pickupDate
            ? stop.order.pickupDate.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy')
            : 'Walk-in',
          pickupSlotLabel:
            stop.order.pickupStartsAt && stop.order.pickupEndsAt
              ? `${displayTime(stop.order.pickupStartsAt)}–${displayTime(stop.order.pickupEndsAt)}`
              : 'Diantar ke alamat',
          recipientName: stop.address.recipientName,
          addressText: stop.address.addressText,
          kecamatan: stop.address.kecamatan,
          city: stop.address.city,
          itemSummary: itemSummary(stop.order),
          isSkippedToday: stop.isSkippedToday,
          estimatedMinutes:
            stop.estimatedSecondsFromPrevious !== null
              ? Math.max(1, Math.round(stop.estimatedSecondsFromPrevious / 60))
              : null,
          distanceMeters: stop.estimatedMetersFromPrevious,
          isEstimate: stop.isEstimate,
          whatsappUrl:
            queue === 'pickup' && !this.whatsapp.isEnabled()
              ? whatsappMessageUrl(
                  stop.address.recipientPhone,
                  orderReceivedText(stop.address.recipientName, {
                    id: stop.order.id,
                    number: stop.order.number(),
                    pickupDate: stop.order.pickupDate!,
                    pickupStartsAt: stop.order.pickupStartsAt!,
                    pickupEndsAt: stop.order.pickupEndsAt!,
                  })
                )
              : null,
        })),
      })),
    })
  }

  async #renderActive({ auth, request, inertia }: HttpContext, queue: TripQueue) {
    const user = auth.user!
    const { staffPosition } = await this.#parseLocation(request)
    const active = await this.trips.getActiveTrip(user, queue, { staffPosition })
    const { tilesUrl, devWarning } = mapTiles()

    return inertia.render('staff/trips/active', {
      queue,
      tilesUrl,
      devWarning,
      skipReasons: Object.entries(SkipReasonLabel).map(([value, label]) => ({ value, label })),
      trip: active
        ? {
            orderId: active.order.id,
            orderNumber: active.order.number(),
            pickupDateLabel: active.order.pickupDate
              ? active.order.pickupDate.setZone(ZONE).setLocale('id').toFormat('cccc, d LLL yyyy')
              : 'Walk-in',
            pickupSlotLabel:
              active.order.pickupStartsAt && active.order.pickupEndsAt
                ? `${displayTime(active.order.pickupStartsAt)}–${displayTime(active.order.pickupEndsAt)}`
                : 'Diantar ke alamat',
            note: active.order.note,
            holderName: active.order.tripStaff?.fullName ?? 'Staf',
            isHeldByMe: active.order.tripStaffId === user.id,
            canAct: active.canAct,
            hasArrived: active.hasArrived,
            arrivedAtLabel: active.order.tripArrivedAt
              ? active.order.tripArrivedAt.setZone(ZONE).toFormat('HH.mm')
              : null,
            recipientName: active.address.recipientName,
            recipientPhone: active.address.recipientPhone,
            whatsappUrl:
              queue === 'pickup' && !this.whatsapp.isEnabled()
                ? whatsappMessageUrl(
                    active.address.recipientPhone,
                    courierOnTheWayText({ id: active.order.id, number: active.order.number() })
                  )
                : null,
            addressLabel: active.address.label,
            addressText: active.address.addressText,
            details: active.address.details,
            kecamatan: active.address.kecamatan,
            city: active.address.city,
            items: active.order.items.map((item) => ({
              id: item.id,
              itemKind: item.itemKind,
              itemKindLabel: ItemKindLabel[item.itemKind],
              brand: item.brand,
              type: item.type ?? item.name ?? '',
              size: item.size ?? '',
            })),
            origin: active.origin,
            originSource: active.originSource,
            destination: active.destination,
            route: active.route,
          }
        : null,
    })
  }

  async #start({ auth, params, response, session }: HttpContext, queue: TripQueue) {
    const orderId = Number(params.id)
    await this.trips.startTrip(auth.user!, queue, orderId)
    session.flash(
      'success',
      queue === 'pickup' ? 'Tugas penjemputan dimulai.' : 'Tugas pengantaran dimulai.'
    )
    return response
      .redirect()
      .toRoute(queue === 'pickup' ? 'staff.pickup.active' : 'staff.delivery.active')
  }

  async #arrived({ auth, params, response, session }: HttpContext, queue: TripQueue) {
    const orderId = Number(params.id)
    await this.trips.markArrived(auth.user!, queue, orderId)
    session.flash('success', 'Kedatangan dicatat.')
    return response
      .redirect()
      .toRoute(queue === 'pickup' ? 'staff.pickup.active' : 'staff.delivery.active')
  }

  async #finish({ auth, params, request, response, session }: HttpContext, queue: TripQueue) {
    const orderId = Number(params.id)
    let receiverName: string | undefined
    if (queue === 'delivery') {
      const payload = await request.validateUsing(finishDeliveryValidator)
      receiverName = payload.receiverName
    }

    const photo = request.file('photo', {
      size: '8mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })
    if (!photo) {
      fieldError('photo', 'Foto bukti wajib diambil.', 'photo.required')
    }
    if (photo.hasErrors) {
      fieldError('photo', photo.errors[0]?.message ?? 'Foto bukti tidak valid.', 'photo.invalid')
    }

    await this.trips.finishTrip(auth.user!, queue, orderId, photo, receiverName)
    session.flash('success', queue === 'pickup' ? 'Penjemputan selesai.' : 'Pengantaran selesai.')
    return response
      .redirect()
      .toRoute(queue === 'pickup' ? 'staff.pickup.index' : 'staff.delivery.index')
  }

  async #skip({ auth, params, request, response, session }: HttpContext, queue: TripQueue) {
    const orderId = Number(params.id)
    const payload = await request.validateUsing(skipTripValidator)
    await this.trips.skipTrip(auth.user!, queue, orderId, payload.reason, payload.note)
    session.flash('success', queue === 'pickup' ? 'Penjemputan dilewati.' : 'Pengantaran dilewati.')
    return response
      .redirect()
      .toRoute(queue === 'pickup' ? 'staff.pickup.index' : 'staff.delivery.index')
  }
}
