import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import Logo from '~/components/atoms/logo'
import FlashToasts from '~/components/molecules/flash_toasts'
import AuthBrandPanel, { type AuthVariant } from '~/components/organisms/auth_brand_panel'

export default function AuthLayout({
  variant = 'customer',
  children,
}: {
  variant?: AuthVariant
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row lg:gap-3 lg:p-3">
      <AuthBrandPanel variant={variant} />
      <main className="flex flex-1 justify-center px-5 pt-3 pb-10 lg:items-center lg:p-10">
        <div className="flex w-full max-w-110 flex-col gap-6">
          <Link route="home" className="self-start rounded-sm lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
      <FlashToasts />
    </div>
  )
}
