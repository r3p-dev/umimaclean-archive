import type { ReactNode } from 'react'
import FlashToasts from '~/components/molecules/flash_toasts'
import { StaffSidebar } from '~/components/organisms/staff_navigation'
import StaffTopBar from '~/components/organisms/staff_top_bar'
import { STAFF_NAVIGATION, type StaffSection } from '~/lib/navigation/staff_links'

export default function StaffLayout({
  active,
  children,
}: {
  // Left out on a page outside this navigation (the legal pages).
  active?: StaffSection
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background md:flex-row">
      <StaffSidebar active={active} />
      <div className="flex min-w-0 flex-1 flex-col">
        <StaffTopBar
          title={STAFF_NAVIGATION.find((item) => item.key === active)?.label}
          active={active}
        />
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
      <FlashToasts />
    </div>
  )
}
