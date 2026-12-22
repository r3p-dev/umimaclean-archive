import { cn } from 'cn'
import {
  OrderStageOf,
  OrderStatusLabel,
  STAGE_TONES,
  type OrderStage,
  type OrderStatus,
} from '~/lib/order_status'

// `label` and `stage` name an outcome that is not a status of its own, such as a skipped trip.
export default function OrderStatusBadge({
  status,
  label,
  stage,
  className,
}: {
  status: OrderStatus
  label?: string
  stage?: OrderStage
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6.5 w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
        STAGE_TONES[stage ?? OrderStageOf[status]],
        className
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label ?? OrderStatusLabel[status]}
    </span>
  )
}
