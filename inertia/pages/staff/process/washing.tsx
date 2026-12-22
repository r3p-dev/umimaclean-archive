import { useEffect, useMemo, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Head, router, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { IconCamera, IconPrinter } from '@tabler/icons-react'
import { cn } from 'cn'
import { urlFor } from '~/client'
import OrderStatusBadge from '~/components/atoms/order_status_badge'
import { QUEUE_LIST } from '~/components/organisms/queue_row'
import StaffLayout from '~/components/templates/staff_layout'
import { Button, buttonVariants } from '~/components/ui/button'
import { Field, FieldError } from '~/components/ui/field'
import type { OrderStatus } from '~/lib/order_status'

type WashingItem = {
  id: number
  itemKind: string
  itemKindLabel: string
  name: string
  size: string
  conditionNote: string
  serviceSummary: string | null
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

export default function WorkshopWashing({ order, items }: Props) {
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

  const returnLabel = order.returnMethod === 'delivery' ? 'diantar' : 'ambil di toko'
  const finishLabel =
    order.returnMethod === 'delivery' ? 'Selesai, siap diantar' : 'Selesai, siap diambil'

  return (
    <>
      <Head title={`Pencucian ${order.number}`} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4.5 px-4 py-5 md:px-10 md:py-9">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm text-muted-foreground">
              Pencucian · <span className="font-mono font-semibold">{order.number}</span> ·{' '}
              {returnLabel}
            </span>
            <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word lg:text-4xl">
              {order.customerName}
            </h1>
          </div>
          <div className="hidden md:block">
            <OrderStatusBadge status={order.status} />
          </div>
        </header>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <ul className={QUEUE_LIST}>
              {items.map((item) => (
                <li key={item.id} className="flex flex-col gap-0.5 py-3.5">
                  <strong className="text-base font-bold">
                    {item.name}
                    {item.size ? ` · ${item.size}` : ''}
                  </strong>
                  <span className="text-sm text-muted-foreground">
                    {item.serviceSummary ?? item.itemKindLabel}
                  </span>
                  {item.conditionNote && (
                    <span className="text-xs text-muted-foreground">
                      Kondisi: {item.conditionNote}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {order.note && (
              <div className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                <strong className="text-foreground">Catatan:</strong> {order.note}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 rounded-3xl bg-card p-5">
              <h2 className="text-lg leading-snug font-bold tracking-tight">Selesai cuci</h2>
              <Field>
                <label
                  htmlFor="washing-photo"
                  className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-border bg-muted/40 px-4 py-5 text-center text-sm font-semibold text-primary hover:bg-muted"
                >
                  <IconCamera className="size-7" />
                  <span>{photoFile ? photoFile.name : 'Ambil foto hasil'}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    Wajib. Semua barang dalam satu foto.
                  </span>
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
                    alt="Pratinjau foto hasil pencucian"
                    className="mt-2 h-36 w-auto rounded-2xl object-cover"
                  />
                )}
                {errors.photo && <FieldError>{errors.photo}</FieldError>}
              </Field>

              <Button
                type="submit"
                className="min-h-12 w-full rounded-full text-base"
                isDisabled={submitting}
              >
                {submitting ? 'Menyimpan...' : finishLabel}
              </Button>
              <Link
                href={urlFor('staff.print.label', { id: order.id })}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'min-h-12 w-full gap-2 rounded-full text-base'
                )}
              >
                <IconPrinter className="size-4.5" />
                Cetak label
              </Link>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}

WorkshopWashing.layout = (page: ReactNode) => <StaffLayout active="proses">{page}</StaffLayout>
