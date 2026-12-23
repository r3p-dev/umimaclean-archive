import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  IconBrandWhatsapp,
  IconDownload,
  IconReceipt,
  IconSearch,
  IconX,
} from '@tabler/icons-react'
import { cn } from 'cn'
import type { OwnerOrderListPage } from '#services/order_service'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import OwnerLayout from '~/components/templates/owner_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { formatRupiah } from '~/lib/format'
import { useLiveReload } from '~/lib/use_live_reload'

type Props = {
  orders: OwnerOrderListPage
  stages: Array<{ value: string; label: string }>
  sources: Array<{ value: string; label: string }>
  filters: {
    stage: string
    source: string
    search: string
    pelanggan: string
  }
}

function sourceDisplayLabel(value: string, fallback: string): string {
  return value === 'walk_in' ? 'Di toko' : fallback
}

const STAGE_SHORT_LABEL: Record<string, string> = {
  jemput: 'Jemput',
  periksa: 'Periksa',
  bayar: 'Bayar',
  cuci: 'Cuci',
  antar: 'Antar',
  selesai: 'Selesai',
  batal: 'Batal',
}

function stageDisplayLabel(value: string, fallback: string): string {
  return STAGE_SHORT_LABEL[value] ?? fallback
}

export default function AdminOrdersIndex({ orders, stages, sources, filters }: Props) {
  const { flash } = usePage()
  const cancelResults = flash?.ownerCancelResults ?? []
  const baseUrl = urlFor('admin.orders.index')

  const [searchInput, setSearchInput] = useState(filters.search)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkCancelOpen, setBulkCancelOpen] = useState(false)
  const [bulkReason, setBulkReason] = useState('')
  const [bulkReasonError, setBulkReasonError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const live = useLiveReload(['admin/orders'], ['orders'], {
    isDirty: bulkCancelOpen || selectedIds.length > 0,
  })

  function navigateWithFilters(next: {
    stage?: string
    source?: string
    search?: string
    pelanggan?: string
  }) {
    const stage = next.stage !== undefined ? next.stage : filters.stage
    const source = next.source !== undefined ? next.source : filters.source
    const search = next.search !== undefined ? next.search : filters.search
    const pelanggan = next.pelanggan !== undefined ? next.pelanggan : filters.pelanggan
    router.get(
      baseUrl,
      {
        stage: stage || undefined,
        source: source || undefined,
        search: search || undefined,
        pelanggan: pelanggan || undefined,
      },
      { preserveState: true, preserveScroll: true }
    )
  }

  function handleSearchSubmit(event: SyntheticEvent) {
    event.preventDefault()
    navigateWithFilters({ search: searchInput.trim() })
  }

  function toggleSelection(orderId: number, checked: boolean) {
    setSelectedIds((current) =>
      checked
        ? current.includes(orderId)
          ? current
          : [...current, orderId]
        : current.filter((id) => id !== orderId)
    )
  }

  function handleBulkCancelSubmit(event: SyntheticEvent) {
    event.preventDefault()
    const trimmed = bulkReason.trim()
    if (trimmed.length < 3) {
      setBulkReasonError('Alasan pembatalan minimal 3 karakter.')
      return
    }
    setBulkReasonError(null)
    setIsSubmitting(true)
    router.post(
      urlFor('admin.orders.bulk_cancel'),
      { orderIds: selectedIds, reason: trimmed },
      {
        onSuccess: () => {
          setBulkCancelOpen(false)
          setBulkReason('')
          setSelectedIds([])
        },
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function handleBulkMove(targetStatus: 'in_inspection' | 'completed') {
    setIsSubmitting(true)
    router.post(
      urlFor('admin.orders.bulk_move'),
      { orderIds: selectedIds, targetStatus },
      {
        onSuccess: () => setSelectedIds([]),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function pageHref(targetPage: number): string {
    const params = new URLSearchParams()
    if (filters.stage) params.set('stage', filters.stage)
    if (filters.source) params.set('source', filters.source)
    if (filters.search) params.set('search', filters.search)
    if (filters.pelanggan) params.set('pelanggan', filters.pelanggan)
    if (targetPage > 1) params.set('page', String(targetPage))
    const query = params.toString()
    return query ? `${baseUrl}?${query}` : baseUrl
  }

  const stageCounts = orders.stageCounts as Record<string, number>

  return (
    <>
      <Head title="Pesanan Pemilik" />

      <div className="flex flex-col gap-5">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">Pesanan</h1>
            <p className="text-sm text-muted-foreground">{orders.meta.total} pesanan</p>
          </div>
          <a
            href={urlFor(
              'admin.exports.orders',
              {},
              {
                qs: {
                  stage: filters.stage || undefined,
                  source: filters.source || undefined,
                  search: filters.search || undefined,
                  pelanggan: filters.pelanggan || undefined,
                },
              }
            )}
            className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}
          >
            <IconDownload aria-hidden="true" className="mr-1.5 size-4" />
            Ekspor Excel
          </a>
        </header>

        <LiveConnectionNotice
          isDisconnected={live.isDisconnected}
          hasPendingUpdate={live.hasPendingUpdate}
          onApplyUpdate={live.applyPendingUpdate}
        />

        {cancelResults.length > 0 && (
          <Note tone="attention" className="rounded-3xl border-0 px-5 py-4">
            <div className="flex flex-col gap-2">
              <p className="font-semibold">Hasil pembatalan pesanan:</p>
              <ul className="flex flex-col gap-2">
                {cancelResults.map((result) => (
                  <li
                    key={result.orderId}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span>
                      <span className="font-mono font-semibold">{result.orderNumber}</span>:{' '}
                      {result.message}
                    </span>
                    {result.whatsappUrl && (
                      <a
                        href={result.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        <IconBrandWhatsapp className="size-4" />
                        Kirim WhatsApp
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </Note>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 md:max-w-sm">
              <IconSearch
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nomor atau nama"
                aria-label="Cari pesanan"
                className="pr-10 pl-11"
              />
              {(searchInput || filters.search) && (
                <button
                  type="button"
                  aria-label="Reset pencarian"
                  onClick={() => {
                    setSearchInput('')
                    navigateWithFilters({ search: '' })
                  }}
                  className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <IconX aria-hidden="true" className="size-4" />
                </button>
              )}
            </form>

            <nav aria-label="Filter sumber pesanan" className="flex flex-wrap gap-2">
              {orders.filteredCustomer && (
                <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-accent py-1 pr-1.5 pl-4 text-sm font-semibold text-primary">
                  <span>Pelanggan: {orders.filteredCustomer.fullName}</span>
                  <button
                    type="button"
                    aria-label="Hapus filter pelanggan"
                    onClick={() => navigateWithFilters({ pelanggan: '' })}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-full text-primary outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <IconX aria-hidden="true" className="size-4" />
                  </button>
                </span>
              )}
              <button
                type="button"
                aria-pressed={filters.source === ''}
                onClick={() => navigateWithFilters({ source: '' })}
                className={cn(
                  'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  filters.source === ''
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                )}
              >
                Semua sumber
              </button>
              {sources.map((src) => {
                const isActive = filters.source === src.value
                return (
                  <button
                    key={src.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => navigateWithFilters({ source: src.value })}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isActive
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                    )}
                  >
                    {sourceDisplayLabel(src.value, src.label)}
                  </button>
                )
              })}
            </nav>
          </div>

          <nav
            aria-label="Filter tahap pesanan"
            className="scrollbar-none flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              aria-pressed={filters.stage === ''}
              onClick={() => navigateWithFilters({ stage: '' })}
              className={cn(
                'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                filters.stage === ''
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
              )}
            >
              Semua {stageCounts.all ?? 0}
            </button>
            {stages.map((stage) => {
              const isActive = filters.stage === stage.value
              return (
                <button
                  key={stage.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => navigateWithFilters({ stage: stage.value })}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    isActive
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                  )}
                >
                  {stageDisplayLabel(stage.value, stage.label)} {stageCounts[stage.value] ?? 0}
                </button>
              )
            })}
          </nav>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-sidebar px-5 py-3.5 text-sidebar-accent-foreground">
            <p className="text-sm font-semibold">{selectedIds.length} pesanan dipilih</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
                isDisabled={isSubmitting}
                onPress={() => setSelectedIds([])}
              >
                Batal pilih
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
                isDisabled={isSubmitting}
                onPress={() => handleBulkMove('in_inspection')}
              >
                Pindah ke Periksa
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
                isDisabled={isSubmitting}
                onPress={() => handleBulkMove('completed')}
              >
                Pindah ke Selesai
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="min-h-11"
                isDisabled={isSubmitting}
                onPress={() => {
                  setBulkReason('')
                  setBulkReasonError(null)
                  setBulkCancelOpen(true)
                }}
              >
                Batalkan terpilih
              </Button>
            </div>
          </div>
        )}

        <section className="overflow-hidden rounded-3xl bg-card">
          {orders.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <IconReceipt aria-hidden="true" className="size-6" />
              </div>
              <p className="font-semibold">Tidak ada pesanan ditemukan</p>
              <p className="text-sm text-muted-foreground">
                Coba ubah filter tahap, sumber, atau kata kunci pencarian.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                      <th className="w-12 py-3.5 pl-5">
                        <span className="sr-only">Pilih</span>
                      </th>
                      <th className="py-3.5 pr-4">Nomor</th>
                      <th className="py-3.5 pr-4">Pelanggan</th>
                      <th className="py-3.5 pr-4">Sumber</th>
                      <th className="py-3.5 pr-4">Status</th>
                      <th className="py-3.5 pr-6 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.items.map((item) => {
                      const isSelected = selectedIds.includes(item.id)
                      return (
                        <tr key={item.id} className="hover:bg-muted/40">
                          <td className="py-3.5 pl-5">
                            <Checkbox
                              aria-label={`Pilih pesanan ${item.number}`}
                              isSelected={isSelected}
                              onChange={(checked) => toggleSelection(item.id, checked)}
                            />
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <Link
                              route="admin.orders.show"
                              routeParams={{ id: item.id }}
                              className="font-mono font-bold text-primary underline-offset-4 hover:underline"
                            >
                              {item.number}
                            </Link>
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="flex flex-col">
                              <span className="font-semibold text-foreground">
                                {item.customerName}
                              </span>
                              <time
                                dateTime={item.createdAtIso}
                                className="text-xs text-muted-foreground"
                              >
                                {item.shortCreatedAtLabel}
                              </time>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap text-muted-foreground">
                            {sourceDisplayLabel(item.source, item.sourceLabel)}
                          </td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <OrderStatusBadge status={item.status} />
                          </td>
                          <td className="py-3.5 pr-6 text-right font-bold whitespace-nowrap text-foreground tabular-nums">
                            {item.billTotal !== null ? formatRupiah(item.billTotal) : '–'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {orders.items.map((item) => {
                  const isSelected = selectedIds.includes(item.id)
                  return (
                    <li key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                      <div className="flex min-h-11 min-w-11 shrink-0 items-center justify-center">
                        <Checkbox
                          aria-label={`Pilih pesanan ${item.number}`}
                          isSelected={isSelected}
                          onChange={(checked) => toggleSelection(item.id, checked)}
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <Link
                            route="admin.orders.show"
                            routeParams={{ id: item.id }}
                            className="font-mono text-sm font-bold text-primary underline-offset-4 hover:underline"
                          >
                            {item.number}
                          </Link>
                          <span className="text-sm font-bold text-foreground tabular-nums">
                            {item.billTotal !== null ? formatRupiah(item.billTotal) : '–'}
                          </span>
                        </div>
                        <span className="truncate text-sm font-semibold text-foreground">
                          {item.customerName}
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <time
                            dateTime={item.createdAtIso}
                            className="text-xs text-muted-foreground"
                          >
                            {item.shortCreatedAtLabel}
                          </time>
                          <OrderStatusBadge status={item.status} className="shrink-0" />
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>

        {orders.meta.lastPage > 1 && (
          <nav
            aria-label="Navigasi halaman pesanan"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-muted-foreground">
              Halaman {orders.meta.currentPage} dari {orders.meta.lastPage} ({orders.meta.total}{' '}
              pesanan)
            </p>
            <div className="flex items-center gap-2">
              {orders.meta.currentPage > 1 ? (
                <Link
                  href={pageHref(orders.meta.currentPage - 1)}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Sebelumnya
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'pointer-events-none opacity-50'
                  )}
                >
                  Sebelumnya
                </span>
              )}
              {orders.meta.currentPage < orders.meta.lastPage ? (
                <Link
                  href={pageHref(orders.meta.currentPage + 1)}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Berikutnya
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'pointer-events-none opacity-50'
                  )}
                >
                  Berikutnya
                </span>
              )}
            </div>
          </nav>
        )}
      </div>

      <Dialog isOpen={bulkCancelOpen} onOpenChange={setBulkCancelOpen}>
        <DialogHeader>
          <DialogTitle>Batalkan {selectedIds.length} Pesanan?</DialogTitle>
          <DialogDescription>
            Pesanan yang sudah selesai atau dibatalkan akan dilewati. Pembayaran lunas akan ditandai
            perlu refund dan QRIS aktif dibatalkan.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleBulkCancelSubmit} className="mt-4 flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="bulk-cancel-reason">Alasan pembatalan (wajib)</FieldLabel>
            <Input
              id="bulk-cancel-reason"
              value={bulkReason}
              onChange={(event) => setBulkReason(event.target.value)}
              placeholder="Contoh: Toko tutup mendadak"
              required
              minLength={3}
              maxLength={200}
            />
            {bulkReasonError && <FieldError>{bulkReasonError}</FieldError>}
          </Field>
          <DialogFooter>
            <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
              Batal
            </DialogClose>
            <Button type="submit" variant="destructive" isDisabled={isSubmitting}>
              {isSubmitting ? 'Memproses…' : 'Batalkan Pesanan'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  )
}

AdminOrdersIndex.layout = (page: ReactNode) => (
  <OwnerLayout active="pesanan" title="Pesanan">
    {page}
  </OwnerLayout>
)
