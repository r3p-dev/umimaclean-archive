import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import { Form, Link } from '@adonisjs/inertia/react'
import { cn } from 'cn'
import CsrfField from '~/components/atoms/csrf_field'
import PasswordInput from '~/components/molecules/password_input'
import PhoneInput from '~/components/molecules/phone_input'
import { Button, buttonVariants } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Field, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { PROFILE_ROUTES, type ProfileArea } from '~/lib/navigation/profile_links'
import { formatPhoneDisplay } from '~/lib/phone'

// The Profil forms every role shares (CUST-12, CUST-13, OWN-13, STAFF-16, D108); each page only
// adds its own layout, names its area and passes a card heading where its own title does not say it.
function useProfileRoutes(area: ProfileArea) {
  return { user: usePage().props.user, routes: PROFILE_ROUTES[area] }
}

export function ProfileDetailsCard({ area, heading }: { area: ProfileArea; heading?: ReactNode }) {
  const { user, routes } = useProfileRoutes(area)

  return (
    <Card>
      {heading && (
        <CardHeader>
          <CardTitle className="text-lg">{heading}</CardTitle>
        </CardHeader>
      )}
      <Form route={routes.update} options={{ preserveScroll: true }}>
        {({ errors, processing }) => (
          <CardContent className="gap-4">
            <CsrfField />
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="name">Nama</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                defaultValue={user?.fullName}
                required
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
              {errors.name && <FieldError id="name-error">{errors.name}</FieldError>}
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Nomor WhatsApp</span>
              <span className="flex min-h-13 items-center justify-between gap-3 rounded-2xl bg-background py-1 pr-1 pl-3.5">
                {formatPhoneDisplay(user?.phone ?? '')}
                <Link
                  route={routes.phone}
                  aria-label="Ganti nomor WhatsApp"
                  className={cn(buttonVariants({ variant: 'outline', className: 'px-4' }))}
                >
                  Ganti
                </Link>
              </span>
              {area === 'customer' && (
                <span className="text-sm text-muted-foreground">
                  Dipakai untuk masuk dan menerima kabar pesanan.
                </span>
              )}
            </div>
            <Button
              type="submit"
              isDisabled={processing}
              className="h-12 self-start px-6 font-semibold"
            >
              {processing ? 'Menyimpan…' : 'Simpan data diri'}
            </Button>
          </CardContent>
        )}
      </Form>
    </Card>
  )
}

export function PhoneChangeCard({ area }: { area: ProfileArea }) {
  const { routes } = useProfileRoutes(area)
  const { whatsappEnabled = true } = usePage().props

  return (
    <Card>
      <Form route={routes.phoneStore}>
        {({ errors, processing }) => (
          <CardContent className="gap-4">
            <CsrfField />
            <p className="text-sm text-muted-foreground">
              {whatsappEnabled
                ? 'Nomor ini dipakai untuk masuk, jadi kami minta kata sandi Anda lalu mengirim kode verifikasi via WhatsApp ke nomor baru.'
                : 'Nomor ini dipakai untuk masuk, jadi kami minta kata sandi Anda saat ini sebelum menyimpan nomor baru.'}
            </p>
            <PhoneInput
              id="phone"
              label="Nomor WhatsApp baru"
              description={
                whatsappEnabled
                  ? 'Nomor lama tetap dipakai sampai kode terverifikasi.'
                  : 'Perangkat lain akan dikeluarkan setelah nomor diganti.'
              }
              error={errors.phone}
              required
            />
            <PasswordInput
              id="phone-current-password"
              name="currentPassword"
              label="Kata sandi saat ini"
              autoComplete="current-password"
              error={errors.currentPassword}
              required
            />
            <Button
              type="submit"
              isDisabled={processing}
              className="h-12 self-start px-6 font-semibold"
            >
              {processing
                ? whatsappEnabled
                  ? 'Mengirim kode…'
                  : 'Menyimpan…'
                : whatsappEnabled
                  ? 'Kirim kode'
                  : 'Simpan nomor'}
            </Button>
          </CardContent>
        )}
      </Form>
    </Card>
  )
}
