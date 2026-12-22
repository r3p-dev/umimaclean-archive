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
  IconRoute,
  IconX,
} from '@tabler/icons-react'
import { urlFor } from '~/client'
import Note from '~/components/atoms/note'
import { StaffPageTitle } from '~/components/organisms/staff_top_bar'
import TripRouteMap from '~/components/organisms/trip_route_map'
import StaffLayout from '~/components/templates/staff_layout'
import { usePreferredNavApp } from '~/lib/staff/map_app'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'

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

  const [navApp, chooseNavApp] = usePreferredNavApp()
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [receiverName, setReceiverName] = useState('')
  const [skipOpen, setSkipOpen] = useState(false)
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
        onSuccess: () => setSkipOpen(false),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  if (!trip) {
    return (
      <>
        <Head title={isPickup ? 'Tugas Jemput' : 'Tugas Antar'} />
        <StaffPageTitle title={isPickup ? 'Tugas Jemput' : 'Tugas Antar'} />
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-4 px-5 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconRoute className="size-6" />
          </div>
          <h2 className="text-lg font-semibold">Tidak ada tugas aktif</h2>
          <p className="max-w-xs text-sm text-muted-foreground">
            Pilih pesanan dari antrean untuk memulai perjalanan.
          </p>
          <Link href={queueRoute} className={buttonVariants({ className: 'min-h-11 gap-2' })}>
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

  return (
    <>
      <Head title={`${trip.orderNumber} · ${isPickup ? 'Tugas Jemput' : 'Tugas Antar'}`} />
      <StaffPageTitle title={trip.orderNumber} meta={isPickup ? 'Penjemputan' : 'Pengantaran'} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-5 py-5 pb-24 sm:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={queueRoute}
            className={buttonVariants({
              variant: 'ghost',
              size: 'sm',
              className: 'min-h-11 gap-1.5 px-2',
            })}
          >
            <IconArrowLeft className="size-4" />
            Antrean
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              Dipegang: {trip.isHeldByMe ? 'Anda' : trip.holderName}
            </Badge>
            <Badge variant="outline">
              {formatDistance(trip.route.distanceMeters, trip.route.isEstimate)} ·{' '}
              {formatDuration(trip.route.durationSeconds, trip.route.isEstimate)}
            </Badge>
          </div>
        </div>

        <TripRouteMap
          origin={trip.origin}
          destination={trip.destination}
          geometry={trip.route.geometry}
          tilesUrl={tilesUrl}
          devWarning={devWarning}
        />

        {trip.route.isEstimate && (
          <Note tone="info">
            Jarak dan waktu tempuh bertanda &ldquo;±&rdquo; adalah perkiraan garis lurus karena
            layanan rute tidak tersedia.
          </Note>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ className: 'min-h-11 flex-1 gap-2' })}
          >
            <IconNavigation className="size-4" />
            Buka di {navApp === 'google' ? 'Google Maps' : 'Waze'}
          </a>
          <div
            className="flex gap-1 rounded-lg border border-border bg-card p-1"
            role="group"
            aria-label="Pilih aplikasi navigasi"
          >
            <Button
              type="button"
              size="sm"
              variant={navApp === 'google' ? 'default' : 'ghost'}
              className="min-h-9 flex-1 sm:flex-none"
              onPress={() => chooseNavApp('google')}
            >
              Google Maps
            </Button>
            <Button
              type="button"
              size="sm"
              variant={navApp === 'waze' ? 'default' : 'ghost'}
              className="min-h-9 flex-1 sm:flex-none"
              onPress={() => chooseNavApp('waze')}
            >
              Waze
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Lokasi &amp; Penerima</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div>
                <p className="font-semibold">{trip.recipientName}</p>
                <p className="text-sm text-muted-foreground">{trip.addressLabel}</p>
              </div>
              <p className="flex items-start gap-2 text-sm">
                <IconMapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span>
                  {trip.addressText}
                  {trip.details ? ` (${trip.details})` : ''} · Kec. {trip.kecamatan}, {trip.city}
                </span>
              </p>
              {trip.note && (
                <Note tone="info">
                  <strong>Catatan pelanggan:</strong> {trip.note}
                </Note>
              )}
              <div className="flex gap-2 pt-1">
                <a
                  href={`tel:+${trip.recipientPhone}`}
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'min-h-11 flex-1 gap-2',
                  })}
                >
                  <IconPhone className="size-4" />
                  Telepon
                </a>
                <a
                  href={trip.whatsappUrl ?? `https://wa.me/${trip.recipientPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'min-h-11 flex-1 gap-2',
                  })}
                >
                  <IconBrandWhatsapp className="size-4" />
                  WhatsApp
                </a>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Barang ({trip.items.length})</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">
                Jadwal: {trip.pickupDateLabel}, {trip.pickupSlotLabel}
              </p>
              <ul className="divide-y divide-border text-sm">
                {trip.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <span>
                      {item.itemKindLabel}:{' '}
                      <strong>
                        {item.brand ? `${item.brand} ` : ''}
                        {item.type}
                      </strong>
                    </span>
                    <span className="shrink-0 text-muted-foreground">Ukuran {item.size}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {!trip.canAct ? (
          <Note tone="attention">
            Tugas ini sedang dipegang oleh {trip.holderName}. Hanya pemegang tugas atau pemilik yang
            dapat menandai tiba, menyelesaikan, atau melewati tugas ini.
          </Note>
        ) : (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Tindakan Lapangan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 gap-2"
                  isDisabled={trip.hasArrived || isSubmitting}
                  onPress={handleArrived}
                >
                  <IconCheck className="size-4" />
                  {trip.hasArrived ? 'Sudah tiba' : 'Tandai sudah tiba'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 gap-2 text-destructive"
                  onPress={() => setSkipOpen(true)}
                >
                  <IconX className="size-4" />
                  Lewati tugas
                </Button>

                <Dialog isOpen={skipOpen} onOpenChange={setSkipOpen}>
                  <DialogHeader>
                    <DialogTitle>Lewati {trip.orderNumber}</DialogTitle>
                    <DialogDescription>
                      Pesanan akan dikembalikan ke antrean dengan alasan di timeline.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSkip} className="flex flex-col gap-4">
                    <fieldset className="flex flex-col gap-2">
                      <legend className="text-sm font-medium">Alasan</legend>
                      {skipReasons.map((option) => (
                        <label
                          key={option.value}
                          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                        >
                          <input
                            type="radio"
                            name="reason"
                            value={option.value}
                            checked={skipReason === option.value}
                            onChange={() => setSkipReason(option.value)}
                          />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </fieldset>
                    <Field>
                      <FieldLabel htmlFor="skip-note">Catatan tambahan (opsional)</FieldLabel>
                      <Textarea
                        id="skip-note"
                        maxLength={300}
                        value={skipNote}
                        onChange={(event) => setSkipNote(event.target.value)}
                        placeholder="Mis. sudah telepon 3x tidak diangkat"
                      />
                    </Field>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        onPress={() => setSkipOpen(false)}
                      >
                        Batal
                      </Button>
                      <Button
                        type="submit"
                        variant="destructive"
                        className="min-h-11"
                        isDisabled={isSubmitting}
                      >
                        Konfirmasi lewati
                      </Button>
                    </DialogFooter>
                  </form>
                </Dialog>
              </div>

              <form
                onSubmit={handleFinish}
                className="flex flex-col gap-4 border-t border-border pt-4"
              >
                <Field>
                  <FieldLabel htmlFor="proof-photo">
                    Foto bukti {isPickup ? 'penjemputan' : 'pengantaran'} (JPG/PNG/WebP, maks. 8 MB)
                  </FieldLabel>
                  <label
                    htmlFor="proof-photo"
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-4 py-3 text-sm font-medium hover:bg-muted"
                  >
                    <IconCamera className="size-5 shrink-0 text-muted-foreground" />
                    <span>{photoFile ? photoFile.name : 'Ambil foto dari kamera'}</span>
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
                      className="mt-2 h-36 w-auto rounded-lg border border-border object-cover"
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

                <Button
                  type="submit"
                  className="min-h-11 w-full sm:w-auto"
                  isDisabled={isSubmitting}
                >
                  {isSubmitting ? 'Menyimpan...' : isPickup ? 'Selesai Jemput' : 'Selesai Antar'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  )
}

StaffActiveTrip.layout = (page: ReactNode) => {
  const queue = (page as { props?: { queue?: 'pickup' | 'delivery' } })?.props?.queue
  return <StaffLayout active={queue === 'delivery' ? 'antar' : 'jemput'}>{page}</StaffLayout>
}
