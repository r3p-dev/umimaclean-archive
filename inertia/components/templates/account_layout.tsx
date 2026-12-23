import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { cn } from 'cn'
import LogoutButton from '~/components/molecules/logout_button'
import { buttonVariants } from '~/components/ui/button'
import type { AccountNavigationItem } from '~/lib/navigation/links'
import { formatPhoneDisplay } from '~/lib/phone'
import { PAGE_CONTAINER } from '~/lib/ui/page_container'
import { useIsDesktop } from '~/lib/ui/use_is_desktop'

const MONTH_YEAR = new Intl.DateTimeFormat('id-ID', {
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

// The account pages (D150): on wide screens the panel stays on the left of every section. A phone
// shows one of the two: the panel on the page without `back`, the section on every page with it.
export default function AccountLayout<Key extends string>({
  items,
  active,
  back,
  children,
}: {
  items: AccountNavigationItem<Key>[]
  active: Key
  back?: { label: string; href: string }
  children: ReactNode
}) {
  const { user } = usePage().props
  const isDesktop = useIsDesktop()

  return (
    <div className={cn(PAGE_CONTAINER, 'flex flex-col gap-5')}>
      <h1
        className={cn(
          'text-3xl leading-tight font-bold tracking-tight lg:text-5xl',
          back && 'sr-only md:not-sr-only'
        )}
      >
        Profil
      </h1>
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:gap-8">
        <aside
          aria-label="Akun"
          className={cn('flex flex-col gap-4 md:w-80 md:shrink-0', back && 'hidden md:flex')}
        >
          <section className="flex items-center gap-3.5 rounded-3xl bg-card p-5">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground"
            >
              {user?.initials}
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-snug">
              <span data-slot="account-name" className="text-lg font-bold wrap-break-word">
                {user?.fullName}
              </span>
              {user && (
                <span className="text-sm text-muted-foreground">
                  {user.role === 'customer' ? (
                    <>
                      {formatPhoneDisplay(user.phone)}
                      {user.createdAt && ` · sejak ${MONTH_YEAR.format(new Date(user.createdAt))}`}
                    </>
                  ) : user.role === 'admin' ? (
                    `Owner · ${formatPhoneDisplay(user.phone)}`
                  ) : (
                    // Staff see their role instead of the date they joined (D153).
                    `Staf · ${formatPhoneDisplay(user.phone)}`
                  )}
                </span>
              )}
            </span>
          </section>

          <nav aria-label="Pengaturan akun" className="rounded-3xl bg-card p-2">
            {items.map((item) => {
              const isActive = item.key === active
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  // Without `back` a phone shows only this menu, so no section is open there.
                  aria-current={isActive && (back || isDesktop) ? 'page' : undefined}
                  className={cn(
                    'flex min-h-16 items-center gap-3.5 rounded-2xl px-3 py-2 hover:bg-muted',
                    isActive && 'md:bg-accent md:hover:bg-accent'
                  )}
                >
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-foreground/80',
                      isActive && 'md:bg-card md:text-primary'
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col leading-snug">
                    <span className="font-bold">{item.label}</span>
                    <span
                      className={cn(
                        'text-sm text-muted-foreground',
                        isActive && 'md:text-foreground/80'
                      )}
                    >
                      {item.description}
                    </span>
                  </span>
                  <IconChevronRight
                    aria-hidden="true"
                    className="size-4.5 shrink-0 text-muted-foreground"
                  />
                </Link>
              )
            })}
          </nav>

          <LogoutButton
            className={cn(
              buttonVariants({ variant: 'destructive', className: 'h-13 w-full font-semibold' })
            )}
          />
        </aside>

        <div className={cn('min-w-0 flex-1 flex-col gap-4', back ? 'flex' : 'hidden md:flex')}>
          {back && (
            <Link
              href={back.href}
              className="-my-1 inline-flex min-h-11 items-center gap-1 self-start text-base font-semibold text-primary hover:underline md:hidden"
            >
              <IconChevronLeft aria-hidden="true" className="size-4.5" />
              {back.label}
            </Link>
          )}
          {children}
        </div>
      </div>
    </div>
  )
}
