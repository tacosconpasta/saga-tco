import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type Tone = 'clay' | 'sun' | 'jungle' | 'neutral' | 'danger'

const tones: Record<Tone, string> = {
  clay: 'bg-clay-50 text-clay-700 ring-clay-200',
  sun: 'bg-white/90 text-sun-700 ring-sun-500/45',
  jungle: 'bg-jungle-100 text-jungle-600 ring-jungle-300/50',
  neutral: 'bg-bone-100 text-ink-600 ring-bone-300',
  danger: 'bg-clay-100 text-clay-800 ring-clay-300',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

// Helpers de estado de dominio
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { tone: Tone; label: string }> = {
    pendiente: { tone: 'sun', label: 'Pendiente' },
    aprobada: { tone: 'jungle', label: 'Aprobada' },
    rechazada: { tone: 'danger', label: 'Rechazada' },
    esperando_aprobacion: { tone: 'sun', label: 'En revisión' },
    confirmada: { tone: 'jungle', label: 'Confirmada' },
    cancelada: { tone: 'danger', label: 'Cancelada' },
    completada: { tone: 'neutral', label: 'Completada' },
    procesando: { tone: 'sun', label: 'Procesando' },
    completado: { tone: 'jungle', label: 'Pagado' },
    reembolsado: { tone: 'danger', label: 'Reembolsado' },
  }
  const meta = map[status] ?? { tone: 'neutral' as Tone, label: status }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}
