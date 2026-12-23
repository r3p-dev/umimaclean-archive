import { inject } from '@adonisjs/core'
import writeXlsxFile, { type Row } from 'write-excel-file/node'
import OrderService from '#services/order_service'
import OwnerReportService from '#services/owner_report_service'

function headerRow(labels: string[]): Row {
  return labels.map((label) => ({ value: label, fontWeight: 'bold' }))
}

@inject()
export default class ExportService {
  constructor(
    protected orderService: OrderService,
    protected ownerReportService: OwnerReportService
  ) {}

  async exportOrders(options: {
    stage?: string | null
    source?: string | null
    search?: string | null
    customerId?: number | null
  }): Promise<Buffer> {
    const result = await this.orderService.listOwnerOrders({
      stage: options.stage,
      source: options.source,
      search: options.search,
      customerId: options.customerId,
      page: 1,
      perPage: 2000,
    })

    const rows: Row[] = [
      headerRow([
        'No. Pesanan',
        'Sumber',
        'Status',
        'Pelanggan',
        'No. HP (Disamarkan)',
        'Tagihan (Rp)',
        'Status Pembayaran',
        'Tanggal Masuk',
      ]),
      ...result.items.map((order): Row => [
        { value: order.number },
        { value: order.sourceLabel },
        { value: order.statusLabel },
        { value: order.customerName },
        { value: order.customerPhoneMasked },
        { value: order.billTotal ?? 0 },
        { value: order.paymentStatusLabel ?? 'Belum ada' },
        { value: order.createdAtLabel },
      ]),
    ]

    return writeXlsxFile(rows, {
      sheet: 'Pesanan',
      columns: [
        { width: 14 },
        { width: 12 },
        { width: 22 },
        { width: 24 },
        { width: 18 },
        { width: 16 },
        { width: 20 },
        { width: 20 },
      ],
    }).toBuffer()
  }

  async exportCustomers(options: {
    search?: string | null
    segment?: string | null
    thresholdDays?: number | null
  }): Promise<Buffer> {
    const result = await this.ownerReportService.listCustomers({
      search: options.search,
      segment: options.segment,
      thresholdDays: options.thresholdDays,
      page: 1,
      perPage: 2000,
    })

    const rows: Row[] = [
      headerRow([
        'Nama Pelanggan',
        'No. HP (Disamarkan)',
        'Status Akun',
        'Area',
        'Pesanan Lunas',
        'Total Belanja (Rp)',
        'Uang Tertahan (Rp)',
        'Lunas Pertama',
        'Lunas Terakhir',
        'Segmen',
        'Terakhir Diingatkan',
      ]),
      ...result.items.map((customer): Row => [
        { value: customer.fullName },
        { value: customer.phoneMasked },
        { value: customer.isRegistered ? 'Terdaftar' : 'Belum daftar' },
        { value: customer.area ?? '-' },
        { value: customer.paidOrderCount },
        { value: customer.totalSpent },
        { value: customer.moneyHeld },
        { value: customer.firstPaidAtLabel ?? '-' },
        { value: customer.lastPaidAtLabel ?? '-' },
        { value: customer.segmentLabel },
        { value: customer.lastRemindedAtLabel ?? 'Belum pernah' },
      ]),
    ]

    return writeXlsxFile(rows, {
      sheet: 'Pelanggan',
      columns: [
        { width: 24 },
        { width: 18 },
        { width: 14 },
        { width: 18 },
        { width: 14 },
        { width: 18 },
        { width: 18 },
        { width: 16 },
        { width: 16 },
        { width: 22 },
        { width: 20 },
      ],
    }).toBuffer()
  }

  async exportReport(options: {
    startDate?: string | null
    endDate?: string | null
  }): Promise<Buffer> {
    const report = await this.ownerReportService.getReport(options)

    const summaryRows: Row[] = [
      headerRow(['Metrik', 'Nilai']),
      [{ value: 'Periode Mulai' }, { value: report.period.startDate }],
      [{ value: 'Periode Selesai' }, { value: report.period.endDate }],
      [{ value: 'Pendapatan (Rp)' }, { value: report.totals.revenue }],
      [{ value: 'Uang Diterima (Rp)' }, { value: report.totals.moneyReceived }],
      [{ value: 'Transaksi Lunas' }, { value: report.totals.paidTransactions }],
      [{ value: 'Biaya Operasional (Rp)' }, { value: report.totals.operatingCosts }],
      [{ value: 'Laba Bersih (Rp)' }, { value: report.totals.profit }],
      [{ value: '' }, { value: '' }],
      headerRow(['Metode Pembayaran', 'Jumlah Transaksi / Nominal (Rp)']),
      ...report.paymentMix.map((mix): Row => [
        { value: `${mix.label} (${mix.count} transaksi)` },
        { value: mix.amount },
      ]),
    ]

    const dailyRows: Row[] = [
      headerRow(['Tanggal', 'Transaksi Lunas', 'Pendapatan (Rp)']),
      ...report.dailyRevenue.map((day): Row => [
        { value: day.date },
        { value: day.transactions },
        { value: day.revenue },
      ]),
    ]

    const serviceRows: Row[] = [
      headerRow(['Layanan', 'Jumlah Item', 'Total Pendapatan (Rp)']),
      ...report.topServices.map((svc): Row => [
        { value: svc.serviceName },
        { value: svc.itemCount },
        { value: svc.totalRevenue },
      ]),
    ]

    const costRows: Row[] = [
      headerRow(['Tanggal', 'Kategori', 'Catatan', 'Nominal (Rp)']),
      ...report.operatingCosts.map((cost): Row => [
        { value: cost.costDate },
        { value: cost.categoryLabel },
        { value: cost.note },
        { value: cost.amount },
      ]),
    ]

    return writeXlsxFile([
      { sheet: 'Ringkasan', data: summaryRows, columns: [{ width: 28 }, { width: 22 }] },
      {
        sheet: 'Pendapatan Harian',
        data: dailyRows,
        columns: [{ width: 14 }, { width: 18 }, { width: 18 }],
      },
      {
        sheet: 'Layanan Teratas',
        data: serviceRows,
        columns: [{ width: 32 }, { width: 14 }, { width: 22 }],
      },
      {
        sheet: 'Biaya Operasional',
        data: costRows,
        columns: [{ width: 14 }, { width: 18 }, { width: 36 }, { width: 18 }],
      },
    ]).toBuffer()
  }

  async exportActivityLogs(options: { category?: string | null }): Promise<Buffer> {
    const result = await this.ownerReportService.listActivityLogs({
      category: options.category,
      page: 1,
      perPage: 2000,
    })

    const rows: Row[] = [
      headerRow(['Waktu', 'Aktor', 'Kategori', 'No. Pesanan', 'Sensitif', 'Keterangan']),
      ...result.items.map((log): Row => [
        { value: log.createdAtLabel },
        { value: log.actorName },
        { value: log.categoryLabel },
        { value: log.orderNumber ?? '-' },
        { value: log.isSensitive ? 'Ya' : 'Tidak' },
        { value: log.description },
      ]),
    ]

    return writeXlsxFile(rows, {
      sheet: 'Aktivitas Staf',
      columns: [
        { width: 20 },
        { width: 20 },
        { width: 16 },
        { width: 14 },
        { width: 10 },
        { width: 52 },
      ],
    }).toBuffer()
  }
}
