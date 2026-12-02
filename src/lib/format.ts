import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

// ============================================================
// SAGA TCO — Utilidades de formato
// ============================================================

export function money(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

export function longDate(isoDate: string): string {
  try {
    return format(parseISO(isoDate), "d 'de' MMMM, yyyy", { locale: es })
  } catch {
    return isoDate
  }
}

export function shortDate(isoDate: string): string {
  try {
    return format(parseISO(isoDate), "d MMM", { locale: es })
  } catch {
    return isoDate
  }
}

export function timeAgo(isoDateTime: string): string {
  const d = parseISO(isoDateTime)
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'ahora'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `hace ${days} d`
  return format(d, "d MMM", { locale: es })
}

export function timeOnly(isoDateTime: string): string {
  return format(parseISO(isoDateTime), 'HH:mm')
}
