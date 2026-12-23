import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { parsePage, parsePerPage } from '#helpers/pagination'
import OwnerReportService from '#services/owner_report_service'
import ReminderService from '#services/reminder_service'
import { customerIdsValidator } from '#validators/customer_reminder_validator'

@inject()
export default class CustomersController {
  constructor(
    protected ownerReportService: OwnerReportService,
    protected reminderService: ReminderService
  ) {}

  async index({ request, inertia }: HttpContext) {
    const search = request.input('search') as string | undefined
    const segment = request.input('segment') as string | undefined
    const rawThreshold = Number(request.input('threshold'))
    const threshold = [30, 60, 90, 180].includes(rawThreshold) ? rawThreshold : null
    const page = parsePage(request.input('page'))
    const perPage = parsePerPage(request.input('per'))

    const customers = await this.ownerReportService.listCustomers({
      search: search ?? null,
      segment: segment ?? 'all',
      thresholdDays: threshold,
      page,
      perPage,
    })

    return inertia.render('admin/customers', {
      customers,
      filters: {
        search: search ?? '',
        segment: segment ?? 'all',
        threshold: customers.thresholdDays,
      },
    })
  }

  async previewReminders({ request, response }: HttpContext) {
    const { customerIds } = await request.validateUsing(customerIdsValidator)
    const items = await this.reminderService.previewComeBackReminders(customerIds)
    return response.json({ items })
  }

  async sendReminders({ auth, request, response, session }: HttpContext) {
    const { customerIds } = await request.validateUsing(customerIdsValidator)
    const queuedCount = await this.reminderService.enqueueComeBackReminders(
      auth.getUserOrFail(),
      customerIds
    )

    session.flash(
      'success',
      `Pengingat untuk ${queuedCount} pelanggan dijadwalkan di latar belakang.`
    )
    return response.redirect().back()
  }

  async recordManualReminder({ auth, params, response }: HttpContext) {
    await this.reminderService.recordManualComeBackReminder(auth.getUserOrFail(), Number(params.id))
    return response.json({ ok: true })
  }
}
