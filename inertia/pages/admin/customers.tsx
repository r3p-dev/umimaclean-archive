import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Form } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  IconBrandWhatsapp,
  IconCheck,
  IconCopy,
  IconDownload,
  IconSearch,
  IconSend,
  IconUsers,
  IconX,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { toast } from 'sonner'
import type { OwnerCustomerListPage, OwnerCustomerRow } from '#services/owner_report_service'
import type { ComeBackReminderPreview } from '#services/reminder_service'
import { urlFor } from '~/client'
import CsrfField from '~/components/atoms/csrf_field'
import Note from '~/components/atoms/note'
import PhoneInput from '~/components/molecules/phone_input'
import BulkActionBar from '~/components/organisms/bulk_action_bar'
import DataTable, { buildPageHref, type DataTableColumn } from '~/components/organisms/data_table'
import OwnerLayout from '~/components/templates/owner_layout'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { formatRupiah } from '~/lib/format'

type Props = {
  customers: OwnerCustomerListPage
  filters: {
    search: string
    segment: string
    threshold: number
  }
}

const THRESHOLD_OPTIONS = [30, 60, 90, 180] as const

function readXsrfToken(): string {
  if (typeof document === 'undefined') {
    return ''
  }
  const match = document.cookie.split('; ').find((row) => row.startsWith('XSRF-TOKEN='))
  return match ? decodeURIComponent(match.split('=')[1] ?? '') : ''
}

export default function AdminCustomers({ customers, filters }: Props) {
  const { flash, props: sharedProps } = usePage()
  const whatsappEnabled = sharedProps.whatsappEnabled ?? true
  const resetResult = flash?.customerPasswordReset
  const baseUrl = urlFor('admin.customers.index')

  const [searchInput, setSearchInput] = useState(filters.search)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [previewItems, setPreviewItems] = useState<ComeBackReminderPreview[] | null>(null)
  const [remindedIds, setRemindedIds] = useState<number[]>([])
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [copied, setCopied] = useState(false)

  const segmentTabs = [
    { key: 'all', label: `Semua` },
    { key: 'inactive', label: `Tidak aktif` },
    { key: 'active', label: `Aktif` },
    { key: 'new', label: `Baru` },
    { key: 'none', label: `Belum lunas` },
  ] as const

  function visitWithFilters(next: {
    search?: string
    segment?: string
    threshold?: number
    page?: number
  }) {
    setSelectedIds([])
    const per = customers.meta.perPage !== 25 ? customers.meta.perPage : undefined
    router.get(
      baseUrl,
      {
        search: (next.search ?? filters.search) || undefined,
        segment: next.segment ?? filters.segment,
        threshold: next.threshold ?? filters.threshold,
        page: next.page ?? 1,
        per,
      },
      { preserveState: true, preserveScroll: true }
    )
  }

  function handleSearchSubmit(event: SyntheticEvent) {
    event.preventDefault()
    visitWithFilters({ search: searchInput.trim(), page: 1 })
  }

  function toggleRow(id: number, checked: boolean) {
    setSelectedIds((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)))
  }

  function toggleAllOnPage(checked: boolean) {
    const pageIds = customers.items.map((item) => item.id)
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, ...pageIds])] : prev.filter((id) => !pageIds.includes(id))
    )
  }

  async function openReminderPreview() {
    if (selectedIds.length === 0) return
    setIsLoadingPreview(true)
    try {
      const response = await fetch(urlFor('admin.customers.remind_preview'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-XSRF-TOKEN': readXsrfToken(),
        },
        body: JSON.stringify({ customerIds: selectedIds }),
      })
      if (!response.ok) {
        toast.error('Gagal memuat pratinjau pengingat.')
        return
      }
      const data = (await response.json()) as { items: ComeBackReminderPreview[] }
      setRemindedIds([])
      setPreviewItems(data.items)
    } catch {
      toast.error('Gagal memuat pratinjau pengingat.')
    } finally {
      setIsLoadingPreview(false)
    }
  }

  function handleSendBackground() {
    if (!previewItems || previewItems.length === 0) return
    setIsSending(true)
    router.post(
      urlFor('admin.customers.remind'),
      { customerIds: previewItems.map((item) => item.id) },
      {
        preserveScroll: true,
        onSuccess: () => {
          setPreviewItems(null)
          setSelectedIds([])
        },
        onFinish: () => setIsSending(false),
      }
    )
  }

  function handleManualClick(customerId: number) {
    setRemindedIds((prev) => (prev.includes(customerId) ? prev : [...prev, customerId]))
    void fetch(urlFor('admin.customers.remind_manual', { id: customerId }), {
      method: 'POST',
      keepalive: true,
      headers: {
        'Accept': 'application/json',
        'X-XSRF-TOKEN': readXsrfToken(),
      },
    })
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('Kata sandi sementara disalin.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Gagal menyalin kata sandi.')
    }
  }

  const columns: DataTableColumn<OwnerCustomerRow>[] = [
    {
      key: 'customer',
      header: 'Pelanggan',
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold text-foreground">{item.fullName}</span>
          <span className="font-mono text-xs text-muted-foreground">{item.phoneMasked}</span>
        </div>
      ),
    },
    {
      key: 'area',
      header: 'Area',
      cellClassName: 'text-muted-foreground',
      render: (item) => item.area ?? '–',
    },
    {
      key: 'paidCount',
      header: 'Lunas',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap text-muted-foreground tabular-nums',
      render: (item) => `${item.paidOrderCount} lunas`,
    },
    {
      key: 'totalSpent',
      header: 'Total belanja',
      headerClassName: 'text-right',
      cellClassName: 'text-right font-bold whitespace-nowrap text-foreground tabular-nums',
      render: (item) => formatRupiah(item.totalSpent),
    },
    {
      key: 'lastOrder',
      header: 'Terakhir pesan',
      render: (item) => (
        <div className="flex flex-col text-xs">
          <span className="text-foreground">{item.lastPaidAtLabel ?? 'Belum pernah'}</span>
          <span className="text-muted-foreground">
            Diingatkan: {item.lastRemindedAtLabel ?? 'Belum pernah'}
          </span>
        </div>
      ),
    },
  ]

  const exportUrl = urlFor(
    'admin.exports.customers',
    {},
    {
      qs: {
        search: filters.search || undefined,
        segment: filters.segment,
        threshold: filters.threshold,
      },
    }
  )

  return (
    <>
      <Head title="Pelanggan" />

      <div className={cn('flex flex-col gap-5', selectedIds.length > 0 && 'pb-36 md:pb-28')}>
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
              Pelanggan
            </h1>
            <p className="text-sm text-muted-foreground">Nomor HP disamarkan</p>
          </div>
          <a href={exportUrl} className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}>
            <IconDownload aria-hidden="true" className="mr-1.5 size-4" />
            Ekspor Excel
          </a>
        </header>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <nav
              aria-label="Filter segmen pelanggan"
              className="scrollbar-none flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {segmentTabs.map((tab) => {
                const isActive = filters.segment === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => visitWithFilters({ segment: tab.key, page: 1 })}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isActive
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                    )}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </nav>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm text-muted-foreground">Tidak aktif setelah</span>
              {THRESHOLD_OPTIONS.map((days) => {
                const isActive = filters.threshold === days
                return (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => visitWithFilters({ threshold: days, page: 1 })}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isActive
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                    )}
                  >
                    {days === 30 ? '30 hari' : days}
                  </button>
                )
              })}
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative max-w-sm">
            <IconSearch
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama atau nomor"
              aria-label="Cari pelanggan"
              className="pr-10 pl-11"
            />
            {(searchInput || filters.search) && (
              <button
                type="button"
                aria-label="Reset pencarian"
                onClick={() => {
                  setSearchInput('')
                  visitWithFilters({ search: '', page: 1 })
                }}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <IconX aria-hidden="true" className="size-4" />
              </button>
            )}
          </form>
        </div>

        <DataTable
          items={customers.items}
          getKey={(item) => item.id}
          columns={columns}
          selection={{
            selectedIds,
            onToggle: toggleRow,
            onToggleAll: toggleAllOnPage,
            getRowLabel: (item) => `Pilih pelanggan ${item.fullName}`,
          }}
          empty={
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <IconUsers aria-hidden="true" className="size-6" />
              </div>
              <p className="font-semibold">Tidak ada pelanggan ditemukan</p>
              <p className="text-sm text-muted-foreground">
                Coba ubah segmen, ambang hari, atau kata kunci pencarian.
              </p>
            </div>
          }
          pagination={{
            meta: customers.meta,
            only: ['customers'],
            onNavigate: () => setSelectedIds([]),
            pageHref: (page) =>
              buildPageHref(
                baseUrl,
                {
                  search: filters.search,
                  segment: filters.segment,
                  threshold: filters.threshold,
                },
                page
              ),
          }}
          renderMobileRow={(item, checkbox) => (
            <div className="flex items-start gap-3">
              {checkbox}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {item.fullName}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                    {formatRupiah(item.totalSpent)}
                  </span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{item.phoneMasked}</span>
                <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                  <span>{item.lastPaidAtLabel ?? 'Belum pernah'}</span>
                  <span>{item.paidOrderCount} lunas</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Diingatkan: {item.lastRemindedAtLabel ?? 'Belum pernah'}
                </span>
              </div>
            </div>
          )}
        />

        <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Reset kata sandi pelanggan</h2>
            <p className="text-sm text-muted-foreground">
              Buat kata sandi sementara untuk pelanggan yang lupa akses.
            </p>
          </div>

          {resetResult && (
            <Note tone="attention" className="rounded-3xl border-0 px-5 py-4">
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold">
                  Kata sandi sementara untuk {resetResult.customerName} ({resetResult.maskedPhone}):
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-full bg-card px-4 py-2 font-mono text-base font-bold text-foreground">
                    {resetResult.temporaryPassword}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 gap-1.5"
                    onPress={() => handleCopy(resetResult.temporaryPassword)}
                  >
                    {copied ? <IconCheck className="size-4" /> : <IconCopy className="size-4" />}
                    {copied ? 'Tersalin' : 'Salin'}
                  </Button>
                </div>
                <p className="text-xs">
                  Kata sandi ini hanya ditampilkan sekali. Segera kirimkan ke pelanggan melalui
                  WhatsApp.
                </p>
              </div>
            </Note>
          )}

          <Form
            route="admin.customers.reset_password"
            resetOnSuccess
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            {({ errors, processing }) => (
              <>
                <CsrfField />
                <div className="flex-1">
                  <PhoneInput
                    id="reset-customer-phone"
                    name="phone"
                    label="Nomor WhatsApp pelanggan"
                    error={errors.phone}
                    required
                  />
                </div>
                <Button type="submit" isDisabled={processing} className="h-12 shrink-0">
                  {processing ? 'Memproses…' : 'Buat kata sandi sementara'}
                </Button>
              </>
            )}
          </Form>
        </section>
      </div>

      <BulkActionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        isDisabled={isLoadingPreview}
      >
        <Button
          type="button"
          size="sm"
          className="min-h-11 gap-1.5 bg-card text-primary hover:bg-card/90"
          isDisabled={isLoadingPreview}
          onPress={openReminderPreview}
        >
          <IconBrandWhatsapp aria-hidden="true" className="size-4" />
          {isLoadingPreview ? 'Memuat…' : 'Kirim pengingat'}
        </Button>
      </BulkActionBar>

      <Dialog
        isOpen={previewItems !== null}
        onOpenChange={(open) => !open && setPreviewItems(null)}
      >
        <DialogHeader>
          <DialogTitle>Pratinjau Pengingat Kembali</DialogTitle>
          <DialogDescription>
            {whatsappEnabled
              ? 'Pesan akan dikirim satu per satu di latar belakang dengan jeda acak 5–15 detik.'
              : 'WhatsApp otomatis dimatikan. Klik tombol WhatsApp untuk setiap pelanggan untuk mengirim dan mencatat pengingat.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-80 flex-col gap-3 overflow-y-auto">
          {previewItems?.map((item) => {
            const isReminded = remindedIds.includes(item.id)
            return (
              <div key={item.id} className="rounded-2xl border border-border p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{item.fullName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{item.phoneMasked}</p>
                  </div>
                  {!whatsappEnabled &&
                    (isReminded ? (
                      <Badge variant="secondary">Sudah diingatkan</Badge>
                    ) : (
                      <a
                        href={item.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleManualClick(item.id)}
                        className={buttonVariants({ size: 'sm', variant: 'outline' })}
                      >
                        <IconBrandWhatsapp aria-hidden="true" className="mr-1.5 size-4" />
                        Kirim WA
                      </a>
                    ))}
                </div>
                <p className="mt-2 rounded-xl bg-muted/60 p-2 text-xs text-foreground">
                  {item.text}
                </p>
              </div>
            )
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onPress={() => {
              setPreviewItems(null)
              if (remindedIds.length > 0) {
                router.reload({ only: ['customers'] })
              }
            }}
          >
            Tutup
          </Button>
          {whatsappEnabled && (
            <Button type="button" isDisabled={isSending} onPress={handleSendBackground}>
              <IconSend aria-hidden="true" className="mr-1.5 size-4" />
              {isSending ? 'Menjadwalkan…' : 'Kirim Pengingat'}
            </Button>
          )}
        </DialogFooter>
      </Dialog>
    </>
  )
}

AdminCustomers.layout = (page: ReactNode) => (
  <OwnerLayout active="pelanggan" title="Pelanggan">
    {page}
  </OwnerLayout>
)
