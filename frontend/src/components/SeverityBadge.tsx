import type { SeverityLevel } from '@/types/plant'
import { cn } from '@/utils/cn'

const STYLES: Record<SeverityLevel, string> = {
  Healthy:
    'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
  Mild:
    'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  Moderate:
    'border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  Severe:
    'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
}

export function SeverityBadge({
  severity,
  className,
}: {
  severity: SeverityLevel
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        STYLES[severity],
        className
      )}
    >
      {severity}
    </span>
  )
}
