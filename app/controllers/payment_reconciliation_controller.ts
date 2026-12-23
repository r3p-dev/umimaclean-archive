import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { parsePage, parsePerPage } from '#helpers/pagination'
import PaymentService from '#services/payment_service'
import {
  reconciliationFilterValidator,
  reconciliationNoteValidator,
  reconciliationResolveMismatchValidator,
} from '#validators/payment_validator'

@inject()
export default class PaymentReconciliationController {
  constructor(private paymentService: PaymentService) {}

  /**
   * Lists recent QRIS charges and unresolved flagged payments for `/admin/rekonsiliasi` (OWN-5).
   */
  async index({ request, inertia }: HttpContext) {
    const page = parsePage(request.input('page'))
    const perPage = parsePerPage(request.input('per'))
    const { filter } = await reconciliationFilterValidator.validate({
      filter: request.input('filter'),
    })

    const reconciliation = await this.paymentService.listReconciliationPayments({
      page,
      perPage,
      filter,
    })

    return inertia.render('admin/reconciliation', { reconciliation })
  }

  async recheck({ params, request, auth, session, response }: HttpContext) {
    const { note } = await request.validateUsing(reconciliationNoteValidator)
    await this.paymentService.recheckQrisPayment(Number(params.id), note, auth.user!)
    session.flash('success', 'Status QRIS berhasil diperiksa ulang.')
    return response.redirect().back()
  }

  async advance({ params, request, auth, session, response }: HttpContext) {
    const { note } = await request.validateUsing(reconciliationNoteValidator)
    await this.paymentService.advancePaidOrder(Number(params.id), note, auth.user!)
    session.flash('success', 'Pesanan dilanjutkan ke pencucian.')
    return response.redirect().back()
  }

  async markRefunded({ params, request, auth, session, response }: HttpContext) {
    const { note } = await request.validateUsing(reconciliationNoteValidator)
    await this.paymentService.markPaymentRefunded(Number(params.id), note, auth.user!)
    session.flash('success', 'Pembayaran ditandai sudah dikembalikan.')
    return response.redirect().back()
  }

  async resolveMismatch({ params, request, auth, session, response }: HttpContext) {
    const { resolution, note } = await request.validateUsing(reconciliationResolveMismatchValidator)
    await this.paymentService.resolveAmountMismatch(Number(params.id), resolution, note, auth.user!)
    session.flash(
      'success',
      resolution === 'accept'
        ? 'Selisih nominal diterima dan pembayaran ditandai lunas.'
        : 'Selisih nominal ditandai sudah dikembalikan.'
    )
    return response.redirect().back()
  }

  async retryCancel({ params, request, auth, session, response }: HttpContext) {
    const { note } = await request.validateUsing(reconciliationNoteValidator)
    await this.paymentService.retryFailedCancel(Number(params.id), note, auth.user!)
    session.flash('success', 'Pembatalan QRIS di Belibayar berhasil.')
    return response.redirect().back()
  }

  async markHandled({ params, request, auth, session, response }: HttpContext) {
    const { note } = await request.validateUsing(reconciliationNoteValidator)
    await this.paymentService.markCancelFailedHandled(Number(params.id), note, auth.user!)
    session.flash('success', 'Pembatalan gagal ditandai sudah ditangani.')
    return response.redirect().back()
  }
}
