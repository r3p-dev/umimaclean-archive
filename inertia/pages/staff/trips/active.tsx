import { useEffect, useMemo, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArrowLeft,
  IconBrandWhatsapp,
  IconCamera,
  IconCheck,
  IconMapPin,
  IconNavigation,
  IconPhone,
  IconPlayerSkipForward,
  IconRoute,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import TripRouteMap from '~/components/organisms/trip_route_map'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { STAGE_TONES } from '~/lib/order_status'
import { usePreferredNavApp } from '~/lib/staff/map_app'

type TripItem = {
  id: number
  itemKind: string
  itemKindLabel: string
  brand: string | null
  type: string
  size: string
}

type ActiveTrip = {
  orderId: number
  orderNumber: string
  pickupDateLabel: string
  pickupSlotLabel: string
  note: string | null
  holderName: string
  isHeldByMe: boolean
  canAct: boolean
  hasArrived: boolean
  arrivedAtLabel: string | null
  recipientName: string
  recipientPhone: string
  whatsappUrl: string | null
  addressLabel: string
  addressText: string
  details: string | null
  kecamatan: string
  city: string
  items: TripItem[]
  origin: { lat: number; lng: number }
  originSource: 'gps' | 'shop'
  destination: { lat: number; lng: number }
  route: {
    distanceMeters: number
    durationSeconds: number
    geometry: [number, number][]
    isEstimate: boolean
  }
}

type Props = {
  queue: 'pickup' | 'delivery'
  tilesUrl: string | null
  devWarning: string | null
  skipReasons: { value: string; label: string }[]
  trip: ActiveTrip | null
}

function formatDistance(meters: number, isEstimate: boolean) {
  const prefix = isEstimate ? '±' : ''
  if (meters >= 1000) {
    return `${prefix}${(meters / 1000).toFixed(1).replace('.', ',')} km`
  }
  return `${prefix}${meters} m`
}

function formatDuration(seconds: number, isEstimate: boolean) {
  const prefix = isEstimate ? '±' : ''
  const minutes = Math.max(1, Math.round(seconds / 60))
  return `${prefix}${minutes} mnt`
}

export default function StaffActiveTrip({ queue, tilesUrl, devWarning, skipReasons, trip }: Props) {
  const isPickup = queue === 'pickup'
  const queueRoute = isPickup ? urlFor('staff.pickup.index') : urlFor('staff.delivery.index')
  const activeRoute = isPickup ? urlFor('staff.pickup.active') : urlFor('staff.delivery.active')
  const pageErrors = usePage().props.errors ?? {}

  const [navApp] = usePreferredNavApp()
  const [panel, setPanel] = useState<'idle' | 'finish' | 'skip'>('idle')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [receiverName, setReceiverName] = useState('')
  const [skipReason, setSkipReason] = useState(skipReasons[0]?.value ?? 'unreachable')
  const [skipNote, setSkipNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const tripOrderId = trip?.orderId ?? null
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!tripOrderId || params.has('lat') || params.has('lng')) {
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        router.get(
          activeRoute,
          { lat: position.coords.latitude, lng: position.coords.longitude },
          { preserveState: true, replace: true }
        )
      },
      () => {},
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60_000 }
    )
  }, [tripOrderId, activeRoute])

  const photoPreviewUrl = useMemo(() => {
    if (!photoFile || typeof URL === 'undefined') {
      return null
    }
    return URL.createObjectURL(photoFile)
  }, [photoFile])

  useEffect(() => {
    if (!photoPreviewUrl) {
      return
    }
    return () => URL.revokeObjectURL(photoPreviewUrl)
  }, [photoPreviewUrl])

  function handleArrived() {
    if (!trip) {
      return
    }
    const url = isPickup
      ? urlFor('staff.pickup.arrived', { id: trip.orderId })
      : urlFor('staff.delivery.arrived', { id: trip.orderId })
    setIsSubmitting(true)
    router.post(url, {}, { onFinish: () => setIsSubmitting(false) })
  }

  function handleFinish(event: SyntheticEvent) {
    event.preventDefault()
    if (!trip) {
      return
    }
    const url = isPickup
      ? urlFor('staff.pickup.finish', { id: trip.orderId })
      : urlFor('staff.delivery.finish', { id: trip.orderId })
    setIsSubmitting(true)
    router.post(
      url,
      {
        photo: photoFile,
        ...(isPickup ? {} : { receiverName }),
      },
      {
        forceFormData: true,
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function handleSkip(event: SyntheticEvent) {
    event.preventDefault()
    if (!trip) {
      return
    }
    const url = isPickup
      ? urlFor('staff.pickup.skip', { id: trip.orderId })
      : urlFor('staff.delivery.skip', { id: trip.orderId })
    setIsSubmitting(true)
    router.post(
      url,
      { reason: skipReason, note: skipNote || undefined },
      {
        onSuccess: () => setPanel('idle'),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  if (!trip) {
    return (
      <>
        <Head title={isPickup ? 'Tugas jemput' : 'Tugas antar'} />
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center md:px-10">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconRoute className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Tidak ada tugas aktif</h1>
          <p className="max-w-xs text-sm text-muted-foreground">
            Pilih pesanan dari antrean untuk memulai perjalanan.
          </p>
          <Link
            href={queueRoute}
            className={buttonVariants({ className: 'min-h-12 gap-2 rounded-full px-6' })}
          >
            <IconArrowLeft className="size-4" />
            Kembali ke antrean
          </Link>
        </div>
      </>
    )
  }

  const navUrl =
    navApp === 'google'
      ? `https://www.google.com/maps/dir/?api=1&destination=${trip.destination.lat},${trip.destination.lng}`
      : `https://waze.com/ul?ll=${trip.destination.lat},${trip.destination.lng}&navigate=yes`
  const currentNavLabel = navApp === 'google' ? 'Google Maps' : 'Waze'
  const otherNavLabel = navApp === 'google' ? 'Waze' : 'Google Maps'

  return (
    <>
      <Head title={`${trip.orderNumber} · ${isPickup ? 'Tugas jemput' : 'Tugas antar'}`} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 md:px-10 md:py-9">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm text-muted-foreground">
              Tugas {isPickup ? 'jemput' : 'antar'} aktif · dipegang{' '}
              {trip.isHeldByMe ? 'kamu' : trip.holderName}
            </span>
            <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word lg:text-4xl">
              {trip.recipientName}
            </h1>
          </div>
          <div className="hidden md:flex md:items-center md:gap-2">
            <OrderStatusBadge
              status={isPickup ? 'courier_en_route' : 'in_delivery'}
              label={trip.hasArrived ? 'Sudah tiba' : isPickup ? 'Menuju lokasi' : 'Sedang diantar'}
              stage={isPickup ? 'jemput' : 'antar'}
            />
          </div>
        </header>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-3.5">
            <div className="relative">
              <TripRouteMap
                origin={trip.origin}
                destination={trip.destination}
                geometry={trip.route.geometry}
                tilesUrl={tilesUrl}
                devWarning={devWarning}
                className="h-64 rounded-3xl border-0 sm:h-75"
              />
              <span className="pointer-events-none absolute top-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-sm font-semibold tabular-nums">
                {formatDistance(trip.route.distanceMeters, trip.route.isEstimate)} ·{' '}
                {formatDuration(trip.route.durationSeconds, trip.route.isEstimate)}
              </span>
            </div>

            {trip.route.isEstimate && (
              <Note tone="info">
                Jarak dan waktu tempuh bertanda &ldquo;±&rdquo; adalah perkiraan garis lurus karena
                layanan rute tidak tersedia.
              </Note>
            )}

            <div className="flex flex-col gap-2">
              <a
                href={navUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants(), 'min-h-12 w-full gap-2 rounded-full text-base')}
              >
                <IconNavigation className="size-4.5" />
                Buka di {currentNavLabel}
              </a>
              <p className="text-center text-xs text-muted-foreground">
                Mau pakai {otherNavLabel}? Ganti di{' '}
                <Link
                  href={`${urlFor('staff.profile')}?bagian=peta`}
                  className="font-semibold text-primary hover:underline"
                >
                  Profil → Aplikasi peta
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3.5">
            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <strong className="text-base font-bold">{trip.recipientName}</strong>
                  <span className="text-sm text-muted-foreground">
                    {trip.addressText}
                    {trip.details ? ` (${trip.details})` : ''}, {trip.kecamatan}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-muted-foreground">
                  {trip.orderNumber}
                </span>
              </div>

              <div className="flex gap-2">
                <a
                  href={`tel:+${trip.recipientPhone}`}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'min-h-11 flex-1 gap-2 rounded-full'
                  )}
                >
                  <IconPhone className="size-4.5" />
                  Telepon
                </a>
                <a
                  href={trip.whatsappUrl ?? `https://wa.me/${trip.recipientPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'min-h-11 flex-1 gap-2 rounded-full'
                  )}
                >
                  <IconBrandWhatsapp className="size-4.5" />
                  WhatsApp
                </a>
              </div>

              {trip.note && (
                <div className="rounded-2xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
                  <strong className="text-foreground">Catatan:</strong> {trip.note}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-muted-foreground">
                  {isPickup ? 'Barang dari pelanggan' : 'Barang yang diantar'}
                </span>
                <ul className="flex flex-col gap-1 text-sm">
                  {trip.items.map((item) => (
                    <li key={item.id} className="flex items-baseline justify-between gap-2">
                      <span>
                        {item.itemKindLabel}:{' '}
                        <strong className="font-semibold">
                          {item.brand ? `${item.brand} ` : ''}
                          {item.type}
                        </strong>
                      </span>
                      {item.size && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          Ukuran {item.size}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {!trip.canAct ? (
              <Note tone="attention">
                Tugas ini sedang dipegang oleh {trip.holderName}. Hanya pemegang tugas atau pemilik
                yang dapat menandai tiba, menyelesaikan, atau melewati tugas ini.
              </Note>
            ) : panel === 'idle' ? (
              <div className="flex flex-col gap-2.5">
                {trip.hasArrived && (
                  <span
                    className={cn(
                      'inline-flex h-7 w-fit items-center gap-1.5 rounded-full px-3 text-xs font-semibold tabular-nums',
                      STAGE_TONES.selesai
                    )}
                  >
                    <IconCheck aria-hidden="true" className="size-3.5" />
                    Tiba {trip.arrivedAtLabel ?? ''}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  {!trip.hasArrived ? (
                    <Button
                      type="button"
                      className="min-h-13 flex-1 gap-2 rounded-full px-5 text-base"
                      isDisabled={isSubmitting}
                      onPress={handleArrived}
                    >
                      <IconMapPin className="size-5" />
                      Sudah tiba
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="min-h-13 flex-1 gap-2 rounded-full px-5 text-base"
                      onPress={() => setPanel('finish')}
                    >
                      <IconCamera className="size-5" />
                      {isPickup ? 'Selesai jemput' : 'Selesai antar'}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Lewati tugas ini"
                    className="size-13 shrink-0 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
                    onPress={() => setPanel('skip')}
                  >
                    <IconPlayerSkipForward className="size-5" />
                  </Button>
                </div>
                {!trip.hasArrived && (
                  <p className="text-center text-xs text-muted-foreground">
                    Tekan saat sudah di lokasi. Foto bukti dibuka setelahnya.
                  </p>
                )}
              </div>
            ) : panel === 'finish' ? (
              <form
                onSubmit={handleFinish}
                className="flex flex-col gap-3.5 rounded-3xl bg-card p-5"
              >
                <h2 className="text-lg leading-snug font-bold tracking-tight">
                  {isPickup ? 'Selesai jemput' : 'Selesai antar'}
                </h2>
                <Field>
                  <label
                    htmlFor="proof-photo"
                    className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-border bg-muted/40 px-4 py-5 text-center text-sm font-semibold text-primary hover:bg-muted"
                  >
                    <IconCamera className="size-7" />
                    <span>{photoFile ? photoFile.name : 'Ambil foto bukti'}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      Wajib. Foto barang saat {isPickup ? 'diterima' : 'diserahkan'}.
                    </span>
                  </label>
                  <input
                    id="proof-photo"
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="sr-only"
                    onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)}
                  />
                  {photoPreviewUrl && (
                    <img
                      src={photoPreviewUrl}
                      alt="Pratinjau foto bukti"
                      className="mt-2 h-36 w-auto rounded-2xl object-cover"
                    />
                  )}
                  {pageErrors.photo && <FieldError>{pageErrors.photo}</FieldError>}
                </Field>

                {!isPickup && (
                  <Field>
                    <FieldLabel htmlFor="receiver-name">Nama penerima</FieldLabel>
                    <Input
                      id="receiver-name"
                      name="receiverName"
                      value={receiverName}
                      onChange={(event) => setReceiverName(event.target.value)}
                      placeholder="Contoh: Pak Budi"
                      required
                    />
                    {pageErrors.receiverName && <FieldError>{pageErrors.receiverName}</FieldError>}
                  </Field>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    className="min-h-12 flex-1 rounded-full px-5"
                    isDisabled={isSubmitting}
                  >
                    {isSubmitting
                      ? 'Menyimpan...'
                      : isPickup
                        ? 'Simpan, barang sudah dijemput'
                        : 'Simpan, barang sudah diantar'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-12 rounded-full px-5"
                    isDisabled={isSubmitting}
                    onPress={() => setPanel('idle')}
                  >
                    Batal
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSkip} className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
                <h2 className="text-lg leading-snug font-bold tracking-tight">Lewati tugas ini</h2>
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="sr-only">Alasan</legend>
                  {skipReasons.map((option) => {
                    const checked = skipReason === option.value
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          'flex min-h-12 cursor-pointer items-center gap-3 rounded-full border px-4 py-2 text-sm transition-colors',
                          checked
                            ? 'border-primary bg-accent font-semibold text-accent-foreground'
                            : 'border-border bg-card text-foreground'
                        )}
                      >
                        <input
                          type="radio"
                          name="reason"
                          value={option.value}
                          checked={checked}
                          onChange={() => setSkipReason(option.value)}
                          className={cn(
                            'size-4.5 shrink-0 cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                            checked
                              ? 'bg-card ring-6 ring-primary ring-inset'
                              : 'border-2 border-muted-foreground'
                          )}
                        />
                        <span>{option.label}</span>
                      </label>
                    )
                  })}
                </fieldset>
                <Field>
                  <FieldLabel htmlFor="skip-note">Catatan (opsional)</FieldLabel>
                  <Input
                    id="skip-note"
                    maxLength={300}
                    value={skipNote}
                    onChange={(event) => setSkipNote(event.target.value)}
                    placeholder="Contoh: rumah kosong, sudah telepon 2 kali"
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    variant="ghost"
                    className={cn(
                      'min-h-12 flex-1 rounded-full px-5 font-semibold hover:bg-red-100',
                      STAGE_TONES.batal
                    )}
                    isDisabled={isSubmitting}
                  >
                    Lewati, kembalikan ke antrean
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-12 rounded-full px-5"
                    isDisabled={isSubmitting}
                    onPress={() => setPanel('idle')}
                  >
                    Batal
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

StaffActiveTrip.layout = (page: ReactNode) => {
  const queue = (page as { props?: { queue?: 'pickup' | 'delivery' } })?.props?.queue
  return <StaffLayout active={queue === 'delivery' ? 'antar' : 'jemput'}>{page}</StaffLayout>
}
