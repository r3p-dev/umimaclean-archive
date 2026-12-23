import { useState, type ComponentType, type SVGProps } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import {
  IconArrowsExchange,
  IconChartBar,
  IconChartLine,
  IconHistoryToggle,
  IconMenu2,
  IconReceipt,
  IconSettings,
  IconTag,
  IconTruckDelivery,
  IconUserCircle,
  IconUsers,
} from '@tabler/icons-react'
import { cn } from 'cn'
import Logo from '~/components/atoms/logo'
import LogoutButton from '~/components/molecules/logout_button'
import NavigationItem from '~/components/molecules/navigation_item'
import MobileMenuSheet from '~/components/organisms/mobile_menu_sheet'
import {
  OWNER_NAVIGATION,
  OWNER_PROFILE_LINK,
  type OwnerSection,
} from '~/lib/navigation/owner_links'

const ICONS: Record<OwnerSection, ComponentType<SVGProps<SVGSVGElement>>> = {
  ringkasan: IconChartLine,
  pesanan: IconReceipt,
  rekonsiliasi: IconArrowsExchange,
  layanan: IconTag,
  pelanggan: IconUsers,
  laporan: IconChartBar,
  aktivitas: IconHistoryToggle,
  pengaturan: IconSettings,
  profil: IconUserCircle,
}

// The dark side nav of wide screens, mirroring the staff sidebar (D153, D161).
export function OwnerSidebar({ active }: { active?: OwnerSection }) {
  const { user } = usePage().props

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 self-start bg-sidebar px-3 py-5 text-sidebar-foreground md:flex">
      <div className="flex flex-col gap-2 px-2.5 pt-1 pb-5">
        <Logo className="my-2 h-7 self-start text-sidebar-accent-foreground" />
        <span className="text-xs font-bold tracking-widest uppercase">Owner</span>
      </div>
      <nav aria-label="Navigasi owner" className="flex flex-col gap-1">
        {OWNER_NAVIGATION.map((item) => {
          const isActive = item.key === active
          const ItemIcon = ICONS[item.key]
          return (
            <NavigationItem
              key={item.key}
              item={item}
              isActive={isActive}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-full px-3.5 text-base outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring',
                isActive
                  ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                  : 'font-medium hover:bg-sidebar-accent/60'
              )}
            >
              <ItemIcon aria-hidden="true" className="size-5 shrink-0" />
              {item.label}
            </NavigationItem>
          )
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-sidebar-border pt-4">
        <NavigationItem
          item={OWNER_PROFILE_LINK}
          isActive={active === 'profil'}
          className={cn(
            'flex min-h-11 items-center gap-2.5 rounded-full px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring',
            active === 'profil'
              ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
              : 'font-medium hover:bg-sidebar-accent/60'
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            {user?.initials}
          </span>
          <span className="min-w-0 truncate">{user?.fullName}</span>
        </NavigationItem>
        <Link
          route="staff.home"
          className="flex min-h-11 items-center gap-3 rounded-full px-3 text-base font-medium outline-none hover:bg-sidebar-accent/60 focus-visible:ring-3 focus-visible:ring-sidebar-ring"
        >
          <IconTruckDelivery aria-hidden="true" className="size-5 shrink-0" />
          Buka aplikasi staf
        </Link>
        {/* No token is a light red on the dark block: Tailwind's red-300, an exception (D154). */}
        <LogoutButton className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-base font-medium text-red-300 outline-none hover:bg-sidebar-accent/60 focus-visible:ring-3 focus-visible:ring-sidebar-ring" />
      </div>
    </aside>
  )
}

// Phones: white top bar with logo, current screen title, and menu button opening the shared right side sheet (D156, D161).
export function OwnerTopBar({ active, title }: { active?: OwnerSection; title: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 md:hidden">
        <Logo className="h-6.5 shrink-0" />
        <span className="ml-auto truncate text-sm font-semibold text-muted-foreground">
          {title}
        </span>
        <button
          type="button"
          aria-label="Buka menu navigasi"
          aria-expanded={isOpen}
          aria-controls="owner-menu-sheet"
          onClick={() => setIsOpen(true)}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconMenu2 aria-hidden="true" className="size-5" />
        </button>
      </header>
      <MobileMenuSheet
        id="owner-menu-sheet"
        title="Menu owner"
        ariaLabel="Navigasi owner"
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        footer={
          <>
            <Link
              route="staff.home"
              onClick={() => setIsOpen(false)}
              className="flex min-h-12 items-center gap-3 rounded-full px-3.5 text-base font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <IconTruckDelivery aria-hidden="true" className="size-5 shrink-0" />
              Buka aplikasi staf
            </Link>
            <LogoutButton className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full px-3.5 text-base font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-3 focus-visible:ring-ring/50" />
          </>
        }
      >
        {[...OWNER_NAVIGATION, OWNER_PROFILE_LINK].map((item) => {
          const isActive = item.key === active
          const ItemIcon = ICONS[item.key]
          return (
            <div key={item.key} onClick={() => setIsOpen(false)}>
              <NavigationItem
                item={item}
                isActive={isActive}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-full px-3.5 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive
                    ? 'bg-accent font-semibold text-primary'
                    : 'font-medium text-foreground hover:bg-muted'
                )}
              >
                <ItemIcon aria-hidden="true" className="size-5 shrink-0" />
                {item.label}
              </NavigationItem>
            </div>
          )
        })}
      </MobileMenuSheet>
    </>
  )
}
