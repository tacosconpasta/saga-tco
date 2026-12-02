import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import {
  useAdminCommunity,
  useCommunityActivities,
  useCommunityMemberships,
  useUsersMap,
} from '../../lib/queries'
import { resolveActivity, resolveMembership } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { categoryEmoji } from '../../lib/cover'
import { money } from '../../lib/format'
import { CATEGORY_META, type ActivityCategory } from '../../types'
import { cn } from '../../lib/cn'

type Tab = 'afiliaciones' | 'actividades'

export function AdminRequestsPage() {
  const { user } = useAuth()
  const community = useAdminCommunity(user?.id)
  const memberships = useCommunityMemberships(community?.id)
  const activities = useCommunityActivities(community?.id)
  const usersMap = useUsersMap()

  const [tab, setTab] = useState<Tab>('afiliaciones')
  const [category, setCategory] = useState<'' | ActivityCategory>('')

  const pendingMemberships = useMemo(
    () => (memberships ?? []).filter((m) => m.status === 'pendiente'),
    [memberships],
  )
  const pendingActivities = useMemo(
    () =>
      (activities ?? [])
        .filter((a) => a.status === 'esperando_aprobacion')
        .filter((a) => (category ? a.category === category : true)),
    [activities, category],
  )

  const loading = community === undefined || memberships === undefined || activities === undefined

  /** Ejecuta una resolución y muestra el mensaje del servidor si la rechaza. */
  const resolve = async (action: Promise<void>, onDone: () => void) => {
    try {
      await action
      onDone()
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const approveAff = (id: string, name: string) =>
    resolve(resolveMembership(id, 'aprobada'), () => toast.success(`${name} afiliado`))
  const rejectAff = (id: string) =>
    resolve(resolveMembership(id, 'rechazada'), () => toast('Solicitud rechazada'))
  const approveAct = (id: string, title: string) =>
    resolve(resolveActivity(id, 'aprobada'), () => toast.success(`"${title}" aprobada`))
  const rejectAct = (id: string) =>
    resolve(resolveActivity(id, 'rechazada', 'No cumple los criterios actuales.'), () =>
      toast('Actividad rechazada'),
    )

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'afiliaciones', label: 'Afiliaciones', count: pendingMemberships.length },
    { id: 'actividades', label: 'Actividades', count: (activities ?? []).filter((a) => a.status === 'esperando_aprobacion').length },
  ]

  return (
    <Page>
      <PageHeader
        eyebrow="Bandeja"
        title="Solicitudes"
        description="Aprueba o rechaza afiliaciones de proveedores y nuevas actividades."
      />

      <div className="mb-5 flex rounded-xl border border-bone-200 bg-white p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'relative flex-1 rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
              tab === t.id ? 'text-clay-700' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {tab === t.id && (
              <motion.span
                layoutId="req-tab"
                className="absolute inset-0 rounded-lg bg-clay-50 ring-1 ring-inset ring-clay-200"
              />
            )}
            <span className="relative flex items-center justify-center gap-1.5">
              {t.label}
              {t.count > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-clay-500 text-[10px] font-bold text-bone-50">
                  {t.count}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <GridSkeleton count={2} />
      ) : tab === 'afiliaciones' ? (
        pendingMemberships.length === 0 ? (
          <EmptyState emoji="📭" title="Sin solicitudes de afiliación" description="Cuando un proveedor solicite unirse, aparecerá aquí." />
        ) : (
          <div className="space-y-3">
            {pendingMemberships.map((m) => {
              const provider = usersMap?.get(m.providerId)
              return (
                <div key={m.id} className="rounded-2xl border border-bone-200 bg-white p-4 shadow-soft">
                  <div className="flex items-start gap-3">
                    <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-clay-50 text-lg">🪢</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink-900">{provider?.businessName ?? provider?.name}</p>
                      <p className="text-xs text-ink-500">{provider?.name} · {provider?.email}</p>
                      {provider?.businessDescription && (
                        <p className="mt-1 text-sm text-ink-600">{provider.businessDescription}</p>
                      )}
                      {m.message && (
                        <p className="mt-2 rounded-lg bg-bone-100/70 p-2.5 text-sm italic text-ink-600">
                          “{m.message}”
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2 border-t border-bone-100 pt-3">
                    <Button variant="ghost" size="sm" className="text-clay-600" onClick={() => rejectAff(m.id)}>
                      <X className="size-4" /> Rechazar
                    </Button>
                    <Button size="sm" onClick={() => approveAff(m.id, provider?.businessName ?? provider?.name ?? 'Proveedor')}>
                      <Check className="size-4" /> Aprobar
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        <>
          <div className="mb-4">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as ActivityCategory)}
              className="h-9 py-1.5 text-sm"
            >
              <option value="">Todas las categorías</option>
              {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
                </option>
              ))}
            </Select>
          </div>
          {pendingActivities.length === 0 ? (
            <EmptyState emoji="🗂️" title="Sin actividades pendientes" description="Las nuevas actividades de tus proveedores aparecerán aquí." />
          ) : (
            <div className="space-y-3">
              {pendingActivities.map((a) => {
                const provider = usersMap?.get(a.providerId)
                return (
                  <div key={a.id} className="overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft">
                    <div className="flex gap-4 p-4">
                      <Cover seed={a.id} emoji={categoryEmoji(a.category)} className="size-20 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-base text-ink-900">{a.title}</h3>
                          <Badge tone="clay">{CATEGORY_META[a.category].label}</Badge>
                        </div>
                        <p className="line-clamp-2 text-sm text-ink-600">{a.description}</p>
                        <p className="mt-1 text-xs text-ink-400">
                          {provider?.businessName ?? provider?.name} · {a.duration} · {money(a.price)} · cap. {a.capacity}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-bone-100 px-4 py-3">
                      <Button variant="ghost" size="sm" className="text-clay-600" onClick={() => rejectAct(a.id)}>
                        <X className="size-4" /> Rechazar
                      </Button>
                      <Button size="sm" onClick={() => approveAct(a.id, a.title)}>
                        <Check className="size-4" /> Aprobar
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </Page>
  )
}
