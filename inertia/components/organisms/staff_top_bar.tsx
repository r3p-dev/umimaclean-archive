import { useState, type ReactNode } from 'react'
import { IconMenu2 } from '@tabler/icons-react'
import Logo from '~/components/atoms/logo'
import { StaffMenuSheet } from '~/components/organisms/staff_navigation'
import type { StaffSection } from '~/lib/navigation/staff_links'

// Phones: the white bar with the logo, current screen's name, and menu button opening the side sheet.
export default function StaffTopBar({ title, active }: { title?: string; active?: StaffSection }) {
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
          aria-label="Buka menu"
          aria-expanded={isOpen}
          aria-controls="staff-menu-sheet"
          onClick={() => setIsOpen(true)}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconMenu2 aria-hidden="true" className="size-5" />
        </button>
      </header>
      <StaffMenuSheet active={active} isOpen={isOpen} onOpenChange={setIsOpen} />
    </>
  )
}

// shortcut: the screen title of the staff pages not redesigned yet; goes when their stop gives
// each one its own heading.
export function StaffPageTitle({ title, meta }: { title: string; meta?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 pt-5">
      <h1 className="text-2xl leading-tight font-bold tracking-tight">{title}</h1>
      {meta && <span className="text-sm font-medium text-muted-foreground">{meta}</span>}
    </header>
  )
}
