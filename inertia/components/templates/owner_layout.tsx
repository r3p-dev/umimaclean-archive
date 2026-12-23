import type { ReactNode } from 'react'
import FlashToasts from '~/components/molecules/flash_toasts'
import { OwnerSidebar, OwnerTopBar } from '~/components/organisms/owner_navigation'
import type { OwnerSection } from '~/lib/navigation/owner_links'

export default function OwnerLayout({
  active,
  title,
  children,
}: {
  // Left out on a page outside this navigation (the legal pages).
  active?: OwnerSection
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background md:flex-row">
      <OwnerSidebar active={active} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OwnerTopBar active={active} title={title} />
        <main className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:px-7 md:pt-6 md:pb-7">
          {children}
        </main>
      </div>
      <FlashToasts />
    </div>
  )
}
