import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
import { BagSize } from '#enums/bag_size_enum'
import { ItemKind } from '#enums/item_kind_enum'
import { OrderStatus } from '#enums/order_status_enum'

// CUST-5: at most 20 shoes and 20 bags in one order.
const MAX_ITEMS_PER_KIND = 20
// EU sizes 20 to 50 in half steps: "20", "42", "42.5", "50" (M5a decision 2).
const SHOE_SIZE = /^(?:[2-4]\d(?:\.5)?|50)$/

const atMostPerKind = vine.createRule((value, max: number, field) => {
  if (!Array.isArray(value)) {
    return
  }
  for (const kind of [ItemKind.SHOE, ItemKind.BAG]) {
    if (value.filter((item) => item?.itemKind === kind).length > max) {
      field.report('Maksimal {{ max }} sepatu dan {{ max }} tas per pesanan.', 'perKind', field, {
        max,
      })
      return
    }
  }
})

// One declared item (CUST-5): type and size required, brand optional; helmets are shop-only (SVC-4).
const declaredItem = vine
  .object({
    itemKind: vine.enum([ItemKind.SHOE, ItemKind.BAG]),
    brand: vine.string().trim().maxLength(60).optional(),
    type: vine.string().trim().minLength(1).maxLength(80),
  })
  .merge(
    vine.group([
      vine.group.if((item) => item.itemKind === ItemKind.SHOE, {
        size: vine.string().trim().regex(SHOE_SIZE),
      }),
      vine.group.else({ size: vine.enum(Object.values(BagSize)) }),
    ])
  )

// The order a customer is about to place (CUST-5); placing it re-checks everything that can change
// meanwhile (slot capacity, coverage), in `OrderService.placeOnlineOrder`.
export const createOrderValidator = vine.create({
  items: vine.array(declaredItem).minLength(1).use(atMostPerKind(MAX_ITEMS_PER_KIND)),
  pickupAddressId: vine.number().withoutDecimals(),
  deliveryAddressId: vine.number().withoutDecimals(),
  pickupDate: vine.date({ formats: ['YYYY-MM-DD'] }),
  pickupSlotId: vine.number().withoutDecimals(),
  note: vine.string().trim().maxLength(300).optional(),
})

export const confirmOrderValidator = vine.create({
  requestKey: vine.string().trim().minLength(1).maxLength(64),
})

// CUST-8: customer cancellation reason (3–200 characters).
export const cancelOrderValidator = vine.create({
  reason: vine.string().trim().minLength(3).maxLength(200),
})

// GUEST-4: 4 last digits of the order's phone number.
const lastFourDigits = vine
  .string()
  .trim()
  .regex(/^\d{4}$/)

export const unlockOrderValidator = vine.create({
  digits: lastFourDigits,
})

// GUEST-14: the order number as printed or typed (UMC-00042, 00042, 42). Anything else becomes 0,
// which no order has, so it gets the same answer as an unknown number.
function toOrderId(value: unknown) {
  const digits = String(value ?? '')
    .replace(/^\s*umc/i, '')
    .replace(/[\s-]/g, '')
  return /^\d{1,9}$/.test(digits) ? Number(digits) : 0
}

export const trackOrderValidator = vine.create({
  number: vine.number().parse(toOrderId),
  digits: lastFourDigits,
})

// OWN-3: owner single-order cancellation reason (3–200 characters).
export const ownerCancelOrderValidator = vine.create({
  reason: vine.string().trim().minLength(3).maxLength(200),
})

// OWN-3: owner bulk cancellation (1–50 orders + required reason).
export const ownerBulkCancelOrdersValidator = vine.create({
  orderIds: vine.array(vine.number().withoutDecimals().positive()).minLength(1).maxLength(50),
  reason: vine.string().trim().minLength(3).maxLength(200),
})

// OWN-3: owner bulk move limited to picked_up -> in_inspection and ready_for_collection -> completed.
export const ownerBulkMoveOrdersValidator = vine.create({
  orderIds: vine.array(vine.number().withoutDecimals().positive()).minLength(1).maxLength(50),
  targetStatus: vine.enum([OrderStatus.IN_INSPECTION, OrderStatus.COMPLETED] as const),
})

// OWN-3: optional `pelanggan` query param on /admin/pesanan and its Excel export.
// Invalid values become undefined (ignored, no error page).
function toOptionalCustomerId(value: unknown): number | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined
  }
  const text = String(value).trim()
  if (!/^\d{1,9}$/.test(text)) {
    return undefined
  }
  const parsed = Number(text)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

export const ownerOrderCustomerFilterValidator = vine.create({
  pelanggan: vine.number().parse(toOptionalCustomerId).optional(),
})

export type OrderDraft = Infer<typeof createOrderValidator>
