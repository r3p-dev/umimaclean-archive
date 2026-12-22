import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconBrandWhatsapp,
  IconCheck,
  IconCirclePlus,
  IconPlayerPlay,
  IconPlus,
} from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { formatRupiah } from '~/lib/format'
import type { OrderStatus } from '~/lib/order_status'
import { ItemKind, ItemKindLabel, ServiceType } from '~/lib/service_enums'
import { useLiveReload } from '~/lib/use_live_reload'

type DeclaredItem = {
  id: number
  itemKind: 'shoe' | 'bag' | 'helmet'
  brand: string | null
  type: string | null
  size: string | null
}

type InspectedItemProp = {
  id: number
  itemKind: 'shoe' | 'bag' | 'helmet'
  name: string
  size: string
  conditionNote: string
  mainServiceId: number | null
  mainChargedPrice: number | null
  addons: Array<{ serviceId: number | null; chargedPrice: number }>
}

type ServiceOption = {
  id: number
  name: string
  description: string | null
  type: 'main' | 'addon'
  itemKinds: Array<'shoe' | 'bag' | 'helmet'>
  price: number
  isStartingFrom: boolean
}

type DraftAddon = {
  serviceId: number
  chargedPrice: string
}

type BagSizeOption = 'Small' | 'Medium' | 'Large' | 'X-Large'
type BagMaterialOption = 'kanvas' | 'kulit'

const BAG_SIZES: readonly BagSizeOption[] = ['Small', 'Medium', 'Large', 'X-Large']
const BAG_MATERIALS: readonly { value: BagMaterialOption; label: string }[] = [
  { value: 'kanvas', label: 'Kanvas / kain' },
  { value: 'kulit', label: 'Kulit' },
]

type DraftItem = {
  itemKind: 'shoe' | 'bag' | 'helmet'
  name: string
  size: string
  bagMaterial: BagMaterialOption | null
  conditionNote: string
  mainServiceId: number | null
  mainChargedPrice: string
  addons: DraftAddon[]
}

type Props = {
  order: {
    id: number
    number: string
    status: OrderStatus
    statusLabel: string
    source: string
    returnMethod: string
    returnMethodLabel?: string
    note: string | null
    customerName: string
  }
  declaredItems: DeclaredItem[]
  inspectedItems: InspectedItemProp[]
  activeBill: {
    id: number
    total: number
    updatedAt: string
  } | null
  whatsappUrl: string | null
  services: ServiceOption[]
}

function findBagService(
  services: ServiceOption[],
  size: string,
  material: BagMaterialOption | null
): ServiceOption | null {
  if (!size || !material) return null
  const target = `Tas ${size} · ${material}`
  return (
    services.find(
      (s) => s.type === ServiceType.MAIN && s.itemKinds.includes('bag') && s.name === target
    ) ?? null
  )
}

function parseBagServiceName(
  serviceName: string | undefined
): { size: BagSizeOption; material: BagMaterialOption } | null {
  if (!serviceName) return null
  const match = /^Tas (Small|Medium|Large|X-Large) · (kanvas|kulit)$/.exec(serviceName)
  if (!match) return null
  return {
    size: match[1] as BagSizeOption,
    material: match[2] as BagMaterialOption,
  }
}

function isBagSize(raw: string): raw is BagSizeOption {
  return (BAG_SIZES as readonly string[]).includes(raw)
}

function buildInitialDrafts(
  declaredItems: DeclaredItem[],
  inspectedItems: InspectedItemProp[],
  services: ServiceOption[]
): DraftItem[] {
  const byId = new Map(services.map((s) => [s.id, s]))

  // Only a saved inspection (re-inspection before payment) restores its previous choices.
  if (inspectedItems.length > 0) {
    return inspectedItems.map((item) => {
      const mainId = item.mainServiceId
      const parsedBag =
        item.itemKind === 'bag'
          ? parseBagServiceName(mainId ? byId.get(mainId)?.name : undefined)
          : null
      return {
        itemKind: item.itemKind,
        name: item.name,
        size: parsedBag?.size ?? item.size,
        bagMaterial: parsedBag?.material ?? null,
        conditionNote: item.conditionNote,
        mainServiceId: mainId,
        mainChargedPrice: item.mainChargedPrice !== null ? String(item.mainChargedPrice) : '',
        addons: item.addons
          .filter((a): a is { serviceId: number; chargedPrice: number } => a.serviceId !== null)
          .map((a) => ({ serviceId: a.serviceId, chargedPrice: String(a.chargedPrice) })),
      }
    })
  }

  if (declaredItems.length > 0) {
    return declaredItems.map((item) => ({
      itemKind: item.itemKind,
      name: [item.brand, item.type].filter(Boolean).join(' ').trim(),
      size: item.itemKind === 'bag' ? '' : (item.size ?? ''),
      bagMaterial: null,
      conditionNote: '',
      mainServiceId: null,
      mainChargedPrice: '',
      addons: [],
    }))
  }

  return [
    {
      itemKind: ItemKind.SHOE,
      name: '',
      size: '',
      bagMaterial: null,
      conditionNote: '',
      mainServiceId: null,
      mainChargedPrice: '',
      addons: [],
    },
  ]
}

function summarizeDeclared(items: DeclaredItem[]) {
  const counts = new Map<string, number>()
  for (const item of items) {
    const label = ItemKindLabel[item.itemKind].toLowerCase()
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([label, count]) => `${count} ${label}`)
    .join(', ')
}

const NAME_PLACEHOLDER: Record<'shoe' | 'bag' | 'helmet', string> = {
  shoe: 'Contoh: Nike Air Force 1 putih',
  bag: 'Contoh: Fjallraven Kanken hijau',
  helmet: 'Contoh: KYT TT Course hitam',
}

export default function WorkshopInspection({
  order,
  declaredItems,
  inspectedItems,
  activeBill,
  whatsappUrl,
  services,
}: Props) {
  const { errors = {} } = usePage<{ errors?: Record<string, string> }>().props
  const [items, setItems] = useState<DraftItem[]>(() =>
    buildInitialDrafts(declaredItems, inspectedItems, services)
  )
  const [isDirty, setIsDirty] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [missingMainErrors, setMissingMainErrors] = useState<Record<number, string>>({})
  const live = useLiveReload(
    [`orders/${order.id}`],
    ['order', 'declaredItems', 'inspectedItems', 'activeBill', 'whatsappUrl', 'services'],
    { isDirty }
  )

  const serviceById = new Map(services.map((s) => [s.id, s]))

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setIsDirty(true)
    if (patch.mainServiceId) {
      setMissingMainErrors((prev) => {
        if (!(index in prev)) return prev
        const next = { ...prev }
        delete next[index]
        return next
      })
    }
    setItems((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)))
  }

  function changeKind(index: number, kind: 'shoe' | 'bag' | 'helmet') {
    updateItem(index, {
      itemKind: kind,
      size: '',
      bagMaterial: null,
      mainServiceId: null,
      mainChargedPrice: '',
      addons: [],
    })
  }

  function pickBagCombination(index: number, size: string, material: BagMaterialOption | null) {
    const match = size && material ? findBagService(services, size, material) : null
    updateItem(index, {
      size,
      bagMaterial: material,
      mainServiceId: match?.id ?? null,
      mainChargedPrice: match ? String(match.price) : '',
    })
  }

  function toggleAddon(index: number, service: ServiceOption) {
    setIsDirty(true)
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item
        const exists = item.addons.some((a) => a.serviceId === service.id)
        if (exists) {
          return { ...item, addons: item.addons.filter((a) => a.serviceId !== service.id) }
        }
        if (item.addons.length >= 10) return item
        return {
          ...item,
          addons: [...item.addons, { serviceId: service.id, chargedPrice: String(service.price) }],
        }
      })
    )
  }

  function addItem() {
    if (items.length >= 60) return
    setIsDirty(true)
    setItems((prev) => [
      ...prev,
      {
        itemKind: ItemKind.SHOE,
        name: '',
        size: '',
        bagMaterial: null,
        conditionNote: '',
        mainServiceId: null,
        mainChargedPrice: '',
        addons: [],
      },
    ])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setIsDirty(true)
    setMissingMainErrors({})
    setItems((prev) => prev.filter((_, idx) => idx !== index))
  }

  function itemPrice(item: DraftItem): number | null {
    if (item.mainServiceId === null) return null
    const main = serviceById.get(item.mainServiceId)
    if (!main) return null
    const mainPrice = main.isStartingFrom
      ? Math.max(main.price, Number.parseInt(item.mainChargedPrice || '0', 10) || main.price)
      : main.price
    const addonTotal = item.addons.reduce((acc, addon) => {
      const svc = serviceById.get(addon.serviceId)
      if (!svc) return acc
      const price = svc.isStartingFrom
        ? Math.max(svc.price, Number.parseInt(addon.chargedPrice || '0', 10) || svc.price)
        : svc.price
      return acc + price
    }, 0)
    return mainPrice + addonTotal
  }

  const estimatedTotal = items.reduce((sum, item) => sum + (itemPrice(item) ?? 0), 0)

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    const missing: Record<number, string> = {}
    items.forEach((item, index) => {
      if (item.mainServiceId === null) {
        missing[index] = 'Pilih layanan utama'
      }
    })
    if (Object.keys(missing).length > 0) {
      setMissingMainErrors(missing)
      return
    }
    setMissingMainErrors({})
    setSubmitting(true)
    router.post(
      urlFor('staff.process.inspect.save', { id: order.id }),
      {
        items: items.map((item) => {
          const main = item.mainServiceId ? serviceById.get(item.mainServiceId) : undefined
          return {
            itemKind: item.itemKind,
            name: item.name,
            size: item.size || undefined,
            conditionNote: item.conditionNote || undefined,
            mainServiceId: item.mainServiceId,
            mainChargedPrice:
              main?.isStartingFrom && item.mainChargedPrice
                ? Number.parseInt(item.mainChargedPrice, 10)
                : undefined,
            addons: item.addons.map((addon) => {
              const svc = serviceById.get(addon.serviceId)
              return {
                serviceId: addon.serviceId,
                chargedPrice:
                  svc?.isStartingFrom && addon.chargedPrice
                    ? Number.parseInt(addon.chargedPrice, 10)
                    : undefined,
              }
            }),
          }
        }),
      },
      {
        preserveScroll: true,
        onFinish: () => setSubmitting(false),
      }
    )
  }

  const hasCustomerWords = declaredItems.length > 0 || Boolean(order.note)
  const submitLabel =
    order.status === 'awaiting_payment' ? 'Perbarui tagihan' : 'Simpan & kirim tagihan'
  const sourceLabel = order.source === 'walk_in' ? 'walk-in' : 'online'

  const customerWordsBlock = hasCustomerWords ? (
    <div className="flex flex-col gap-2.5 rounded-3xl bg-sidebar p-5 text-sidebar-foreground">
      <span className="text-xs font-bold tracking-widest uppercase">Kata pelanggan</span>
      {declaredItems.length > 0 && (
        <span className="text-base font-semibold text-sidebar-accent-foreground">
          {summarizeDeclared(declaredItems)}
        </span>
      )}
      {declaredItems.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {declaredItems.map((item) => (
            <li key={item.id}>
              · {ItemKindLabel[item.itemKind]}: {[item.brand, item.type].filter(Boolean).join(' ')}
              {item.size ? ` (${item.size})` : ''}
            </li>
          ))}
        </ul>
      )}
      {order.note && <p className="text-sm italic">&ldquo;{order.note}&rdquo;</p>}
    </div>
  ) : null

  const summaryCard = (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-5">
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>{items.length} barang</span>
        <span className="tabular-nums">{formatRupiah(estimatedTotal)}</span>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <strong className="text-base font-bold">Total tagihan</strong>
        <strong className="text-2xl font-bold tracking-tight tabular-nums">
          {formatRupiah(estimatedTotal)}
        </strong>
      </div>
      <Button
        type="submit"
        form="inspection-form"
        className="min-h-12 w-full rounded-full text-base"
        isDisabled={submitting}
      >
        {submitting ? 'Menyimpan...' : submitLabel}
      </Button>
      <p className="text-xs text-muted-foreground">
        {order.status === 'awaiting_payment'
          ? 'Tagihan lama diganti dengan rincian terbaru.'
          : 'Pesanan pindah ke Menunggu Pembayaran dan pelanggan menerima tagihan.'}
      </p>
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'min-h-11 w-full gap-2 rounded-full'
          )}
        >
          <IconBrandWhatsapp className="size-4.5" />
          Kirim tagihan via WhatsApp
        </a>
      )}
    </div>
  )

  return (
    <>
      <Head title={`Pemeriksaan ${order.number}`} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 pb-28 md:px-10 md:py-9 md:pb-12">
        <LiveConnectionNotice
          isDisconnected={live.isDisconnected}
          hasPendingUpdate={live.hasPendingUpdate}
          onApplyUpdate={() => {
            setIsDirty(false)
            live.applyPendingUpdate()
          }}
        />

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm text-muted-foreground">
              Pemeriksaan · <span className="font-mono font-semibold">{order.number}</span> ·{' '}
              {sourceLabel}
            </span>
            <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word lg:text-4xl">
              {order.customerName}
            </h1>
          </div>
          <div className="hidden md:flex md:items-center md:gap-2">
            <OrderStatusBadge status={order.status} />
          </div>
        </header>

        {order.status === 'picked_up' ? (
          <div className="flex flex-col items-start gap-3 rounded-3xl bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Pesanan ini baru dijemput. Mulai pemeriksaan untuk mencatat barang dan membuat
              tagihan.
            </p>
            <Link
              href={urlFor('staff.process.inspect.start', { id: order.id })}
              method="post"
              as="button"
              className={cn(buttonVariants(), 'min-h-12 gap-2 rounded-full px-6')}
            >
              <IconPlayerPlay className="size-4" />
              Mulai periksa
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-3.5 md:basis-3/5">
              {customerWordsBlock && <div className="md:hidden">{customerWordsBlock}</div>}

              {activeBill && whatsappUrl && (
                <div className="flex items-center justify-between gap-3 rounded-3xl bg-accent px-4 py-3 text-sm text-accent-foreground md:hidden">
                  <span className="font-medium tabular-nums">
                    Tagihan aktif: {formatRupiah(activeBill.total)}
                  </span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'min-h-10 gap-1.5 rounded-full bg-card'
                    )}
                  >
                    <IconBrandWhatsapp className="size-4" />
                    Kirim WA
                  </a>
                </div>
              )}

              <form id="inspection-form" onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                {errors.items && <p className="text-sm text-destructive">{errors.items}</p>}

                {items.map((item, index) => {
                  const mainServices = services.filter(
                    (s) => s.type === ServiceType.MAIN && s.itemKinds.includes(item.itemKind)
                  )
                  const addonServices = services.filter(
                    (s) => s.type === ServiceType.ADDON && s.itemKinds.includes(item.itemKind)
                  )
                  const isBag = item.itemKind === 'bag'
                  const bagHasBoth = isBag && isBagSize(item.size) && item.bagMaterial !== null
                  const bagAutoMatch = bagHasBoth
                    ? findBagService(services, item.size, item.bagMaterial)
                    : null
                  const selectedMain = item.mainServiceId
                    ? serviceById.get(item.mainServiceId)
                    : undefined
                  const bagHint =
                    isBag && isBagSize(item.size)
                      ? (findBagService(services, item.size, item.bagMaterial)?.description ??
                        findBagService(services, item.size, 'kanvas')?.description ??
                        findBagService(services, item.size, 'kulit')?.description ??
                        null)
                      : null
                  const mainError =
                    missingMainErrors[index] ?? errors[`items.${index}.mainServiceId`]
                  const priceForItem = itemPrice(item)

                  return (
                    <section key={index} className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-bold tracking-tight">Barang {index + 1}</h2>
                        {items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-10 rounded-full px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onPress={() => removeItem(index)}
                          >
                            Hapus
                          </Button>
                        )}
                      </div>

                      <div
                        role="group"
                        aria-label="Jenis barang"
                        className="flex flex-wrap gap-1.5"
                      >
                        {Object.values(ItemKind).map((kind) => {
                          const isSelected = item.itemKind === kind
                          return (
                            <button
                              key={kind}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => changeKind(index, kind)}
                              className={cn(
                                'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                isSelected
                                  ? 'border-primary bg-accent font-semibold text-primary'
                                  : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                              )}
                            >
                              {ItemKindLabel[kind]}
                            </button>
                          )
                        })}
                      </div>

                      <div
                        className={cn(
                          'grid gap-3',
                          isBag ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1fr_10rem]'
                        )}
                      >
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`item-name-${index}`}>Nama barang</Label>
                          <Input
                            id={`item-name-${index}`}
                            value={item.name}
                            onChange={(e) => updateItem(index, { name: e.target.value })}
                            placeholder={NAME_PLACEHOLDER[item.itemKind]}
                            className="min-h-12"
                          />
                          {errors[`items.${index}.name`] && (
                            <p className="text-xs text-destructive">
                              {errors[`items.${index}.name`]}
                            </p>
                          )}
                        </div>
                        {!isBag && (
                          <div className="flex flex-col gap-1.5">
                            <Label htmlFor={`item-size-${index}`}>Ukuran</Label>
                            <Input
                              id={`item-size-${index}`}
                              value={item.size}
                              onChange={(e) => updateItem(index, { size: e.target.value })}
                              placeholder={item.itemKind === 'shoe' ? '42' : 'M'}
                              className="min-h-12"
                            />
                          </div>
                        )}
                      </div>

                      {isBag && (
                        <>
                          <div className="flex flex-col gap-2">
                            <span className="text-sm font-semibold">Ukuran tas</span>
                            <div className="flex flex-wrap gap-1.5">
                              {BAG_SIZES.map((size) => {
                                const isSelected = item.size === size
                                return (
                                  <button
                                    key={size}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() =>
                                      pickBagCombination(index, size, item.bagMaterial)
                                    }
                                    className={cn(
                                      'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                      isSelected
                                        ? 'border-primary bg-accent font-semibold text-primary'
                                        : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                                    )}
                                  >
                                    {size}
                                  </button>
                                )
                              })}
                            </div>
                            {bagHint && <p className="text-xs text-muted-foreground">{bagHint}</p>}
                          </div>

                          <div className="flex flex-col gap-2">
                            <span className="text-sm font-semibold">Bahan</span>
                            <div className="flex flex-wrap gap-1.5">
                              {BAG_MATERIALS.map((mat) => {
                                const isSelected = item.bagMaterial === mat.value
                                return (
                                  <button
                                    key={mat.value}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => pickBagCombination(index, item.size, mat.value)}
                                    className={cn(
                                      'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                      isSelected
                                        ? 'border-primary bg-accent font-semibold text-primary'
                                        : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                                    )}
                                  >
                                    {mat.label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </>
                      )}

                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`item-note-${index}`}>Catatan kondisi</Label>
                        <Input
                          id={`item-note-${index}`}
                          value={item.conditionNote}
                          onChange={(e) => updateItem(index, { conditionNote: e.target.value })}
                          placeholder="Contoh: Noda kuning di sol, tali agak pudar"
                          className="min-h-12"
                        />
                      </div>

                      {isBag ? (
                        bagAutoMatch ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent px-4 py-3 text-sm text-accent-foreground">
                            <span>
                              Layanan utama otomatis:{' '}
                              <strong className="font-semibold">{bagAutoMatch.name}</strong>
                            </span>
                            <strong className="whitespace-nowrap tabular-nums">
                              {bagAutoMatch.isStartingFrom ? 'Mulai ' : ''}
                              {formatRupiah(bagAutoMatch.price)}
                            </strong>
                          </div>
                        ) : bagHasBoth ? (
                          <div className="flex flex-col gap-2">
                            <p className="rounded-2xl bg-muted px-4 py-2.5 text-xs text-muted-foreground">
                              Kombinasi ini belum punya layanan aktif — pilih layanan utama di
                              bawah.
                            </p>
                            <span className="text-sm font-semibold">Layanan utama</span>
                            <div className="flex flex-wrap gap-1.5">
                              {mainServices.map((svc) => {
                                const selected = item.mainServiceId === svc.id
                                return (
                                  <button
                                    key={svc.id}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() =>
                                      updateItem(index, {
                                        mainServiceId: svc.id,
                                        mainChargedPrice: String(svc.price),
                                      })
                                    }
                                    className={cn(
                                      'min-h-10 cursor-pointer rounded-full border px-3.5 py-2 text-left text-sm leading-snug transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                      selected
                                        ? 'border-primary bg-accent font-semibold text-primary'
                                        : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                                    )}
                                  >
                                    {svc.name} · {formatRupiah(svc.price)}
                                    {svc.isStartingFrom ? '+' : ''}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ) : null
                      ) : (
                        <div className="flex flex-col gap-2">
                          <span className="text-sm font-semibold">Layanan utama</span>
                          <div className="flex flex-wrap gap-1.5">
                            {mainServices.map((svc) => {
                              const selected = item.mainServiceId === svc.id
                              return (
                                <button
                                  key={svc.id}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    updateItem(index, {
                                      mainServiceId: svc.id,
                                      mainChargedPrice: String(svc.price),
                                    })
                                  }
                                  className={cn(
                                    'min-h-10 cursor-pointer rounded-full border px-3.5 py-2 text-left text-sm leading-snug transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                    selected
                                      ? 'border-primary bg-accent font-semibold text-primary'
                                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                                  )}
                                >
                                  {svc.name} · {formatRupiah(svc.price)}
                                  {svc.isStartingFrom ? '+' : ''}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                      {mainError && (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {mainError}
                        </p>
                      )}

                      {selectedMain && selectedMain.isStartingFrom && (
                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor={`main-price-${index}`}
                            className="text-xs text-muted-foreground"
                          >
                            Harga ditagihkan (min. {formatRupiah(selectedMain.price)})
                          </Label>
                          <Input
                            id={`main-price-${index}`}
                            type="number"
                            min={selectedMain.price}
                            value={item.mainChargedPrice}
                            onChange={(e) =>
                              updateItem(index, { mainChargedPrice: e.target.value })
                            }
                            className="min-h-12"
                          />
                          {errors[`items.${index}.mainChargedPrice`] && (
                            <p className="text-xs text-destructive">
                              {errors[`items.${index}.mainChargedPrice`]}
                            </p>
                          )}
                        </div>
                      )}

                      {addonServices.length > 0 && (
                        <div className="flex flex-col gap-2">
                          <span className="text-sm font-semibold">
                            Tambahan{' '}
                            <span className="font-normal text-muted-foreground">
                              (boleh lebih dari satu)
                            </span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {addonServices.map((svc) => {
                              const picked = item.addons.find((a) => a.serviceId === svc.id)
                              return (
                                <button
                                  key={svc.id}
                                  type="button"
                                  aria-pressed={Boolean(picked)}
                                  onClick={() => toggleAddon(index, svc)}
                                  className={cn(
                                    'inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border px-3.5 py-2 text-left text-sm leading-snug transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                    picked
                                      ? 'border-primary bg-accent font-semibold text-primary'
                                      : 'border-border bg-card font-medium text-foreground hover:bg-muted'
                                  )}
                                >
                                  {picked ? (
                                    <IconCheck aria-hidden="true" className="size-3.5" />
                                  ) : (
                                    <IconPlus aria-hidden="true" className="size-3.5" />
                                  )}
                                  {svc.name} · {formatRupiah(svc.price)}
                                  {svc.isStartingFrom ? '+' : ''}
                                </button>
                              )
                            })}
                          </div>
                          {item.addons.map((addon) => {
                            const svc = serviceById.get(addon.serviceId)
                            if (!svc?.isStartingFrom) return null
                            return (
                              <div key={addon.serviceId} className="flex flex-col gap-1">
                                <Label className="text-xs text-muted-foreground">
                                  Harga {svc.name} (min. {formatRupiah(svc.price)})
                                </Label>
                                <Input
                                  type="number"
                                  min={svc.price}
                                  value={addon.chargedPrice}
                                  onChange={(e) =>
                                    updateItem(index, {
                                      addons: item.addons.map((a) =>
                                        a.serviceId === svc.id
                                          ? { ...a, chargedPrice: e.target.value }
                                          : a
                                      ),
                                    })
                                  }
                                  className="min-h-12"
                                />
                              </div>
                            )
                          })}
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-border pt-3">
                        <span className="text-sm text-muted-foreground">Harga barang ini</span>
                        <strong className="text-base font-bold tabular-nums">
                          {priceForItem !== null ? formatRupiah(priceForItem) : '—'}
                        </strong>
                      </div>
                    </section>
                  )
                })}

                <Button
                  type="button"
                  variant="outline"
                  onPress={addItem}
                  isDisabled={items.length >= 60}
                  className="min-h-12 w-full gap-2 rounded-full border-dashed bg-card text-base"
                >
                  <IconCirclePlus className="size-4.5" />
                  Tambah barang
                </Button>
              </form>
            </div>

            <aside className="hidden md:sticky md:top-6 md:flex md:w-85 md:shrink-0 md:flex-col md:gap-3.5">
              {customerWordsBlock}
              {summaryCard}
            </aside>
          </div>
        )}
      </div>

      {order.status !== 'picked_up' && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Total tagihan</span>
            <strong className="text-lg font-bold tabular-nums">
              {formatRupiah(estimatedTotal)}
            </strong>
          </div>
          <Button
            type="submit"
            form="inspection-form"
            className="min-h-12 rounded-full px-5 text-sm font-semibold"
            isDisabled={submitting}
          >
            {submitting ? 'Menyimpan...' : submitLabel}
          </Button>
        </div>
      )}
    </>
  )
}

WorkshopInspection.layout = (page: ReactNode) => <StaffLayout active="proses">{page}</StaffLayout>
