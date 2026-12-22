import { useEffect, useState, type ReactNode } from 'react'
import { Head, router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArrowRight,
  IconBrandWhatsapp,
  IconClock,
  IconCurrentLocation,
  IconMapPin,
  IconPackage,
  IconPlayerPlay,
  IconRefresh,
} from '@tabler/icons-react'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import { StaffPageTitle } from '~/components/organisms/staff_top_bar'
import StaffLayout from '~/components/templates/staff_layout'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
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
  whatsappUrl: string | null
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
  const title = isPickup ? 'Antrean Jemput' : 'Antrean Antar'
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

  return (
    <>
      <Head title={title} />
      <StaffPageTitle title={isPickup ? 'Jemput' : 'Antar'} meta={`${totalStops} menunggu`} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-5 py-5 pb-24 sm:pb-8">
        <LiveConnectionNotice isDisconnected={live.isDisconnected} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <IconCurrentLocation className="size-4 shrink-0" />
            <span>
              Asal rute:{' '}
              <strong className="font-medium text-foreground">
                {originSource === 'gps' ? 'Lokasi Anda (GPS)' : 'Toko (tanpa GPS)'}
              </strong>
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 gap-2"
            isDisabled={isLocating}
            onPress={() => fetchWithPosition(true)}
          >
            <IconRefresh className="size-4" />
            {isLocating ? 'Memperbarui...' : 'Perbarui lokasi'}
          </Button>
        </div>

        {!isOptimized && totalStops > 0 && (
          <Note tone="attention">
            Urutan belum dioptimasi — menampilkan urutan jadwal karena layanan rute tidak tersedia.
          </Note>
        )}

        {activeTrip && (
          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Tugas {isPickup ? 'Jemput' : 'Antar'} Aktif
                </p>
                <p className="mt-0.5 font-semibold">
                  {activeTrip.orderNumber} · Dipegang oleh{' '}
                  {activeTrip.isHeldByMe ? 'Anda' : activeTrip.holderName}
                </p>
                <p className="text-sm text-muted-foreground">
                  Satu tugas aktif per antrean untuk seluruh tim.
                </p>
              </div>
              <Link
                href={activeRoute}
                className={buttonVariants({ className: 'min-h-11 shrink-0 gap-2' })}
              >
                Buka tugas
                <IconArrowRight className="size-4" />
              </Link>
            </CardContent>
          </Card>
        )}

        {blocks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <IconPackage className="size-6" />
            </div>
            <h2 className="text-base font-semibold">
              {isPickup ? 'Tidak ada antrean jemput' : 'Tidak ada antrean antar'}
            </h2>
            <p className="max-w-xs text-sm text-muted-foreground">
              {isPickup
                ? 'Semua pesanan menunggu penjemputan sudah ditangani.'
                : 'Belum ada pesanan yang siap diantar.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {blocks.map((block) => (
              <section key={block.key} aria-label={block.label} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{block.label}</h2>
                  {block.isOverdue && <Badge variant="destructive">Terlambat</Badge>}
                </div>

                <ul className="flex flex-col gap-3">
                  {block.stops.map((stop) => (
                    <li key={stop.orderId}>
                      <Card>
                        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{stop.orderNumber}</span>
                              {stop.isSkippedToday && (
                                <Badge variant="secondary">Dilewati hari ini</Badge>
                              )}
                              {stop.estimatedMinutes !== null && (
                                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                  <IconClock className="size-3.5" />
                                  {stop.estimatedMinutes} mnt
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium">{stop.recipientName}</p>
                            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                              <IconMapPin className="mt-0.5 size-4 shrink-0" />
                              <span>
                                {stop.addressText} · Kec. {stop.kecamatan}, {stop.city}
                              </span>
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {stop.itemSummary} · Jadwal {stop.pickupDateLabel} (
                              {stop.pickupSlotLabel})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                            {stop.whatsappUrl && (
                              <a
                                href={stop.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonVariants({
                                  variant: 'outline',
                                  className: 'min-h-11 gap-2',
                                })}
                              >
                                <IconBrandWhatsapp className="size-4" />
                                Kirim via WhatsApp
                              </a>
                            )}
                            <Button
                              type="button"
                              className="min-h-11 shrink-0 gap-2"
                              isDisabled={activeTrip !== null || startingOrderId === stop.orderId}
                              onPress={() => handleStart(stop.orderId)}
                            >
                              <IconPlayerPlay className="size-4" />
                              {startingOrderId === stop.orderId ? 'Memulai...' : 'Mulai'}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </li>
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
