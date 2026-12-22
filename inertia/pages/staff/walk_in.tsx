import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  IconCamera,
  IconCheck,
  IconLoader2,
  IconMinus,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import { cn } from 'cn'
import type { Data } from '@generated/data'
import { urlFor } from '~/client'
import PhoneInput from '~/components/molecules/phone_input'
import PlaceSearch from '~/components/molecules/place_search'
import PinPicker from '~/components/organisms/pin_picker'
import StaffLayout from '~/components/templates/staff_layout'
import { Button } from '~/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import type { MapPoint } from '~/lib/map/area_map'
import { STAGE_TONES } from '~/lib/order_status'

const DRAFT_STORAGE_KEY = 'umima_walk_in_draft_v1'
const MAX_INTAKE_PHOTOS = 3

type PrimaryAddress = {
  id: number
  label: string
  recipientName: string
  recipientPhone: string
  addressText: string
  details: string | null
  lat: number
  lng: number
  street: string | null
  kelurahan: string | null
  kecamatan: string
  city: string
}

type LookupResult =
  | {
      found: true
      userId: number
      name: string
      phone: string
      primaryAddress: PrimaryAddress | null
    }
  | { found: false; phone: string }

type WalkInDraft = {
  phone: string
  name: string
  shoeCount: number
  bagCount: number
  helmetCount: number
  returnMethod: 'store' | 'delivery'
  deliveryAddressMode: 'primary' | 'typed'
  deliveryAddressText: string
  deliveryDetails: string
  deliveryPoint: MapPoint
  note: string
  lookup: LookupResult | null
}

type Props = {
  shapes: Data.ServiceAreaShape[]
  tilesUrl: string | null
  devWarning: string | null
  shopCenter: MapPoint
}

function emptyDraft(fallbackCenter: MapPoint): WalkInDraft {
  return {
    phone: '',
    name: '',
    shoeCount: 1,
    bagCount: 0,
    helmetCount: 0,
    returnMethod: 'store',
    deliveryAddressMode: 'typed',
    deliveryAddressText: '',
    deliveryDetails: '',
    deliveryPoint: fallbackCenter,
    note: '',
    lookup: null,
  }
}

function readDraft(fallbackCenter: MapPoint): WalkInDraft {
  if (typeof window === 'undefined') return emptyDraft(fallbackCenter)
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return emptyDraft(fallbackCenter)
    const parsed = JSON.parse(raw) as Partial<WalkInDraft>
    return {
      phone: parsed.phone ?? '',
      name: parsed.name ?? '',
      shoeCount: typeof parsed.shoeCount === 'number' ? parsed.shoeCount : 1,
      bagCount: typeof parsed.bagCount === 'number' ? parsed.bagCount : 0,
      helmetCount: typeof parsed.helmetCount === 'number' ? parsed.helmetCount : 0,
      returnMethod: parsed.returnMethod === 'delivery' ? 'delivery' : 'store',
      deliveryAddressMode: parsed.deliveryAddressMode === 'primary' ? 'primary' : 'typed',
      deliveryAddressText: parsed.deliveryAddressText ?? '',
      deliveryDetails: parsed.deliveryDetails ?? '',
      deliveryPoint:
        parsed.deliveryPoint &&
        typeof parsed.deliveryPoint.lat === 'number' &&
        typeof parsed.deliveryPoint.lng === 'number'
          ? parsed.deliveryPoint
          : fallbackCenter,
      note: parsed.note ?? '',
      lookup: parsed.lookup ?? null,
    }
  } catch {
    return emptyDraft(fallbackCenter)
  }
}

function makeRequestKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `walkin-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function ItemStepper({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (next: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-base font-medium">{label}</span>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Kurangi ${label}`}
          isDisabled={value <= 0}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="size-11 rounded-full"
        >
          <IconMinus className="size-4.5" />
        </Button>
        <span
          aria-live="polite"
          aria-label={`Jumlah ${label}`}
          className="w-8 text-center text-lg font-bold tabular-nums"
        >
          {value}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Tambah ${label}`}
          isDisabled={value >= 20}
          onClick={() => onChange(Math.min(20, value + 1))}
          className="size-11 rounded-full bg-accent text-accent-foreground hover:bg-accent/80"
        >
          <IconPlus className="size-4.5" />
        </Button>
      </div>
    </div>
  )
}

function isCompleteIndonesianLocalPhone(digits: string): boolean {
  const cleaned = digits.replace(/\D/g, '')
  const normalized = cleaned.startsWith('0')
    ? `62${cleaned.slice(1)}`
    : cleaned.startsWith('62')
      ? cleaned
      : cleaned.startsWith('8')
        ? `62${cleaned}`
        : cleaned
  return /^628\d{8,11}$/.test(normalized)
}

function normalizeLookupDigits(digits: string): string {
  const cleaned = digits.replace(/\D/g, '')
  if (cleaned.startsWith('0')) return `62${cleaned.slice(1)}`
  if (cleaned.startsWith('62')) return cleaned
  if (cleaned.startsWith('8')) return `62${cleaned}`
  return cleaned
}

export default function StaffWalkIn({ shapes, tilesUrl, devWarning, shopCenter }: Props) {
  const { errors = {} } = usePage<{ errors?: Record<string, string> }>().props
  const [draft, setDraft] = useState<WalkInDraft>(() => readDraft(shopCenter))
  const {
    phone,
    name,
    shoeCount,
    bagCount,
    helmetCount,
    returnMethod,
    deliveryAddressMode,
    deliveryAddressText,
    deliveryDetails,
    deliveryPoint,
    note,
    lookup,
  } = draft

  function patchDraft(patch: Partial<WalkInDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  const [pinTarget, setPinTarget] = useState<MapPoint | null>(null)
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [photos, setPhotos] = useState<Array<{ file: File; url: string }>>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestKey] = useState(makeRequestKey)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const photosRef = useRef(photos)

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(() => {
    return () => {
      for (const item of photosRef.current) URL.revokeObjectURL(item.url)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
    } catch {
      // Ignore storage quota errors.
    }
  }, [draft])

  // Automatic debounced lookup when the phone holds a valid complete number (STAFF-12).
  useEffect(() => {
    if (!isCompleteIndonesianLocalPhone(phone)) {
      return
    }
    const normalized = normalizeLookupDigits(phone)
    if (lookup && lookup.phone === normalized) {
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsLookingUp(true)
      try {
        const response = await fetch(
          urlFor('staff.walkin.lookup', {}, { qs: { phone: normalized } }),
          {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          }
        )
        if (!response.ok || controller.signal.aborted) return
        const result = (await response.json()) as LookupResult
        if (controller.signal.aborted) return
        if (result.found) {
          setDraft((prev) => ({
            ...prev,
            lookup: result,
            name: result.name,
            deliveryAddressMode: result.primaryAddress ? 'primary' : 'typed',
          }))
        } else {
          setDraft((prev) => ({
            ...prev,
            lookup: result,
            name: prev.lookup?.found ? '' : prev.name,
            deliveryAddressMode: 'typed',
          }))
        }
      } catch (error) {
        if ((error as { name?: string })?.name !== 'AbortError') {
          // Ignore transient lookup errors; staff can still type name manually.
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLookingUp(false)
        }
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [phone, lookup])

  function handlePhotoPick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setPhotos((prev) => {
      const remaining = MAX_INTAKE_PHOTOS - prev.length
      const next = files.slice(0, Math.max(0, remaining)).map((file) => ({
        file,
        url: URL.createObjectURL(file),
      }))
      return [...prev, ...next]
    })
    e.target.value = ''
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      const removed = prev[index]
      if (removed) URL.revokeObjectURL(removed.url)
      return prev.filter((_, i) => i !== index)
    })
  }

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData()
    formData.append('phone', phone)
    if (name.trim()) formData.append('name', name.trim())
    formData.append('shoeCount', String(shoeCount))
    formData.append('bagCount', String(bagCount))
    formData.append('helmetCount', String(helmetCount))
    formData.append('returnMethod', returnMethod)
    if (returnMethod === 'delivery') {
      const hasPrimary = Boolean(lookup?.found && lookup.primaryAddress)
      const mode = hasPrimary && deliveryAddressMode === 'primary' ? 'primary' : 'typed'
      formData.append('deliveryAddressMode', mode)
      if (mode === 'primary' && lookup?.found && lookup.primaryAddress) {
        formData.append('deliveryAddressId', String(lookup.primaryAddress.id))
      } else {
        formData.append('deliveryAddressText', deliveryAddressText)
        if (deliveryDetails.trim()) formData.append('deliveryDetails', deliveryDetails.trim())
        formData.append('deliveryLat', String(deliveryPoint.lat))
        formData.append('deliveryLng', String(deliveryPoint.lng))
      }
    }
    if (note.trim()) formData.append('note', note.trim())
    formData.append('requestKey', requestKey)
    for (const item of photos) {
      formData.append('photos', item.file)
    }

    setIsSubmitting(true)
    router.post(urlFor('staff.walkin.store'), formData, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY)
        }
      },
      onFinish: () => setIsSubmitting(false),
    })
  }

  const totalItems = shoeCount + bagCount + helmetCount
  const primaryAddress = lookup?.found ? lookup.primaryAddress : null
  const showTypedAddress =
    returnMethod === 'delivery' && (!primaryAddress || deliveryAddressMode === 'typed')
  const returnPill =
    returnMethod === 'store'
      ? 'store'
      : primaryAddress && deliveryAddressMode === 'primary'
        ? 'primary'
        : 'typed'

  const returnNote =
    returnPill === 'store'
      ? 'Pelanggan mengambil sendiri setelah selesai dicuci.'
      : returnPill === 'primary' && primaryAddress
        ? `${primaryAddress.addressText} · Kec. ${primaryAddress.kecamatan}, ${primaryAddress.city}.`
        : 'Ketik alamat dan geser pin di peta. Harus di dalam area layanan.'

  return (
    <StaffLayout active="transaksi">
      <Head title="Transaksi baru" />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 pb-28 md:px-10 md:py-9 md:pb-12">
        <header className="flex flex-col gap-0.5">
          <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">
            Transaksi baru
          </h1>
          <p className="text-sm text-muted-foreground">Pelanggan datang langsung ke toko</p>
        </header>

        <form
          id="walk-in-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-3.5 md:basis-3/5">
            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <h2 className="text-lg font-bold tracking-tight">Pelanggan</h2>
              <div className="relative">
                <PhoneInput
                  id="phone"
                  name="phone"
                  label="Nomor WhatsApp"
                  value={phone}
                  onChange={(digits) => {
                    const normalized = normalizeLookupDigits(digits)
                    const clearLookup = Boolean(lookup && lookup.phone !== normalized)
                    if (!isCompleteIndonesianLocalPhone(digits)) {
                      setIsLookingUp(false)
                    }
                    patchDraft({
                      phone: digits,
                      ...(clearLookup
                        ? { lookup: null, ...(lookup?.found ? { name: '' } : {}) }
                        : {}),
                    })
                  }}
                  error={errors.phone}
                  required
                />
                {isLookingUp && (
                  <span
                    aria-label="Mencari pelanggan"
                    className="pointer-events-none absolute top-9 right-4 text-muted-foreground"
                  >
                    <IconLoader2 className="size-4.5 animate-spin" />
                  </span>
                )}
              </div>

              {lookup?.found && (
                <div
                  className={cn(
                    'flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-sm',
                    STAGE_TONES.selesai
                  )}
                >
                  <IconCheck aria-hidden="true" className="mt-0.5 size-4.5 shrink-0" />
                  <span>
                    Akun ditemukan: <strong className="font-semibold">{lookup.name}</strong>.
                    {lookup.primaryAddress
                      ? ' Alamat utama dipakai jika diantar.'
                      : ' Belum ada alamat utama.'}
                  </span>
                </div>
              )}

              <Field data-invalid={errors.name ? true : undefined}>
                <FieldLabel htmlFor="name">Nama pelanggan</FieldLabel>
                <Input
                  id="name"
                  name="name"
                  value={name}
                  onChange={(e) => patchDraft({ name: e.target.value })}
                  readOnly={Boolean(lookup?.found)}
                  placeholder="Nama lengkap pelanggan"
                  maxLength={80}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  required={!lookup?.found}
                  className="min-h-12"
                />
                {lookup?.found && (
                  <FieldDescription>Diambil otomatis dari akun pelanggan.</FieldDescription>
                )}
                {errors.name && <FieldError id="name-error">{errors.name}</FieldError>}
              </Field>
            </section>

            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <h2 className="text-lg font-bold tracking-tight">Barang</h2>
              <ItemStepper
                label="Sepatu"
                value={shoeCount}
                onChange={(v) => patchDraft({ shoeCount: v })}
              />
              <ItemStepper
                label="Tas"
                value={bagCount}
                onChange={(v) => patchDraft({ bagCount: v })}
              />
              <ItemStepper
                label="Helm"
                value={helmetCount}
                onChange={(v) => patchDraft({ helmetCount: v })}
              />
              {errors.shoeCount && <FieldError>{errors.shoeCount}</FieldError>}
            </section>

            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <h2 className="text-lg font-bold tracking-tight">Pengembalian</h2>
              <div role="group" aria-label="Cara pengembalian" className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={returnPill === 'store'}
                  onClick={() => patchDraft({ returnMethod: 'store' })}
                  className={cn(
                    'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    returnPill === 'store'
                      ? 'border-primary bg-accent font-semibold text-primary'
                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                  )}
                >
                  Ambil di toko
                </button>
                {primaryAddress && (
                  <button
                    type="button"
                    aria-pressed={returnPill === 'primary'}
                    onClick={() =>
                      patchDraft({ returnMethod: 'delivery', deliveryAddressMode: 'primary' })
                    }
                    className={cn(
                      'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      returnPill === 'primary'
                        ? 'border-primary bg-accent font-semibold text-primary'
                        : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                    )}
                  >
                    Antar ke alamat utama
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={returnPill === 'typed'}
                  onClick={() =>
                    patchDraft({ returnMethod: 'delivery', deliveryAddressMode: 'typed' })
                  }
                  className={cn(
                    'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    returnPill === 'typed'
                      ? 'border-primary bg-accent font-semibold text-primary'
                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                  )}
                >
                  {primaryAddress ? 'Antar ke alamat lain' : 'Antar ke alamat'}
                </button>
              </div>
              <p className="text-sm text-muted-foreground">{returnNote}</p>
              {errors.deliveryAddressId && <FieldError>{errors.deliveryAddressId}</FieldError>}

              {showTypedAddress && (
                <div className="flex flex-col gap-3.5">
                  <PlaceSearch
                    text={deliveryAddressText}
                    onTextChange={(v) => patchDraft({ deliveryAddressText: v })}
                    near={deliveryPoint}
                    error={errors.deliveryAddressText}
                    onPick={(point) => {
                      patchDraft({ deliveryPoint: point })
                      setPinTarget(point)
                    }}
                  />
                  <Field data-invalid={errors.deliveryDetails ? true : undefined}>
                    <FieldLabel htmlFor="deliveryDetails">
                      Detail alamat{' '}
                      <span className="font-normal text-muted-foreground">(opsional)</span>
                    </FieldLabel>
                    <Input
                      id="deliveryDetails"
                      value={deliveryDetails}
                      onChange={(e) => patchDraft({ deliveryDetails: e.target.value })}
                      placeholder="Patokan, blok, atau warna pagar"
                      maxLength={160}
                      className="min-h-12"
                    />
                  </Field>
                  <PinPicker
                    point={deliveryPoint}
                    addressText={deliveryAddressText}
                    target={pinTarget}
                    onTargetChange={setPinTarget}
                    onPointChange={(point) => patchDraft({ deliveryPoint: point })}
                    shapes={shapes}
                    tilesUrl={tilesUrl}
                    devWarning={devWarning}
                    error={errors.deliveryAddress ?? errors.deliveryLat ?? errors.deliveryLng}
                  />
                </div>
              )}

              <Field data-invalid={errors.note ? true : undefined}>
                <FieldLabel htmlFor="note">Catatan (opsional)</FieldLabel>
                <Input
                  id="note"
                  value={note}
                  onChange={(e) => patchDraft({ note: e.target.value })}
                  maxLength={300}
                  placeholder="Contoh: noda tinta di tas"
                  className="min-h-12"
                />
                {errors.note && <FieldError>{errors.note}</FieldError>}
              </Field>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-3.5 md:sticky md:top-6 md:w-85 md:shrink-0">
            <section className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <h2 className="text-lg font-bold tracking-tight">Foto penerimaan</h2>
              <input
                ref={fileInputRef}
                id="intake-photos"
                aria-label="Foto penerimaan"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                multiple
                onChange={handlePhotoPick}
                className="sr-only"
              />
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: MAX_INTAKE_PHOTOS }).map((_, idx) => {
                  const photo = photos[idx]
                  if (photo) {
                    return (
                      <div
                        key={photo.url}
                        className="relative aspect-square overflow-hidden rounded-2xl bg-muted"
                      >
                        <img
                          src={photo.url}
                          alt={`Foto penerimaan ${idx + 1}`}
                          className="size-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          aria-label={`Hapus foto ${idx + 1}`}
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1.5 right-1.5 size-8 rounded-full"
                        >
                          <IconTrash className="size-3.5" />
                        </Button>
                      </div>
                    )
                  }
                  const isNext = idx === photos.length
                  return isNext ? (
                    <button
                      key={`slot-${idx}`}
                      type="button"
                      aria-label="Ambil foto penerimaan"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex aspect-square cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-primary/40 bg-background text-primary hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <IconCamera className="size-5.5" />
                    </button>
                  ) : (
                    <span
                      key={`slot-${idx}`}
                      aria-hidden="true"
                      className="aspect-square rounded-2xl border-2 border-dashed border-border"
                    />
                  )
                })}
              </div>
              <p className="text-sm text-muted-foreground">
                1–3 foto, diambil sekali saat barang diterima.
              </p>
              {errors.photos && <FieldError>{errors.photos}</FieldError>}
              <Button
                type="submit"
                isDisabled={isSubmitting || totalItems < 1 || photos.length < 1}
                className="hidden min-h-12 w-full rounded-full text-base md:inline-flex"
              >
                {isSubmitting ? 'Menyimpan…' : 'Simpan & lanjut periksa'}
              </Button>
              <p className="text-xs text-muted-foreground">
                Formulir tetap tersimpan kalau halaman dimuat ulang.
              </p>
            </section>
          </aside>
        </form>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <Button
          type="submit"
          form="walk-in-form"
          isDisabled={isSubmitting || totalItems < 1 || photos.length < 1}
          className="min-h-12 w-full rounded-full text-base"
        >
          {isSubmitting ? 'Menyimpan…' : 'Simpan & lanjut periksa'}
        </Button>
      </div>
    </StaffLayout>
  )
}
