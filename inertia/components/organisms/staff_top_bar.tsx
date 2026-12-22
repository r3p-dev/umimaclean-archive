import type { ReactNode } from 'react'
import Logo from '~/components/atoms/logo'

// Phones: the white bar with the logo and the current screen's name; wide screens have the side nav.
export default function StaffTopBar({ title }: { title?: string }) {
  return (
    <header className="sticky top-0 z-20 flex h-13 items-center justify-between gap-3 border-b border-border bg-card px-5 md:hidden">
      <Logo className="h-6.5" />
      <span className="text-sm font-semibold text-muted-foreground">{title}</span>
    </header>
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
