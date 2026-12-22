import type { ComponentType, ReactNode, SVGProps } from 'react'
import { Head, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArrowDownLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconClipboardCheck,
  IconWashMachine,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import QueueRow, { QUEUE_LIST } from '~/components/organisms/queue_row'
import StaffLayout from '~/components/templates/staff_layout'
import { buttonVariants } from '~/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '~/components/ui/empty'
import { STAGE_TONES, type OrderStage, type OrderStatus } from '~/lib/order_status'
import { STAFF_PAGE } from '~/lib/ui/page_container'
import { useLiveReload } from '~/lib/use_live_reload'

type ActiveSummary = {
  orderId: number
  orderNumber: string
  status: OrderStatus
  recipientName: string
  holderName: string
  isHeldByMe: boolean
  departedAt: string | null
}

type NextAction =
  | { kind: 'active_pickup'; orderId: number; orderNumber: string }
  | { kind: 'active_delivery'; orderId: number; orderNumber: string }
  | { kind: 'pickup_queue'; count: number }
  | { kind: 'workshop_queue'; count: number }
  | { kind: 'delivery_queue'; count: number }

type NextStop = {
  recipientName: string
  kecamatan: string
  blockLabel: string
  estimatedMinutes: number | null
  distanceMeters: number | null
  isEstimate: boolean
}

function formatDistanceMeters(meters: number, isEstimate: boolean) {
  const prefix = isEstimate ? '±' : ''
  if (meters >= 1000) {
    return `${prefix}${(meters / 1000).toFixed(1).replace('.', ',')} km`
  }
  return `${prefix}${meters} m`
}

type Props = {
  counts: { pickup: number; workshop: number; delivery: number }
  activePickup: ActiveSummary | null
  activeDelivery: ActiveSummary | null
  nextAction: NextAction | null
  nextStop: NextStop | null
}

const TODAY = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Asia/Jakarta',
})

function CountTile({
  href,
  label,
  value,
  icon: TileIcon,
  stage,
}: {
  href: string
  label: string
  value: number
  icon: ComponentType<SVGProps<SVGSVGElement>>
  stage: OrderStage
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full flex-col items-start gap-1.5 rounded-3xl bg-card p-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5.5"
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 items-center justify-center rounded-full',
            STAGE_TONES[stage]
          )}
        >
          <TileIcon className="size-5.5" />
        </span>
        <span className="text-3xl leading-none font-bold tracking-tight tabular-nums md:text-4xl">
          {value}
        </span>
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </Link>
    </li>
  )
}

// What the band says and where its button goes, for each kind of next thing to do.
function bandFor(
  nextAction: NextAction,
  nextStop: NextStop | null,
  active: { pickup: ActiveSummary | null; delivery: ActiveSummary | null }
) {
  const stopMeta = nextStop
    ? [
        nextStop.blockLabel === 'Terlambat' ? 'Terlambat dari jadwal' : nextStop.blockLabel,
        nextStop.kecamatan,
        nextStop.distanceMeters !== null &&
          formatDistanceMeters(nextStop.distanceMeters, nextStop.isEstimate),
        nextStop.estimatedMinutes !== null &&
          `${nextStop.isEstimate ? '±' : ''}${nextStop.estimatedMinutes} mnt`,
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Buka antrean untuk melihat urutan dari posisimu.'

  switch (nextAction.kind) {
    case 'active_pickup':
      return {
        title: `Lanjutkan jemput di ${active.pickup?.recipientName ?? nextAction.orderNumber}`,
        meta: `Tugas jemput ${nextAction.orderNumber} sedang kamu pegang.`,
        href: urlFor('staff.pickup.active'),
        action: 'Buka tugas',
      }
    case 'active_delivery':
      return {
        title: `Lanjutkan antar ke ${active.delivery?.recipientName ?? nextAction.orderNumber}`,
        meta: `Tugas antar ${nextAction.orderNumber} sedang kamu pegang.`,
        href: urlFor('staff.delivery.active'),
        action: 'Buka tugas',
      }
    case 'pickup_queue':
      return {
        title: nextStop
          ? `Jemput di ${nextStop.recipientName}`
          : `${nextAction.count} pesanan menunggu dijemput`,
        meta: stopMeta,
        href: urlFor('staff.pickup.index'),
        action: 'Buka antrean jemput',
      }
    case 'delivery_queue':
      return {
        title: nextStop
          ? `Antar ke ${nextStop.recipientName}`
          : `${nextAction.count} pesanan siap diantar`,
        meta: stopMeta,
        href: urlFor('staff.delivery.index'),
        action: 'Buka antrean antar',
      }
    case 'workshop_queue':
      return {
        title: `${nextAction.count} pesanan di workshop`,
        meta: 'Pemeriksaan, pencucian dan pengambilan di toko.',
        href: urlFor('staff.process.index'),
        action: 'Buka proses',
      }
  }
}

function NextActionBand(props: {
  nextAction: NextAction
  nextStop: NextStop | null
  active: { pickup: ActiveSummary | null; delivery: ActiveSummary | null }
}) {
  const band = bandFor(props.nextAction, props.nextStop, props.active)

  return (
    <section
      aria-labelledby="heading-tugas-berikutnya"
      className="flex flex-wrap items-center justify-between gap-4.5 rounded-4xl bg-primary p-6 text-primary-foreground"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2
          id="heading-tugas-berikutnya"
          className="text-sm font-bold tracking-wider text-primary-foreground/80 uppercase"
        >
          Tugas berikutnya
        </h2>
        <strong className="text-2xl leading-tight font-bold tracking-tight">{band.title}</strong>
        <span className="text-base text-primary-foreground/80">{band.meta}</span>
      </div>
      <Link
        href={band.href}
        className={buttonVariants({
          variant: 'outline',
          className:
            'h-12 gap-2 border-0 bg-card px-5.5 font-semibold text-primary hover:bg-card/90 hover:text-primary',
        })}
      >
        {band.action}
        <IconArrowRight aria-hidden="true" className="size-4.5" />
      </Link>
    </section>
  )
}

function RunningRow({ trip, isPickup }: { trip: ActiveSummary; isPickup: boolean }) {
  return (
    <QueueRow
      title={isPickup ? `Jemput ${trip.recipientName}` : `Antar ke ${trip.recipientName}`}
      number={trip.orderNumber}
      meta={[
        `Dipegang ${trip.isHeldByMe ? 'kamu' : trip.holderName}`,
        trip.departedAt && `berangkat ${trip.departedAt}`,
      ]
        .filter(Boolean)
        .join(' · ')}
      side={<OrderStatusBadge status={trip.status} />}
      action={
        <Link
          href={urlFor(isPickup ? 'staff.pickup.active' : 'staff.delivery.active')}
          aria-label={`Buka ${trip.orderNumber}`}
          className={buttonVariants({ variant: 'outline', className: 'h-11 px-4.5' })}
        >
          Buka
        </Link>
      }
    />
  )
}

// STAFF-1: the day at a glance, the next thing to do and the trips on their way.
export default function StaffDashboard({
  counts,
  activePickup,
  activeDelivery,
  nextAction,
  nextStop,
}: Props) {
  const user = usePage().props.user
  const firstName = user?.fullName.split(' ')[0] ?? 'Staf'
  const live = useLiveReload(
    ['staff/queues'],
    ['counts', 'activePickup', 'activeDelivery', 'nextAction', 'nextStop']
  )

  return (
    <>
      <Head title="Beranda Staf" />
      <div className={STAFF_PAGE}>
        <LiveConnectionNotice isDisconnected={live.isDisconnected} />
        <div>
          <p className="text-sm text-muted-foreground">{TODAY.format(new Date())}</p>
          <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word lg:text-5xl">
            Halo, {firstName}
          </h1>
        </div>

        <ul aria-label="Antrean" className="grid grid-cols-3 gap-2.5 md:gap-4">
          <CountTile
            href={urlFor('staff.pickup.index')}
            label="Jemput"
            value={counts.pickup}
            icon={IconArrowUpRight}
            stage="jemput"
          />
          <CountTile
            href={urlFor('staff.process.index')}
            label="Proses"
            value={counts.workshop}
            icon={IconWashMachine}
            stage="cuci"
          />
          <CountTile
            href={urlFor('staff.delivery.index')}
            label="Antar"
            value={counts.delivery}
            icon={IconArrowDownLeft}
            stage="antar"
          />
        </ul>

        {nextAction ? (
          <NextActionBand
            nextAction={nextAction}
            nextStop={nextStop}
            active={{ pickup: activePickup, delivery: activeDelivery }}
          />
        ) : (
          <Empty className="bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconClipboardCheck aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>
                <h2>Belum ada tugas</h2>
              </EmptyTitle>
              <EmptyDescription>
                Pesanan yang perlu dijemput, diperiksa, dicuci atau diantar akan muncul di sini.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {(activePickup || activeDelivery) && (
          <section aria-labelledby="heading-sedang-berjalan" className="flex flex-col gap-2.5">
            <h2 id="heading-sedang-berjalan" className="text-sm font-bold text-muted-foreground">
              Sedang berjalan
            </h2>
            <ul className={QUEUE_LIST}>
              {activePickup && <RunningRow trip={activePickup} isPickup />}
              {activeDelivery && <RunningRow trip={activeDelivery} isPickup={false} />}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

StaffDashboard.layout = (page: ReactNode) => <StaffLayout active="beranda">{page}</StaffLayout>
