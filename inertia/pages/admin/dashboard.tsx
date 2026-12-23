import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { Head } from '@inertiajs/react'
import { IconArrowsExchange, IconChevronRight } from '@tabler/icons-react'
import type { OwnerSummary } from '#services/owner_report_service'
import type { ReconciliationSummary } from '#services/payment_service'
import { urlFor } from '~/client'
import OwnerLayout from '~/components/templates/owner_layout'
import { formatRupiah } from '~/lib/format'

type Props = {
  summary: OwnerSummary
}

const TODAY_LABEL = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Asia/Jakarta',
})

const WEEKDAY_SHORT = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  timeZone: 'Asia/Jakarta',
})

function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000
    const formatted = millions.toFixed(millions % 1 === 0 ? 0 : 1).replace('.', ',')
    return `${formatted} jt`
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)} rb`
  }
  return String(amount)
}

function reconciliationBreakdown(rec: ReconciliationSummary): string {
  const parts: string[] = []
  if (rec.refundDue > 0) parts.push(`${rec.refundDue} refund belum dicatat`)
  if (rec.amountMismatch > 0) parts.push(`${rec.amountMismatch} nominal berbeda`)
  if (rec.cancelFailed > 0) parts.push(`${rec.cancelFailed} gagal dibatalkan`)
  if (rec.paidOrderWaiting > 0) parts.push(`${rec.paidOrderWaiting} lunas belum lanjut`)
  if (rec.pendingExpired > 0) parts.push(`${rec.pendingExpired} QRIS kedaluwarsa`)
  return parts.join(', ')
}

export default function AdminDashboard({ summary }: Props) {
  const maxWeekly = Math.max(...summary.weeklyRevenue.map((row) => row.revenue), 1)
  const maxService = Math.max(...summary.servicesReport.map((row) => row.totalRevenue), 1)
  const recentActivity = summary.latestActivity.slice(0, 5)
  const rec = summary.reconciliation
  const breakdown = reconciliationBreakdown(rec)

  return (
    <>
      <Head title="Ringkasan Pemilik" />

      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-1">
          <p className="text-sm font-medium text-muted-foreground">
            {TODAY_LABEL.format(new Date())}
          </p>
          <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">Ringkasan</h1>
        </header>

        <section aria-labelledby="heading-metrik">
          <h2 id="heading-metrik" className="sr-only">
            Metrik operasional hari ini
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Omzet hari ini</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {formatRupiah(summary.today.revenue)}
              </span>
              <span className="text-sm text-muted-foreground">
                {summary.today.paidTransactions} transaksi lunas
              </span>
            </li>
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Pesanan masuk</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {summary.today.ordersCreated}
              </span>
              <span className="text-sm text-muted-foreground">
                {summary.today.ordersOnline} online · {summary.today.ordersWalkIn} di toko
              </span>
            </li>
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Perlu dicek</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {rec.total}
              </span>
              <span className="text-sm text-muted-foreground">Rekonsiliasi pembayaran</span>
            </li>
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">
                Pelanggan tidak aktif
              </span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {summary.inactiveCustomers.count}
              </span>
              <span className="text-sm text-muted-foreground">
                Lebih dari {summary.inactiveCustomers.thresholdDays} hari
              </span>
            </li>
          </ul>
        </section>

        {rec.total > 0 && (
          <Link
            href={urlFor('admin.reconciliation.index')}
            className="flex min-h-14 items-center gap-3 rounded-3xl bg-amber-50 px-5 py-3.5 text-sm text-amber-900 outline-none hover:bg-amber-100/70 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <IconArrowsExchange aria-hidden="true" className="size-5 shrink-0" />
            <p className="min-w-0 flex-1 leading-snug">
              <strong className="font-bold">{rec.total} pembayaran perlu dicek.</strong>
              {breakdown ? ` ${breakdown}.` : ''}
            </p>
            <IconChevronRight aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <section
              aria-labelledby="heading-omzet-7-hari"
              className="flex flex-col gap-5 rounded-3xl bg-card p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id="heading-omzet-7-hari" className="text-lg font-bold tracking-tight">
                  Omzet 7 hari
                </h2>
                <Link
                  href={urlFor('admin.reports.index')}
                  className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Laporan lengkap
                </Link>
              </div>

              <div aria-hidden="true" className="grid grid-cols-7 items-end gap-2 pt-2">
                {summary.weeklyRevenue.map((row, index) => {
                  const isToday = index === summary.weeklyRevenue.length - 1
                  const heightPercent =
                    row.revenue > 0 ? Math.max(12, Math.round((row.revenue / maxWeekly) * 100)) : 4
                  const dayLabel = WEEKDAY_SHORT.format(new Date(`${row.date}T12:00:00+07:00`))
                  return (
                    <div key={row.date} className="flex flex-col items-center gap-1.5">
                      <div className="flex h-40 w-full flex-col items-center justify-end gap-1.5">
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {formatCompactRupiah(row.revenue)}
                        </span>
                        <div
                          className={
                            isToday
                              ? 'w-full rounded-t-xl rounded-b-sm bg-primary'
                              : 'w-full rounded-t-xl rounded-b-sm bg-primary/20'
                          }
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{dayLabel}</span>
                    </div>
                  )
                })}
              </div>

              <ul className="sr-only">
                {summary.weeklyRevenue.map((row) => (
                  <li key={row.date}>
                    {row.dateLabel}: {formatRupiah(row.revenue)} ({row.transactions} transaksi)
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="heading-layanan"
              className="flex flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6"
            >
              <h2 id="heading-layanan" className="text-lg font-bold tracking-tight">
                Layanan terlaris bulan ini
              </h2>
              {summary.servicesReport.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Belum ada transaksi lunas bulan ini.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {summary.servicesReport.map((row) => {
                    const widthPercent = Math.max(
                      6,
                      Math.round((row.totalRevenue / maxService) * 100)
                    )
                    return (
                      <li
                        key={row.serviceName}
                        className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate font-semibold text-foreground">
                            {row.serviceName}
                          </span>
                          <span className="shrink-0 font-bold text-foreground tabular-nums">
                            {formatRupiah(row.totalRevenue)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {row.itemCount} barang
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>

          <section
            aria-labelledby="heading-aktivitas"
            className="flex flex-col gap-4 rounded-4xl bg-sidebar p-5 text-sidebar-accent-foreground sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="heading-aktivitas" className="text-lg font-bold tracking-tight">
                Aktivitas terbaru
              </h2>
              <Link
                href={urlFor('admin.activity.index')}
                className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-sidebar-accent-foreground underline-offset-4 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-sidebar-foreground">
                Belum ada aktivitas staf yang tercatat.
              </p>
            ) : (
              <ul className="divide-y divide-sidebar-border">
                {recentActivity.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold text-sidebar-accent-foreground"
                    >
                      {item.actorInitials}
                    </span>
                    <p className="min-w-0 flex-1 text-sm leading-snug text-sidebar-foreground">
                      <strong className="font-semibold text-sidebar-accent-foreground">
                        {item.actorName}
                      </strong>{' '}
                      {item.description}
                    </p>
                    <time
                      dateTime={item.createdAtIso}
                      className="shrink-0 text-xs text-sidebar-foreground tabular-nums"
                    >
                      {item.shortTimeLabel}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

AdminDashboard.layout = (page: ReactNode) => (
  <OwnerLayout active="ringkasan" title="Ringkasan">
    {page}
  </OwnerLayout>
)
