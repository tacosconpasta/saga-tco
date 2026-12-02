import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui/Page'
import { Input, Select } from '../../components/ui/Field'
import { CommunityCard } from '../../components/cards/CommunityCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import { useCommunities, usePackages } from '../../lib/queries'
import { listContainer } from '../../lib/motion'

export function CommunitiesPage() {
  const communities = useCommunities()
  const packages = usePackages()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [region, setRegion] = useState('')

  const regions = useMemo(
    () => [...new Set((communities ?? []).map((c) => c.region))],
    [communities],
  )

  const countByCommunity = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of packages ?? []) m.set(p.communityId, (m.get(p.communityId) ?? 0) + 1)
    return m
  }, [packages])

  const filtered = (communities ?? []).filter((c) => {
    if (region && c.region !== region) return false
    if (q && !`${c.name} ${c.region} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
      return false
    return true
  })

  return (
    <Page>
      <PageHeader
        eyebrow="Comunidades"
        title="Comunidades originarias"
        description="Conoce a los pueblos que hacen posible cada experiencia."
      />

      <div className="mb-7 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <Input
            className="pl-9"
            placeholder="Buscar comunidad por nombre o región…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={region} onChange={(e) => setRegion(e.target.value)} className="sm:w-52">
          <option value="">Todas las regiones</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </div>

      {!communities ? (
        <GridSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState emoji="🏞️" title="Sin comunidades" description="No hay coincidencias con tu búsqueda." />
      ) : (
        <motion.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((c) => (
            <CommunityCard
              key={c.id}
              community={c}
              packageCount={countByCommunity.get(c.id) ?? 0}
              onClick={() => navigate(`/explorar/comunidad/${c.id}`)}
            />
          ))}
        </motion.div>
      )}
    </Page>
  )
}
