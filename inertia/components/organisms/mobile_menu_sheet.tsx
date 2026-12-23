import type { ReactNode } from 'react'
import { IconX } from '@tabler/icons-react'
import { Sheet, SheetClose, SheetTitle } from '~/components/ui/sheet'

// Shared right-side menu sheet for staff and owner shells on phones (D156, D161).
export default function MobileMenuSheet({
  id,
  title,
  ariaLabel,
  isOpen,
  onOpenChange,
  children,
  footer,
}: {
  id: string
  title: string
  ariaLabel: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      side="right"
      showCloseButton={false}
      className="h-full w-4/5 max-w-75 gap-0 rounded-l-3xl border-0 bg-card p-0 shadow-lg sm:max-w-75"
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <SheetTitle className="text-lg font-bold tracking-tight">{title}</SheetTitle>
        <SheetClose
          variant="ghost"
          size="icon"
          aria-label="Tutup menu"
          className="size-11 rounded-full bg-background text-foreground hover:bg-muted"
        >
          <IconX aria-hidden="true" className="size-5" />
        </SheetClose>
      </div>

      <nav
        id={id}
        aria-label={ariaLabel}
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-1"
      >
        {children}
      </nav>

      {footer && (
        <div className="mt-auto flex flex-col gap-2.5 border-t border-border px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </Sheet>
  )
}
