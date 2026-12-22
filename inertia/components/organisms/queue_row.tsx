import type { ReactNode } from 'react'

// One row of the staff lists (Beranda, Riwayat, the queues): who or what, the order number, a meta
// line, a status or distance column and an optional action. Rows sit in a `QUEUE_LIST`. On wide
// screens the side column and the action keep fixed widths so the rows line up (no scale step
// matches the 140 px and 120 px columns of the design).
export const QUEUE_LIST = 'divide-y divide-border rounded-3xl bg-card px-5'

export default function QueueRow({
  title,
  number,
  meta,
  side,
  action,
}: {
  title: ReactNode
  number: string
  meta: ReactNode
  side?: ReactNode
  action?: ReactNode
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3.5 md:min-h-13 md:grid-cols-[minmax(0,1fr)_8.75rem_7.5rem] md:gap-4">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <strong className="text-base font-bold">{title}</strong>
          <span className="font-mono text-xs font-semibold whitespace-nowrap text-muted-foreground">
            {number}
          </span>
        </span>
        <span className="text-sm text-muted-foreground">{meta}</span>
      </span>
      <span className="flex flex-col items-end">{side}</span>
      {action ? (
        <span className="col-span-2 flex justify-end *:w-full md:col-span-1 md:*:w-auto">
          {action}
        </span>
      ) : (
        <span aria-hidden="true" className="hidden md:block" />
      )}
    </li>
  )
}
