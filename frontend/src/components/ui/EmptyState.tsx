import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function EmptyState({
  emoji = '🌾',
  title,
  description,
  action,
  className,
}: {
  emoji?: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-bone-300 bg-bone-50/60 px-6 py-14 text-center',
        className,
      )}
    >
      <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-clay-50 text-3xl shadow-soft">
        {emoji}
      </div>
      <h3 className="text-lg text-ink-900">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-ink-600">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
