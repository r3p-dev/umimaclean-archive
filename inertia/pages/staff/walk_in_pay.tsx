import { useState, type SyntheticEvent } from 'react'
import { Head, router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { IconCash, IconCheck, IconPlus, IconPrinter } from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import QrisPaymentPanel from '~/components/molecules/qris_payment_panel'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { formatRupiah } from '~/lib/format'
import { STAGE_TONES } from '~/lib/order_status'

type BillLine = {
  id: number
  orderItemId: number
  serviceName: string
  serviceType: string
  chargedPrice: number
}

type Props = {
  order: {
    id: number
    number: string
    status: string
    customerName: string
  }
  bill: {
    id: number
    total: number
    lines: BillLine[]
  } | null
  payment: {
    id: number
    status: string
    method: string
    amount: number
    cashReceived: number | null
    changeAmount: number | null
    qrContent: string | null
    qrUrl: string | null
    expiresAt: string | null
    paidAt: string | null
  } | null
  cashAvailable: boolean
  qrisAvailable: boolean
  qrisEnabledByStore: boolean
  qrisConfigured: boolean
}

function quickCashAmounts(total: number): number[] {
  const candidates = [total]
  const steps = [50_000, 100_000, 150_000, 200_000, 250_000, 300_000, 500_000]
  for (const amount of steps) {
    if (amount > total && candidates.length < 4) {
      candidates.push(amount)
    }
  }
  return candidates
}

export default function WalkInPay({
  order,
  bill,
  payment,
  cashAvailable,
  qrisAvailable,
  qrisEnabledByStore,
  qrisConfigured,
}: Props) {
  const billTotal = bill?.total ?? 0
  const [method, setMethod] = useState<'cash' | 'qris'>(() => (cashAvailable ? 'cash' : 'qris'))
  const [cashInput, setCashInput] = useState(() => String(billTotal))
  const [cashError, setCashError] = useState<string | null>(null)
  const [cashSubmitting, setCashSubmitting] = useState(false)

  const parsedCash = Number(cashInput)
  const isCashValid = Number.isFinite(parsedCash) && parsedCash >= billTotal
  const diffAmount = Number.isFinite(parsedCash) ? parsedCash - billTotal : -billTotal

  const isPaid =
    payment?.status === 'paid' ||
    (order.status !== 'awaiting_payment' && order.status !== 'cancelled')

  function handleCashSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (!Number.isFinite(parsedCash) || parsedCash < billTotal) {
      setCashError('Uang tunai yang diterima kurang dari total tagihan.')
      return
    }
    setCashError(null)
    setCashSubmitting(true)
    router.post(
      urlFor('staff.walkin.pay.cash', { id: order.id }),
      { cashReceived: Math.round(parsedCash) },
      { onFinish: () => setCashSubmitting(false) }
    )
  }

  return (
    <StaffLayout active="transaksi">
      <Head title={`Bayar di kasir · ${order.number}`} />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4.5 px-4 py-5 md:px-6 md:py-9">
        <header className="flex flex-col gap-0.5">
          <span className="text-sm text-muted-foreground">
            Bayar di kasir · <span className="font-mono font-semibold">{order.number}</span>
          </span>
          <h1 className="text-3xl leading-tight font-bold tracking-tight tabular-nums lg:text-4xl">
            {formatRupiah(billTotal)}
          </h1>
        </header>

        {isPaid ? (
          <section className="flex flex-col items-center gap-4 rounded-3xl bg-card p-6 text-center">
            <div
              className={cn(
                'flex size-12 items-center justify-center rounded-full',
                STAGE_TONES.selesai
              )}
            >
              <IconCheck aria-hidden="true" className="size-6" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold">Pembayaran Lunas</h2>
              <p className="text-sm text-muted-foreground">
                Metode: {payment?.method === 'cash' ? 'Tunai' : 'QRIS'} · Total{' '}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatRupiah(payment?.amount ?? billTotal)}
                </span>
              </p>
              {payment?.method === 'cash' && payment.cashReceived !== null && (
                <p className="text-sm text-muted-foreground">
                  Diterima{' '}
                  <span className="tabular-nums">{formatRupiah(payment.cashReceived)}</span> ·
                  Kembalian{' '}
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatRupiah(payment.changeAmount ?? 0)}
                  </span>
                </p>
              )}
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href={urlFor('staff.print.receipt', { id: order.id })}
                className={cn(buttonVariants(), 'min-h-12 gap-2 rounded-full px-5')}
              >
                <IconPrinter className="size-4" />
                Cetak struk
              </Link>
              <Link
                href={urlFor('staff.walkin.create')}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'min-h-12 gap-2 rounded-full px-5'
                )}
              >
                <IconPlus className="size-4" />
                Transaksi baru
              </Link>
            </div>
          </section>
        ) : order.status !== 'awaiting_payment' ? (
          <Note tone="info">Pesanan ini tidak sedang menunggu pembayaran.</Note>
        ) : !cashAvailable && !qrisEnabledByStore ? (
          <Note tone="attention">
            Semua metode pembayaran sedang dinonaktifkan di pengaturan toko.
          </Note>
        ) : (
          <>
            <div role="group" aria-label="Metode bayar" className="flex gap-1.5 overflow-x-auto">
              {cashAvailable && (
                <button
                  type="button"
                  aria-pressed={method === 'cash'}
                  onClick={() => setMethod('cash')}
                  className={cn(
                    'min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    method === 'cash'
                      ? 'border-foreground bg-foreground font-semibold text-background'
                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                  )}
                >
                  Tunai
                </button>
              )}
              {qrisEnabledByStore && (
                <button
                  type="button"
                  aria-pressed={method === 'qris'}
                  onClick={() => setMethod('qris')}
                  className={cn(
                    'min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    method === 'qris'
                      ? 'border-foreground bg-foreground font-semibold text-background'
                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                  )}
                >
                  QRIS
                </button>
              )}
            </div>

            {method === 'cash' && cashAvailable && (
              <form
                onSubmit={handleCashSubmit}
                className="flex flex-col gap-3.5 rounded-3xl bg-card p-5"
              >
                <Field data-invalid={Boolean(cashError) || undefined}>
                  <FieldLabel htmlFor="walkin-cash-received">Uang diterima</FieldLabel>
                  <Input
                    id="walkin-cash-received"
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={cashInput}
                    onChange={(event) => {
                      setCashInput(event.target.value)
                      setCashError(null)
                    }}
                    className="min-h-12 text-xl font-bold tabular-nums"
                  />
                  {cashError && <FieldError>{cashError}</FieldError>}
                </Field>

                <div className="flex flex-wrap gap-1.5">
                  {quickCashAmounts(billTotal).map((amount) => (
                    <Button
                      key={amount}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10 rounded-full px-4"
                      onPress={() => {
                        setCashInput(String(amount))
                        setCashError(null)
                      }}
                    >
                      {amount === billTotal ? 'Uang pas' : formatRupiah(amount)}
                    </Button>
                  ))}
                </div>

                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="text-base font-semibold">
                    {isCashValid ? 'Kembalian' : 'Uang kurang'}
                  </span>
                  <strong
                    className={cn(
                      'text-2xl font-bold tabular-nums',
                      isCashValid ? 'text-foreground' : 'text-destructive'
                    )}
                  >
                    {formatRupiah(Math.abs(diffAmount))}
                  </strong>
                </div>

                <Button
                  type="submit"
                  className="min-h-12 w-full gap-2 rounded-full text-base"
                  isDisabled={cashSubmitting}
                >
                  <IconCash className="size-5" />
                  Terima pembayaran tunai
                </Button>
              </form>
            )}

            {method === 'qris' && qrisEnabledByStore && (
              <div className="flex flex-col gap-3">
                <QrisPaymentPanel
                  orderId={order.id}
                  orderNumber={order.number}
                  orderStatus={order.status}
                  payment={payment}
                  qrisAvailable={qrisAvailable && qrisConfigured}
                  createHref={urlFor('staff.walkin.pay.qris', { id: order.id })}
                  createLabel="Tampilkan QRIS"
                  unavailableMessage="Pembayaran QRIS sedang tidak tersedia karena belum dikonfigurasi."
                />
                {payment?.status === 'pending' && (
                  <p className="text-center text-sm text-muted-foreground">
                    Minta pelanggan scan kode ini. Halaman berpindah sendiri saat pembayaran masuk.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </StaffLayout>
  )
}
