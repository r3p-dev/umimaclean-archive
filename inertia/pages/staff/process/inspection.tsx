import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconArrowLeft,
  IconBrandWhatsapp,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import LiveConnectionNotice from '~/components/molecules/live_connection_notice'
import { StaffPageTitle } from '~/components/organisms/staff_top_bar'
import StaffLayout from '~/components/templates/staff_layout'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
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
  type: 'main' | 'addon'
  itemKinds: Array<'shoe' | 'bag' | 'helmet'>
  price: number
  isStartingFrom: boolean
}

type DraftAddon = {
  serviceId: number
  chargedPrice: string
}

type DraftItem = {
  itemKind: 'shoe' | 'bag' | 'helmet'
  name: string
  size: string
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

function defaultMainServiceId(services: ServiceOption[], kind: 'shoe' | 'bag' | 'helmet') {
  const match = services.find((s) => s.type === ServiceType.MAIN && s.itemKinds.includes(kind))
  return match?.id ?? null
}

function buildInitialDrafts(
  declaredItems: DeclaredItem[],
  inspectedItems: InspectedItemProp[],
  services: ServiceOption[]
): DraftItem[] {
  if (inspectedItems.length > 0) {
    return inspectedItems.map((item) => ({
      itemKind: item.itemKind,
      name: item.name,
      size: item.size,
      conditionNote: item.conditionNote,
      mainServiceId: item.mainServiceId ?? defaultMainServiceId(services, item.itemKind),
      mainChargedPrice: item.mainChargedPrice !== null ? String(item.mainChargedPrice) : '',
      addons: item.addons
        .filter((a): a is { serviceId: number; chargedPrice: number } => a.serviceId !== null)
        .map((a) => ({ serviceId: a.serviceId, chargedPrice: String(a.chargedPrice) })),
    }))
  }

  if (declaredItems.length > 0) {
    return declaredItems.map((item) => {
      const mainId = defaultMainServiceId(services, item.itemKind)
      const mainService = services.find((s) => s.id === mainId)
      return {
        itemKind: item.itemKind,
        name: [item.brand, item.type].filter(Boolean).join(' ').trim(),
        size: item.size ?? '',
        conditionNote: '',
        mainServiceId: mainId,
        mainChargedPrice: mainService ? String(mainService.price) : '',
        addons: [],
      }
    })
  }

  const mainId = defaultMainServiceId(services, ItemKind.SHOE)
  const mainService = services.find((s) => s.id === mainId)
  return [
    {
      itemKind: ItemKind.SHOE,
      name: '',
      size: '',
      conditionNote: '',
      mainServiceId: mainId,
      mainChargedPrice: mainService ? String(mainService.price) : '',
      addons: [],
    },
  ]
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
  const live = useLiveReload(
    [`orders/${order.id}`],
    ['order', 'declaredItems', 'inspectedItems', 'activeBill', 'whatsappUrl', 'services'],
    { isDirty }
  )

  const serviceById = new Map(services.map((s) => [s.id, s]))

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setIsDirty(true)
    setItems((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)))
  }

  function changeKind(index: number, kind: 'shoe' | 'bag' | 'helmet') {
    const mainId = defaultMainServiceId(services, kind)
    const mainService = mainId ? serviceById.get(mainId) : undefined
    updateItem(index, {
      itemKind: kind,
      mainServiceId: mainId,
      mainChargedPrice: mainService ? String(mainService.price) : '',
      addons: [],
    })
  }

  function toggleAddon(index: number, service: ServiceOption) {
    setIsDirty(true)
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) {
          return item
        }
        const exists = item.addons.some((a) => a.serviceId === service.id)
        if (exists) {
          return { ...item, addons: item.addons.filter((a) => a.serviceId !== service.id) }
        }
        if (item.addons.length >= 10) {
          return item
        }
        return {
          ...item,
          addons: [...item.addons, { serviceId: service.id, chargedPrice: String(service.price) }],
        }
      })
    )
  }

  function addItem() {
    if (items.length >= 60) {
      return
    }
    setIsDirty(true)
    const mainId = defaultMainServiceId(services, ItemKind.SHOE)
    const mainService = mainId ? serviceById.get(mainId) : undefined
    setItems((prev) => [
      ...prev,
      {
        itemKind: ItemKind.SHOE,
        name: '',
        size: '',
        conditionNote: '',
        mainServiceId: mainId,
        mainChargedPrice: mainService ? String(mainService.price) : '',
        addons: [],
      },
    ])
  }

  function removeItem(index: number) {
    if (items.length <= 1) {
      return
    }
    setIsDirty(true)
    setItems((prev) => prev.filter((_, idx) => idx !== index))
  }

  const estimatedTotal = items.reduce((sum, item) => {
    const main = item.mainServiceId ? serviceById.get(item.mainServiceId) : undefined
    const mainPrice = main
      ? main.isStartingFrom
        ? Math.max(main.price, Number.parseInt(item.mainChargedPrice || '0', 10) || main.price)
        : main.price
      : 0
    const addonTotal = item.addons.reduce((acc, addon) => {
      const svc = serviceById.get(addon.serviceId)
      if (!svc) {
        return acc
      }
      const price = svc.isStartingFrom
        ? Math.max(svc.price, Number.parseInt(addon.chargedPrice || '0', 10) || svc.price)
        : svc.price
      return acc + price
    }, 0)
    return sum + mainPrice + addonTotal
  }, 0)

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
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

  return (
    <>
      <Head title={`Periksa ${order.number}`} />
      <StaffPageTitle title={`Periksa ${order.number}`} meta={order.customerName} />

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pt-4 pb-10">
        <LiveConnectionNotice
          isDisconnected={live.isDisconnected}
          hasPendingUpdate={live.hasPendingUpdate}
          onApplyUpdate={() => {
            setIsDirty(false)
            live.applyPendingUpdate()
          }}
        />
        <div>
          <Link
            href={urlFor('staff.process.index')}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <IconArrowLeft className="size-4" />
            Kembali ke Proses
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            {activeBill && (
              <Badge variant="outline" className="tabular-nums">
                Tagihan aktif: {formatRupiah(activeBill.total)}
              </Badge>
            )}
          </div>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <IconBrandWhatsapp className="size-4" />
              Kirim tagihan via WhatsApp
            </a>
          )}
        </div>

        {order.status === 'picked_up' ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 p-5">
              <p className="text-sm text-muted-foreground">
                Pesanan ini baru dijemput. Mulai pemeriksaan untuk mencatat barang dan membuat
                tagihan.
              </p>
              <Link
                href={urlFor('staff.process.inspect.start', { id: order.id })}
                method="post"
                as="button"
                className={buttonVariants()}
              >
                <IconPlayerPlay className="size-4" />
                Mulai periksa
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {(declaredItems.length > 0 || order.note) && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">
                    Deklarasi pelanggan ({declaredItems.length} barang)
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-1.5 text-sm">
                  {declaredItems.map((item) => (
                    <p key={item.id} className="text-muted-foreground">
                      · {ItemKindLabel[item.itemKind]}:{' '}
                      {[item.brand, item.type].filter(Boolean).join(' ')}{' '}
                      {item.size ? `(${item.size})` : ''}
                    </p>
                  ))}
                  {order.note && (
                    <p className="pt-1 text-xs text-muted-foreground">Catatan: {order.note}</p>
                  )}
                </CardContent>
              </Card>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {errors.items && <p className="text-sm text-destructive">{errors.items}</p>}

              {items.map((item, index) => {
                const mainServices = services.filter(
                  (s) => s.type === ServiceType.MAIN && s.itemKinds.includes(item.itemKind)
                )
                const addonServices = services.filter(
                  (s) => s.type === ServiceType.ADDON && s.itemKinds.includes(item.itemKind)
                )

                return (
                  <Card key={index}>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                      <CardTitle className="text-base">Barang #{index + 1}</CardTitle>
                      {items.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onPress={() => removeItem(index)}
                        >
                          <IconTrash className="size-4" />
                          Hapus
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="flex flex-wrap gap-2">
                        {Object.values(ItemKind).map((kind) => (
                          <Button
                            key={kind}
                            type="button"
                            size="sm"
                            variant={item.itemKind === kind ? 'default' : 'outline'}
                            onPress={() => changeKind(index, kind)}
                          >
                            {ItemKindLabel[kind]}
                          </Button>
                        ))}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`item-name-${index}`}>Nama / deskripsi barang</Label>
                          <Input
                            id={`item-name-${index}`}
                            value={item.name}
                            onChange={(e) => updateItem(index, { name: e.target.value })}
                            placeholder="Contoh: Nike Air Force 1 putih"
                          />
                          {errors[`items.${index}.name`] && (
                            <p className="text-xs text-destructive">
                              {errors[`items.${index}.name`]}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor={`item-size-${index}`}>Ukuran</Label>
                          <Input
                            id={`item-size-${index}`}
                            value={item.size}
                            onChange={(e) => updateItem(index, { size: e.target.value })}
                            placeholder="Contoh: 42 / M"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`item-note-${index}`}>Catatan kondisi (opsional)</Label>
                        <Input
                          id={`item-note-${index}`}
                          value={item.conditionNote}
                          onChange={(e) => updateItem(index, { conditionNote: e.target.value })}
                          placeholder="Contoh: Noda kuning di sol, tali agak pudar"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium">Layanan utama (pilih satu)</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {mainServices.map((svc) => {
                            const selected = item.mainServiceId === svc.id
                            return (
                              <div
                                key={svc.id}
                                className={`flex flex-col gap-2 rounded-lg border p-3 ${
                                  selected ? 'border-primary bg-accent/40' : 'border-border'
                                }`}
                              >
                                <label className="flex cursor-pointer items-start justify-between gap-2 text-sm">
                                  <span className="flex items-center gap-2 font-medium">
                                    <input
                                      type="radio"
                                      name={`main-service-${index}`}
                                      checked={selected}
                                      onChange={() =>
                                        updateItem(index, {
                                          mainServiceId: svc.id,
                                          mainChargedPrice: String(svc.price),
                                        })
                                      }
                                    />
                                    {svc.name}
                                  </span>
                                  <span className="text-xs font-semibold tabular-nums">
                                    {svc.isStartingFrom ? 'Mulai ' : ''}
                                    {formatRupiah(svc.price)}
                                  </span>
                                </label>
                                {selected && svc.isStartingFrom && (
                                  <div className="flex flex-col gap-1">
                                    <Label
                                      htmlFor={`main-price-${index}`}
                                      className="text-xs text-muted-foreground"
                                    >
                                      Harga ditagihkan (min. {formatRupiah(svc.price)})
                                    </Label>
                                    <Input
                                      id={`main-price-${index}`}
                                      type="number"
                                      min={svc.price}
                                      value={item.mainChargedPrice}
                                      onChange={(e) =>
                                        updateItem(index, { mainChargedPrice: e.target.value })
                                      }
                                    />
                                    {errors[`items.${index}.mainChargedPrice`] && (
                                      <p className="text-xs text-destructive">
                                        {errors[`items.${index}.mainChargedPrice`]}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {addonServices.length > 0 && (
                        <div className="flex flex-col gap-2">
                          <p className="text-sm font-medium">Layanan tambahan (maks. 10)</p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {addonServices.map((svc) => {
                              const picked = item.addons.find((a) => a.serviceId === svc.id)
                              return (
                                <div
                                  key={svc.id}
                                  className={`flex flex-col gap-2 rounded-lg border p-3 ${
                                    picked ? 'border-primary bg-accent/40' : 'border-border'
                                  }`}
                                >
                                  <label className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                                    <span className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(picked)}
                                        onChange={() => toggleAddon(index, svc)}
                                      />
                                      {svc.name}
                                    </span>
                                    <span className="text-xs font-semibold tabular-nums">
                                      {svc.isStartingFrom ? 'Mulai ' : ''}
                                      {formatRupiah(svc.price)}
                                    </span>
                                  </label>
                                  {picked && svc.isStartingFrom && (
                                    <Input
                                      type="number"
                                      min={svc.price}
                                      value={picked.chargedPrice}
                                      onChange={(e) =>
                                        updateItem(index, {
                                          addons: item.addons.map((a) =>
                                            a.serviceId === svc.id
                                              ? { ...a, chargedPrice: e.target.value }
                                              : a
                                          ),
                                        })
                                      }
                                    />
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onPress={addItem}
                  isDisabled={items.length >= 60}
                >
                  <IconPlus className="size-4" />
                  Tambah barang ({items.length}/60)
                </Button>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Total tagihan</p>
                    <p className="text-lg font-bold tabular-nums">{formatRupiah(estimatedTotal)}</p>
                  </div>
                  <Button type="submit" isDisabled={submitting}>
                    {order.status === 'awaiting_payment'
                      ? 'Perbarui tagihan'
                      : 'Simpan & buat tagihan'}
                  </Button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </>
  )
}

WorkshopInspection.layout = (page: ReactNode) => <StaffLayout active="proses">{page}</StaffLayout>
