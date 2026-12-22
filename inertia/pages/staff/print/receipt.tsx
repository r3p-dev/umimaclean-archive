import { useEffect, useState } from 'react'
import { usePage } from '@inertiajs/react'
import QRCode from 'qrcode'
import PrintLayout from '~/components/templates/print_layout'
import { formatRupiah } from '~/lib/format'

type ReceiptLine = {
  name: string
  price: number
}

type ReceiptItem = {
  name: string
  main: ReceiptLine | null
  addons: ReceiptLine[]
  subtotal: number
}

type Props = {
  receipt: {
    id: number
    number: string
    customer: string
    createdAt: string
    items: ReceiptItem[]
    total: number
    trackUrl: string
    trackAddress: string
    payment: {
      method: string
      paidAt: string
      cashReceived: number | null
      change: number | null
      transactionId: string | null
    } | null
  }
}

export default function PrintReceipt({ receipt }: Props) {
  const { store } = usePage<{ store: { name: string; whatsapp: string; address: string } }>().props
  const payment = receipt.payment
  const [qrSvg, setQrSvg] = useState('')

  useEffect(() => {
    QRCode.toString(receipt.trackUrl, { type: 'svg', margin: 0 })
      .then(setQrSvg)
      .catch(() => {})
  }, [receipt.trackUrl])

  return (
    <PrintLayout title={`Struk ${receipt.number}`}>
      <p className="text-center text-sm font-bold">{store.name}</p>
      <p className="text-center">{store.address}</p>
      <p className="text-center">WA {store.whatsapp}</p>
      <hr className="my-2 border-dashed border-black/40" />
      <p className="text-center font-bold">STRUK PEMBAYARAN</p>
      <h1 className="text-center font-mono text-base font-bold">{receipt.number}</h1>
      <p className="text-center">{receipt.customer}</p>
      <p className="text-center">Dibuat {receipt.createdAt}</p>
      <hr className="my-2 border-dashed border-black/40" />

      {receipt.items.map((item, index) => (
        <div key={`${item.name}-${index}`} className="flex flex-col gap-0.5">
          <p className="font-bold">{item.name}</p>
          {item.main && (
            <div className="flex justify-between gap-2">
              <span>{item.main.name}</span>
              <span className="tabular-nums">{formatRupiah(item.main.price)}</span>
            </div>
          )}
          {item.addons.map((addon, addonIdx) => (
            <div key={`${addon.name}-${addonIdx}`} className="flex justify-between gap-2 pl-2">
              <span>+ {addon.name}</span>
              <span className="tabular-nums">{formatRupiah(addon.price)}</span>
            </div>
          ))}
          <div className="flex justify-between gap-2 font-semibold">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(item.subtotal)}</span>
          </div>
        </div>
      ))}

      <hr className="my-2 border-dashed border-black/40" />
      <div className="flex justify-between gap-2 text-sm font-bold">
        <span>Total</span>
        <span className="tabular-nums">{formatRupiah(receipt.total)}</span>
      </div>

      {payment && (
        <div className="mt-1 flex flex-col gap-0.5">
          <div className="flex justify-between gap-2">
            <span>Metode</span>
            <span>{payment.method}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Dibayar</span>
            <span>{payment.paidAt}</span>
          </div>
          {payment.cashReceived !== null && (
            <div className="flex justify-between gap-2">
              <span>Uang diterima</span>
              <span className="tabular-nums">{formatRupiah(payment.cashReceived)}</span>
            </div>
          )}
          {payment.change !== null && (
            <div className="flex justify-between gap-2">
              <span>Kembalian</span>
              <span className="tabular-nums">{formatRupiah(payment.change)}</span>
            </div>
          )}
          {payment.transactionId && (
            <div className="flex justify-between gap-2">
              <span>ID transaksi</span>
              <span>{payment.transactionId}</span>
            </div>
          )}
        </div>
      )}

      <hr className="my-2 border-dashed border-black/40" />
      <p className="text-center font-bold">LACAK PESANAN</p>
      <div className="flex h-30 justify-center py-1">
        {qrSvg && (
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}`}
            alt={`QR lacak pesanan ${receipt.number}`}
            className="size-28"
          />
        )}
      </div>
      <p className="text-center">Pindai QR, lalu masukkan 4 angka terakhir nomor WhatsApp kamu.</p>
      <p className="text-center">
        Atau buka <span className="font-bold wrap-break-word">{receipt.trackAddress}</span>
      </p>

      <hr className="my-2 border-dashed border-black/40" />
      <p className="text-center">Terima kasih sudah memakai {store.name}.</p>
    </PrintLayout>
  )
}
