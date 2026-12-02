import type { ActivityCategory } from '../types'

// ============================================================
// SAGA TCO — Portadas generativas (gradientes deterministas)
// Evita imágenes externas; cada entidad obtiene una portada cálida
// y consistente derivada de su id + categoría.
// ============================================================

const PALETTES: [string, string][] = [
  ['#c2683e', '#8b4423'], // clay
  ['#e8b43c', '#b8861e'], // sun
  ['#2f6b3e', '#1e4528'], // jungle
  ['#d28a5f', '#a8542f'], // clay light
  ['#6fa37c', '#265834'], // jungle light
  ['#d29a28', '#8b4423'], // sun→clay
]

function hash(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i)
    h |= 0
  }
  return Math.abs(h)
}

export function coverGradient(seed: string): string {
  const [a, b] = PALETTES[hash(seed) % PALETTES.length]
  const angle = 120 + (hash(seed + 'a') % 90)
  return `linear-gradient(${angle}deg, ${a}, ${b})`
}

const CATEGORY_EMOJI: Record<ActivityCategory, string> = {
  artesania: '🧶',
  gastronomia: '🍲',
  naturaleza: '🌿',
  ceremonia: '🪶',
  aventura: '🛶',
}

export function categoryEmoji(category: ActivityCategory): string {
  return CATEGORY_EMOJI[category]
}
