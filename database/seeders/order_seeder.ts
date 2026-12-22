import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import app from '@adonisjs/core/services/app'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import { BagSize } from '#enums/bag_size_enum'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod } from '#enums/payment_method_enum'
import { PaymentStatus } from '#enums/payment_status_enum'
import { PhotoKind } from '#enums/photo_kind_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { ServiceType } from '#enums/service_type_enum'
import { ZONE } from '#helpers/opening_hours'
import { normalizePhone } from '#helpers/phone'
import Bill from '#models/bill'
import BillLine from '#models/bill_line'
import CustomerAddress from '#models/customer_address'
import Order from '#models/order'
import OrderAddress from '#models/order_address'
import OrderEvent from '#models/order_event'
import OrderItem from '#models/order_item'
import OrderPhoto from '#models/order_photo'
import Payment from '#models/payment'
import PickupSlot from '#models/pickup_slot'
import Service from '#models/service'
import User from '#models/user'
import ProofPhotoService from '#services/proof_photo_service'

const S = OrderStatus

// Rina's way through ORD-3 to every ORD-2 status, one order each. The courier trips are cut short
// where the order stops, so `courier_en_route` and `in_delivery` are the one active trip per queue.
const TO_CLEANING = [
  S.AWAITING_PICKUP,
  S.COURIER_EN_ROUTE,
  S.PICKED_UP,
  S.IN_INSPECTION,
  S.AWAITING_PAYMENT,
  S.IN_CLEANING,
]
const ONLINE_PATHS: { label: string; path: OrderStatus[] }[] = [
  { label: 'Rumah', path: [S.AWAITING_PICKUP] },
  { label: 'Rumah', path: TO_CLEANING.slice(0, 2) },
  { label: 'Kantor', path: TO_CLEANING.slice(0, 3) },
  { label: 'Rumah', path: TO_CLEANING.slice(0, 4) },
  { label: 'Rumah', path: TO_CLEANING.slice(0, 5) },
  { label: 'Rumah', path: TO_CLEANING },
  { label: 'Kantor', path: [...TO_CLEANING, S.READY_FOR_DELIVERY] },
  { label: 'Rumah', path: [...TO_CLEANING, S.READY_FOR_DELIVERY, S.IN_DELIVERY] },
  { label: 'Rumah', path: [...TO_CLEANING, S.READY_FOR_COLLECTION] },
  { label: 'Rumah', path: [...TO_CLEANING, S.READY_FOR_DELIVERY, S.IN_DELIVERY, S.COMPLETED] },
  { label: 'Rumah', path: [S.AWAITING_PICKUP, S.CANCELLED] },
]

// The walk-in customer's one order: received at the counter, paid in cash, collected (STAFF-12,
// STAFF-14). It opens on /lacak with its number and 7890 (GUEST-14).
const WALK_IN_PATH = [
  S.IN_INSPECTION,
  S.AWAITING_PAYMENT,
  S.IN_CLEANING,
  S.READY_FOR_COLLECTION,
  S.COMPLETED,
]

const DEMO_ITEMS = [
  { itemKind: ItemKind.SHOE, brand: 'Nike', type: 'Air Force 1', size: '42' },
  { itemKind: ItemKind.SHOE, brand: null, type: 'Boots kulit', size: '40.5' },
  { itemKind: ItemKind.BAG, brand: 'Eiger', type: 'Ransel kanvas', size: BagSize.MEDIUM },
]

// Landing pictures stand in for the camera: before washing for pickup and intake, after for the rest.
const PHOTO_SOURCE: Record<PhotoKind, string> = {
  [PhotoKind.PICKUP]: 'public/images/landing/shoes-before-640.jpg',
  [PhotoKind.INTAKE]: 'public/images/landing/shoes-before-640.jpg',
  [PhotoKind.WASHING]: 'public/images/landing/shoes-after-640.jpg',
  [PhotoKind.DELIVERY]: 'public/images/landing/shoes-after-640.jpg',
}

// The status whose step takes each proof photo (PHOTO-1): finishing a pickup, receiving a walk-in,
// finishing the wash, finishing a delivery.
function photoKindFor(status: OrderStatus, source: OrderSource): PhotoKind | null {
  if (status === S.PICKED_UP) return PhotoKind.PICKUP
  if (status === S.IN_INSPECTION && source === OrderSource.WALK_IN) return PhotoKind.INTAKE
  if (status === S.READY_FOR_DELIVERY || status === S.READY_FOR_COLLECTION) {
    return PhotoKind.WASHING
  }
  if (status === S.COMPLETED && source === OrderSource.ONLINE) return PhotoKind.DELIVERY
  return null
}

// Not picked up yet: tomorrow, or today when the courier is already on the way. Further along:
// further back. The completed delivery is 95 days old, so its photos show PHOTO-3 pruning
// (`node ace photos:prune`); the walk-in was yesterday. Sundays have no slots (SLOT-2) and are skipped.
function dayFor(index: number, status: OrderStatus, isWalkIn: boolean) {
  const today = DateTime.now().setZone(ZONE).startOf('day')
  const isPending = status === S.AWAITING_PICKUP || status === S.CANCELLED
  const isOnTheWay = status === S.COURIER_EN_ROUTE
  let date = isPending
    ? today.plus({ days: 1 })
    : isOnTheWay
      ? today
      : today.minus({ days: isWalkIn ? 1 : status === S.COMPLETED ? 95 : 2 * index })
  while (date.weekday === 7) {
    date = date.plus({ days: isPending ? 1 : -1 })
  }
  return date
}

// An online customer places the order the evening before; staff work on it from 09.00 on the day,
// an hour a step. A walk-in starts at 09.00. Nothing is dated after now.
function eventTimeFor(day: DateTime, step: number, isWalkIn: boolean) {
  const time =
    step === 0 && !isWalkIn
      ? day.minus({ days: 1 }).set({ hour: 19 })
      : day.set({ hour: 9 }).plus({ hours: isWalkIn ? step : step - 1 })
  return DateTime.min(time, DateTime.now().minus({ minutes: 30 - step }))
}

// Development data only: the rows are written directly, without `OrderService` and its messages.
export default class OrderSeeder extends BaseSeeder {
  override async run() {
    // Tests create the orders they need: these would stay in the test database (seeded outside the
    // tests' transactions) and their pending pickups would hold slots the slot tests change.
    if (app.inTest || (await Order.query().first())) {
      return
    }
    const staff = await User.findByOrFail('phone', normalizePhone('081312345678'))
    const rina = await User.findByOrFail('phone', normalizePhone('082111223344'))
    const walkIn = await User.findByOrFail('phone', normalizePhone('081234567890'))
    const mainServices = await Service.query()
      .whereNull('deleted_at')
      .where('is_active', true)
      .where('type', ServiceType.MAIN)
      .orderBy('display_order', 'asc')
    const shared = { staff, mainServices, photos: new ProofPhotoService() }

    for (const [index, demo] of ONLINE_PATHS.entries()) {
      const status = demo.path.at(-1)!
      await this.#seedOrder(shared, {
        index,
        customer: rina,
        source: OrderSource.ONLINE,
        path: demo.path,
        address: await CustomerAddress.query()
          .where('user_id', rina.id)
          .where('label', demo.label)
          .firstOrFail(),
        returnMethod:
          status === S.READY_FOR_COLLECTION ? ReturnMethod.STORE : ReturnMethod.DELIVERY,
      })
    }
    await this.#seedOrder(shared, {
      index: ONLINE_PATHS.length,
      customer: walkIn,
      source: OrderSource.WALK_IN,
      path: WALK_IN_PATH,
      address: null,
      returnMethod: ReturnMethod.STORE,
    })
  }

  async #seedOrder(
    {
      staff,
      mainServices,
      photos,
    }: { staff: User; mainServices: Service[]; photos: ProofPhotoService },
    demo: {
      index: number
      customer: User
      source: OrderSource
      path: OrderStatus[]
      address: CustomerAddress | null
      returnMethod: ReturnMethod
    }
  ) {
    const status = demo.path.at(-1)!
    const isWalkIn = demo.source === OrderSource.WALK_IN
    const day = dayFor(demo.index, status, isWalkIn)
    function at(step: number) {
      return eventTimeFor(day, step, isWalkIn)
    }
    const slot = isWalkIn
      ? null
      : await PickupSlot.query().where('weekday', day.weekday).orderBy('starts_at').firstOrFail()
    const order = await Order.create({
      userId: demo.customer.id,
      source: demo.source,
      status,
      returnMethod: demo.returnMethod,
      pickupDate: slot ? day : null,
      pickupSlotId: slot?.id ?? null,
      pickupStartsAt: slot?.startsAt ?? null,
      pickupEndsAt: slot?.endsAt ?? null,
      note: demo.index === 0 ? 'Tolong telepon dulu sebelum datang.' : null,
      requestKey: `seed-${demo.index}`,
      tripStaffId: status === S.COURIER_EN_ROUTE || status === S.IN_DELIVERY ? staff.id : null,
      // Show both states in the active-trip screens: pickup before arrival, delivery after arrival.
      tripArrivedAt: status === S.IN_DELIVERY ? at(60) : null,
      deliveredToName: status === S.COMPLETED && demo.address ? demo.address.recipientName : null,
      createdAt: at(0),
    })
    if (demo.address) {
      const address = demo.address
      await OrderAddress.createMany(
        [OrderAddressKind.PICKUP, OrderAddressKind.DELIVERY].map((kind) => ({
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
        }))
      )
    }

    // Declared at ordering (a walk-in declares only kinds); inspected with a bill once the
    // inspection is saved, which is what moves the order to `awaiting_payment` (STAFF-9).
    const demoItems = DEMO_ITEMS.slice(0, 1 + (demo.index % 3))
    await OrderItem.createMany(
      demoItems.map((item) => ({
        orderId: order.id,
        phase: OrderItemPhase.DECLARED,
        itemKind: item.itemKind,
        ...(isWalkIn
          ? { type: item.itemKind === ItemKind.BAG ? 'Tas' : 'Sepatu' }
          : { brand: item.brand, type: item.type, size: item.size }),
      }))
    )
    const inspectedStep = demo.path.indexOf(S.AWAITING_PAYMENT)
    if (inspectedStep !== -1) {
      const washedStep = demo.path.findIndex(
        (step) => step === S.READY_FOR_DELIVERY || step === S.READY_FOR_COLLECTION
      )
      const inspectedItems = await OrderItem.createMany(
        demoItems.map((item) => ({
          ...item,
          orderId: order.id,
          phase: OrderItemPhase.INSPECTED,
          name: [item.brand, item.type].filter(Boolean).join(' '),
          washedAt: washedStep === -1 ? null : at(washedStep),
        }))
      )
      const lines = inspectedItems.map((item) => {
        const service = mainServices.find((s) => s.itemKinds.includes(item.itemKind))!
        return {
          orderItemId: item.id,
          serviceId: service.id,
          serviceName: service.name,
          serviceType: service.type,
          listedPrice: service.price,
          chargedPrice: service.price,
        }
      })
      const total = lines.reduce((sum, line) => sum + line.chargedPrice, 0)
      const bill = await Bill.create({
        orderId: order.id,
        total,
        createdById: staff.id,
        replacedAt: null,
        createdAt: at(inspectedStep),
      })
      await BillLine.createMany(lines.map((line) => ({ ...line, billId: bill.id })))

      // The payment is what moves an order to `in_cleaning` (PAY-2): QRIS online, cash at the
      // counter for the walk-in, with Rp50.000 notes.
      const paidStep = demo.path.indexOf(S.IN_CLEANING)
      if (paidStep !== -1) {
        const cashReceived = Math.ceil(total / 50_000) * 50_000
        await Payment.create({
          orderId: order.id,
          billId: bill.id,
          status: PaymentStatus.PAID,
          amount: total,
          settledAmount: total,
          paidAt: at(paidStep),
          ...(isWalkIn
            ? {
                method: PaymentMethod.CASH,
                channel: 'Tunai',
                cashReceived,
                changeAmount: cashReceived - total,
                recordedById: staff.id,
              }
            : {
                method: PaymentMethod.QRIS,
                channel: 'QRIS',
                reference: `BYR-SEED-DEMO-${demo.index}`,
              }),
        })
      }
    }

    for (const [step, eventStatus] of demo.path.entries()) {
      const kind = photoKindFor(eventStatus, demo.source)
      if (!kind) continue
      const diskPath = `orders/${order.id}/seed-${kind}.jpg`
      const bytes = await readFile(app.makePath(PHOTO_SOURCE[kind]))
      const fullPath = photos.resolvePath(diskPath)
      await mkdir(path.dirname(fullPath), { recursive: true })
      await writeFile(fullPath, bytes)
      await OrderPhoto.create({
        orderId: order.id,
        uploadedById: staff.id,
        kind,
        diskPath,
        mimeType: 'image/jpeg',
        sizeBytes: bytes.length,
        createdAt: at(step),
      })
    }

    await OrderEvent.createMany(
      demo.path.map((eventStatus, step) => ({
        orderId: order.id,
        status: eventStatus,
        // The customer places and cancels an online order; staff do everything else.
        actorId:
          (step === 0 && !isWalkIn) || eventStatus === S.CANCELLED ? demo.customer.id : staff.id,
        note:
          eventStatus === S.CANCELLED
            ? 'Jadwal saya berubah.'
            : isWalkIn && step === 0
              ? 'Pesanan walk-in diterima di toko'
              : null,
        createdAt: at(step),
      }))
    )
  }
}
