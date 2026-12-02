import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Check, Clock, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Input } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/Field'
import { CommunityCard } from '../../components/cards/CommunityCard'
import { StatusBadge } from '../../components/ui/Badge'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import {
  useCommunities,
  useProviderMembership,
  useCommunityPackages,
} from '../../lib/queries'
import { db } from '../../lib/db'
import { leaveMembership, requestMembership } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { useLiveQuery } from 'dexie-react-hooks'
import { listContainer } from '../../lib/motion'
import type { Community } from '../../types'

export function ProviderCommunitiesPage() {
  const { user } = useAuth()
  const communities = useCommunities()
  const membership = useProviderMembership(user?.id)
  const [q, setQ] = useState('')
  const [target, setTarget] = useState<Community | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const myCommunity = useLiveQuery(
    () => (membership ? db.communities.get(membership.communityId) : undefined),
    [membership?.communityId],
    undefined,
  )

  const filtered = useMemo(
    () =>
      (communities ?? []).filter((c) =>
        q ? `${c.name} ${c.region}`.toLowerCase().includes(q.toLowerCase()) : true,
      ),
    [communities, q],
  )

  const request = async () => {
    if (!user || !target) return
    setBusy(true)
    try {
      await requestMembership(user.id, target.id, message.trim() || undefined)
      toast.success(`Solicitud enviada a ${target.name}`)
      setTarget(null)
      setMessage('')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    if (!membership) return
    await leaveMembership(membership.id)
    toast.success('Saliste de la comunidad')
  }

  // Tiene afiliación activa/pendiente
  if (membership && myCommunity) {
    return (
      <Page>
        <PageHeader eyebrow="Afiliación" title="Tu comunidad" />
        <div className="max-w-xl overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft">
          <Cover seed={myCommunity.id} emoji={myCommunity.photo} className="h-36" />
          <div className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl">{myCommunity.name}</h2>
              <StatusBadge status={membership.status} />
            </div>
            <p className="mt-1 text-sm text-ink-500">{myCommunity.region}</p>
            <p className="mt-3 text-sm text-ink-600">{myCommunity.description}</p>

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-bone-100/70 p-4">
              {membership.status === 'pendiente' ? (
                <>
                  <Clock className="mt-0.5 size-5 shrink-0 text-sun-600" />
                  <p className="text-sm text-ink-600">
                    Tu solicitud está <strong>pendiente</strong> de aprobación del administrador.
                    Te notificaremos cuando responda.
                  </p>
                </>
              ) : (
                <>
                  <Check className="mt-0.5 size-5 shrink-0 text-jungle-500" />
                  <p className="text-sm text-ink-600">
                    Estás <strong>afiliado</strong>. Ya puedes publicar actividades para esta
                    comunidad.
                  </p>
                </>
              )}
            </div>

            <Button variant="ghost" size="sm" className="mt-4 text-clay-600" onClick={leave}>
              <LogOut className="size-4" /> Salir de la comunidad
            </Button>
          </div>
        </div>
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Afiliación"
        title="Busca tu comunidad"
        description="Solicita afiliarte a una comunidad para empezar a publicar actividades."
      />

      <div className="relative mb-7 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
        <Input
          className="pl-9"
          placeholder="Buscar por nombre o región…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {!communities ? (
        <GridSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState emoji="🔍" title="Sin resultados" description="No hay comunidades que coincidan." />
      ) : (
        <motion.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((c) => (
            <CommunityCardWithAction key={c.id} community={c} onRequest={() => setTarget(c)} />
          ))}
        </motion.div>
      )}

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={`Solicitar afiliación`}
        description={target ? `${target.name} · ${target.region}` : ''}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-600">
            Envía un mensaje al administrador presentando tu emprendimiento.
          </p>
          <Textarea
            rows={4}
            placeholder="Hola, ofrezco… y me gustaría unirme a la comunidad."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Cancelar
            </Button>
            <Button onClick={request} loading={busy}>
              Enviar solicitud
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  )
}

function CommunityCardWithAction({
  community,
  onRequest,
}: {
  community: Community
  onRequest: () => void
}) {
  const packages = useCommunityPackages(community.id)
  return (
    <div className="space-y-2">
      <CommunityCard community={community} packageCount={packages?.length} onClick={onRequest} />
      <Button variant="soft" size="sm" fullWidth onClick={onRequest}>
        Solicitar afiliación
      </Button>
    </div>
  )
}
