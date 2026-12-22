import { useEffect, useMemo, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { IconArrowLeft, IconCamera, IconWashMachine } from '@tabler/icons-react'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import { StaffPageTitle } from '~/components/organisms/staff_top_bar'
import StaffLayout from '~/components/templates/staff_layout'
import { Badge } from '~/components/ui/badge'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { formatRupiah } from '~/lib/format'
import type { OrderStatus } from '~/lib/order_status'

type WashingItem = {
  id: number
  itemKind: string
  itemKindLabel: string
  name: string
  size: string
  conditionNote: string
}

type Props = {
  order: {
    id: number
    number: string
    status: OrderStatus
    statusLabel: string
    returnMethod: string
    returnMethodLabel: string
    customerName: string
    note: string | null
  }
  items: WashingItem[]
  billTotal: number | null
}

export default function WorkshopWashing({ order, items, billTotal }: Props) {
  const { errors = {} } = usePage<{ errors?: Record<string, string> }>().props
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const photoPreviewUrl = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile]
  )

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl)
      }
    }
  }, [photoPreviewUrl])

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    setSubmitting(true)
    router.post(
      urlFor('staff.process.wash.finish', { id: order.id }),
      { photo: photoFile },
      {
        forceFormData: true,
        preserveScroll: true,
        onFinish: () => setSubmitting(false),
      }
    )
  }

  return (
    <>
      <Head title={`Cuci ${order.number}`} />
      <StaffPageTitle title={`Cuci ${order.number}`} meta={order.customerName} />

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pt-4 pb-10">
        <div>
          <Link
            href={urlFor('staff.process.index')}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <IconArrowLeft className="size-4" />
            Kembali ke Proses
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <Badge variant="outline">{order.returnMethodLabel}</Badge>
          {billTotal !== null && (
            <Badge variant="outline" className="tabular-nums">
              {formatRupiah(billTotal)}
            </Badge>
          )}
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Daftar barang dicuci ({items.length})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-border p-3 text-sm">
                <p className="font-medium">
                  {item.itemKindLabel}: {item.name}
                  {item.size ? ` (${item.size})` : ''}
                </p>
                {item.conditionNote && (
                  <p className="text-xs text-muted-foreground">Kondisi: {item.conditionNote}</p>
                )}
              </div>
            ))}
            {order.note && (
              <p className="pt-1 text-xs text-muted-foreground">Catatan pesanan: {order.note}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Bukti pencucian (STAFF-10)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Field>
                <FieldLabel htmlFor="washing-photo">
                  Foto bukti pencucian (JPG/PNG/WebP, maks. 8 MB)
                </FieldLabel>
                <label
                  htmlFor="washing-photo"
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-4 py-3 text-sm font-medium hover:bg-muted"
                >
                  <IconCamera className="size-5 shrink-0 text-muted-foreground" />
                  <span>{photoFile ? photoFile.name : 'Ambil foto dari kamera'}</span>
                </label>
                <input
                  id="washing-photo"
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
                    alt="Pratinjau foto bukti pencucian"
                    className="mt-2 h-36 w-auto rounded-lg border border-border object-cover"
                  />
                )}
                {errors.photo && <FieldError>{errors.photo}</FieldError>}
              </Field>

              <Button type="submit" className="min-h-11 w-full sm:w-auto" isDisabled={submitting}>
                <IconWashMachine className="size-4" />
                {submitting ? 'Menyimpan...' : 'Selesai cuci'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

WorkshopWashing.layout = (page: ReactNode) => <StaffLayout active="proses">{page}</StaffLayout>
