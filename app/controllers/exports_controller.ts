import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import ExportService from '#services/export_service'
import { ownerOrderCustomerFilterValidator } from '#validators/order_validator'

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

@inject()
export default class ExportsController {
  constructor(protected exportService: ExportService) {}

  async orders({ request, response }: HttpContext) {
    const { pelanggan: customerId } = await ownerOrderCustomerFilterValidator.validate({
      pelanggan: request.input('pelanggan'),
    })
    const buffer = await this.exportService.exportOrders({
      stage: (request.input('stage') as string | undefined) ?? null,
      source: (request.input('source') as string | undefined) ?? null,
      search: (request.input('search') as string | undefined) ?? null,
      customerId: customerId ?? null,
    })

    response.header('Content-Type', XLSX_MIME)
    response.header('Content-Disposition', 'attachment; filename="pesanan-umimaclean.xlsx"')
    return response.send(buffer)
  }

  async customers({ request, response }: HttpContext) {
    const rawThreshold = Number(request.input('threshold'))
    const threshold = [30, 60, 90, 180].includes(rawThreshold) ? rawThreshold : null
    const buffer = await this.exportService.exportCustomers({
      search: (request.input('search') as string | undefined) ?? null,
      segment: (request.input('segment') as string | undefined) ?? null,
      thresholdDays: threshold,
    })

    response.header('Content-Type', XLSX_MIME)
    response.header('Content-Disposition', 'attachment; filename="pelanggan-umimaclean.xlsx"')
    return response.send(buffer)
  }

  async reports({ request, response }: HttpContext) {
    const buffer = await this.exportService.exportReport({
      startDate: (request.input('startDate') as string | undefined) ?? null,
      endDate: (request.input('endDate') as string | undefined) ?? null,
    })

    response.header('Content-Type', XLSX_MIME)
    response.header('Content-Disposition', 'attachment; filename="laporan-umimaclean.xlsx"')
    return response.send(buffer)
  }

  async activity({ request, response }: HttpContext) {
    const buffer = await this.exportService.exportActivityLogs({
      category: (request.input('category') as string | undefined) ?? null,
    })

    response.header('Content-Type', XLSX_MIME)
    response.header('Content-Disposition', 'attachment; filename="aktivitas-umimaclean.xlsx"')
    return response.send(buffer)
  }
}
