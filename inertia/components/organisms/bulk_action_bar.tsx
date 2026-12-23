import { useEffect, type ReactNode } from 'react'
import { Button } from '~/components/ui/button'

/**
 * Floating dark bulk-action bar shown whenever one or more rows are checked (D164).
 * Pressing Escape clears the selection. Callers should add bottom padding (e.g. `pb-28`)
 * while `count > 0` so the bar never covers the last row or pagination footer.
 */
export default function BulkActionBar({
  count,
  onClear,
  isDisabled,
  children,
}: {
  count: number
  onClear: () => void
  isDisabled?: boolean
  children: ReactNode
}) {
  useEffect(() => {
    if (count === 0) {
      return
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClear()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [count, onClear])

  if (count === 0) {
    return null
  }

  return (
    <div
      role="region"
      aria-label="Aksi massal"
      className="fixed inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-sidebar px-4 py-3 text-sidebar-foreground shadow-lg md:inset-x-auto md:bottom-6 md:left-1/2 md:max-w-[calc(100vw-18rem)] md:-translate-x-1/2 md:flex-nowrap md:rounded-full md:px-5"
    >
      <div className="flex items-center gap-2.5">
        <span className="text-sm font-semibold whitespace-nowrap text-sidebar-accent-foreground">
          {count} dipilih
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent"
          isDisabled={isDisabled}
          onPress={onClear}
        >
          Batal pilih
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">{children}</div>
    </div>
  )
}
