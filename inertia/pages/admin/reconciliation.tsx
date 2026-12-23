import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { Head, router } from '@inertiajs/react'
import { IconArrowsExchange, IconRefresh } from '@tabler/icons-react'
import { cn } from 'cn'
import type {
  ReconciliationFilter,
  ReconciliationFlag,
  ReconciliationPage,
  ReconciliationPaymentItem,
} from '#services/payment_service'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import DataTable, { buildPageHref, type DataTableColumn } from '~/components/organisms/data_table'
import OwnerLayout from '~/components/templates/owner_layout'
import { Button, buttonVariants } from '~/components/ui/button'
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

type Props = {
  reconciliation: ReconciliationPage
}

type PendingAction = {
  paymentId: number
  orderNumber: string
  title: string
  description: string
  url: string
  extra?: Record<string, string>
}

const FLAG_LABELS: Record<ReconciliationFlag, string> = {
  refund_due: 'Refund perlu',
  cancel_failed: 'Gagal batal',
  amount_mismatch: 'Nominal beda',
  paid_order_waiting: 'Lunas menunggu',
  pending_expired: 'Kedaluwarsa',
}

const FLAG_TONES: Record<ReconciliationFlag, string> = {
  refund_due: 'bg-amber-50 text-amber-900',
  cancel_failed: 'bg-destructive/10 text-destructive',
  amount_mismatch: 'bg-destructive/10 text-destructive',
  paid_order_waiting: 'bg-accent text-primary',
  pending_expired: 'bg-muted text-muted-foreground',
}

function explanationLine(item: ReconciliationPaymentItem): string {
  if (item.status === 'refund_due') {
    return `Pesanan dibatalkan setelah dibayar · ${item.createdAtLabel}`
  }
  if (item.status === 'amount_mismatch' && item.settledAmount !== null) {
    return `Masuk ${formatRupiah(item.settledAmount)}, tagihan ${formatRupiah(item.amount)} · ${item.createdAtLabel}`
  }
  if (item.status === 'cancel_failed') {
    return `Pesanan batal, QRIS gagal dibatalkan · ${item.createdAtLabel}`
  }
  if (item.flags.includes('paid_order_waiting')) {
    return `Pembayaran lunas, pesanan masih menunggu · ${item.createdAtLabel}`
  }
  if (item.expiresAtLabel) {
    return `${item.customerName} · Kedaluwarsa ${item.expiresAtLabel}`
  }
  return `${item.customerName} · ${item.createdAtLabel}`
}

export default function AdminReconciliationPage({ reconciliation }: Props) {
  const baseUrl = urlFor('admin.reconciliation.index')
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function openAction(action: PendingAction) {
    setPendingAction(action)
    setNote('')
    setNoteError(null)
  }

  function applyFilter(next: ReconciliationFilter) {
    router.get(baseUrl, { filter: next }, { preserveState: true, preserveScroll: true })
  }

  function handleActionSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (!pendingAction) return
    const trimmed = note.trim()
    if (trimmed.length < 3) {
      setNoteError('Catatan minimal 3 karakter.')
      return
    }
    setNoteError(null)
    setIsSubmitting(true)
    router.post(
      pendingAction.url,
      { note: trimmed, ...(pendingAction.extra ?? {}) },
      {
        onSuccess: () => setPendingAction(null),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function renderActions(item: ReconciliationPaymentItem) {
    return (
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {item.status === 'refund_due' && (
          <Button
            type="button"
            size="sm"
            className="min-h-11"
            onPress={() =>
              openAction({
                paymentId: item.id,
                orderNumber: item.orderNumber,
                title: `Tandai sudah refund (${item.orderNumber})`,
                description: 'Catat bahwa dana telah dikembalikan ke pelanggan di luar aplikasi.',
                url: urlFor('admin.reconciliation.refund', { id: item.id }),
              })
            }
          >
            Catat refund
          </Button>
        )}

        {item.flags.includes('paid_order_waiting') && (
          <Button
            type="button"
            size="sm"
            className="min-h-11"
            onPress={() =>
              openAction({
                paymentId: item.id,
                orderNumber: item.orderNumber,
                title: `Lanjutkan pesanan ${item.orderNumber}`,
                description: 'Memindahkan pesanan dari Menunggu Pembayaran ke Dalam Pencucian.',
                url: urlFor('admin.reconciliation.advance', { id: item.id }),
              })
            }
          >
            Lanjutkan pesanan
          </Button>
        )}

        {item.status === 'amount_mismatch' && (
          <>
            <Button
              type="button"
              size="sm"
              className="min-h-11"
              onPress={() =>
                openAction({
                  paymentId: item.id,
                  orderNumber: item.orderNumber,
                  title: `Terima nominal (${item.orderNumber})`,
                  description:
                    'Ubah pembayaran menjadi Lunas dan lanjutkan pesanan bila belum dibayar.',
                  url: urlFor('admin.reconciliation.mismatch', { id: item.id }),
                  extra: { resolution: 'accept' },
                })
              }
            >
              Terima nominal
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-11"
              onPress={() =>
                openAction({
                  paymentId: item.id,
                  orderNumber: item.orderNumber,
                  title: `Refund selisih (${item.orderNumber})`,
                  description: 'Tandai nominal tidak cocok sudah dikembalikan ke pelanggan.',
                  url: urlFor('admin.reconciliation.mismatch', { id: item.id }),
                  extra: { resolution: 'refund' },
                })
              }
            >
              Refund selisih
            </Button>
          </>
        )}

        {item.status === 'cancel_failed' && (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-11"
              isDisabled={!reconciliation.qrisConfigured}
              onPress={() =>
                openAction({
                  paymentId: item.id,
                  orderNumber: item.orderNumber,
                  title: `Coba batal lagi (${item.orderNumber})`,
                  description: 'Mengirim ulang permintaan pembatalan ke Belibayar.',
                  url: urlFor('admin.reconciliation.retry_cancel', { id: item.id }),
                })
              }
            >
              Coba batal lagi
            </Button>
            <Button
              type="button"
              size="sm"
              className="min-h-11"
              onPress={() =>
                openAction({
                  paymentId: item.id,
                  orderNumber: item.orderNumber,
                  title: `Tandai selesai (${item.orderNumber})`,
                  description: 'Tutup kasus pembatalan gagal secara manual menjadi Dibatalkan.',
                  url: urlFor('admin.reconciliation.handled', { id: item.id }),
                })
              }
            >
              Tandai selesai
            </Button>
          </>
        )}

        {item.reference && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11 gap-1.5"
            isDisabled={!reconciliation.qrisConfigured}
            onPress={() =>
              openAction({
                paymentId: item.id,
                orderNumber: item.orderNumber,
                title: `Cek ulang QRIS ${item.orderNumber}`,
                description: 'Menanyakan status terbaru ke Belibayar.',
                url: urlFor('admin.reconciliation.recheck', { id: item.id }),
              })
            }
          >
            <IconRefresh aria-hidden="true" className="size-4" />
            Cek ulang
          </Button>
        )}
      </div>
    )
  }

  function renderChips(item: ReconciliationPaymentItem) {
    if (item.flags.length === 0) {
      return (
        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
          {item.statusLabel}
        </span>
      )
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {item.flags.map((flag) => (
          <span
            key={flag}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
              FLAG_TONES[flag]
            )}
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {FLAG_LABELS[flag]}
          </span>
        ))}
      </div>
    )
  }

  const columns: DataTableColumn<ReconciliationPaymentItem>[] = [
    {
      key: 'payment',
      header: 'Pembayaran',
      render: (item) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-bold text-foreground tabular-nums">
              {formatRupiah(item.amount)}
            </span>
            <Link
              route="admin.orders.show"
              routeParams={{ id: item.orderId }}
              className="font-mono text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              {item.orderNumber}
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">{explanationLine(item)}</p>
          {item.note && <p className="text-xs text-muted-foreground">Catatan: {item.note}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (item) => renderChips(item),
    },
    {
      key: 'actions',
      header: 'Aksi',
      headerClassName: 'text-right',
      render: (item) => renderActions(item),
    },
  ]

  const isFlaggedFilter = reconciliation.filter === 'cek'

  return (
    <>
      <Head title="Rekonsiliasi QRIS" />

      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
            Rekonsiliasi
          </h1>
          <p className="text-sm text-muted-foreground">Pembayaran QRIS 30 hari terakhir</p>
        </header>

        <nav aria-label="Filter rekonsiliasi" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={isFlaggedFilter}
            onClick={() => applyFilter('cek')}
            className={cn(
              'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              isFlaggedFilter
                ? 'border-foreground bg-foreground text-background'
                : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
            )}
          >
            Perlu dicek ({reconciliation.flaggedCount})
          </button>
          <button
            type="button"
            aria-pressed={!isFlaggedFilter}
            onClick={() => applyFilter('semua')}
            className={cn(
              'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              !isFlaggedFilter
                ? 'border-foreground bg-foreground text-background'
                : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
            )}
          >
            Semua
          </button>
        </nav>

        {!reconciliation.qrisConfigured && (
          <Note tone="attention" className="rounded-3xl border-0 px-5 py-4">
            Kunci Belibayar belum dikonfigurasi. Tombol <strong>Cek ulang</strong> dan{' '}
            <strong>Coba batal lagi</strong> dinonaktifkan sementara; tindakan manual tetap dapat
            digunakan.
          </Note>
        )}

        <DataTable
          items={reconciliation.items}
          getKey={(item) => item.id}
          columns={columns}
          empty={
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <IconArrowsExchange aria-hidden="true" className="size-6" />
              </div>
              <p className="font-semibold">
                {isFlaggedFilter ? 'Semua pembayaran beres' : 'Tidak ada transaksi QRIS terbaru'}
              </p>
              <p className="text-sm text-muted-foreground">
                {isFlaggedFilter
                  ? 'Tidak ada yang perlu dicek sekarang.'
                  : 'Semua transaksi QRIS dalam 30 hari terakhir akan tampil di sini.'}
              </p>
            </div>
          }
          pagination={{
            meta: reconciliation.meta,
            only: ['reconciliation'],
            pageHref: (page) => buildPageHref(baseUrl, { filter: reconciliation.filter }, page),
          }}
          renderMobileRow={(item) => (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-foreground tabular-nums">
                      {formatRupiah(item.amount)}
                    </span>
                    <Link
                      route="admin.orders.show"
                      routeParams={{ id: item.orderId }}
                      className="font-mono text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {item.orderNumber}
                    </Link>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{explanationLine(item)}</p>
                  {item.note && (
                    <p className="mt-0.5 text-xs text-muted-foreground">Catatan: {item.note}</p>
                  )}
                </div>
                <div className="shrink-0">{renderChips(item)}</div>
              </div>
              {renderActions(item)}
            </div>
          )}
        />
      </div>

      <Dialog
        isOpen={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
      >
        <DialogHeader>
          <DialogTitle>{pendingAction?.title}</DialogTitle>
          <DialogDescription>{pendingAction?.description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleActionSubmit} className="mt-4 flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="reconciliation-note">Catatan (wajib)</FieldLabel>
            <Input
              id="reconciliation-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Dana ditransfer balik via BCA"
              required
              minLength={3}
              maxLength={200}
            />
            {noteError && <FieldError>{noteError}</FieldError>}
          </Field>
          <DialogFooter>
            <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
              Batal
            </DialogClose>
            <Button type="submit" isDisabled={isSubmitting}>
              {isSubmitting ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  )
}

AdminReconciliationPage.layout = (page: ReactNode) => (
  <OwnerLayout active="rekonsiliasi" title="Rekonsiliasi">
    {page}
  </OwnerLayout>
)
