import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui/Page'
import { Input } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { PackageCard } from '../../components/cards/PackageCard'
import { ActivityCard } from '../../components/cards/ActivityCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import { useActivities, useCommunities, usePackages } from '../../lib/queries'
import { listContainer } from '../../lib/motion'
import { money } from '../../lib/format'
import { CATEGORY_META, type ActivityCategory } from '../../types'
import { cn } from '../../lib/cn'

type Tab = 'paquetes' | 'actividades'

export function ExplorePage() {
  const communities = useCommunities()
  const packages = usePackages()
  const activities = useActivities()

  const [tab, setTab] = useState<Tab>('paquetes')
  const [q, setQ] = useState('')
  const [region, setRegion] = useState('')
  const [category, setCategory] = useState<'' | ActivityCategory>('')
  const [maxPrice, setMaxPrice] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const communityById = useMemo(
    () => new Map((communities ?? []).map((c) => [c.id, c])),
    [communities],
  )
  const regions = useMemo(
    () => [...new Set((communities ?? []).map((c) => c.region))],
    [communities],
  )
  const priceBound = useMemo(() => {
    const prices = [
      ...(packages ?? []).map((p) => p.price),
      ...(activities ?? []).map((a) => a.price),
    ]
    return Math.max(50, Math.ceil((prices.length ? Math.max(...prices) : 200) / 10) * 10)
  }, [packages, activities])

  const filteredPackages = useMemo(() => {
    if (!packages) return []
    return packages.filter((p) => {
      const c = communityById.get(p.communityId)
      if (region && c?.region !== region) return false
      if (maxPrice && p.price > Number(maxPrice)) return false
      if (q && !`${p.title} ${p.description} ${c?.name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
        return false
      if (category && !p.activityIds.some((id) => activities?.find((a) => a.id === id)?.category === category))
        return false
      return true
    })
  }, [packages, communityById, region, maxPrice, q, category, activities])

  const filteredActivities = useMemo(() => {
    if (!activities) return []
    return activities.filter((a) => {
      if (a.status !== 'aprobada') return false
      const c = communityById.get(a.communityId)
      if (region && c?.region !== region) return false
      if (category && a.category !== category) return false
      if (maxPrice && a.price > Number(maxPrice)) return false
      if (q && !`${a.title} ${a.description}`.toLowerCase().includes(q.toLowerCase())) return false
      return true
    })
  }, [activities, communityById, region, category, maxPrice, q])

  const loading = !packages || !communities || !activities
  const activeCount = (region ? 1 : 0) + (category ? 1 : 0) + (maxPrice ? 1 : 0)
  const clearAll = () => {
    setRegion('')
    setCategory('')
    setMaxPrice('')
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Descubre"
        title="Explora experiencias"
        description="Paquetes y actividades culturales ofrecidos directamente por comunidades originarias."
      />

      {/* Tabs a ancho completo */}
      <div className="mb-4 flex rounded-xl border border-bone-200 bg-white p-1">
        {(['paquetes', 'actividades'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative flex-1 rounded-lg px-4 py-2 text-sm font-medium capitalize transition',
              tab === t ? 'text-clay-700' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {tab === t && (
              <motion.span
                layoutId="explore-tab"
                className="absolute inset-0 rounded-lg bg-clay-50 ring-1 ring-inset ring-clay-200"
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      {/* Buscador + botón de filtros */}
      <div className="mb-3 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <Input
            className="pl-9"
            placeholder="Buscar…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Button variant="secondary" onClick={() => setFiltersOpen(true)} className="relative shrink-0">
          <SlidersHorizontal className="size-4" /> Filtros
          {activeCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-clay-500 text-[10px] font-bold text-bone-50">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      {/* Chips de filtros activos */}
      {activeCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {region && <FilterChip label={region} onClear={() => setRegion('')} />}
          {category && (
            <FilterChip label={CATEGORY_META[category].label} onClear={() => setCategory('')} />
          )}
          {maxPrice && <FilterChip label={`Hasta ${money(Number(maxPrice))}`} onClear={() => setMaxPrice('')} />}
          <button onClick={clearAll} className="ml-1 text-xs font-medium text-clay-600 hover:text-clay-700">
            Limpiar todo
          </button>
        </div>
      )}

      {loading ? (
        <GridSkeleton />
      ) : tab === 'paquetes' ? (
        filteredPackages.length === 0 ? (
          <EmptyState
            emoji="🧭"
            title="Sin paquetes que coincidan"
            description="Ajusta los filtros para encontrar más experiencias."
          />
        ) : (
          <motion.div
            variants={listContainer}
            initial="hidden"
            animate="show"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredPackages.map((p) => (
              <PackageCard key={p.id} pkg={p} community={communityById.get(p.communityId)} />
            ))}
          </motion.div>
        )
      ) : filteredActivities.length === 0 ? (
        <EmptyState
          emoji="🎭"
          title="Sin actividades que coincidan"
          description="Prueba con otra categoría o región."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredActivities.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      )}

      {/* Submenú de filtros */}
      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtros">
        <div className="space-y-6">
          {/* Región */}
          <div>
            <p className="saga-label">Región</p>
            <div className="flex flex-wrap gap-1.5">
              <ChoiceChip active={region === ''} onClick={() => setRegion('')} label="Todas" />
              {regions.map((r) => (
                <ChoiceChip key={r} active={region === r} onClick={() => setRegion(r)} label={r} />
              ))}
            </div>
          </div>

          {/* Categoría */}
          <div>
            <p className="saga-label">Categoría</p>
            <div className="flex flex-wrap gap-1.5">
              <ChoiceChip active={category === ''} onClick={() => setCategory('')} label="Todas" />
              {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((c) => (
                <ChoiceChip
                  key={c}
                  active={category === c}
                  onClick={() => setCategory(c)}
                  label={`${CATEGORY_META[c].emoji} ${CATEGORY_META[c].label}`}
                />
              ))}
            </div>
          </div>

          {/* Precio */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="saga-label mb-0">Precio máximo</p>
              <span className="text-sm font-medium text-clay-600">
                {maxPrice ? `Hasta ${money(Number(maxPrice))}` : 'Cualquiera'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={priceBound}
              step={5}
              value={maxPrice ? Number(maxPrice) : priceBound}
              onChange={(e) => {
                const v = Number(e.target.value)
                setMaxPrice(v >= priceBound ? '' : String(v))
              }}
              className="w-full accent-clay-500"
            />
            <div className="flex justify-between text-xs text-ink-400">
              <span>{money(0)}</span>
              <span>{money(priceBound)}+</span>
            </div>
          </div>

          <div className="flex gap-2 border-t border-bone-100 pt-4">
            <Button variant="ghost" onClick={clearAll} disabled={activeCount === 0}>
              Limpiar
            </Button>
            <Button fullWidth onClick={() => setFiltersOpen(false)}>
              Ver resultados
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  )
}

function ChoiceChip({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm font-medium transition',
        active
          ? 'border-clay-400 bg-clay-50 text-clay-700'
          : 'border-bone-200 bg-white text-ink-600 hover:border-clay-200',
      )}
    >
      {label}
    </button>
  )
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-clay-50 py-1 pl-3 pr-1.5 text-xs font-medium text-clay-700 ring-1 ring-inset ring-clay-200">
      {label}
      <button onClick={onClear} className="grid size-4 place-items-center rounded-full hover:bg-clay-100">
        <X className="size-3" />
      </button>
    </span>
  )
}
