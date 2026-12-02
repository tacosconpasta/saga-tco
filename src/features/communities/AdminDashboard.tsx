import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Inbox, Package, ClipboardList, Wallet, Users2, ArrowRight, Sparkles } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui/Page'
import { StatCard } from '../../components/ui/StatCard'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  useAdminCommunity,
  useCommunityActivities,
  useCommunityMemberships,
  useCommunityPackages,
  useCommunityReservations,
  useUsersMap,
} from '../../lib/queries'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/store'
import { money } from '../../lib/format'
import { ReservationsCalendar, type CalendarEvent } from '../reservations/ReservationsCalendar'

export function AdminDashboard() {
  const { user } = useAuth()
  const community = useAdminCommunity(user?.id)
  const memberships = useCommunityMemberships(community?.id)
  const activities = useCommunityActivities(community?.id)
  const packages = useCommunityPackages(community?.id)
  const reservations = useCommunityReservations(community?.id)
  const usersMap = useUsersMap()

  const calendarEvents = useMemo<CalendarEvent[]>(() => {
    const pkgById = new Map((packages ?? []).map((p) => [p.id, p]))
    return (reservations ?? [])
      .filter((r) => r.status === 'confirmada')
      .map((r) => ({
        date: r.date,
        title: pkgById.get(r.packageId)?.title ?? 'Paquete',
        meta: usersMap?.get(r.touristId)?.name?.split(' ')[0],
        people: r.partySize,
      }))
  }, [reservations, packages, usersMap])

  const revenue = useLiveQuery(
    async () => {
      if (!reservations) return 0
      const ids = reservations.map((r) => r.id)
      const payments = await db.payments.where('reservationId').anyOf(ids).toArray()
      return payments
        .filter((p) => p.status === 'completado')
        .reduce((sum, p) => sum + p.amount, 0)
    },
    [reservations],
    0,
  )

  if (community === undefined) {
    return (
      <Page>
        <PageHeader eyebrow="Panel" title="Cargando…" />
      </Page>
    )
  }

  if (!community) {
    return (
      <Page>
        <PageHeader eyebrow="Panel" title="Bienvenido" />
        <EmptyState
          emoji="🏛️"
          title="Aún no tienes comunidad"
          description="Crea tu comunidad para empezar a recibir proveedores y publicar paquetes."
          action={
            <Link to="/admin/comunidad">
              <Button>Crear comunidad</Button>
            </Link>
          }
        />
      </Page>
    )
  }

  const pendingAff = (memberships ?? []).filter((m) => m.status === 'pendiente').length
  const pendingAct = (activities ?? []).filter((a) => a.status === 'esperando_aprobacion').length
  const approvedProviders = new Set(
    (memberships ?? []).filter((m) => m.status === 'aprobada').map((m) => m.providerId),
  ).size
  const activeReservations = (reservations ?? []).filter((r) => r.status === 'confirmada').length
  const totalPending = pendingAff + pendingAct

  return (
    <Page>
      <PageHeader eyebrow={`Hola, ${user?.name?.split(' ')[0] ?? ''}`} title="Panel de comunidad" />

      <section className="mb-6">
        <h2 className="mb-3 text-lg">Agenda de reservas</h2>
        <ReservationsCalendar events={calendarEvents} />
      </section>

      {/* Bandeja destacada */}
      {totalPending > 0 && (
        <Link
          to="/admin/solicitudes"
          className="mb-6 flex items-center gap-4 rounded-2xl border border-sun-400/40 bg-sun-300/15 p-4 transition hover:bg-sun-300/25"
        >
          <div className="grid size-11 place-items-center rounded-xl bg-sun-400 text-clay-900">
            <Inbox className="size-5" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-ink-900">{totalPending} solicitudes pendientes</p>
            <p className="text-xs text-ink-600">
              {pendingAff} afiliaciones · {pendingAct} actividades por revisar
            </p>
          </div>
          <ArrowRight className="size-4 text-ink-500" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Ingresos" value={money(revenue ?? 0)} tone="jungle" />
        <StatCard icon={ClipboardList} label="Reservas activas" value={activeReservations} tone="clay" />
        <StatCard icon={Package} label="Paquetes" value={packages?.length ?? 0} tone="ink" />
        <StatCard icon={Users2} label="Proveedores" value={approvedProviders} tone="ink" />
        <StatCard icon={Sparkles} label="Actividades" value={(activities ?? []).filter((a) => a.status === 'aprobada').length} tone="clay" />
        <StatCard icon={Inbox} label="Pendientes" value={totalPending} tone="sun" />
      </div>
    </Page>
  )
}
