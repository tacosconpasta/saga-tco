import type { ComponentType } from 'react'
import type { LucideProps } from 'lucide-react'
import { cn } from '../../lib/cn'

export function StatCard({
  icon: Icon,
  label,
  value,
  tone = 'clay',
}: {
  icon: ComponentType<LucideProps>
  label: string
  value: string | number
  tone?: 'clay' | 'sun' | 'jungle' | 'ink'
}) {
  const tones = {
    clay: 'bg-clay-50 text-clay-600',
    sun: 'bg-sun-300/25 text-sun-600',
    jungle: 'bg-jungle-100 text-jungle-600',
    ink: 'bg-bone-100 text-ink-600',
  }
  return (
    <div className="rounded-2xl border border-bone-200 bg-white p-4 shadow-soft">
      <div className={cn('grid size-9 place-items-center rounded-xl', tones[tone])}>
        <Icon className="size-4.5 size-[1.1rem]" />
      </div>
      <p className="mt-3 font-serif text-2xl text-ink-900">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </div>
  )
}
