import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { parsePage, parsePerPage } from '#helpers/pagination'
import OrderService from '#services/order_service'

@inject()
export default class StaffHistoryController {
  constructor(protected orderService: OrderService) {}

  async index({ auth, request, inertia }: HttpContext) {
    const page = parsePage(request.input('page'))
    const perPage = parsePerPage(request.input('per'))
    const result = await this.orderService.listStaffHistory(auth.getUserOrFail().id, {
      page,
      perPage,
    })
    return inertia.render('staff/history', {
      entries: result.items,
      meta: result.meta,
    })
  }
}
