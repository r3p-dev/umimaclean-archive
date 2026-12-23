import { useState, type ReactNode } from 'react'
import { Head, router } from '@inertiajs/react'
import { IconPencil, IconPlus, IconTag, IconTrash } from '@tabler/icons-react'
import { cn } from 'cn'
import type { Data } from '@generated/data'
import { urlFor } from '~/client'
import CsrfField from '~/components/atoms/csrf_field'
import BulkActionBar from '~/components/organisms/bulk_action_bar'
import DataTable, {
  buildPageHref,
  type DataTableColumn,
  type PaginationMeta,
} from '~/components/organisms/data_table'
import OwnerLayout from '~/components/templates/owner_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { NativeSelect } from '~/components/ui/native_select'
import { Switch } from '~/components/ui/switch'
import { Textarea } from '~/components/ui/textarea'
import { formatRupiah } from '~/lib/format'
import { ItemKind, ItemKindLabel, ServiceType, ServiceTypeLabel } from '~/lib/service_enums'
import { FULL_SCREEN_ON_PHONE } from '~/lib/ui/dialog_layouts'

export type ServiceItem = Data.Service

interface ServiceFormState {
  name: string
  type: ServiceType
  itemKinds: ItemKind[]
  price: number
  estimatedDays: number
  isStartingFrom: boolean
  description: string
  isActive: boolean
}

const DEFAULT_FORM: ServiceFormState = {
  name: '',
  type: ServiceType.MAIN,
  itemKinds: [ItemKind.SHOE],
  price: 50_000,
  estimatedDays: 3,
  isStartingFrom: false,
  description: '',
  isActive: true,
}

const KIND_PILLS: Array<{ key: string; label: string }> = [
  { key: 'shoe', label: 'Sepatu' },
  { key: 'bag', label: 'Tas' },
  { key: 'helmet', label: 'Helm' },
  { key: 'addon', label: 'Tambahan' },
]

export default function AdminServices({
  services,
  meta,
  filters,
}: {
  services: ServiceItem[]
  meta: PaginationMeta
  filters: { kind: string }
}) {
  const baseUrl = urlFor('admin.services.index')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceItem | null>(null)
  const [formState, setFormState] = useState<ServiceFormState>(DEFAULT_FORM)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingService, setDeletingService] = useState<ServiceItem | null>(null)

  function applyKind(kind: string) {
    setSelectedIds([])
    router.get(baseUrl, { jenis: kind }, { preserveState: true, preserveScroll: true })
  }

  function handleToggleRow(id: number, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)
    )
  }

  function handleToggleAll(checked: boolean) {
    setSelectedIds(checked ? services.map((s) => s.id) : [])
  }

  function handleOpenCreate() {
    setEditingService(null)
    setFormState({
      ...DEFAULT_FORM,
      type: filters.kind === 'addon' ? ServiceType.ADDON : ServiceType.MAIN,
      itemKinds:
        filters.kind === 'bag'
          ? [ItemKind.BAG]
          : filters.kind === 'helmet'
            ? [ItemKind.HELMET]
            : [ItemKind.SHOE],
    })
    setFormErrors({})
    setFormOpen(true)
  }

  function handleOpenEdit(service: ServiceItem) {
    setEditingService(service)
    setFormState({
      name: service.name,
      type: service.type,
      itemKinds: [...service.itemKinds],
      price: service.price,
      estimatedDays: service.estimatedDays,
      isStartingFrom: service.isStartingFrom,
      description: service.description,
      isActive: service.isActive,
    })
    setFormErrors({})
    setFormOpen(true)
  }

  function handleFormSubmit() {
    const errors: Record<string, string> = {}
    if (!formState.name.trim()) {
      errors.name = 'Nama layanan wajib diisi.'
    }
    if (formState.itemKinds.length === 0) {
      errors.itemKinds = 'Pilih minimal satu jenis barang.'
    }
    if (formState.price < 0 || Number.isNaN(formState.price)) {
      errors.price = 'Harga tidak boleh kurang dari 0.'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)
    if (editingService) {
      router.put(
        `/admin/layanan/${editingService.id}`,
        { ...formState },
        {
          onSuccess: () => {
            setFormOpen(false)
            setIsSubmitting(false)
          },
          onError: (errs) => {
            setFormErrors(errs)
            setIsSubmitting(false)
          },
        }
      )
    } else {
      router.post(
        '/admin/layanan',
        { ...formState },
        {
          onSuccess: () => {
            setFormOpen(false)
            setIsSubmitting(false)
          },
          onError: (errs) => {
            setFormErrors(errs)
            setIsSubmitting(false)
          },
        }
      )
    }
  }

  function handleToggleActive(service: ServiceItem) {
    router.patch(
      `/admin/layanan/${service.id}/toggle`,
      { isActive: !service.isActive },
      { preserveScroll: true }
    )
  }

  function handleBulkToggle(isActive: boolean) {
    if (selectedIds.length === 0) return
    setIsSubmitting(true)
    router.post(
      '/admin/layanan/bulk-toggle',
      { ids: selectedIds, isActive },
      {
        preserveScroll: true,
        onSuccess: () => setSelectedIds([]),
        onFinish: () => setIsSubmitting(false),
      }
    )
  }

  function handleConfirmDelete() {
    if (!deletingService) return
    setIsSubmitting(true)
    router.delete(`/admin/layanan/${deletingService.id}`, {
      preserveScroll: true,
      onSuccess: () => {
        setDeletingService(null)
        setFormOpen(false)
        setSelectedIds((prev) => prev.filter((id) => id !== deletingService.id))
      },
      onFinish: () => setIsSubmitting(false),
    })
  }

  function priceLabel(service: ServiceItem) {
    return `${service.isStartingFrom ? 'mulai ' : ''}${formatRupiah(service.price)}`
  }

  const columns: DataTableColumn<ServiceItem>[] = [
    {
      key: 'name',
      header: 'Layanan',
      render: (service) => (
        <button
          type="button"
          onClick={() => handleOpenEdit(service)}
          className={cn(
            'cursor-pointer text-left font-semibold outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50',
            service.isActive ? 'text-foreground' : 'text-muted-foreground'
          )}
        >
          {service.name}
        </button>
      ),
    },
    {
      key: 'price',
      header: 'Harga',
      headerClassName: 'text-right',
      cellClassName: 'text-right font-bold whitespace-nowrap text-foreground tabular-nums',
      render: (service) => priceLabel(service),
    },
    {
      key: 'duration',
      header: 'Durasi',
      cellClassName: 'whitespace-nowrap text-muted-foreground',
      render: (service) => `${service.estimatedDays} hari`,
    },
    {
      key: 'active',
      header: 'Aktif',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (service) => (
        <div className="flex items-center justify-end gap-2">
          <Switch
            aria-label={`Aktifkan layanan ${service.name}`}
            isSelected={service.isActive}
            onChange={() => handleToggleActive(service)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Ubah ${service.name}`}
            onPress={() => handleOpenEdit(service)}
          >
            <IconPencil aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <Head title="Layanan & Harga" />

      <div className={cn('flex flex-col gap-5', selectedIds.length > 0 && 'pb-36 md:pb-28')}>
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
              Layanan &amp; Harga
            </h1>
            <p className="text-sm text-muted-foreground">
              Yang nonaktif tidak muncul di halaman pesan
            </p>
          </div>
          <Button type="button" className="shrink-0 gap-1.5" onPress={handleOpenCreate}>
            <IconPlus aria-hidden="true" className="size-4.5" />
            Tambah
          </Button>
        </header>

        <nav
          aria-label="Filter jenis layanan"
          className="scrollbar-none flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {KIND_PILLS.map((pill) => {
            const isActive = filters.kind === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => applyKind(pill.key)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                )}
              >
                {pill.label}
              </button>
            )
          })}
        </nav>

        <DataTable
          items={services}
          getKey={(s) => s.id}
          columns={columns}
          selection={{
            selectedIds,
            onToggle: handleToggleRow,
            onToggleAll: handleToggleAll,
            getRowLabel: (s) => `Pilih layanan ${s.name}`,
          }}
          empty={
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <IconTag aria-hidden="true" className="size-6" />
              </div>
              <p className="font-semibold">Belum ada layanan</p>
              <p className="text-sm text-muted-foreground">
                Tambahkan layanan baru untuk kategori ini.
              </p>
            </div>
          }
          pagination={{
            meta,
            only: ['services', 'meta'],
            onNavigate: () => setSelectedIds([]),
            pageHref: (page) => buildPageHref(baseUrl, { jenis: filters.kind }, page),
          }}
          renderMobileRow={(service, checkbox) => (
            <div className="flex items-center gap-3">
              {checkbox}
              <button
                type="button"
                onClick={() => handleOpenEdit(service)}
                className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span
                  className={cn(
                    'truncate text-sm font-semibold',
                    service.isActive ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {service.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {priceLabel(service)} · {service.estimatedDays} hari
                  {!service.isActive ? ' · nonaktif' : ''}
                </span>
              </button>
              <Switch
                aria-label={`Aktifkan layanan ${service.name}`}
                isSelected={service.isActive}
                onChange={() => handleToggleActive(service)}
              />
            </div>
          )}
        />
      </div>

      <BulkActionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        isDisabled={isSubmitting}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
          isDisabled={isSubmitting}
          onPress={() => handleBulkToggle(true)}
        >
          Aktifkan semua
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
          isDisabled={isSubmitting}
          onPress={() => handleBulkToggle(false)}
        >
          Matikan semua
        </Button>
      </BulkActionBar>

      <Dialog isOpen={formOpen} onOpenChange={setFormOpen} className={FULL_SCREEN_ON_PHONE}>
        <DialogHeader>
          <DialogTitle>{editingService ? 'Ubah layanan' : 'Tambah layanan'}</DialogTitle>
          <DialogDescription>
            Yang nonaktif tidak muncul di halaman pesan pelanggan.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleFormSubmit()
          }}
          className="mt-4 flex flex-col gap-4"
        >
          <CsrfField />
          <Field data-invalid={formErrors.name ? true : undefined}>
            <FieldLabel htmlFor="service-name">Nama layanan</FieldLabel>
            <Input
              id="service-name"
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              placeholder="Contoh: Mild, Hard, Unyellowing"
              required
            />
            {formErrors.name && <FieldError>{formErrors.name}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="service-type">Tipe layanan</FieldLabel>
            <NativeSelect
              id="service-type"
              value={formState.type}
              onChange={(e) => setFormState((s) => ({ ...s, type: e.target.value as ServiceType }))}
            >
              {Object.values(ServiceType).map((type) => (
                <option key={type} value={type}>
                  {ServiceTypeLabel[type]}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field data-invalid={formErrors.itemKinds ? true : undefined}>
            <FieldLabel>Jenis barang</FieldLabel>
            <div className="flex flex-wrap gap-3">
              {Object.values(ItemKind).map((kind) => {
                const checked = formState.itemKinds.includes(kind)
                return (
                  <Checkbox
                    key={kind}
                    isSelected={checked}
                    onChange={(next) =>
                      setFormState((s) => ({
                        ...s,
                        itemKinds: next
                          ? [...s.itemKinds, kind]
                          : s.itemKinds.filter((item) => item !== kind),
                      }))
                    }
                  >
                    {ItemKindLabel[kind]}
                  </Checkbox>
                )
              })}
            </div>
            {formErrors.itemKinds && <FieldError>{formErrors.itemKinds}</FieldError>}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={formErrors.price ? true : undefined}>
              <FieldLabel htmlFor="service-price">Harga (Rp)</FieldLabel>
              <Input
                id="service-price"
                type="number"
                min={0}
                value={formState.price}
                onChange={(e) => setFormState((s) => ({ ...s, price: Number(e.target.value) }))}
                required
              />
              {formErrors.price && <FieldError>{formErrors.price}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="service-days">Perkiraan durasi (hari)</FieldLabel>
              <Input
                id="service-days"
                type="number"
                min={1}
                value={formState.estimatedDays}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    estimatedDays: Math.max(1, Number(e.target.value)),
                  }))
                }
                required
              />
            </Field>
          </div>

          <div className="flex flex-col gap-1">
            <Checkbox
              isSelected={formState.isStartingFrom}
              onChange={(next) => setFormState((s) => ({ ...s, isStartingFrom: next }))}
            >
              Harga mulai dari
            </Checkbox>
            <FieldDescription className="pl-7">
              Petugas boleh menaikkan harga saat memeriksa barang.
            </FieldDescription>
          </div>

          <Field>
            <FieldLabel htmlFor="service-description">Deskripsi</FieldLabel>
            <Textarea
              id="service-description"
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              placeholder="Penjelasan singkat layanan"
              rows={3}
            />
          </Field>

          <Switch
            isSelected={formState.isActive}
            onChange={(next) => setFormState((s) => ({ ...s, isActive: next }))}
          >
            Layanan aktif
          </Switch>

          <DialogFooter className="flex-wrap justify-between gap-2 pt-2">
            {editingService ? (
              <Button
                type="button"
                variant="ghost"
                className="gap-1.5 text-destructive hover:bg-destructive/10"
                onPress={() => setDeletingService(editingService)}
              >
                <IconTrash aria-hidden="true" className="size-4" />
                Hapus layanan
              </Button>
            ) : (
              <span />
            )}
            <div className="flex w-full gap-2 sm:w-auto">
              <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
                Batal
              </DialogClose>
              <Button type="submit" isDisabled={isSubmitting}>
                {isSubmitting ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </Dialog>

      <Dialog
        isOpen={deletingService !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingService(null)
        }}
      >
        <DialogHeader>
          <DialogTitle>Hapus layanan {deletingService?.name}?</DialogTitle>
          <DialogDescription>
            Layanan ini akan dihapus dari daftar harga dan tidak muncul di halaman pesan.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <DialogClose slot="close" className={buttonVariants({ variant: 'outline' })}>
            Batal
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            isDisabled={isSubmitting}
            onPress={handleConfirmDelete}
          >
            {isSubmitting ? 'Menghapus…' : 'Hapus'}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  )
}

AdminServices.layout = (page: ReactNode) => (
  <OwnerLayout active="layanan" title="Layanan & Harga">
    {page}
  </OwnerLayout>
)
