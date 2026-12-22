import type { ReactNode, SyntheticEvent } from 'react'
import { useForm, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { IconAlertCircle, IconChevronLeft } from '@tabler/icons-react'
import { urlFor } from '~/client'
import OtpInput from '~/components/molecules/otp_input'
import SeoHead from '~/components/molecules/seo_head'
import AuthLayout from '~/components/templates/auth_layout'
import { Alert, AlertDescription } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '~/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '~/components/ui/input_group'

const DIGITS = 4
const DIGITS_LABEL = '4 angka terakhir nomor WhatsApp'

export default function TrackOrder() {
  const { store } = usePage().props
  const form = useForm({ number: '', digits: '' })
  const error = form.errors.digits ?? form.errors.number

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    if (!form.data.number || form.data.digits.length < DIGITS || form.processing) {
      return
    }
    form.post(urlFor('guest.track.submit'), {
      preserveScroll: true,
      onError: () => form.setData('digits', ''),
    })
  }

  return (
    <>
      <SeoHead
        title="Lacak Pesanan"
        description="Lacak pesanan Umima Clean tanpa akun. Masukkan nomor pesanan dari struk dan 4 angka terakhir nomor WhatsApp kamu."
      />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">
          Lacak pesanan
        </h1>
        <p className="text-base text-muted-foreground">
          Untuk pesanan di toko. Nomor pesanan ada di struk.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={form.processing}
        className="flex flex-col gap-4.5"
      >
        {error && (
          <Alert id="track-error" variant="destructive" className="rounded-3xl">
            <IconAlertCircle aria-hidden="true" className="size-5" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="number">Nomor pesanan</FieldLabel>
          <InputGroup className="h-12 px-1.5 py-0">
            <InputGroupAddon
              align="inline-start"
              className="border-r border-border pr-3 pl-3 font-semibold text-foreground/80"
            >
              UMC-
            </InputGroupAddon>
            <InputGroupInput
              id="number"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'track-error' : undefined}
              value={form.data.number}
              onChange={(event) =>
                form.setData('number', event.target.value.replace(/\D/g, '').slice(0, 9))
              }
              className="h-full px-3 tracking-wider"
              required
            />
          </InputGroup>
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">{DIGITS_LABEL}</span>
          <div className="max-w-74">
            <OtpInput
              value={form.data.digits}
              onChange={(digits) => form.setData('digits', digits)}
              length={DIGITS}
              label={DIGITS_LABEL}
              isInvalid={Boolean(error)}
              isDisabled={form.processing}
              describedBy={error ? 'track-error digits-hint' : 'digits-hint'}
            />
          </div>
          <FieldDescription id="digits-hint">
            Nomor yang kamu berikan ke kasir saat menitipkan barang.
          </FieldDescription>
        </div>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isDisabled={!form.data.number || form.data.digits.length < DIGITS || form.processing}
        >
          {form.processing ? 'Memeriksa…' : 'Lihat pesanan'}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
        <p>
          Punya akun?{' '}
          <Link route="session.create" className="font-semibold text-primary hover:underline">
            Masuk
          </Link>{' '}
          untuk melihat semua pesanan.
        </p>
        <p>
          Struk hilang?{' '}
          <a
            href={`https://wa.me/${store.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary hover:underline"
          >
            Tanya kami di WhatsApp
          </a>
        </p>
      </div>

      <Link
        route="home"
        className="inline-flex min-h-11 items-center gap-1 self-center text-sm font-semibold text-foreground/80 hover:text-foreground"
      >
        <IconChevronLeft aria-hidden="true" className="size-4.5" />
        Kembali ke beranda
      </Link>
    </>
  )
}

TrackOrder.layout = (page: ReactNode) => <AuthLayout variant="track">{page}</AuthLayout>
