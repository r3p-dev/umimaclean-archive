import { useState, type SyntheticEvent } from 'react'
import { Head, router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { IconArrowLeft, IconCash, IconCheck, IconPlus, IconPrinter } from '@tabler/icons-react'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import QrisPaymentPanel from '~/components/molecules/qris_payment_panel'
import { StaffPageTitle } from '~/components/organisms/staff_top_bar'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { formatRupiah } from '~/lib/format'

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
  const [cashInput, setCashInput] = useState(() => String(billTotal))
  const [cashError, setCashError] = useState<string | null>(null)
  const [cashSubmitting, setCashSubmitting] = useState(false)

  const parsedCash = Number(cashInput)
  const isCashValid = Number.isFinite(parsedCash) && parsedCash >= billTotal
  const changeAmount = Number.isFinite(parsedCash) ? Math.max(0, parsedCash - billTotal) : 0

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
      <Head title={`Bayar Walk-in ${order.number}`} />
      <StaffPageTitle title={`Pembayaran ${order.number}`} meta={order.customerName} />

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-4 pb-8">
        <div>
          <Link
            href={urlFor('staff.process.index')}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <IconArrowLeft aria-hidden="true" className="size-4" />
            Kembali ke proses
          </Link>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight">
            Kasir Walk-in <span className="font-mono">{order.number}</span>
          </h1>
          <p className="text-sm text-muted-foreground">Pelanggan: {order.customerName}</p>
        </div>

        {bill && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Rincian tagihan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="divide-y divide-border text-sm">
                {bill.lines.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span>
                      {line.serviceType === 'addon' ? `+ ${line.serviceName}` : line.serviceName}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatRupiah(line.chargedPrice)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-border pt-3 text-base font-bold">
                <span>Total tagihan</span>
                <span className="tabular-nums">{formatRupiah(bill.total)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {isPaid ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <IconCheck aria-hidden="true" className="size-6" />
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Pembayaran Lunas</h2>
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
                  className={buttonVariants({ className: 'min-h-11 gap-2' })}
                >
                  <IconPrinter className="size-4" />
                  Cetak struk
                </Link>
                <Link
                  href={urlFor('staff.walkin.create')}
                  className={buttonVariants({ variant: 'outline', className: 'min-h-11 gap-2' })}
                >
                  <IconPlus className="size-4" />
                  Walk-in baru
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : order.status !== 'awaiting_payment' ? (
          <Note tone="info">Pesanan ini tidak sedang menunggu pembayaran.</Note>
        ) : (
          <>
            {!cashAvailable && !qrisEnabledByStore && (
              <Note tone="attention">
                Semua metode pembayaran sedang dinonaktifkan di pengaturan toko.
              </Note>
            )}

            {cashAvailable && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Bayar Tunai</CardTitle>
                  <CardDescription>
                    Masukkan uang yang diterima dari pelanggan untuk mencatat pembayaran.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCashSubmit} className="flex flex-col gap-4">
                    <Field data-invalid={Boolean(cashError) || undefined}>
                      <FieldLabel htmlFor="walkin-cash-received">Uang diterima (Rp)</FieldLabel>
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
                      />
                      {cashError && <FieldError>{cashError}</FieldError>}
                    </Field>

                    <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2.5 text-sm">
                      <span>Kembalian</span>
                      <span className="font-semibold tabular-nums">
                        {isCashValid ? formatRupiah(changeAmount) : 'Kurang dari total'}
                      </span>
                    </div>

                    <Button
                      type="submit"
                      className="min-h-11 w-full gap-2"
                      isDisabled={cashSubmitting}
                    >
                      <IconCash className="size-5" />
                      Terima Tunai
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {qrisEnabledByStore && (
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
            )}
          </>
        )}
      </div>
    </StaffLayout>
  )
}
