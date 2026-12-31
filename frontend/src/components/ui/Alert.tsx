import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import { cn } from '@/utils/cn'

type AlertVariant = 'info' | 'warning' | 'error' | 'success'

interface AlertProps {
  variant?: AlertVariant
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

const variantStyles: Record<AlertVariant, string> = {
  info: 'border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]',
  warning: 'border-amber-500/30 bg-amber-500/10 text-[var(--text-primary)]',
  error: 'border-red-500/30 bg-red-500/10 text-[var(--text-primary)]',
  success: 'border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] text-[var(--text-primary)]',
}

const variantIcons: Record<AlertVariant, ReactNode> = {
  info: <Info className="h-4 w-4 text-[var(--text-secondary)] shrink-0 mt-0.5" />,
  warning: <AlertTriangle className="h-4 w-4 text-[var(--status-warning)] shrink-0 mt-0.5" />,
  error: <AlertCircle className="h-4 w-4 text-[var(--status-danger)] shrink-0 mt-0.5" />,
  success: <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />,
}

export function Alert({ variant = 'info', title, description, action, className }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm',
        variantStyles[variant],
        className
      )}
    >
      {variantIcons[variant]}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-xs sm:text-sm">{title}</p>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
