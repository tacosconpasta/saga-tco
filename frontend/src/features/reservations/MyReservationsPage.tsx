import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, MessageSquare, Users } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { StatusBadge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import {
  useCommunities,
  usePackages,
  useTouristReservations,
  useReservationPayment,
  useRefund,
} from '../../lib/queries'
import { useAuth } from '../../lib/store'
import { money, longDate } from '../../lib/format'
import { MessageThread } from '../messaging/MessageThread'
import type { Reservation } from '../../types'

export function MyReservationsPage() {
  const { user } = useAuth()
  const reservations = useTouristReservations(user?.id)
  const packages = usePackages()
  const communities = useCommunities()
  const [active, setActive] = useState<Reservation | null>(null)

  const pkgById = useMemo(() => new Map((packages ?? []).map((p) => [p.id, p])), [packages])
  const commById = useMemo(() => new Map((communities ?? []).map((c) => [c.id, c])), [communities])

  const sorted = useMemo(
    () => [...(reservations ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reservations],
  )

  if (!reservations || !packages || !communities) {
    return (
      <Page>
        <PageHeader eyebrow="Mis viajes" title="Mis reservas" />
        <GridSkeleton count={3} />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Mis viajes"
        title="Mis reservas"
        description="Gestiona tus experiencias y conversa con la comunidad."
      />

      {sorted.length === 0 ? (
        <EmptyState
          emoji="🧳"
          title="Todavía no tienes reservas"
          description="Explora paquetes y reserva tu primera experiencia."
          action={
            <Link to="/explorar">
              <Button>Explorar experiencias</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((r) => {
            const pkg = pkgById.get(r.packageId)
            const comm = commById.get(r.communityId)
            return (
              <div
                key={r.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft"
              >
                <Cover seed={pkg?.id ?? r.id} emoji={comm?.photo ?? '🌿'} className="h-28">
                  <span className="absolute right-3 top-3">
                    <StatusBadge status={r.status} />
                  </span>
                </Cover>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-base text-ink-900">{pkg?.title ?? 'Paquete'}</h3>
                  <div className="mt-2 space-y-1 text-xs text-ink-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="size-3.5" /> {comm?.name}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="size-3.5" /> {longDate(r.date)}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="size-3.5" /> {r.partySize} personas · {money(r.totalAmount)}
                    </p>
                  </div>
                  {r.status === 'cancelada' && r.cancellationReason && (
                    <p className="mt-2 rounded-lg bg-clay-50 p-2 text-xs text-clay-700">
                      Cancelada: {r.cancellationReason}
                    </p>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => setActive(r)}
                  >
                    <MessageSquare className="size-4" /> Detalle y mensajes
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ReservationDetailModal
        reservation={active}
        onClose={() => setActive(null)}
        touristId={user?.id ?? ''}
        pkgTitle={active ? pkgById.get(active.packageId)?.title : undefined}
        communityName={active ? commById.get(active.communityId)?.name : undefined}
      />
    </Page>
  )
}

function ReservationDetailModal({
  reservation,
  onClose,
  touristId,
  pkgTitle,
  communityName,
}: {
  reservation: Reservation | null
  onClose: () => void
  touristId: string
  pkgTitle?: string
  communityName?: string
}) {
  const payment = useReservationPayment(reservation?.id)
  // Solo una reserva cancelada tiene reembolso que consultar
  const refund = useRefund(reservation?.status === 'cancelada' ? reservation.id : undefined)

  return (
    <Modal
      open={!!reservation}
      onClose={onClose}
      title={pkgTitle ?? 'Reserva'}
      description={communityName}
      size="lg"
    >
      {reservation && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Info label="Fecha" value={longDate(reservation.date)} />
            <Info label="Personas" value={`${reservation.partySize}`} />
            <Info label="Estado" value={<StatusBadge status={reservation.status} />} />
            <Info label="Total" value={money(reservation.totalAmount)} />
            {payment && <Info label="Pagado" value={`${money(payment.amount)} (${payment.method})`} />}
            {refund && (
              <Info label="Reembolso" value={<span className="text-clay-600">{money(refund.amount)} emitido</span>} />
            )}
          </div>

          {reservation.status === 'cancelada' && reservation.cancellationReason && (
            <div className="rounded-xl border border-clay-200 bg-clay-50 p-4 text-sm">
              <p className="font-semibold text-clay-800">{reservation.cancellationTitle}</p>
              <p className="mt-1 text-clay-700">{reservation.cancellationReason}</p>
            </div>
          )}

          <div className="rounded-2xl border border-bone-200 bg-bone-50/60 p-3">
            <h4 className="mb-2 px-1 text-sm font-semibold text-ink-700">
              Mensajería con la comunidad
            </h4>
            <div className="h-80">
              <MessageThread reservationId={reservation.id} currentUserId={touristId} />
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-bone-100/60 px-3 py-2">
      <p className="text-xs text-ink-400">{label}</p>
      <p className="mt-0.5 font-medium text-ink-900">{value}</p>
    </div>
  )
}
