import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { PaymentStatus } from '#enums/payment_status_enum'
import { Role } from '#enums/role_enum'
import { isOrderUnlocked, markOrderUnlocked } from '#helpers/unlocked_orders'
import Order from '#models/order'

import OrderService from '#services/order_service'
import OrderDetailTransformer from '#transformers/order_detail_transformer'
import { trackOrderValidator, unlockOrderValidator } from '#validators/order_validator'

const TRACK_FAILED_MESSAGE = 'Nomor pesanan atau 4 angka tidak cocok. Cek lagi struk kamu.'

// GUEST-4, GUEST-5, GUEST-6, GUEST-14, CUST-7: public order tracking with 4-digit phone unlock.
@inject()
export default class OrderTrackingController {
  constructor(protected orderService: OrderService) {}

  async create({ inertia }: HttpContext) {
    return inertia.render('auth/track', {})
  }

  async store({ request, response, session }: HttpContext) {
    const { number: orderId, digits } = await request.validateUsing(trackOrderValidator)
    await this.orderService.verifyUnlockDigits(orderId, digits, request.ip(), TRACK_FAILED_MESSAGE)
    markOrderUnlocked(session, orderId)

    return response.redirect().toRoute('customer.orders.show', { id: orderId })
  }

  async show({ auth, params, session, inertia }: HttpContext) {
    const orderId = Number(params.id)
    const order = await Order.query()
      .where('id', orderId)
      .preload('addresses')
      .preload('items', (items) => items.orderBy('id', 'asc'))
      .preload('events', (events) => events.orderBy('created_at', 'asc').orderBy('id', 'asc'))
      .preload('bills', (bills) =>
        bills.whereNull('replaced_at').preload('lines', (lines) => lines.orderBy('id', 'asc'))
      )
      .preload('payments', (payments) =>
        payments.where('status', PaymentStatus.PAID).orderBy('id', 'desc')
      )
      .preload('photos', (photos) =>
        photos.whereNull('pruned_at').orderBy('created_at', 'asc').orderBy('id', 'asc')
      )
      .first()

    if (order && auth.user?.role === Role.CUSTOMER && order.userId === auth.user.id) {
      return inertia.render('customer/orders/show', {
        order: OrderDetailTransformer.transform(order),
        isOwner: true,
      })
    }

    if (order && isOrderUnlocked(session, orderId)) {
      return inertia.render('customer/orders/show', {
        order: OrderDetailTransformer.transform(order),
        isOwner: false,
      })
    }

    return inertia.render('customer/orders/unlock', {
      id: orderId,
      number: `UMC-${String(orderId).padStart(5, '0')}`,
    })
  }

  async unlock({ params, request, response, session }: HttpContext) {
    const orderId = Number(params.id)
    const { digits } = await request.validateUsing(unlockOrderValidator)
    await this.orderService.verifyUnlockDigits(orderId, digits, request.ip())
    markOrderUnlocked(session, orderId)

    return response.redirect().toRoute('customer.orders.show', { id: orderId })
  }
}
