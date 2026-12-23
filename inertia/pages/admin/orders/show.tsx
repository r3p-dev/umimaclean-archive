import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  IconBrandWhatsapp,
  IconChevronLeft,
  IconPhoto,
  IconTruckDelivery,
} from '@tabler/icons-react'
import { cn } from 'cn'
import type { OwnerOrderDetail } from '#services/order_service'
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
  order: OwnerOrderDetail
}

type EditablePayment = Props['order']['payments'][number]

const CORRECTABLE_TO_PAID = new Set(['pending', 'expired', 'failed', 'cancelled', 'cancel_failed'])

export default function AdminOrderShow({ order }: Props) {
  const { flash } = usePage()
  const cancelResults = flash?.ownerCancelResults ?? []
  const cancelResult = cancelResults.find((item) => item.orderId === order.id)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [editingPayment, setEditingPayment] = useState<EditablePayment | null>(null)
  const [payMethod, setPayMethod] = useState<'cash' | 'qris'>('cash')
  const [payChannel, setPayChannel] = useState('')
  const [payAmount, setPayAmount] = useState('')
  const [markAsPaid, setMarkAsPaid] = useState(false)
  const [payReason, setPayReason] = useState('')
  const [payError, setPayError] = useState<string | null>(null)
  const live = useLiveReload([`orders/${order.id}`], ['order'], {
    isDirty: cancelOpen || editingPayment !== null,
  })

  function openCorrection(payment: EditablePayment) {
    setEditingPayment(payment)
    setPayMethod(payment.method === 'qris' ? 'qris' : 'cash')
    setPayChannel(payment.channel ?? '')
    setPayAmount(String(payment.amount))
    setMarkAsPaid(false)
    setPayReason('')
    setPayError(null)
  }

  function handleCorrectionSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (!editingPayment) return
    const trimmedReason = payReason.trim()
    if (trimmedReason.length < 3) {
      setPayError('Alasan koreksi minimal 3 karakter.')
      return
    }
    const numericAmount = Number(payAmount)
    if (!Number.isInteger(numericAmount) || numericAmount < 1) {
      setPayError('Nominal pembayaran harus berupa angka bulat positif.')
      return
    }
    setPayError(null)
    setIsSubmitting(true)
    router.post(
      urlFor('admin.orders.payments.correct', { orderId: order.id, id: editingPayment.id }),
      {
        method: payMethod,
        channel: payChannel.trim() || null,
        amount: numericAmount,
        markAsPaid,
        reason: trimmedReason,
      },
      {
        onSuccess: () => setEditingPayment(null),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function handleCancelSubmit(event: SyntheticEvent) {
    event.preventDefault()
    const trimmed = reason.trim()
    if (trimmed.length < 3) {
      setReasonError('Alasan pembatalan minimal 3 karakter.')
      return
    }
    setReasonError(null)
    setIsSubmitting(true)
    router.post(
      urlFor('admin.orders.cancel', { id: order.id }),
      { reason: trimmed },
      {
        onSuccess: () => {
          setCancelOpen(false)
          setReason('')
        },
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  const primaryPayment =
    order.payments.find((p) => p.status === 'paid') ?? order.payments[0] ?? null
  const declaredSummary = order.declaredItems
    .reduce<Array<{ label: string; count: number }>>((acc, item) => {
      const existing = acc.find((entry) => entry.label === item.itemKindLabel.toLowerCase())
      if (existing) {
        existing.count += 1
      } else {
        acc.push({ label: item.itemKindLabel.toLowerCase(), count: 1 })
      }
      return acc
    }, [])
    .map((entry) => `${entry.count} ${entry.label}`)
    .join(', ')

  return (
    <>
      <Head title={`Pesanan ${order.number}`} />

      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <Link
            route="admin.orders.index"
            className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            <IconChevronLeft aria-hidden="true" className="size-4.5" />
            Pesanan
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-3xl leading-tight font-bold tracking-tight md:text-4xl">
              {order.number}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {order.source === 'walk_in' ? 'Di toko' : order.sourceLabel} · dipesan{' '}
            {order.createdAtLabel} · {order.customer.fullName}
          </p>
        </header>

        <LiveConnectionNotice
          isDisconnected={live.isDisconnected}
          hasPendingUpdate={live.hasPendingUpdate}
          onApplyUpdate={live.applyPendingUpdate}
        />

        {cancelResult?.whatsappUrl && (
          <Note tone="attention" className="rounded-3xl border-0 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium">
                Kirim pemberitahuan pembatalan kepada {order.customer.fullName}:
              </p>
              <a
                href={cancelResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <IconBrandWhatsapp className="size-4" />
                Kirim WhatsApp
              </a>
            </div>
          </Note>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-5">
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold tracking-tight">Barang &amp; layanan</h2>
              <div className="rounded-3xl bg-card p-5 sm:p-6">
                {order.inspectedItems.length === 0 ? (
                  order.declaredItems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Belum ada barang tercatat.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {order.declaredItems.map((item) => (
                        <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                          <p className="font-semibold">{item.itemKindLabel}</p>
                          <p className="text-sm text-muted-foreground">
                            {[item.brand, item.type, item.size].filter(Boolean).join(' · ') ||
                              'Menunggu pemeriksaan'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <ul className="divide-y divide-border">
                    {order.inspectedItems.map((item) => {
                      const lines =
                        order.activeBill?.lines.filter((line) => line.orderItemId === item.id) ?? []
                      return (
                        <li key={item.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                          <div>
                            <p className="font-bold text-foreground">{item.itemKindLabel}</p>
                            <p className="text-sm text-muted-foreground">
                              {[item.name, item.size, item.conditionNote]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                          {lines.length > 0 && (
                            <ul className="flex flex-col gap-1 text-sm">
                              {lines.map((line) => (
                                <li
                                  key={line.id}
                                  className="flex items-baseline justify-between gap-3"
                                >
                                  <span className="text-foreground/90">{line.serviceName}</span>
                                  <span className="shrink-0 font-medium tabular-nums">
                                    {line.serviceType === 'addon' ? '+' : ''}
                                    {formatRupiah(line.chargedPrice)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}

                {order.activeBill && (
                  <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-foreground pt-4">
                    <span className="font-bold">Total</span>
                    <span className="text-lg font-bold tabular-nums">
                      {formatRupiah(order.activeBill.total)}
                    </span>
                  </div>
                )}
              </div>

              {declaredSummary && (
                <p className="text-xs text-muted-foreground">
                  Pelanggan menulis {order.declaredItems.length} barang ({declaredSummary}).
                </p>
              )}
              {order.note && (
                <p className="text-sm text-muted-foreground">
                  Catatan pelanggan: <span className="text-foreground">{order.note}</span>
                </p>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold tracking-tight">Jemput &amp; antar</h2>
              <div className="divide-y divide-border rounded-3xl bg-card px-5 py-2 sm:px-6">
                {order.addresses.length === 0 ? (
                  <div className="flex items-start gap-3 py-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-foreground/80">
                      <IconTruckDelivery aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold">{order.returnMethodLabel}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.customer.fullName}, {order.customer.phoneMasked}
                      </p>
                    </div>
                  </div>
                ) : (
                  order.addresses.map((address) => (
                    <div key={address.id} className="flex items-start gap-3 py-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-foreground/80">
                        <IconTruckDelivery aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0 text-sm">
                        <p className="font-bold text-foreground">
                          {address.kind === 'pickup' ? 'Jemput' : 'Diantar ke'} {address.label}
                          {order.tripStaffName ? ` · ${order.tripStaffName}` : ''}
                        </p>
                        <p className="text-muted-foreground">
                          {address.addressText}, {address.kecamatan}
                        </p>
                        <p className="text-muted-foreground">
                          {address.recipientName}, {address.recipientPhoneMasked}
                          {address.kind === 'delivery' && order.deliveredToName
                            ? ` · Diterima ${order.deliveredToName}`
                            : ''}
                        </p>
                        {address.kind === 'pickup' && order.pickupScheduleLabel && (
                          <p className="text-muted-foreground">{order.pickupScheduleLabel}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {order.photos.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
                  <IconPhoto aria-hidden="true" className="size-5" />
                  Foto bukti
                </h2>
                <div className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-5 sm:grid-cols-3">
                  {order.photos.map((photo) => (
                    <figure key={photo.id} className="flex flex-col gap-1.5">
                      {photo.hasFile ? (
                        <img
                          src={urlFor('proof_photos.show', { id: photo.id })}
                          alt={photo.kindLabel}
                          className="aspect-square w-full rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded-2xl bg-muted px-3 text-center text-xs text-muted-foreground">
                          Foto dihapus otomatis setelah 90 hari
                        </div>
                      )}
                      <figcaption className="text-xs text-muted-foreground">
                        {photo.kindLabel} · {photo.createdAtLabel}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {order.customerHistory.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold tracking-tight">Riwayat pesanan pelanggan</h2>
                  {order.customerHistoryCount > 5 && (
                    <Link
                      href={urlFor(
                        'admin.orders.index',
                        {},
                        { qs: { pelanggan: order.customer.id } }
                      )}
                      className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Lihat semua ({order.customerHistoryCount})
                    </Link>
                  )}
                </div>
                <ul className="divide-y divide-border rounded-3xl bg-card px-5 py-2 sm:px-6">
                  {order.customerHistory.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          route="admin.orders.show"
                          routeParams={{ id: item.id }}
                          className="font-mono text-sm font-bold text-primary underline-offset-4 hover:underline"
                        >
                          {item.number}
                        </Link>
                        <OrderStatusBadge status={item.status} />
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        <p className="font-semibold text-foreground tabular-nums">
                          {item.billTotal !== null ? formatRupiah(item.billTotal) : '–'}
                        </p>
                        <p>{item.createdAtLabel}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside
            aria-label="Ringkasan dan riwayat pesanan"
            className="flex flex-col gap-4 lg:sticky lg:top-6"
          >
            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-xl font-bold tabular-nums">
                  {order.activeBill ? formatRupiah(order.activeBill.total) : '–'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Pembayaran</span>
                <span className="text-right font-semibold text-foreground">
                  {primaryPayment
                    ? `${primaryPayment.statusLabel} · ${primaryPayment.channel || primaryPayment.methodLabel}`
                    : 'Belum ada tagihan'}
                </span>
              </div>

              {order.payments.length > 0 && (
                <div className="flex flex-col gap-2 pt-1">
                  {order.payments.map((payment) => (
                    <Button
                      key={payment.id}
                      type="button"
                      variant="outline"
                      className="h-12 w-full"
                      onPress={() => openCorrection(payment)}
                    >
                      {order.payments.length === 1
                        ? 'Koreksi pembayaran'
                        : `Koreksi ${payment.methodLabel} #${payment.id}`}
                    </Button>
                  ))}
                </div>
              )}

              {order.canCancel && (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-12 w-full bg-destructive/10 font-semibold text-destructive hover:bg-destructive/15"
                  onPress={() => setCancelOpen(true)}
                >
                  Batalkan pesanan
                </Button>
              )}
            </section>

            <section className="flex flex-col gap-4 rounded-4xl bg-sidebar p-5 text-sidebar-accent-foreground sm:p-6">
              <h2 className="text-lg font-bold tracking-tight">Riwayat status</h2>
              {order.events.length === 0 ? (
                <p className="text-sm text-sidebar-foreground">Belum ada riwayat status.</p>
              ) : (
                <ol className="divide-y divide-sidebar-border">
                  {order.events.map((event, index) => (
                    <li key={event.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-1.5 size-2.5 shrink-0 rounded-full',
                          index === 0 ? 'bg-primary' : 'border border-primary'
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-sidebar-accent-foreground">
                          {event.statusLabel}
                        </p>
                        <p className="text-xs text-sidebar-foreground">
                          {event.shortCreatedAtLabel} · {event.actorName}
                        </p>
                        {event.note && (
                          <p className="mt-0.5 text-xs text-sidebar-foreground/80">{event.note}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </aside>
        </div>
      </div>

      <Dialog isOpen={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogHeader>
          <DialogTitle>Batalkan pesanan?</DialogTitle>
          <DialogDescription>
            Tindakan ini menghentikan kurir jika sedang bertugas, membatalkan QRIS aktif, dan
            menandai pembayaran lunas sebagai perlu refund.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCancelSubmit} className="mt-4 flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="owner-cancel-reason">Alasan (wajib)</FieldLabel>
            <Input
              id="owner-cancel-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Contoh: Pelanggan meminta pembatalan via telepon"
              required
              minLength={3}
              maxLength={200}
            />
            {reasonError && <FieldError>{reasonError}</FieldError>}
          </Field>
          <DialogFooter>
            <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
              Batal
            </DialogClose>
            <Button type="submit" variant="destructive" isDisabled={isSubmitting}>
              {isSubmitting ? 'Memproses…' : 'Batalkan pesanan'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <Dialog
        isOpen={editingPayment !== null}
        onOpenChange={(open) => {
          if (!open) setEditingPayment(null)
        }}
      >
        <DialogHeader>
          <DialogTitle>Koreksi pembayaran</DialogTitle>
          <DialogDescription>
            Dicatat sebagai tindakan sensitif di Aktivitas Staf.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCorrectionSubmit} className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Cara bayar</span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={payMethod === 'cash'}
                onClick={() => setPayMethod('cash')}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  payMethod === 'cash'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                )}
              >
                Tunai
              </button>
              <button
                type="button"
                aria-pressed={payMethod === 'qris'}
                onClick={() => setPayMethod('qris')}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  payMethod === 'qris'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                )}
              >
                QRIS
              </button>
            </div>
          </div>

          <Field>
            <FieldLabel htmlFor="correct-payment-amount">Nominal diterima (Rp)</FieldLabel>
            <Input
              id="correct-payment-amount"
              type="number"
              min={1}
              value={payAmount}
              onChange={(event) => setPayAmount(event.target.value)}
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="correct-payment-channel">Kanal</FieldLabel>
            <Input
              id="correct-payment-channel"
              value={payChannel}
              onChange={(event) => setPayChannel(event.target.value)}
              placeholder="Contoh: Tunai, QRIS, Transfer BCA"
              maxLength={60}
            />
          </Field>

          {editingPayment &&
            CORRECTABLE_TO_PAID.has(editingPayment.status) &&
            order.status === 'awaiting_payment' && (
              <div className="flex min-h-11 items-center gap-2">
                <Checkbox isSelected={markAsPaid} onChange={setMarkAsPaid}>
                  Tandai sebagai Lunas (uang sudah diterima)
                </Checkbox>
              </div>
            )}

          <Field>
            <FieldLabel htmlFor="correct-payment-reason">Catatan (wajib)</FieldLabel>
            <Input
              id="correct-payment-reason"
              value={payReason}
              onChange={(event) => setPayReason(event.target.value)}
              placeholder="Contoh: Pelanggan bayar tunai di toko"
              required
              minLength={3}
              maxLength={200}
            />
            {payError && <FieldError>{payError}</FieldError>}
          </Field>

          <DialogFooter>
            <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
              Batal
            </DialogClose>
            <Button type="submit" isDisabled={isSubmitting}>
              {isSubmitting ? 'Menyimpan…' : 'Simpan koreksi'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  )
}

AdminOrderShow.layout = (page: ReactNode) => (
  <OwnerLayout active="pesanan" title="Detail pesanan">
    {page}
  </OwnerLayout>
)
