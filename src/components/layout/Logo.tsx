import { cn } from '../../lib/cn'

/** Marca SAGA — logotipo (public/saga-tco-logo.svg) + wordmark. */
export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src="/saga-tco-logo.svg"
        alt="SAGA TCO"
        width={36}
        height={36}
        className="size-9 rounded-[7px] shadow-soft"
      />
      {!compact && (
        <span className="text-lg font-semibold tracking-tight text-ink-900">
          SAGA<span className="text-clay-500"> TCO</span>
        </span>
      )}
    </span>
  )
}
