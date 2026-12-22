import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { Role } from '#enums/role_enum'
import { SkipReason, SkipReasonLabel } from '#enums/skip_reason_enum'
import type { GeoPoint } from '#helpers/geo'
import { ZONE } from '#helpers/opening_hours'
import ActivityLog from '#models/activity_log'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderPhoto from '#models/order_photo'
import User from '#models/user'
import OrderService from '#services/order_service'
import { fakeRouting as testRouting } from '#tests/helpers/fake_routing_service'
import RoutingService, {
  type RouteResult,
  type RoutingTableResult,
} from '#services/routing_service'
import ProofPhotoService from '#services/proof_photo_service'
import TripService from '#services/trip_service'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'

const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])
const NOW = DateTime.fromISO('2030-01-10T10:00', { zone: ZONE })

function fakeRouting(options: {
  table?: (points: GeoPoint[]) => (number | null)[][] | null
  distances?: (points: GeoPoint[]) => (number | null)[][]
  route?: (from: GeoPoint, to: GeoPoint) => RouteResult | null
}) {
  return {
    async table(points: GeoPoint[]): Promise<RoutingTableResult | null> {
      const durations = options.table ? options.table(points) : null
      if (!durations) return null
      const distances = options.distances
        ? options.distances(points)
        : durations.map((row) => row.map((sec) => (typeof sec === 'number' ? sec * 10 : null)))
      return { durations, distances }
    },
    async route(from: GeoPoint, to: GeoPoint) {
      return options.route ? options.route(from, to) : null
    },
  } as unknown as RoutingService
}

test.group('TripService (STAFF-2..STAFF-7, MSG-1.2)', (group) => {
  let tmpDir: string

  group.each.setup(async () => {
    await testUtils.db().seed()
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
    tmpDir = path.resolve('tmp/test-trip-photos')
    await mkdir(tmpDir, { recursive: true })
    return testUtils.db().wrapInGlobalTransaction()
  })

  group.each.teardown(async () => {
    app.container.swap(RoutingService, () => testRouting)
    fakeWhatsApp.clear()
    TripService.clearPlanCache()
    await rm(tmpDir, { recursive: true, force: true })
    await rm(new ProofPhotoService().storageRoot(), { recursive: true, force: true })
  })

  async function createStaffPair() {
    const staff1 = await User.create({
      fullName: 'Staf Satu',
      phone: '6281100000201',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const staff2 = await User.create({
      fullName: 'Staf Dua',
      phone: '6281100000202',
      password: 'password123',
      role: Role.STAFF,
      isActive: true,
    })
    const owner = await User.create({
      fullName: 'Owner',
      phone: '6281100000203',
      password: 'password123',
      role: Role.ADMIN,
      isActive: true,
    })
    const customer = await User.create({
      fullName: 'Pelanggan Trip',
      phone: '6281100000204',
      password: 'password123',
      role: Role.CUSTOMER,
      isActive: true,
    })
    return { staff1, staff2, owner, customer }
  }

  async function createTripOrder(
    customer: User,
    status: OrderStatus,
    options: {
      pickupDate?: DateTime
      slot?: [string, string]
      point?: GeoPoint
      suffix?: string
    } = {}
  ) {
    const pickupDate = options.pickupDate ?? NOW.startOf('day')
    const [pickupStartsAt, pickupEndsAt] = options.slot ?? ['09:00', '12:00']
    const point = options.point ?? { lat: -6.9, lng: 107.61 }
    const order = await Order.create({
      userId: customer.id,
      status,
      pickupDate,
      pickupSlotId: null,
      pickupStartsAt,
      pickupEndsAt,
      note: null,
      requestKey: `trip-${options.suffix ?? Math.random()}`,
    })
    await OrderAddress.createMany(
      [OrderAddressKind.PICKUP, OrderAddressKind.DELIVERY].map((kind) => ({
        orderId: order.id,
        kind,
        label: 'Rumah',
        recipientName: customer.fullName,
        recipientPhone: customer.phone,
        addressText: 'Jl. Contoh No. 1',
        details: null,
        lat: point.lat,
        lng: point.lng,
        street: 'Jl. Contoh',
        kelurahan: 'Lebakgede',
        kecamatan: 'Coblong',
        city: 'Kota Bandung',
      }))
    )
    await OrderEvent.create({
      orderId: order.id,
      status,
      actorId: customer.id,
      createdAt: NOW.minus({ hours: 3 }),
    })
    return order
  }

  async function makePhotoStub(name = 'proof.jpg'): Promise<MultipartFile> {
    const filePath = path.join(tmpDir, name)
    await writeFile(filePath, VALID_JPEG)
    return { tmpPath: filePath, size: VALID_JPEG.length } as unknown as MultipartFile
  }

  test('enforces one active pickup and one active delivery team-wide and sends MSG-1.2 (STAFF-3, STAFF-4, MSG-1.2)', async ({
    assert,
  }) => {
    const { staff1, staff2, customer } = await createStaffPair()
    const order1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: '1' })
    const order2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: '2' })
    const delivery1 = await createTripOrder(customer, OrderStatus.READY_FOR_DELIVERY, {
      suffix: 'd1',
    })

    app.container.swap(RoutingService, () => fakeRouting({}))

    const tripService = await app.container.make(TripService)
    await tripService.startTrip(staff1, 'pickup', order1.id)

    const sent = fakeWhatsApp.getDispatchedMessages()
    assert.lengthOf(sent, 1)
    assert.equal(sent[0].kind, 'courier_en_route')
    assert.include(sent[0].text, order1.number())

    // Team-wide lock: staff2 cannot start order2 while staff1 holds order1.
    await assert.rejects(
      () => tripService.startTrip(staff2, 'pickup', order2.id),
      /sedang dipegang/i
    )

    // Delivery queue is independent of pickup queue (STAFF-3).
    await tripService.startTrip(staff2, 'delivery', delivery1.id)

    // Another staff cannot finish or skip staff1's pickup.
    const photo = await makePhotoStub()
    await assert.rejects(
      () => tripService.finishTrip(staff2, 'pickup', order1.id, photo),
      /Hanya staf yang memegang/i
    )
    await assert.rejects(
      () => tripService.skipTrip(staff2, 'pickup', order1.id, SkipReason.NOT_HOME),
      /Hanya staf yang memegang/i
    )

    // Arrived can be pressed once and is logged to timeline + activity_logs.
    await tripService.markArrived(staff1, 'pickup', order1.id)
    await assert.rejects(
      () => tripService.markArrived(staff1, 'pickup', order1.id),
      /sudah dicatat/i
    )
    const arrivedLog = await ActivityLog.query().where('action', 'trips.arrived').first()
    assert.isNotNull(arrivedLog)

    // Finish pickup with proof photo frees the queue.
    await tripService.finishTrip(staff1, 'pickup', order1.id, photo)
    const refreshed = await Order.findOrFail(order1.id)
    assert.equal(refreshed.status, OrderStatus.PICKED_UP)
    assert.isNull(refreshed.tripStaffId)
    const photos = await OrderPhoto.query().where('order_id', order1.id)
    assert.lengthOf(photos, 1)

    // Now staff2 can start order2.
    await tripService.startTrip(staff2, 'pickup', order2.id)

    // Finish delivery records deliveredToName and echoes it in OrderEvent (after arrival).
    await tripService.markArrived(staff2, 'delivery', delivery1.id)
    const deliveryPhoto = await makePhotoStub('delivery.jpg')
    await tripService.finishTrip(staff2, 'delivery', delivery1.id, deliveryPhoto, 'Pak Budi')
    const completed = await Order.findOrFail(delivery1.id)
    assert.equal(completed.status, OrderStatus.COMPLETED)
    assert.equal(completed.deliveredToName, 'Pak Budi')
    const lastEvent = await OrderEvent.query()
      .where('order_id', delivery1.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.include(lastEvent.note ?? '', 'Pak Budi')
  })

  test('database partial unique index rejects concurrent trip starts (STAFF-3)', async ({
    assert,
  }) => {
    const { staff1, staff2, customer } = await createStaffPair()
    const order1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'c1' })
    const order2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'c2' })

    // Direct SQL update outside transaction test: verify the partial unique index rejects a
    // second `courier_en_route` row even if two writers race.
    await Order.query().where('id', order1.id).update({
      status: OrderStatus.COURIER_EN_ROUTE,
      tripStaffId: staff1.id,
    })

    await assert.rejects(
      () =>
        Order.query().where('id', order2.id).update({
          status: OrderStatus.COURIER_EN_ROUTE,
          tripStaffId: staff2.id,
        }),
      /orders_one_active_trip_per_queue_unique|unique/i
    )
  })

  test('owner cancel clears active trip and frees queue (OWN-3, STAFF-3)', async ({ assert }) => {
    const { staff1, staff2, owner, customer } = await createStaffPair()
    const order1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'own1' })
    const order2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'own2' })

    const tripService = await app.container.make(TripService)
    const orderService = await app.container.make(OrderService)

    await tripService.startTrip(staff1, 'pickup', order1.id)

    await db.transaction(async (trx) => {
      await orderService.transitionOrder(
        order1,
        OrderStatus.CANCELLED,
        { actor: owner, note: 'Dibatalkan toko' },
        trx
      )
    })

    const cancelled = await Order.findOrFail(order1.id)
    assert.equal(cancelled.status, OrderStatus.CANCELLED)
    assert.isNull(cancelled.tripStaffId)

    // Queue is free again for staff2.
    await tripService.startTrip(staff2, 'pickup', order2.id)
  })

  test('skip records reason and puts skipped-today stops last in queue (STAFF-5, STAFF-6)', async ({
    assert,
  }) => {
    const { staff1, customer } = await createStaffPair()
    const orderA = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, {
      suffix: 'a',
      point: { lat: -6.95, lng: 107.65 },
    })
    const orderB = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, {
      suffix: 'b',
      point: { lat: -6.88, lng: 107.61 },
    })

    app.container.swap(RoutingService, () =>
      fakeRouting({
        table: (points) =>
          points.map((_, i) => points.map((__, j) => (i === j ? 0 : (i + 1) * 60))),
      })
    )

    const tripService = await app.container.make(TripService)
    await tripService.startTrip(staff1, 'pickup', orderA.id)
    await tripService.skipTrip(
      staff1,
      'pickup',
      orderA.id,
      SkipReason.UNREACHABLE,
      'Sudah telepon 3x'
    )

    const event = await OrderEvent.query()
      .where('order_id', orderA.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    assert.equal(event.status, OrderStatus.AWAITING_PICKUP)
    assert.include(event.note ?? '', SkipReasonLabel[SkipReason.UNREACHABLE])
    assert.include(event.note ?? '', 'Sudah telepon 3x')

    const queue = await tripService.listQueue(staff1, 'pickup', { now: NOW })
    assert.lengthOf(queue.blocks, 1)
    assert.deepEqual(
      queue.blocks[0].stops.map((s) => s.order.id),
      [orderB.id, orderA.id]
    )
    assert.isTrue(queue.blocks[0].stops[1].isSkippedToday)
  })

  test('orders pickup blocks (overdue first, greedy nearest-neighbor via OSRM) and caches per staff (STAFF-6)', async ({
    assert,
  }) => {
    const { staff1, customer } = await createStaffPair()
    const overdue = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, {
      pickupDate: NOW.minus({ days: 1 }).startOf('day'),
      suffix: 'overdue',
      point: { lat: -6.91, lng: 107.62 },
    })
    const far = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, {
      pickupDate: NOW.startOf('day'),
      suffix: 'far',
      point: { lat: -6.85, lng: 107.58 },
    })
    const near = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, {
      pickupDate: NOW.startOf('day'),
      suffix: 'near',
      point: { lat: -6.955, lng: 107.654 },
    })

    let tableCalls = 0
    app.container.swap(RoutingService, () =>
      fakeRouting({
        table: (points) => {
          tableCalls += 1
          if (points.length === 2) {
            return [
              [0, 120],
              [120, 0],
            ]
          }
          // Origin (0) -> far (1) = 900s, Origin (0) -> near (2) = 180s; near (2) -> far (1) = 600s
          return [
            [0, 900, 180],
            [900, 0, 600],
            [180, 600, 0],
          ]
        },
      })
    )

    const tripService = await app.container.make(TripService)
    const first = await tripService.listQueue(staff1, 'pickup', { now: NOW })
    assert.isTrue(first.isOptimized)
    assert.equal(first.originSource, 'shop')
    assert.equal(first.blocks[0].key, 'overdue')
    assert.equal(first.blocks[0].stops[0].order.id, overdue.id)
    assert.deepEqual(
      first.blocks[1].stops.map((s) => s.order.id),
      [near.id, far.id]
    )

    const callsAfterFirst = tableCalls
    // Second call uses per-staff cache without hitting OSRM again.
    await tripService.listQueue(staff1, 'pickup', { now: NOW })
    assert.equal(tableCalls, callsAfterFirst)

    // forceRefresh recomputes.
    await tripService.listQueue(staff1, 'pickup', { now: NOW, forceRefresh: true })
    assert.isAbove(tableCalls, callsAfterFirst)
  })

  test('falls back cleanly when OSRM is unavailable (STAFF-6, STAFF-7)', async ({ assert }) => {
    const { staff1, customer } = await createStaffPair()
    const order1 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'fb1' })
    const order2 = await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'fb2' })

    app.container.swap(RoutingService, () => fakeRouting({}))

    const tripService = await app.container.make(TripService)
    const queue = await tripService.listQueue(staff1, 'pickup', { now: NOW })
    assert.isFalse(queue.isOptimized)
    assert.deepEqual(
      queue.blocks[0].stops.map((s) => s.order.id),
      [order1.id, order2.id]
    )

    await tripService.startTrip(staff1, 'pickup', order1.id)
    const active = await tripService.getActiveTrip(staff1, 'pickup')
    assert.isNotNull(active)
    assert.isTrue(active!.route.isEstimate)
    assert.isAbove(active!.route.distanceMeters, 0)
  })

  test('home summary counts and nextAction priority follow STAFF-2', async ({ assert }) => {
    const { staff1, customer } = await createStaffPair()
    await createTripOrder(customer, OrderStatus.AWAITING_PICKUP, { suffix: 'h1' })
    await createTripOrder(customer, OrderStatus.IN_CLEANING, { suffix: 'h2' })
    await createTripOrder(customer, OrderStatus.READY_FOR_DELIVERY, { suffix: 'h3' })

    const tripService = await app.container.make(TripService)
    const summary = await tripService.getStaffHomeSummary(staff1)
    assert.deepEqual(summary.counts, { pickup: 1, workshop: 1, delivery: 1 })
    assert.equal(summary.nextAction?.kind, 'pickup_queue')
  })
})
