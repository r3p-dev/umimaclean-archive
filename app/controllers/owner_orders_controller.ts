import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { OrderSourceLabel } from '#enums/order_source_enum'
import { OrderStage } from '#enums/order_status_enum'
import { parsePage, parsePerPage } from '#helpers/pagination'
import OrderService from '#services/order_service'
import PaymentService from '#services/payment_service'
import {
  ownerBulkCancelOrdersValidator,
  ownerBulkMoveOrdersValidator,
  ownerCancelOrderValidator,
  ownerOrderCustomerFilterValidator,
} from '#validators/order_validator'
import { ownerPaymentCorrectionValidator } from '#validators/payment_validator'

const STAGE_OPTIONS = [
  { value: OrderStage.JEMPUT, label: 'Penjemputan' },
  { value: OrderStage.PERIKSA, label: 'Pemeriksaan' },
  { value: OrderStage.BAYAR, label: 'Pembayaran' },
  { value: OrderStage.CUCI, label: 'Pencucian' },
  { value: OrderStage.ANTAR, label: 'Pengantaran / Ambil' },
  { value: OrderStage.SELESAI, label: 'Selesai' },
  { value: OrderStage.BATAL, label: 'Dibatalkan' },
]

@inject()
export default class OwnerOrdersController {
  constructor(
    private orderService: OrderService,
    private paymentService: PaymentService
  ) {}

  /**
   * Lists all orders with stage, source, search, and pagination (OWN-3).
   */
  async index({ request, inertia }: HttpContext) {
    const rawStage = request.input('stage')
    const rawSource = request.input('source')
    const rawSearch = request.input('search')
    const stage = typeof rawStage === 'string' && rawStage.trim() ? rawStage.trim() : null
    const source = typeof rawSource === 'string' && rawSource.trim() ? rawSource.trim() : null
    const search = typeof rawSearch === 'string' && rawSearch.trim() ? rawSearch.trim() : null
    const page = parsePage(request.input('page'))
    const perPage = parsePerPage(request.input('per'))

    const { pelanggan: customerId } = await ownerOrderCustomerFilterValidator.validate({
      pelanggan: request.input('pelanggan'),
    })

    const orders = await this.orderService.listOwnerOrders({
      stage,
      source,
      search,
      customerId: customerId ?? null,
      page,
      perPage,
    })

    const sources = Object.entries(OrderSourceLabel).map(([value, label]) => ({
      value,
      label,
    }))

    return inertia.render('admin/orders/index', {
      orders,
      stages: STAGE_OPTIONS,
      sources,
      filters: {
        stage: stage ?? '',
        source: source ?? '',
        search: search ?? '',
        pelanggan: orders.filteredCustomer ? String(orders.filteredCustomer.id) : '',
      },
    })
  }

  /**
   * Shows one order's full detail and customer order history (OWN-3).
   */
  async show({ params, inertia }: HttpContext) {
    const order = await this.orderService.getOwnerOrderDetail(Number(params.id))
    return inertia.render('admin/orders/show', { order })
  }

  /**
   * Cancels a single order by the owner with a required reason (OWN-3, ORD-3, MSG-1.5).
   */
  async cancel({ params, request, auth, session, response }: HttpContext) {
    const { reason } = await request.validateUsing(ownerCancelOrderValidator)
    const result = await this.orderService.cancelOrderByOwner(auth.user!, Number(params.id), reason)
    session.flash('ownerCancelResults', [result])
    session.flash('success', result.message)
    return response.redirect().back()
  }

  /**
   * Cancels multiple selected orders with per-order results and WhatsApp links (OWN-3, MSG-1.5).
   */
  async bulkCancel({ request, auth, session, response }: HttpContext) {
    const { orderIds, reason } = await request.validateUsing(ownerBulkCancelOrdersValidator)
    const results = await this.orderService.bulkCancelOrdersByOwner(auth.user!, orderIds, reason)
    const succeeded = results.filter((r) => r.ok).length
    session.flash('ownerCancelResults', results)
    if (succeeded > 0) {
      session.flash('success', `${succeeded} dari ${results.length} pesanan dibatalkan.`)
    } else {
      session.flash('error', 'Tidak ada pesanan yang dapat dibatalkan.')
    }
    return response.redirect().back()
  }

  /**
   * Moves multiple orders all-or-nothing (`picked_up -> in_inspection` or
   * `ready_for_collection -> completed`) (OWN-3).
   */
  async bulkMove({ request, auth, session, response }: HttpContext) {
    const { orderIds, targetStatus } = await request.validateUsing(ownerBulkMoveOrdersValidator)
    const movedCount = await this.orderService.bulkMoveOrdersByOwner(
      auth.user!,
      orderIds,
      targetStatus
    )
    session.flash('success', `${movedCount} pesanan berhasil dipindahkan.`)
    return response.redirect().back()
  }

  /**
   * Owner payment correction on `/admin/pesanan/:orderId/pembayaran/:id/koreksi` (OWN-4).
   */
  async correctPayment({ params, request, auth, session, response }: HttpContext) {
    const payload = await request.validateUsing(ownerPaymentCorrectionValidator)
    await this.paymentService.correctPayment(
      Number(params.orderId),
      Number(params.id),
      payload,
      auth.user!
    )
    session.flash('success', 'Pembayaran berhasil dikoreksi.')
    return response.redirect().back()
  }
}
