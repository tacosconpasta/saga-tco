import { useMemo, useState } from 'react'
import { CalendarDays, Phone, User, MessageSquare, Ban, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { Select, Field, Input, Textarea } from '../../components/ui/Field'
import { StatusBadge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import {
  useAdminCommunity,
  useCommunityReservations,
  usePackages,
  useReservationPayment,
  useRefund,
  useUsersMap,
} from '../../lib/queries'
import { cancelReservation } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { money, longDate } from '../../lib/format'
import { MessageThread } from '../messaging/MessageThread'
import type { Reservation, ReservationStatus } from '../../types'

export function AdminReservationsPage() {
  const { user } = useAuth()
  const community = useAdminCommunity(user?.id)
  const reservations = useCommunityReservations(community?.id)
  const packages = usePackages()
  const usersMap = useUsersMap()

  const [status, setStatus] = useState<'' | ReservationStatus>('')
  const [pkgFilter, setPkgFilter] = useState('')
  const [active, setActive] = useState<Reservation | null>(null)

  const pkgById = useMemo(() => new Map((packages ?? []).map((p) => [p.id, p])), [packages])
  const communityPackages = useMemo(
    () => (packages ?? []).filter((p) => p.communityId === community?.id),
    [packages, community],
  )

  const filtered = useMemo(() => {
    return [...(reservations ?? [])]
      .filter((r) => (status ? r.status === status : true))
      .filter((r) => (pkgFilter ? r.packageId === pkgFilter : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [reservations, status, pkgFilter])

  if (community === undefined || reservations === undefined) {
    return (
      <Page>
        <PageHeader eyebrow="Operación" title="Reservas" />
        <GridSkeleton count={2} />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Operación"
        title="Reservas"
        description="Gestiona las reservas de tu comunidad, conversa y cancela cuando sea necesario."
      />

      <div className="mb-5 grid grid-cols-2 gap-2">
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as ReservationStatus)}
          className="h-9 py-1.5 text-sm"
        >
          <option value="">Estado: todos</option>
          <option value="confirmada">Confirmadas</option>
          <option value="cancelada">Canceladas</option>
          <option value="completada">Completadas</option>
        </Select>
        <Select
          value={pkgFilter}
          onChange={(e) => setPkgFilter(e.target.value)}
          className="h-9 py-1.5 text-sm"
        >
          <option value="">Paquete: todos</option>
          {communityPackages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState emoji="🗓️" title="Sin reservas" description="Cuando un turista reserve, aparecerá aquí." />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const tourist = usersMap?.get(r.touristId)
            const pkg = pkgById.get(r.packageId)
            return (
              <button
                key={r.id}
                onClick={() => setActive(r)}
                className="flex w-full items-center gap-4 rounded-2xl border border-bone-200 bg-white p-4 text-left shadow-soft transition hover:shadow-lift"
              >
                <div className="grid size-11 shrink-0 place-items-center rounded-full bg-jungle-500 text-sm font-semibold text-bone-50">
                  {tourist?.name?.charAt(0).toUpperCase() ?? '?'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-ink-900">{pkg?.title ?? 'Paquete'}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="truncate text-xs text-ink-500">
                    {tourist?.name} · {longDate(r.date)} · {r.partySize} pers. · {money(r.totalAmount)}
                  </p>
                </div>
                <MessageSquare className="size-4 shrink-0 text-ink-400" />
              </button>
            )
          })}
        </div>
      )}

      <ReservationDetailModal
        reservation={active}
        onClose={() => setActive(null)}
        adminId={user?.id ?? ''}
        touristName={active ? usersMap?.get(active.touristId)?.name : undefined}
        pkgTitle={active ? pkgById.get(active.packageId)?.title : undefined}
      />
    </Page>
  )
}

function ReservationDetailModal({
  reservation,
  onClose,
  adminId,
  touristName,
  pkgTitle,
}: {
  reservation: Reservation | null
  onClose: () => void
  adminId: string
  touristName?: string
  pkgTitle?: string
}) {
  const payment = useReservationPayment(reservation?.id)
  // Solo una reserva cancelada tiene reembolso que consultar
  const refund = useRefund(reservation?.status === 'cancelada' ? reservation.id : undefined)
  const [view, setView] = useState<'detalle' | 'mensajes'>('detalle')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const close = () => {
    setView('detalle')
    setCancelOpen(false)
    setTitle('')
    setReason('')
    onClose()
  }

  const doCancel = async () => {
    if (!reservation) return
    if (!title.trim() || !reason.trim()) {
      toast.error('Título y motivo son obligatorios.')
      return
    }
    setBusy(true)
    try {
      await cancelReservation(reservation.id, title.trim(), reason.trim())
      toast.success('Reserva cancelada y reembolso emitido')
      close()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={!!reservation} onClose={close} title={pkgTitle ?? 'Reserva'} description={touristName} size="lg">
      {reservation && (
        <div>
          <div className="mb-4 inline-flex rounded-xl border border-bone-200 bg-bone-50 p-1">
            {(['detalle', 'mensajes'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                  view === v ? 'bg-white text-clay-700 shadow-soft' : 'text-ink-500'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {view === 'detalle' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <StatusBadge status={reservation.status} />
                <span className="text-xs text-ink-400">#{reservation.id.slice(0, 8)}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info icon={User} label="Contacto" value={reservation.contactName} />
                <Info icon={Phone} label="Teléfono" value={reservation.contactPhone} />
                <Info icon={CalendarDays} label="Fecha" value={longDate(reservation.date)} />
                <Info icon={User} label="Personas" value={`${reservation.partySize}`} />
                <Info icon={Wallet} label="Total" value={money(reservation.totalAmount)} />
                {payment && (
                  <Info icon={Wallet} label="Pagado" value={`${money(payment.amount)} · ${payment.method}`} />
                )}
              </div>

              {reservation.notes && (
                <div className="rounded-xl bg-bone-100/70 p-3 text-sm text-ink-600">
                  <span className="font-medium text-ink-700">Notas: </span>
                  {reservation.notes}
                </div>
              )}

              {reservation.status === 'cancelada' ? (
                <div className="rounded-xl border border-clay-200 bg-clay-50 p-4 text-sm">
                  <p className="font-semibold text-clay-800">{reservation.cancellationTitle}</p>
                  <p className="mt-1 text-clay-700">{reservation.cancellationReason}</p>
                  {refund && (
                    <p className="mt-2 text-xs font-medium text-clay-600">
                      Reembolso emitido: {money(refund.amount)}
                    </p>
                  )}
                </div>
              ) : (
                !cancelOpen && (
                  <div className="border-t border-bone-100 pt-3">
                    <Button variant="ghost" className="text-clay-600" onClick={() => setCancelOpen(true)}>
                      <Ban className="size-4" /> Cancelar reserva
                    </Button>
                  </div>
                )
              )}

              {cancelOpen && reservation.status !== 'cancelada' && (
                <div className="space-y-3 rounded-2xl border border-clay-200 bg-clay-50/60 p-4">
                  <p className="text-sm font-semibold text-clay-800">Cancelar reserva</p>
                  <p className="text-xs text-ink-600">
                    Se emitirá un reembolso del pago registrado, se liberará el cupo y se notificará al turista.
                  </p>
                  <Field label="Título" required>
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="p.ej. Clima adverso" />
                  </Field>
                  <Field label="Motivo" required>
                    <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explica el motivo de la cancelación" />
                  </Field>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setCancelOpen(false)}>
                      Volver
                    </Button>
                    <Button variant="danger" onClick={doCancel} loading={busy}>
                      Confirmar cancelación
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-96">
              <MessageThread reservationId={reservation.id} currentUserId={adminId} />
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl bg-bone-100/60 px-3 py-2">
      <p className="flex items-center gap-1 text-xs text-ink-400">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="mt-0.5 font-medium text-ink-900">{value}</p>
    </div>
  )
}
