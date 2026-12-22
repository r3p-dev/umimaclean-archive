import { useState, type ComponentType, type SVGProps } from 'react'
import { usePage } from '@inertiajs/react'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconChevronUp,
  IconCirclePlus,
  IconHistory,
  IconHome,
  IconUser,
  IconWashMachine,
} from '@tabler/icons-react'
import { cn } from 'cn'
import Logo from '~/components/atoms/logo'
import LogoutButton from '~/components/molecules/logout_button'
import NavigationItem from '~/components/molecules/navigation_item'
import { Sheet, SheetTitle } from '~/components/ui/sheet'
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
        {/* No token is a light red for a dark block: the icon carries the red, the word stays readable. */}
        <LogoutButton className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-base font-medium outline-none hover:bg-sidebar-accent/60 focus-visible:ring-3 focus-visible:ring-sidebar-ring [&_svg]:text-destructive" />
      </div>
    </aside>
  )
}

// Phones: a bar docked at the bottom opens the whole menu in a sheet, which closes on a choice (D130).
export function StaffMenuSheet({ active }: { active?: StaffSection }) {
  const [isOpen, setIsOpen] = useState(false)
  const currentItem = STAFF_NAVIGATION.find((item) => item.key === active)

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="staff-menu-sheet"
          onClick={() => setIsOpen(true)}
          className="flex w-full cursor-pointer flex-col items-center gap-1.5 px-5 pt-2 pb-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-foreground/15" />
          <span className="flex w-full items-center justify-between text-base">
            <span className="font-bold">Menu</span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              {currentItem?.label}
              <IconChevronUp aria-hidden="true" className="size-4.5" />
            </span>
          </span>
        </button>
      </div>

      <Sheet
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        side="bottom"
        showCloseButton={false}
        className="gap-1 border-0 bg-card px-4 pt-0.5 pb-5 shadow-none"
      >
        <SheetTitle className="sr-only">Menu staf</SheetTitle>
        <nav id="staff-menu-sheet" aria-label="Navigasi staf" className="flex flex-col gap-1">
          {STAFF_NAVIGATION.map((item) => {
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
                      ? 'bg-accent font-semibold text-accent-foreground'
                      : 'font-medium hover:bg-muted'
                  )}
                >
                  <ItemIcon aria-hidden="true" className="size-5 shrink-0" />
                  {item.label}
                </NavigationItem>
              </div>
            )
          })}
        </nav>
        <div aria-hidden="true" className="my-1.5 h-px bg-border" />
        <LogoutButton className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-base font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-3 focus-visible:ring-ring/50" />
      </Sheet>
    </>
  )
}
