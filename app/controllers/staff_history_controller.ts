import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import OrderService from '#services/order_service'

@inject()
export default class StaffHistoryController {
  constructor(protected orderService: OrderService) {}

  async index({ auth, request, inertia }: HttpContext) {
    const rawPage = Number(request.input('page', 1))
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
    const result = await this.orderService.listStaffHistory(auth.getUserOrFail().id, {
      page,
      perPage: 25,
    })
    return inertia.render('staff/history', {
      entries: result.items,
      meta: result.meta,
    })
  }
}
