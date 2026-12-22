import type { ReactNode } from 'react'
import { Form, Link } from '@adonisjs/inertia/react'
import { IconChevronLeft } from '@tabler/icons-react'
import CsrfField from '~/components/atoms/csrf_field'
import PasswordInput from '~/components/molecules/password_input'
import PhoneInput from '~/components/molecules/phone_input'
import SeoHead from '~/components/molecules/seo_head'
import AuthLayout from '~/components/templates/auth_layout'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'

export default function StaffLogin() {
  return (
    <>
      <SeoHead
        title="Masuk Staf & Pemilik"
        description="Pintu masuk khusus staf operasional dan pemilik usaha Umima Clean Bandung Raya."
      />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">
          Masuk Staf & Pemilik
        </h1>
        <p className="text-base text-muted-foreground">
          Khusus tim operasional dan pemilik Umima Clean.
        </p>
      </div>

      <Form route="session.storeStaff" className="flex flex-col gap-4.5">
        {({ errors, processing }) => (
          <>
            <CsrfField />
            <PhoneInput
              id="phone"
              name="phone"
              label="Nomor WhatsApp"
              autoComplete="tel"
              error={errors.phone}
              required
            />
            <PasswordInput
              id="password"
              name="password"
              label="Kata sandi"
              autoComplete="current-password"
              error={errors.password}
              required
            />
            <Checkbox id="rememberMe" name="rememberMe" value="true">
              Ingat saya
            </Checkbox>
            <Button type="submit" size="lg" isDisabled={processing} className="w-full">
              {processing ? 'Memproses…' : 'Masuk'}
            </Button>
          </>
        )}
      </Form>

      <p className="text-center text-sm text-muted-foreground">
        Bukan staf atau pemilik?{' '}
        <Link href="/masuk" className="font-semibold text-primary hover:underline">
          Masuk sebagai pelanggan
        </Link>
      </p>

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

StaffLogin.layout = (page: ReactNode) => <AuthLayout variant="staff">{page}</AuthLayout>
