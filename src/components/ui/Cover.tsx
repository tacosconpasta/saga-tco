import type { ReactNode } from 'react'
import { coverGradient } from '../../lib/cover'
import { cn } from '../../lib/cn'

/** Portada generativa cálida con emoji central. */
export function Cover({
  seed,
  emoji,
  className,
  children,
}: {
  seed: string
  emoji: string
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      className={cn('relative flex items-center justify-center overflow-hidden', className)}
      style={{ background: coverGradient(seed) }}
    >
      <div className="saga-grain absolute inset-0 opacity-40" />
      <span
        className="select-none text-5xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.25)]"
        aria-hidden
      >
        {emoji}
      </span>
      {children}
    </div>
  )
}
