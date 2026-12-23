import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { ActivityCategoryLabel } from '#enums/activity_category_enum'
import { parsePage, parsePerPage } from '#helpers/pagination'
import OwnerReportService from '#services/owner_report_service'

@inject()
export default class ActivityLogsController {
  constructor(private ownerReportService: OwnerReportService) {}

  /**
   * Renders the owner staff & owner activity log with category filter and pagination (OWN-1).
   */
  async index({ request, inertia }: HttpContext) {
    const rawCategory = request.input('category')
    const category =
      typeof rawCategory === 'string' && rawCategory.trim() ? rawCategory.trim() : null
    const page = parsePage(request.input('page'))
    const perPage = parsePerPage(request.input('per'))

    const logs = await this.ownerReportService.listActivityLogs({
      category,
      page,
      perPage,
    })

    const categories = Object.entries(ActivityCategoryLabel).map(([value, label]) => ({
      value,
      label,
    }))

    return inertia.render('admin/activity', {
      logs,
      categories,
      filters: { category: category ?? '' },
    })
  }
}
