import { useEffect, useState, type ReactNode } from 'react'
import { Head, router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArrowRight,
  IconBrandWhatsapp,
  IconMotorbike,
  IconNavigation,
  IconPackage,
  IconRefresh,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import QueueRow, { QUEUE_LIST } from '~/components/organisms/queue_row'
import StaffLayout from '~/components/templates/staff_layout'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import { STAGE_TONES } from '~/lib/order_status'
import { useLiveReload } from '~/lib/use_live_reload'

type QueueStop = {
  orderId: number
  orderNumber: string
  pickupDateLabel: string
  pickupSlotLabel: string
  recipientName: string
  addressText: string
  kecamatan: string
  city: string
  itemSummary: string
  isSkippedToday: boolean
  estimatedMinutes: number | null
  distanceMeters: number | null
  isEstimate: boolean
  whatsappUrl: string | null
}

function formatDistanceMeters(meters: number, isEstimate: boolean) {
  const prefix = isEstimate ? '±' : ''
  if (meters >= 1000) {
    return `${prefix}${(meters / 1000).toFixed(1).replace('.', ',')} km`
  }
  return `${prefix}${meters} m`
}

type QueueBlock = {
  key: string
  label: string
  isOverdue: boolean
  stops: QueueStop[]
}

type ActiveTripBanner = {
  orderId: number
  orderNumber: string
  holderName: string
  isHeldByMe: boolean
  canAct: boolean
}

type Props = {
  queue: 'pickup' | 'delivery'
  origin: { lat: number; lng: number }
  originSource: 'gps' | 'shop'
  isOptimized: boolean
  activeTrip: ActiveTripBanner | null
  blocks: QueueBlock[]
}

export default function StaffTripQueue({
  queue,
  originSource,
  isOptimized,
  activeTrip,
  blocks,
}: Props) {
  const isPickup = queue === 'pickup'
  const title = isPickup ? 'Antrean jemput' : 'Antrean antar'
  const activeRoute = isPickup ? urlFor('staff.pickup.active') : urlFor('staff.delivery.active')
  const indexRoute = isPickup ? urlFor('staff.pickup.index') : urlFor('staff.delivery.index')

  const [isLocating, setIsLocating] = useState(false)
  const [startingOrderId, setStartingOrderId] = useState<number | null>(null)
  const live = useLiveReload(
    ['staff/queues'],
    ['activeTrip', 'blocks', 'isOptimized', 'origin', 'originSource']
  )

  function fetchWithPosition(refresh: boolean) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      if (refresh) {
        router.get(indexRoute, { refresh: 1 }, { preserveState: true, replace: true })
      }
      return
    }
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false)
        router.get(
          indexRoute,
          {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            ...(refresh ? { refresh: 1 } : {}),
          },
          { preserveState: true, replace: true }
        )
      },
      () => {
        setIsLocating(false)
        if (refresh) {
          router.get(indexRoute, { refresh: 1 }, { preserveState: true, replace: true })
        }
      },
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60_000 }
    )
  }

  // STAFF-6: request device GPS automatically once on mount; fall back silently to shop origin.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (
      params.has('lat') ||
      params.has('lng') ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation
    ) {
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        router.get(
          indexRoute,
          { lat: position.coords.latitude, lng: position.coords.longitude },
          { preserveState: true, replace: true }
        )
      },
      () => {},
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60_000 }
    )
  }, [indexRoute])

  function handleStart(orderId: number) {
    setStartingOrderId(orderId)
    const startUrl = isPickup
      ? urlFor('staff.pickup.start', { id: orderId })
      : urlFor('staff.delivery.start', { id: orderId })
    router.post(
      startUrl,
      {},
      {
        onFinish: () => setStartingOrderId(null),
      }
    )
  }

  const totalStops = blocks.reduce((sum, block) => sum + block.stops.length, 0)
  const originLabel = originSource === 'gps' ? 'posisimu sekarang (GPS)' : 'Toko (tanpa GPS)'

  return (
    <>
      <Head title={title} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 md:px-10 md:py-9">
        <LiveConnectionNotice isDisconnected={live.isDisconnected} />

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">{title}</h1>
            <p className="text-sm text-muted-foreground">
              Urut dari {originLabel} · jarak lewat jalan, motor
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 shrink-0 gap-1.5 rounded-full px-4"
            isDisabled={isLocating}
            onPress={() => fetchWithPosition(true)}
          >
            <IconRefresh className="size-4" />
            {isLocating ? 'Memperbarui...' : 'Perbarui lokasi'}
          </Button>
        </header>

        {!isOptimized && totalStops > 0 && (
          <Note tone="attention">
            Urutan belum dioptimasi — menampilkan urutan jadwal karena layanan rute tidak tersedia.
          </Note>
        )}

        {activeTrip ? (
          <div
            className={cn(
              'flex flex-col gap-3 rounded-3xl px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between',
              STAGE_TONES.bayar
            )}
          >
            <div className="flex items-start gap-2.5 sm:items-center">
              <IconMotorbike aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 sm:mt-0" />
              <span>
                {activeTrip.isHeldByMe ? 'Kamu' : activeTrip.holderName} sedang{' '}
                {isPickup ? 'menjemput' : 'mengantar'}{' '}
                <span className="font-mono font-semibold">{activeTrip.orderNumber}</span>. Antrean
                bisa dimulai lagi setelah tugas itu selesai atau dilewati.
              </span>
            </div>
            <Link
              href={activeRoute}
              className={cn(
                buttonVariants({ size: 'sm' }),
                'min-h-11 shrink-0 gap-1.5 rounded-full px-4'
              )}
            >
              Buka tugas
              <IconArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-3xl bg-accent px-4 py-3 text-sm text-accent-foreground">
            <IconNavigation aria-hidden="true" className="size-4.5 shrink-0" />
            <span>
              Tidak ada yang sedang {isPickup ? 'menjemput' : 'mengantar'}. Kamu bisa mulai dari
              urutan teratas.
            </span>
          </div>
        )}

        {blocks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-card px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <IconPackage className="size-6" />
            </div>
            <h2 className="text-base font-bold">
              {isPickup ? 'Tidak ada antrean jemput' : 'Tidak ada antrean antar'}
            </h2>
            <p className="max-w-xs text-sm text-muted-foreground">
              {isPickup
                ? 'Semua pesanan menunggu penjemputan sudah ditangani.'
                : 'Belum ada pesanan yang siap diantar.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {blocks.map((block) => (
              <section key={block.key} aria-label={block.label} className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-muted-foreground">{block.label}</h2>
                  {block.isOverdue && <Badge variant="destructive">Terlambat</Badge>}
                </div>

                <ul className={QUEUE_LIST}>
                  {block.stops.map((stop) => (
                    <QueueRow
                      key={stop.orderId}
                      title={stop.recipientName}
                      number={stop.orderNumber}
                      meta={
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>
                            {stop.kecamatan} · {stop.itemSummary}
                          </span>
                          {stop.isSkippedToday && (
                            <Badge variant="secondary">Dilewati hari ini</Badge>
                          )}
                        </span>
                      }
                      side={
                        stop.estimatedMinutes !== null || stop.distanceMeters !== null ? (
                          <span className="flex flex-col items-end tabular-nums">
                            {stop.distanceMeters !== null && (
                              <strong className="text-sm font-bold text-foreground">
                                {formatDistanceMeters(stop.distanceMeters, stop.isEstimate)}
                              </strong>
                            )}
                            {stop.estimatedMinutes !== null && (
                              <span className="text-sm text-muted-foreground">
                                {stop.isEstimate ? '±' : ''}
                                {stop.estimatedMinutes} mnt
                              </span>
                            )}
                          </span>
                        ) : null
                      }
                      action={
                        activeTrip === null ? (
                          stop.whatsappUrl ? (
                            <div className="flex w-full flex-wrap justify-end gap-2 md:w-auto md:flex-nowrap">
                              <a
                                href={stop.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={cn(
                                  buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                  }),
                                  'min-h-11 gap-1.5 rounded-full px-3.5 md:min-h-10'
                                )}
                              >
                                <IconBrandWhatsapp className="size-4" />
                                <span className="md:sr-only">Kirim via WhatsApp</span>
                              </a>
                              <Button
                                type="button"
                                size="sm"
                                className="min-h-11 w-full flex-1 rounded-full px-4.5 md:min-h-10 md:w-auto md:flex-none"
                                isDisabled={startingOrderId === stop.orderId}
                                onPress={() => handleStart(stop.orderId)}
                              >
                                {startingOrderId === stop.orderId ? 'Memulai...' : 'Mulai'}
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              className="min-h-11 w-full rounded-full px-4.5 md:min-h-10 md:w-auto"
                              isDisabled={startingOrderId === stop.orderId}
                              onPress={() => handleStart(stop.orderId)}
                            >
                              {startingOrderId === stop.orderId ? 'Memulai...' : 'Mulai'}
                            </Button>
                          )
                        ) : stop.whatsappUrl ? (
                          <a
                            href={stop.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                              buttonVariants({
                                variant: 'outline',
                                size: 'sm',
                              }),
                              'min-h-11 gap-1.5 rounded-full px-3.5 md:min-h-10'
                            )}
                          >
                            <IconBrandWhatsapp className="size-4" />
                            <span className="md:sr-only">Kirim via WhatsApp</span>
                          </a>
                        ) : undefined
                      }
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

StaffTripQueue.layout = (page: ReactNode) => {
  const queue = (page as { props?: { queue?: 'pickup' | 'delivery' } })?.props?.queue
  return <StaffLayout active={queue === 'delivery' ? 'antar' : 'jemput'}>{page}</StaffLayout>
}
