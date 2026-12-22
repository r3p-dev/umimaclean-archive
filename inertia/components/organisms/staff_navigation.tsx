import type { ComponentType, SVGProps } from 'react'
import { usePage } from '@inertiajs/react'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconCirclePlus,
  IconHistory,
  IconHome,
  IconUser,
  IconWashMachine,
  IconX,
} from '@tabler/icons-react'
import { cn } from 'cn'
import Logo from '~/components/atoms/logo'
import LogoutButton from '~/components/molecules/logout_button'
import NavigationItem from '~/components/molecules/navigation_item'
import { Sheet, SheetClose, SheetTitle } from '~/components/ui/sheet'
import { STAFF_NAVIGATION, type StaffSection } from '~/lib/navigation/staff_links'

const ICONS: Record<StaffSection, ComponentType<SVGProps<SVGSVGElement>>> = {
  beranda: IconHome,
  jemput: IconArrowUpRight,
  proses: IconWashMachine,
  antar: IconArrowDownLeft,
  transaksi: IconCirclePlus,
  riwayat: IconHistory,
  profil: IconUser,
}

// The dark side nav of wide screens (STAFF-16).
export function StaffSidebar({ active }: { active?: StaffSection }) {
  const { user } = usePage().props

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 self-start bg-sidebar px-3 py-5 text-sidebar-foreground md:flex">
      <div className="flex flex-col gap-2 px-2.5 pt-1 pb-5">
        <Logo className="my-2 h-7 self-start text-sidebar-accent-foreground" />
        <span className="text-xs font-bold tracking-widest uppercase">Aplikasi staf</span>
      </div>
      <nav aria-label="Navigasi staf" className="flex flex-col gap-1">
        {STAFF_NAVIGATION.map((item) => {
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
      <div className="mt-auto flex flex-col gap-2.5 border-t border-sidebar-border pt-4">
        <span className="flex items-center gap-2.5 px-2.5 text-sm">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold text-sidebar-accent-foreground"
          >
            {user?.initials}
          </span>
          <span className="min-w-0 truncate">{user?.fullName}</span>
        </span>
        {/* No token is a light red on the dark block: Tailwind's red-300, an exception (D154). */}
        <LogoutButton className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-base font-medium text-red-300 outline-none hover:bg-sidebar-accent/60 focus-visible:ring-3 focus-visible:ring-sidebar-ring" />
      </div>
    </aside>
  )
}

// Phones: the right-side menu sheet opened from StaffTopBar; closes on a choice (D156).
export function StaffMenuSheet({
  active,
  isOpen,
  onOpenChange,
}: {
  active?: StaffSection
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { user } = usePage().props

  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      side="right"
      showCloseButton={false}
      className="h-full w-4/5 max-w-75 gap-0 rounded-l-3xl border-0 bg-card p-0 shadow-lg sm:max-w-75"
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <SheetTitle className="text-lg font-bold tracking-tight">Menu</SheetTitle>
        <SheetClose
          variant="ghost"
          size="icon"
          className="size-11 rounded-full bg-background text-foreground hover:bg-muted"
        >
          <IconX aria-hidden="true" className="size-5" />
          <span className="sr-only">Tutup menu</span>
        </SheetClose>
      </div>

      <nav
        id="staff-menu-sheet"
        aria-label="Navigasi staf"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-1"
      >
        {STAFF_NAVIGATION.map((item) => {
          const isActive = item.key === active
          const ItemIcon = ICONS[item.key]
          return (
            <div key={item.key} onClick={() => onOpenChange(false)}>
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
      </nav>

      <div className="mt-auto flex flex-col gap-2.5 border-t border-border px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <span className="flex items-center gap-2.5 px-2.5 text-sm">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary"
          >
            {user?.initials}
          </span>
          <span className="min-w-0 truncate font-medium text-foreground">{user?.fullName}</span>
        </span>
        <LogoutButton className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-base font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-3 focus-visible:ring-ring/50" />
      </div>
    </Sheet>
  )
}
