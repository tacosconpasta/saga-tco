import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Sparkles, Clock, CheckCircle2, ArrowRight, Search, Plus } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { StatCard } from '../../components/ui/StatCard'
import { Cover } from '../../components/ui/Cover'
import { StatusBadge } from '../../components/ui/Badge'
import {
  useProviderActivities,
  useProviderMembership,
  useCommunityPackages,
  useCommunityReservations,
  useUsersMap,
} from '../../lib/queries'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/store'
import { ReservationsCalendar, type CalendarEvent } from '../reservations/ReservationsCalendar'

export function ProviderDashboard() {
  const { user } = useAuth()
  const membership = useProviderMembership(user?.id)
  const activities = useProviderActivities(user?.id)
  const community = useLiveQuery(
    () => (membership ? db.communities.get(membership.communityId) : undefined),
    [membership?.communityId],
    undefined,
  )

  const affiliated = membership?.status === 'aprobada'
  const packages = useCommunityPackages(affiliated ? membership?.communityId : undefined)
  const reservations = useCommunityReservations(affiliated ? membership?.communityId : undefined)
  const usersMap = useUsersMap()

  const approved = (activities ?? []).filter((a) => a.status === 'aprobada').length
  const pending = (activities ?? []).filter((a) => a.status === 'esperando_aprobacion').length

  // Días ocupados = reservas confirmadas de paquetes que incluyen mis actividades.
  const calendarEvents = useMemo<CalendarEvent[]>(() => {
    const myActivityIds = new Set((activities ?? []).map((a) => a.id))
    const myPackages = new Map(
      (packages ?? [])
        .filter((p) => p.activityIds.some((id) => myActivityIds.has(id)))
        .map((p) => [p.id, p]),
    )
    return (reservations ?? [])
      .filter((r) => r.status === 'confirmada' && myPackages.has(r.packageId))
      .map((r) => ({
        date: r.date,
        title: myPackages.get(r.packageId)?.title ?? 'Paquete',
        meta: usersMap?.get(r.touristId)?.name?.split(' ')[0],
        people: r.partySize,
      }))
  }, [activities, packages, reservations, usersMap])

  return (
    <Page>
      <PageHeader
        eyebrow={`Hola, ${user?.name?.split(' ')[0] ?? ''}`}
        title={user?.businessName ?? 'Tu emprendimiento'}
        description="Gestiona tu afiliación y tus experiencias."
      />

      {/* Afiliación */}
      {!membership ? (
        <div className="mb-6 overflow-hidden rounded-2xl border border-clay-200 bg-clay-50 p-5">
          <h3 className="text-lg text-clay-800">Aún no perteneces a una comunidad</h3>
          <p className="mt-1 text-sm text-clay-700">
            Afíliate a una comunidad para empezar a publicar actividades.
          </p>
          <Link to="/proveedor/comunidades" className="mt-3 inline-block">
            <Button>
              <Search className="size-4" /> Buscar comunidad
            </Button>
          </Link>
        </div>
      ) : (
        community && (
          <Link
            to="/proveedor/comunidades"
            className="mb-6 flex items-center gap-4 overflow-hidden rounded-2xl border border-bone-200 bg-white p-3 shadow-soft transition hover:shadow-lift"
          >
            <Cover seed={community.id} emoji={community.photo} className="size-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-400">Tu comunidad</p>
              <p className="truncate font-medium text-ink-900">{community.name}</p>
              <p className="text-xs text-ink-500">{community.region}</p>
            </div>
            <StatusBadge status={membership.status} />
            <ArrowRight className="size-4 text-ink-400" />
          </Link>
        )
      )}

      {/* Stats */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatCard icon={Sparkles} label="Actividades" value={activities?.length ?? 0} tone="clay" />
        <StatCard icon={CheckCircle2} label="Aprobadas" value={approved} tone="jungle" />
        <StatCard icon={Clock} label="En revisión" value={pending} tone="sun" />
      </div>

      {/* Agenda */}
      {affiliated && (
        <section className="mb-6">
          <h2 className="mb-3 text-lg">Agenda de reservas</h2>
          <ReservationsCalendar events={calendarEvents} />
        </section>
      )}

      {/* CTA */}
      {membership?.status === 'aprobada' && (
        <div className="rounded-2xl border border-bone-200 bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg">Publica una experiencia</h3>
              <p className="text-sm text-ink-600">Comparte tu arte, gastronomía o aventura.</p>
            </div>
            <Link to="/proveedor/actividades">
              <Button>
                <Plus className="size-4" /> Nueva
              </Button>
            </Link>
          </div>
        </div>
      )}
    </Page>
  )
}
