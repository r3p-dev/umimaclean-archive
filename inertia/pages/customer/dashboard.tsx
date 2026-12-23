import type { ReactNode } from 'react'
import { Head, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArchive,
  IconArrowRight,
  IconCheck,
  IconChevronRight,
  IconMapPin,
  IconPackage,
  IconReceipt,
  IconSearch,
  IconTruck,
  IconWashMachine,
  type Icon,
} from '@tabler/icons-react'
import type { Data } from '@generated/data'
import { cn } from 'cn'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import OrderStageProgress from '~/components/molecules/order_stage_progress'
import CustomerLayout from '~/components/templates/customer_layout'
import { buttonVariants } from '~/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '~/components/ui/empty'
import { formatRupiah } from '~/lib/format'
import { formatPickupDate, formatSlotTime } from '~/lib/order_format'
import {
  formatDayMonthId,
  itemsSummaryText,
  OrderStageOf,
  OrderStatusLabel,
  STAGE_TONES,
  type OrderStage,
} from '~/lib/order_status'
import { PAGE_CONTAINER } from '~/lib/ui/page_container'

const STAGE_ICONS: Record<OrderStage, Icon> = {
  jemput: IconTruck,
  periksa: IconSearch,
  bayar: IconReceipt,
  cuci: IconWashMachine,
  antar: IconPackage,
  selesai: IconCheck,
  batal: IconArchive,
}

// The device's clock read in Jakarta time, so the server (UTC) renders the same greeting.
const JAKARTA_HOUR = new Intl.DateTimeFormat('en-GB', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Asia/Jakarta',
})

// Formats as the ISO date the props use (2026-12-19).
const JAKARTA_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })

function greetingForNow() {
  const hour = Number(JAKARTA_HOUR.format(new Date()))
  if (hour < 11) {
    return 'Selamat pagi'
  }
  if (hour < 15) {
    return 'Selamat siang'
  }
  if (hour < 18) {
    return 'Selamat sore'
  }
  return 'Selamat malam'
}

// "hari ini 13.00–15.00" while the pickup is still ahead, otherwise null.
function pickupText(order: Data.OrderSummary) {
  if (
    OrderStageOf[order.status] !== 'jemput' ||
    !order.pickupDate ||
    !order.pickupStartsAt ||
    !order.pickupEndsAt
  ) {
    return null
  }
  const isToday = order.pickupDate === JAKARTA_DATE.format(new Date())
  const day = isToday ? 'hari ini' : formatPickupDate(order.pickupDate)
  return `${day} ${formatSlotTime(order.pickupStartsAt, order.pickupEndsAt)}`
}

function activeOrderText(order: Data.OrderSummary) {
  const label = OrderStatusLabel[order.status]
  const status = label.charAt(0) + label.slice(1).toLowerCase()
  return `${status} · ${pickupText(order) ?? itemsSummaryText(order.items)}`
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-xl leading-tight font-bold tracking-tight">{children}</h2>
}

function ActiveOrderCard({ order }: { order: Data.OrderSummary }) {
  const pickup = pickupText(order)

  return (
    <article className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        {/* The link covers the number and the items, so the tap target is at least 44 px. */}
        <div className="relative flex min-w-0 flex-col gap-0.5">
          <Link
            route="customer.orders.show"
            routeParams={{ id: order.id }}
            className="font-mono text-base font-semibold after:absolute after:inset-0"
          >
            {order.number}
          </Link>
          <span className="text-sm text-muted-foreground">
            {itemsSummaryText(order.items, ' · ')}
            {pickup && ` · dijemput ${pickup}`}
          </span>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>
      <OrderStageProgress status={order.status} />
      {order.status === 'awaiting_payment' && order.billTotal !== null ? (
        <div className="flex items-center justify-between gap-3 rounded-full bg-background py-3 pr-3 pl-4">
          <span className="flex flex-col leading-tight">
            <span className="text-xs text-muted-foreground">Tagihan</span>
            <strong className="text-lg leading-tight tabular-nums">
              {formatRupiah(order.billTotal)}
            </strong>
          </span>
          <Link
            route="customer.orders.pay"
            routeParams={{ id: order.id }}
            className={cn(buttonVariants({ className: 'font-semibold' }))}
          >
            Bayar
            <IconArrowRight aria-hidden="true" className="size-4.5" />
          </Link>
        </div>
      ) : (
        <Link
          route="customer.orders.show"
          routeParams={{ id: order.id }}
          className={cn(
            buttonVariants({
              variant: 'outline',
              className: 'font-semibold sm:self-start',
            })
          )}
        >
          Lihat detail
        </Link>
      )}
    </article>
  )
}

function ActiveOrderRow({ order }: { order: Data.OrderSummary }) {
  const stage = OrderStageOf[order.status]
  const StageIcon = STAGE_ICONS[stage]

  return (
    <Link
      route="customer.orders.show"
      routeParams={{ id: order.id }}
      className="flex items-center gap-3.5 rounded-3xl bg-card px-5 py-4"
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full',
          STAGE_TONES[stage]
        )}
      >
        <StageIcon aria-hidden="true" className="size-5.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-snug">
        <span className="font-mono text-sm leading-snug font-semibold">{order.number}</span>
        <span className="text-sm leading-snug text-muted-foreground">{activeOrderText(order)}</span>
      </span>
      <IconChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  )
}

function OrderBand({
  title,
  text,
  className,
}: {
  title: string
  text: string
  className?: string
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-3.5 rounded-4xl bg-primary p-6 text-primary-foreground',
        className
      )}
    >
      <div className="flex flex-col gap-1">
        <SectionTitle>{title}</SectionTitle>
        <p className="text-base text-primary-foreground/80">{text}</p>
      </div>
      <Link
        route="customer.orders.create"
        className={cn(
          buttonVariants({
            variant: 'outline',
            className:
              'h-12 self-start border-transparent px-5.5 font-bold text-primary hover:bg-card/90',
          })
        )}
      >
        Pesan penjemputan
        <IconArrowRight aria-hidden="true" className="size-4.5" />
      </Link>
    </section>
  )
}

function SavedAddresses({ addresses }: { addresses: Data.Address[] }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <SectionTitle>Alamat tersimpan</SectionTitle>
        <Link
          route="customer.addresses.index"
          aria-label="Atur alamat tersimpan"
          className="inline-flex min-h-11 min-w-11 items-center justify-end text-base font-semibold text-primary hover:underline"
        >
          Atur
        </Link>
      </div>
      {addresses.length === 0 ? (
        <p className="rounded-3xl bg-card p-5 text-sm text-muted-foreground">
          Belum ada alamat tersimpan.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-3xl bg-card px-5">
          {addresses.map((address) => (
            <li key={address.id} className="flex items-center gap-3.5 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-foreground/80">
                <IconMapPin aria-hidden="true" className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="text-base leading-snug wrap-break-word">{address.label}</strong>
                <span className="text-sm leading-snug wrap-break-word text-muted-foreground">
                  {address.addressText}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const PAGE = cn(PAGE_CONTAINER, 'flex flex-col gap-5 lg:gap-7')
const PAGE_TITLE = 'text-3xl leading-tight font-bold tracking-tight wrap-break-word lg:text-5xl'
// Two thirds and one third from `lg` up, one column below.
const COLUMNS = 'flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6'
const MAIN_COLUMN = 'flex min-w-0 flex-col gap-5 lg:grow-2 lg:basis-140'
const SIDE_COLUMN = 'flex min-w-0 flex-col gap-5 lg:grow lg:basis-80'

function WelcomeDashboard({
  firstName,
  addresses,
}: {
  firstName: string
  addresses: Data.Address[]
}) {
  const steps = [
    {
      title: 'Simpan alamat jemput',
      text: 'Isi sekali, dipakai otomatis setiap pesan.',
      done: addresses.length > 0,
      action: { label: 'Tambah alamat', href: urlFor('customer.addresses.create') },
    },
    {
      title: 'Pesan penjemputan pertama',
      text: 'Pilih barang dan jadwal, kurir datang ke alamat Anda.',
      done: false,
      action: { label: 'Pesan sekarang', href: urlFor('customer.orders.create') },
    },
    {
      title: 'Bayar setelah tahu harganya',
      text: 'Tagihan muncul di sini dan via WhatsApp setelah barang diperiksa.',
      done: false,
      action: null,
    },
  ]

  return (
    <div className={PAGE}>
      <Head title="Beranda" />
      <div className="flex flex-col gap-0.5">
        <h1 className={PAGE_TITLE}>Selamat datang, {firstName}</h1>
        <p className="text-base text-muted-foreground">Akun Anda siap. Berikut cara memulai.</p>
      </div>

      <div className={COLUMNS}>
        <div className={MAIN_COLUMN}>
          <OrderBand
            title="Pesan penjemputan pertama Anda"
            text="Kurir menjemput sepatu atau tas Anda. Bayar setelah tahu harganya."
          />

          <section className="flex flex-col gap-3">
            <SectionTitle>Mulai dalam 3 langkah</SectionTitle>
            <ol className="divide-y divide-border rounded-3xl bg-card px-5">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-3 py-3.5"
                >
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                      step.done
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background text-foreground/80'
                    )}
                  >
                    {step.done ? <IconCheck aria-hidden="true" className="size-5" /> : index + 1}
                    <span className="sr-only">{step.done ? ' (selesai)' : ''}</span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <strong className="text-base leading-snug">{step.title}</strong>
                    <span className="text-sm leading-snug text-muted-foreground">{step.text}</span>
                  </span>
                  {step.action && !step.done && (
                    <Link
                      href={step.action.href}
                      className={cn(
                        buttonVariants({
                          variant: 'outline',
                          className: 'max-sm:ml-13.5 max-sm:basis-full max-sm:shrink',
                        })
                      )}
                    >
                      {step.action.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className={SIDE_COLUMN}>
          <Empty className="bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconArchive aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>
                <h2>Belum ada pesanan</h2>
              </EmptyTitle>
              <EmptyDescription>
                Pesanan aktif dan riwayat akan muncul di sini setelah Anda memesan.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
          <SavedAddresses addresses={addresses} />
        </div>
      </div>
    </div>
  )
}

export default function CustomerDashboard({
  totalOrders,
  activeCount,
  completedCount,
  activeOrders,
  recentOrders,
  addresses,
}: {
  totalOrders: number
  activeCount: number
  completedCount: number
  activeOrders: Data.OrderSummary[]
  recentOrders: Data.OrderSummary[]
  addresses: Data.Address[]
}) {
  const user = usePage().props.user

  if (totalOrders === 0) {
    const firstName = user?.fullName.split(' ')[0] ?? 'Pelanggan'
    return <WelcomeDashboard firstName={firstName} addresses={addresses} />
  }

  // The order that waits for the customer gets the full card; the others are compact rows.
  const featuredOrder =
    activeOrders.find((order) => order.status === 'awaiting_payment') ?? activeOrders[0]

  const band = {
    title: 'Ada yang mau dicuci lagi?',
    text: 'Pilih barang dan jadwal, kurir datang ke alamat Anda.',
  }

  return (
    <div className={PAGE}>
      <Head title="Beranda" />
      <div className="flex flex-col gap-0.5">
        <span className="text-base text-muted-foreground">{greetingForNow()},</span>
        <h1 className={PAGE_TITLE}>{user?.fullName}</h1>
      </div>

      <div className={COLUMNS}>
        <div className={MAIN_COLUMN}>
          {featuredOrder && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle>
                  Pesanan aktif{' '}
                  <span className="font-medium text-muted-foreground">· {activeCount}</span>
                </SectionTitle>
                {activeCount > 5 && (
                  <Link
                    href={urlFor('customer.orders.index', {}, { qs: { status: 'aktif' } })}
                    className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Lihat semua ({activeCount})
                  </Link>
                )}
              </div>
              <ActiveOrderCard order={featuredOrder} />
              {activeOrders
                .filter((order) => order.id !== featuredOrder.id)
                .map((order) => (
                  <ActiveOrderRow key={order.id} order={order} />
                ))}
            </section>
          )}

          {/* On phones the band sits between the orders, on desktop in the side column. */}
          <OrderBand {...band} className="lg:hidden" />

          {recentOrders.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle>Terakhir selesai</SectionTitle>
                {completedCount > recentOrders.length && (
                  <Link
                    href={urlFor('customer.orders.index', {}, { qs: { status: 'selesai' } })}
                    className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Lihat semua ({completedCount})
                  </Link>
                )}
              </div>
              <ul className="divide-y divide-border rounded-3xl bg-card px-5">
                {recentOrders.map((order) => (
                  <li key={order.id} className="flex items-center gap-3.5 py-3.5">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-mono text-sm leading-snug font-semibold">
                        {order.number}
                      </span>
                      <span className="text-sm leading-snug text-muted-foreground">
                        {order.completedAt && `Selesai ${formatDayMonthId(order.completedAt)} · `}
                        {itemsSummaryText(order.items)}
                      </span>
                    </span>
                    <Link
                      route="customer.orders.receipt"
                      routeParams={{ id: order.id }}
                      aria-label={`Struk ${order.number}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-end text-base font-semibold text-primary hover:underline"
                    >
                      Struk
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className={SIDE_COLUMN}>
          <OrderBand {...band} className="max-lg:hidden" />
          <SavedAddresses addresses={addresses} />
        </div>
      </div>
    </div>
  )
}

CustomerDashboard.layout = (page: ReactNode) => (
  <CustomerLayout active="beranda">{page}</CustomerLayout>
)
