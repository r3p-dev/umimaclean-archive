import { Form, Link } from '@adonisjs/inertia/react'
import { IconChevronLeft } from '@tabler/icons-react'
import CsrfField from '~/components/atoms/csrf_field'
import PasswordInput from '~/components/molecules/password_input'
import PhoneInput from '~/components/molecules/phone_input'
import SeoHead from '~/components/molecules/seo_head'
import AuthLayout from '~/components/templates/auth_layout'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'

export default function Login() {
  return (
    <>
      <SeoHead
        title="Masuk Pelanggan"
        description="Masuk ke akun Umima Clean untuk memesan penjemputan dan memantau status pesanan sepatu, tas, dan helm Anda."
      />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl leading-tight font-bold tracking-tight lg:text-4xl">
          Masuk ke Umima.Clean
        </h1>
        <p className="text-base text-muted-foreground">Pakai nomor WhatsApp dan kata sandi kamu.</p>
      </div>

      <Form route="session.store" className="flex flex-col gap-4.5">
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
            <div className="flex items-center justify-between gap-3">
              <Checkbox id="rememberMe" name="rememberMe" value="true">
                Ingat saya
              </Checkbox>
              <Link
                route="password_reset.create"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <Button type="submit" size="lg" isDisabled={processing} className="w-full">
              {processing ? 'Memproses…' : 'Masuk'}
            </Button>
          </>
        )}
      </Form>

      <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
        <p>
          Belum punya akun?{' '}
          <Link route="register.create" className="font-semibold text-primary hover:underline">
            Daftar
          </Link>
        </p>
        <p>
          Pesan di toko?{' '}
          <Link route="guest.track" className="font-semibold text-primary hover:underline">
            Lacak pesanan
          </Link>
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

Login.layout = [AuthLayout]
