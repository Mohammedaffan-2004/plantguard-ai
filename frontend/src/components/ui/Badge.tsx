import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

type BadgeVariant = 'neutral' | 'success' | 'warning'

const badgeVariants: Record<BadgeVariant, string> = {
  neutral:
    'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  success:
    'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/20',
  warning:
    'bg-amber-500/10 text-[var(--status-warning)] border-amber-500/20',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  )
}
