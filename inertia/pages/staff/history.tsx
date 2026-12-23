import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { IconHistory } from '@tabler/icons-react'
import type { OrderSource } from '#enums/order_source_enum'
import type { OrderStatus } from '#enums/order_status_enum'
import type { ReturnMethod } from '#enums/return_method_enum'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import {
  buildPageHref,
  PaginationFooter,
  type PaginationMeta,
} from '~/components/organisms/data_table'
import QueueRow, { QUEUE_LIST } from '~/components/organisms/queue_row'
import StaffLayout from '~/components/templates/staff_layout'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '~/components/ui/empty'
import { STAFF_PAGE } from '~/lib/ui/page_container'

export type StaffHistoryEntry = {
  id: number
  orderId: number
  orderNumber: string
  orderSource: OrderSource
  orderSourceLabel: string
  status: OrderStatus
  statusLabel: string
  note: string | null
  customerName: string
  itemCount: number
  returnMethod: ReturnMethod
  createdAtIso: string
  dayLabel: string
  timeLabel: string
}

// A skip returns the order to its queue with the reason as the event's note (STAFF-5).
function isSkip(entry: StaffHistoryEntry) {
  return entry.note?.startsWith('Dilewati') ?? false
}

// What the staff member did, read from the status the event moved the order to. During a trip the
// first event of the status is the departure, a second one with a note is the arrival (STAFF-4).
function entryTitle(entry: StaffHistoryEntry) {
  const name = entry.customerName
  const items = `${entry.itemCount} barang`
  if (isSkip(entry)) {
    return entry.status === 'awaiting_pickup' ? `Lewati jemput ${name}` : `Lewati antar ke ${name}`
  }
  switch (entry.status) {
    case 'courier_en_route':
      return entry.note ? `Tiba di ${name}` : `Berangkat jemput ${name}`
    case 'picked_up':
      return `Jemput ${name}`
    case 'in_inspection':
      return entry.orderSource === 'walk_in' ? 'Transaksi di toko' : `Mulai periksa ${items}`
    case 'awaiting_payment':
      return `Periksa ${items}`
    case 'in_cleaning':
      return 'Terima pembayaran'
    case 'ready_for_delivery':
    case 'ready_for_collection':
      return `Cuci ${items}`
    case 'in_delivery':
      return entry.note ? `Tiba di ${name}` : `Berangkat antar ke ${name}`
    case 'completed':
      return entry.returnMethod === 'store' ? `Serahkan ke ${name}` : `Antar ke ${name}`
    case 'cancelled':
      return `Batalkan pesanan ${name}`
    default:
      return entry.statusLabel
  }
}

// STAFF-16: the staff member's own work of the last 7 days, newest first.
export default function StaffHistory({
  entries,
  meta,
}: {
  entries: StaffHistoryEntry[]
  meta: PaginationMeta
}) {
  const baseUrl = urlFor('staff.history')
  return (
    <>
      <Head title="Riwayat Kerja" />
      <div className={STAFF_PAGE}>
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-5xl">
            Riwayat kerja
          </h1>
          <p className="text-sm text-muted-foreground">Pekerjaanmu 7 hari terakhir</p>
        </div>

        {entries.length === 0 ? (
          <Empty className="bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconHistory aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>
                <h2>Belum ada pekerjaan</h2>
              </EmptyTitle>
              <EmptyDescription>Pekerjaanmu 7 hari terakhir akan muncul di sini.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className={QUEUE_LIST}>
            {entries.map((entry) => (
              <QueueRow
                key={entry.id}
                title={entryTitle(entry)}
                number={entry.orderNumber}
                meta={[`${entry.dayLabel} ${entry.timeLabel}`, entry.note]
                  .filter(Boolean)
                  .join(' · ')}
                side={
                  isSkip(entry) ? (
                    <OrderStatusBadge status={entry.status} label="Dilewati" stage="batal" />
                  ) : (
                    <OrderStatusBadge status={entry.status} />
                  )
                }
              />
            ))}
          </ul>
        )}
        <PaginationFooter
          meta={meta}
          only={['entries', 'meta']}
          pageHref={(page) => buildPageHref(baseUrl, {}, page)}
        />
      </div>
    </>
  )
}

StaffHistory.layout = (page: ReactNode) => <StaffLayout active="riwayat">{page}</StaffLayout>
