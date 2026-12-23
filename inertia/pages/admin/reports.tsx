import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router } from '@inertiajs/react'
import { IconDownload, IconPencil, IconPlus, IconTrash } from '@tabler/icons-react'
import { cn } from 'cn'
import type { CostCategory } from '#enums/cost_category_enum'
import type { OperatingCostRow, OwnerReport } from '#services/owner_report_service'
import { urlFor } from '~/client'
import OwnerLayout from '~/components/templates/owner_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { NativeSelect } from '~/components/ui/native_select'
import { formatRupiah } from '~/lib/format'

type CategoryOption = {
  value: CostCategory
  label: string
}

type Props = {
  report: OwnerReport
  categories: CategoryOption[]
}

type CostModalState =
  | { kind: 'create' }
  | { kind: 'edit'; cost: OperatingCostRow }
  | { kind: 'delete'; cost: OperatingCostRow }
  | null

function shiftIsoDate(isoDate: string, daysDelta: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day + daysDelta))
  return utc.toISOString().slice(0, 10)
}

const PERIOD_PRESETS = [7, 14, 30] as const

export default function AdminReports({ report, categories }: Props) {
  const [startDate, setStartDate] = useState(report.period.startDate)
  const [endDate, setEndDate] = useState(report.period.endDate)
  const [modal, setModal] = useState<CostModalState>(null)

  const [costCategory, setCostCategory] = useState<CostCategory>(categories[0]?.value ?? 'other')
  const [costNote, setCostNote] = useState('')
  const [costAmount, setCostAmount] = useState('')
  const [costDate, setCostDate] = useState(report.period.endDate)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isBusy, setIsBusy] = useState(false)

  function applyPeriod(nextStart: string, nextEnd: string) {
    setStartDate(nextStart)
    setEndDate(nextEnd)
    router.get(
      urlFor('admin.reports.index'),
      { startDate: nextStart, endDate: nextEnd },
      { preserveState: true, preserveScroll: true }
    )
  }

  function handlePeriodSubmit(event: SyntheticEvent) {
    event.preventDefault()
    applyPeriod(startDate, endDate)
  }

  function openCreateCost() {
    setCostCategory(categories[0]?.value ?? 'other')
    setCostNote('')
    setCostAmount('')
    setCostDate(report.period.endDate)
    setErrors({})
    setModal({ kind: 'create' })
  }

  function openEditCost(cost: OperatingCostRow) {
    setCostCategory(cost.category)
    setCostNote(cost.note)
    setCostAmount(String(cost.amount))
    setCostDate(cost.costDate)
    setErrors({})
    setModal({ kind: 'edit', cost })
  }

  function handleSaveCost(event: SyntheticEvent) {
    event.preventDefault()
    setIsBusy(true)
    setErrors({})

    const payload = {
      category: costCategory,
      note: costNote,
      amount: Number(costAmount),
      costDate,
    }

    if (modal?.kind === 'edit') {
      router.put(urlFor('admin.reports.costs.update', { id: modal.cost.id }), payload, {
        preserveScroll: true,
        onSuccess: () => setModal(null),
        onError: (errs) => setErrors(errs),
        onFinish: () => setIsBusy(false),
      })
      return
    }

    router.post(urlFor('admin.reports.costs.store'), payload, {
      preserveScroll: true,
      onSuccess: () => setModal(null),
      onError: (errs) => setErrors(errs),
      onFinish: () => setIsBusy(false),
    })
  }

  function handleDeleteCost() {
    if (modal?.kind !== 'delete') return
    setIsBusy(true)
    router.delete(urlFor('admin.reports.costs.destroy', { id: modal.cost.id }), {
      preserveScroll: true,
      onSuccess: () => setModal(null),
      onFinish: () => setIsBusy(false),
    })
  }

  const maxDailyRevenue = Math.max(1, ...report.dailyRevenue.map((day) => day.revenue))
  const totalMixAmount = report.paymentMix.reduce((sum, item) => sum + item.amount, 0)
  const qrisRow = report.paymentMix.find((item) => item.method === 'qris')
  const cashRow = report.paymentMix.find((item) => item.method === 'cash')
  const qrisPct =
    totalMixAmount > 0 ? Math.round(((qrisRow?.amount ?? 0) / totalMixAmount) * 100) : 0
  const cashPct = totalMixAmount > 0 ? Math.max(0, 100 - qrisPct) : 0

  const exportUrl = urlFor(
    'admin.exports.reports',
    {},
    { qs: { startDate: report.period.startDate, endDate: report.period.endDate } }
  )

  return (
    <>
      <Head title="Laporan" />

      <div className="flex flex-col gap-5">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">Laporan</h1>
            <p className="text-sm text-muted-foreground">
              {report.dailyRevenue.length} hari ({report.period.startDate} – {report.period.endDate}
              )
            </p>
          </div>
          <a href={exportUrl} className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}>
            <IconDownload aria-hidden="true" className="mr-1.5 size-4" />
            Ekspor Excel
          </a>
        </header>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Pilih periode laporan" className="flex flex-wrap gap-2">
            {PERIOD_PRESETS.map((days) => {
              const isActive = report.dailyRevenue.length === days
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => applyPeriod(shiftIsoDate(endDate, -(days - 1)), endDate)}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    isActive
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                  )}
                >
                  {days} hari
                </button>
              )
            })}
          </nav>

          <form
            onSubmit={handlePeriodSubmit}
            className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap"
          >
            <Input
              id="report-start-date"
              type="date"
              aria-label="Dari tanggal"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full min-w-0 sm:w-40"
            />
            <Input
              id="report-end-date"
              type="date"
              aria-label="Sampai tanggal"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full min-w-0 sm:w-40"
            />
            <Button type="submit" variant="outline" className="col-span-2 sm:w-auto">
              Terapkan
            </Button>
          </form>
        </div>

        <section aria-labelledby="heading-ringkasan-laporan">
          <h2 id="heading-ringkasan-laporan" className="sr-only">
            Ringkasan keuangan
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Uang masuk</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {formatRupiah(report.totals.moneyReceived)}
              </span>
              <span className="text-sm text-muted-foreground">
                {report.totals.paidTransactions} transaksi lunas
              </span>
            </li>
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Biaya operasional</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {formatRupiah(report.totals.operatingCosts)}
              </span>
              <span className="text-sm text-muted-foreground">Sewa, gaji, bahan, dll.</span>
            </li>
            <li
              data-slot="stat-card"
              className="flex min-w-0 flex-col gap-1.5 rounded-3xl bg-card p-5"
            >
              <span className="text-sm font-medium text-muted-foreground">Laba</span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl lg:text-3xl">
                {formatRupiah(report.totals.profit)}
              </span>
              <span className="text-sm text-muted-foreground">Uang masuk dikurangi biaya</span>
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="heading-omzet-harian"
          className="flex min-w-0 flex-col gap-4 overflow-hidden rounded-3xl bg-card p-5 sm:p-6"
        >
          <h2 id="heading-omzet-harian" className="text-lg font-bold tracking-tight">
            Omzet per hari
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-label="Grafik omzet per hari"
            className="overflow-x-auto pb-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div
              aria-hidden="true"
              className="flex h-44 min-w-max items-end gap-1.5 border-b border-border pb-1"
            >
              {report.dailyRevenue.map((day, idx) => {
                const heightPercent =
                  day.revenue > 0
                    ? Math.max(8, Math.round((day.revenue / maxDailyRevenue) * 100))
                    : 2
                const isLatest = idx === report.dailyRevenue.length - 1
                return (
                  <div
                    key={day.date}
                    className="flex h-full w-8 flex-col items-center justify-end gap-1"
                  >
                    <div
                      className={cn(
                        'w-full rounded-t-lg',
                        isLatest ? 'bg-primary' : 'bg-primary/25'
                      )}
                      style={{ height: `${heightPercent}%` }}
                    />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {day.date.slice(8)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <ul className="sr-only">
            {report.dailyRevenue.map((day) => (
              <li key={day.date}>
                {day.dateLabel}: {formatRupiah(day.revenue)} ({day.transactions} transaksi)
              </li>
            ))}
          </ul>
        </section>

        <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <section
              aria-labelledby="heading-cara-bayar"
              className="flex flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6"
            >
              <h2 id="heading-cara-bayar" className="text-lg font-bold tracking-tight">
                Cara bayar
              </h2>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                {qrisPct > 0 && (
                  <div className="h-full bg-primary" style={{ width: `${qrisPct}%` }} />
                )}
                {cashPct > 0 && (
                  <div className="h-full bg-amber-600" style={{ width: `${cashPct}%` }} />
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                QRIS {qrisPct} persen, tunai {cashPct} persen
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" />
                  QRIS{' '}
                  <strong className="tabular-nums">
                    {formatRupiah(qrisRow?.amount ?? 0)} ({qrisPct}%)
                  </strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-amber-600" />
                  Tunai{' '}
                  <strong className="tabular-nums">
                    {formatRupiah(cashRow?.amount ?? 0)} ({cashPct}%)
                  </strong>
                </span>
              </div>
            </section>

            <section
              aria-labelledby="heading-layanan-laporan"
              className="flex flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6"
            >
              <h2 id="heading-layanan-laporan" className="text-lg font-bold tracking-tight">
                Layanan teratas
              </h2>
              {report.topServices.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  Belum ada transaksi lunas pada periode ini.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.topServices.map((row) => (
                    <li
                      key={row.serviceName}
                      className="flex items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{row.serviceName}</p>
                        <p className="text-xs text-muted-foreground">{row.itemCount} barang</p>
                      </div>
                      <span className="shrink-0 font-bold text-foreground tabular-nums">
                        {formatRupiah(row.totalRevenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section
            aria-labelledby="heading-biaya"
            className="flex min-w-0 flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="heading-biaya" className="text-lg font-bold tracking-tight">
                Biaya operasional
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 gap-1 text-primary hover:bg-accent"
                onPress={openCreateCost}
              >
                <IconPlus aria-hidden="true" className="size-4" />
                Tambah biaya
              </Button>
            </div>
            {report.operatingCosts.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                Belum ada catatan biaya operasional pada periode ini.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {report.operatingCosts.map((cost) => (
                  <li
                    key={cost.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{cost.categoryLabel}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {cost.costDateLabel}
                        {cost.note ? ` · ${cost.note}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="pr-1 font-bold text-foreground tabular-nums">
                        {formatRupiah(cost.amount)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Ubah biaya ${cost.categoryLabel}`}
                        onPress={() => openEditCost(cost)}
                      >
                        <IconPencil aria-hidden="true" className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus biaya ${cost.categoryLabel}`}
                        onPress={() => setModal({ kind: 'delete', cost })}
                      >
                        <IconTrash aria-hidden="true" className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Dialog
        isOpen={modal?.kind === 'create' || modal?.kind === 'edit'}
        onOpenChange={(open) => !open && setModal(null)}
      >
        <DialogHeader>
          <DialogTitle>
            {modal?.kind === 'edit' ? 'Ubah biaya operasional' : 'Tambah biaya operasional'}
          </DialogTitle>
          <DialogDescription>Sewa, gaji, bahan, dan pengeluaran toko lainnya.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSaveCost} className="mt-4 flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="cost-category">Kategori</FieldLabel>
            <NativeSelect
              id="cost-category"
              value={costCategory}
              onChange={(e) => setCostCategory(e.target.value as CostCategory)}
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor="cost-amount">Nominal (Rp)</FieldLabel>
            <Input
              id="cost-amount"
              type="number"
              min={1}
              value={costAmount}
              onChange={(e) => setCostAmount(e.target.value)}
              required
            />
            {errors.amount && <FieldError>{errors.amount}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="cost-date">Tanggal</FieldLabel>
            <Input
              id="cost-date"
              type="date"
              value={costDate}
              onChange={(e) => setCostDate(e.target.value)}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="cost-note">Catatan</FieldLabel>
            <Input
              id="cost-note"
              value={costNote}
              onChange={(e) => setCostNote(e.target.value)}
              placeholder="Contoh: Ruko Buahbatu bulan ini"
              maxLength={200}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onPress={() => setModal(null)}>
              Batal
            </Button>
            <Button type="submit" isDisabled={isBusy}>
              {isBusy ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <Dialog isOpen={modal?.kind === 'delete'} onOpenChange={(open) => !open && setModal(null)}>
        <DialogHeader>
          <DialogTitle>Hapus biaya operasional?</DialogTitle>
          <DialogDescription>
            Catatan {modal?.kind === 'delete' ? modal.cost.categoryLabel : ''} akan dihapus dari
            laporan.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <Button type="button" variant="outline" onPress={() => setModal(null)}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            isDisabled={isBusy}
            onPress={handleDeleteCost}
          >
            {isBusy ? 'Menghapus…' : 'Hapus'}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  )
}

AdminReports.layout = (page: ReactNode) => (
  <OwnerLayout active="laporan" title="Laporan">
    {page}
  </OwnerLayout>
)
