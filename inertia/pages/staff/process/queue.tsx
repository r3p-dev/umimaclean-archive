import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconBrandWhatsapp,
  IconCircleCheck,
  IconClipboardCheck,
  IconDots,
  IconPrinter,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import QueueRow, { QUEUE_LIST } from '~/components/organisms/queue_row'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { DropdownMenu, DropdownMenuItem, DropdownMenuTrigger } from '~/components/ui/dropdown_menu'
import { Field, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { formatRupiah } from '~/lib/format'
import { formatJakartaDateTime } from '~/lib/order_format'
import type { OrderStatus } from '~/lib/order_status'
import { useLiveReload } from '~/lib/use_live_reload'

type WorkshopOrder = {
  id: number
  number: string
  status: OrderStatus
  statusLabel: string
  source: string
  returnMethod: string
  returnMethodLabel?: string
  customerName: string
  itemSummary: string
  billTotal: number | null
  createdAt: string
  whatsappUrl: string | null
}

type Props = {
  periksa: WorkshopOrder[]
  bayar: WorkshopOrder[]
  cuci: WorkshopOrder[]
  ambil: WorkshopOrder[]
  total: number
}

type FilterKey = 'semua' | 'periksa' | 'bayar' | 'cuci' | 'ambil'

function stageOfRow(row: WorkshopOrder): Exclude<FilterKey, 'semua'> {
  if (row.status === 'picked_up' || row.status === 'in_inspection') return 'periksa'
  if (row.status === 'awaiting_payment') return 'bayar'
  if (row.status === 'in_cleaning') return 'cuci'
  return 'ambil'
}

export default function WorkshopQueue({ periksa, bayar, cuci, ambil }: Props) {
  const [filter, setFilter] = useState<FilterKey>('semua')
  const [cashOrder, setCashOrder] = useState<WorkshopOrder | null>(null)
  const [cashInput, setCashInput] = useState('')
  const [cashSubmitting, setCashSubmitting] = useState(false)
  const live = useLiveReload(['staff/queues'], ['periksa', 'bayar', 'cuci', 'ambil', 'total'], {
    isDirty: cashOrder !== null,
  })

  function openCashDialog(row: WorkshopOrder) {
    setCashOrder(row)
    setCashInput(String(row.billTotal ?? 0))
  }

  const parsedCash = Number(cashInput) || 0
  const cashTotal = cashOrder?.billTotal ?? 0
  const cashChange = Math.max(0, parsedCash - cashTotal)

  function submitCashPayment(event: SyntheticEvent) {
    event.preventDefault()
    if (!cashOrder) return
    setCashSubmitting(true)
    router.post(
      urlFor('staff.process.cash', { id: cashOrder.id }),
      { cashReceived: parsedCash },
      {
        preserveScroll: true,
        onSuccess: () => setCashOrder(null),
        onFinish: () => setCashSubmitting(false),
      }
    )
  }

  const allRows = [...periksa, ...bayar, ...cuci, ...ambil].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  )
  const visibleRows =
    filter === 'semua'
      ? allRows
      : filter === 'periksa'
        ? periksa
        : filter === 'bayar'
          ? bayar
          : filter === 'cuci'
            ? cuci
            : ambil

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: 'semua', label: `Semua (${allRows.length})` },
    { key: 'periksa', label: `Periksa (${periksa.length})` },
    { key: 'bayar', label: `Bayar (${bayar.length})` },
    { key: 'cuci', label: `Cuci (${cuci.length})` },
    { key: 'ambil', label: `Diambil (${ambil.length})` },
  ]

  const emptyMessage: Record<FilterKey, string> = {
    semua: 'Tidak ada pesanan di workshop.',
    periksa: 'Tidak ada pesanan menunggu pemeriksaan.',
    bayar: 'Tidak ada pesanan menunggu pembayaran.',
    cuci: 'Tidak ada pesanan dalam pencucian.',
    ambil: 'Tidak ada pesanan siap diambil di toko.',
  }

  function renderMeta(row: WorkshopOrder) {
    const items = row.itemSummary || 'Belum ada rincian barang'
    if (stageOfRow(row) === 'bayar' && row.billTotal !== null) {
      return `${items} · ${formatRupiah(row.billTotal)}`
    }
    return `${items} · ${formatJakartaDateTime(row.createdAt)}`
  }

  function renderAction(row: WorkshopOrder) {
    const stage = stageOfRow(row)

    if (stage === 'periksa') {
      return row.status === 'picked_up' ? (
        <Link
          href={urlFor('staff.process.inspect.start', { id: row.id })}
          method="post"
          as="button"
          className={cn(
            buttonVariants({ size: 'sm' }),
            'min-h-11 w-full rounded-full px-4 md:min-h-10 md:w-auto'
          )}
        >
          Mulai periksa
        </Link>
      ) : (
        <Link
          href={urlFor('staff.process.inspect', { id: row.id })}
          className={cn(
            buttonVariants({ size: 'sm' }),
            'min-h-11 w-full rounded-full px-4 md:min-h-10 md:w-auto'
          )}
        >
          Lanjutkan periksa
        </Link>
      )
    }

    if (stage === 'bayar') {
      return (
        <div className="flex w-full items-center justify-end gap-1.5 md:w-auto">
          {row.source === 'walk_in' ? (
            <Link
              href={urlFor('staff.walkin.pay', { id: row.id })}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'min-h-11 flex-1 rounded-full px-4 md:min-h-10 md:flex-none'
              )}
            >
              Bayar
            </Link>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 flex-1 rounded-full px-4 md:min-h-10 md:flex-none"
              onPress={() => openCashDialog(row)}
            >
              Terima tunai
            </Button>
          )}
          <DropdownMenuTrigger>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Aksi lain ${row.number}`}
              className="size-11 shrink-0 rounded-full hover:bg-muted"
            >
              <IconDots className="size-5" />
            </Button>
            <DropdownMenu placement="bottom end" className="min-w-48">
              <DropdownMenuItem
                href={urlFor('staff.process.inspect', { id: row.id })}
                textValue="Periksa ulang"
              >
                <IconClipboardCheck className="size-4" />
                Periksa ulang
              </DropdownMenuItem>
              {row.whatsappUrl && (
                <DropdownMenuItem
                  href={row.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  textValue="Kirim tagihan WA"
                >
                  <IconBrandWhatsapp className="size-4" />
                  Kirim tagihan WA
                </DropdownMenuItem>
              )}
            </DropdownMenu>
          </DropdownMenuTrigger>
        </div>
      )
    }

    if (stage === 'cuci') {
      return (
        <div className="flex w-full items-center justify-end gap-1.5 md:w-auto">
          <Link
            href={urlFor('staff.process.wash', { id: row.id })}
            className={cn(
              buttonVariants({ size: 'sm' }),
              'min-h-11 flex-1 rounded-full px-4 md:min-h-10 md:flex-none'
            )}
          >
            Selesai cuci
          </Link>
          <DropdownMenuTrigger>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Aksi lain ${row.number}`}
              className="size-11 shrink-0 rounded-full hover:bg-muted"
            >
              <IconDots className="size-5" />
            </Button>
            <DropdownMenu placement="bottom end" className="min-w-40">
              <DropdownMenuItem
                href={urlFor('staff.print.label', { id: row.id })}
                textValue="Label"
              >
                <IconPrinter className="size-4" />
                Label
              </DropdownMenuItem>
              <DropdownMenuItem
                href={urlFor('staff.print.receipt', { id: row.id })}
                textValue="Struk"
              >
                <IconPrinter className="size-4" />
                Struk
              </DropdownMenuItem>
            </DropdownMenu>
          </DropdownMenuTrigger>
        </div>
      )
    }

    return (
      <div className="flex w-full items-center justify-end gap-1.5 md:w-auto">
        <Link
          href={urlFor('staff.process.handover', { id: row.id })}
          method="post"
          as="button"
          className={cn(
            buttonVariants({ size: 'sm' }),
            'min-h-11 flex-1 rounded-full px-4 md:min-h-10 md:flex-none'
          )}
        >
          Serahkan
        </Link>
        <DropdownMenuTrigger>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Aksi lain ${row.number}`}
            className="size-11 shrink-0 rounded-full hover:bg-muted"
          >
            <IconDots className="size-5" />
          </Button>
          <DropdownMenu placement="bottom end" className="min-w-40">
            <DropdownMenuItem href={urlFor('staff.print.label', { id: row.id })} textValue="Label">
              <IconPrinter className="size-4" />
              Label
            </DropdownMenuItem>
            <DropdownMenuItem
              href={urlFor('staff.print.receipt', { id: row.id })}
              textValue="Struk"
            >
              <IconPrinter className="size-4" />
              Struk
            </DropdownMenuItem>
          </DropdownMenu>
        </DropdownMenuTrigger>
      </div>
    )
  }

  return (
    <>
      <Head title="Workshop" />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 md:px-10 md:py-9">
        <LiveConnectionNotice
          isDisconnected={live.isDisconnected}
          hasPendingUpdate={live.hasPendingUpdate}
          onApplyUpdate={live.applyPendingUpdate}
        />

        <header className="flex flex-col gap-0.5">
          <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">Workshop</h1>
          <p className="text-sm text-muted-foreground">Paling lama di atas</p>
        </header>

        <div
          role="group"
          aria-label="Saring tahap"
          className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          {filters.map((item) => {
            const isActive = filter === item.key
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFilter(item.key)}
                className={cn(
                  'min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive
                    ? 'border-foreground bg-foreground font-semibold text-background'
                    : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {visibleRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-3xl bg-card px-6 py-12 text-center">
            <IconCircleCheck className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium text-muted-foreground">{emptyMessage[filter]}</p>
          </div>
        ) : (
          <ul className={QUEUE_LIST}>
            {visibleRows.map((row) => (
              <QueueRow
                key={row.id}
                title={row.customerName}
                number={row.number}
                meta={renderMeta(row)}
                side={<OrderStatusBadge status={row.status} />}
                action={renderAction(row)}
              />
            ))}
          </ul>
        )}
      </div>

      <Dialog isOpen={cashOrder !== null} onOpenChange={(open) => !open && setCashOrder(null)}>
        {cashOrder && (
          <form onSubmit={submitCashPayment} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Terima Tunai {cashOrder.number}</DialogTitle>
              <DialogDescription>
                Total tagihan: {formatRupiah(cashTotal)}. Pembayaran tunai akan membatalkan QRIS
                aktif jika ada.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="cash-received-input">Uang diterima (Rp)</FieldLabel>
              <Input
                id="cash-received-input"
                type="number"
                min={cashTotal}
                step={500}
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                required
              />
            </Field>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-muted-foreground">Kembalian</span>
              <span className="tabular-nums">{formatRupiah(cashChange)}</span>
            </div>
            <DialogFooter>
              <DialogClose variant="outline" isDisabled={cashSubmitting}>
                Batal
              </DialogClose>
              <Button type="submit" isDisabled={cashSubmitting || parsedCash < cashTotal}>
                Simpan Pembayaran
              </Button>
            </DialogFooter>
          </form>
        )}
      </Dialog>
    </>
  )
}

WorkshopQueue.layout = (page: ReactNode) => <StaffLayout active="proses">{page}</StaffLayout>
