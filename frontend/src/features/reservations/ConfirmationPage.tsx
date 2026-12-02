import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, CheckCircle2, MapPin, MessageSquare, Users } from 'lucide-react'
import { Page } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  useCommunity,
  usePackage,
  useReservation,
  useReservationPayment,
} from '../../lib/queries'
import { money, longDate } from '../../lib/format'

export function ConfirmationPage() {
  const { id } = useParams()
  const reservation = useReservation(id)
  const pkg = usePackage(reservation?.packageId)
  const community = useCommunity(reservation?.communityId)
  const payment = useReservationPayment(id)

  if (reservation === undefined) {
    return (
      <Page>
        <div className="saga-skeleton mx-auto h-80 max-w-lg rounded-2xl" />
      </Page>
    )
  }
  if (!reservation) {
    return (
      <Page>
        <EmptyState emoji="🤔" title="Reserva no encontrada" />
      </Page>
    )
  }

  return (
    <Page>
      <div className="mx-auto max-w-lg">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-jungle-100"
        >
          <CheckCircle2 className="size-9 text-jungle-500" />
        </motion.div>
        <h1 className="text-center text-3xl">¡Reserva confirmada!</h1>
        <p className="mt-1.5 text-center text-ink-600">
          Te enviamos una notificación con los detalles. La comunidad ya fue avisada.
        </p>

        <div className="mt-7 overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-lift">
          <Cover seed={pkg?.id ?? reservation.id} emoji={community?.photo ?? '🌿'} className="h-32" />
          <div className="p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-clay-500">
              Confirmación #{reservation.id.slice(0, 8)}
            </p>
            <h2 className="mt-1 text-xl">{pkg?.title ?? 'Paquete'}</h2>

            <dl className="mt-4 space-y-3 text-sm">
              <Row icon={MapPin} label="Comunidad" value={`${community?.name ?? ''} · ${community?.region ?? ''}`} />
              <Row icon={CalendarDays} label="Fecha" value={longDate(reservation.date)} />
              <Row icon={Users} label="Personas" value={`${reservation.partySize}`} />
            </dl>

            <div className="mt-5 space-y-2 rounded-xl bg-bone-100/70 p-4 text-sm">
              <div className="flex justify-between text-ink-600">
                <span>Total experiencia</span>
                <span className="text-ink-900">{money(reservation.totalAmount)}</span>
              </div>
              {payment && (
                <>
                  <div className="flex justify-between text-ink-600">
                    <span>Pagado ({payment.type === 'anticipado' ? 'abono' : 'completo'})</span>
                    <span className="font-semibold text-jungle-600">{money(payment.amount)}</span>
                  </div>
                  {payment.amount < reservation.totalAmount && (
                    <div className="flex justify-between text-xs text-ink-400">
                      <span>Saldo al llegar</span>
                      <span>{money(reservation.totalAmount - payment.amount)}</span>
                    </div>
                  )}
                  <p className="pt-1 text-xs text-ink-400">Método: {payment.method}</p>
                  <p className="break-all text-xs text-ink-400">Referencia: {payment.transactionId}</p>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link to="/mis-reservas" className="flex-1">
                <Button fullWidth>
                  <MessageSquare className="size-4" /> Ver mis reservas
                </Button>
              </Link>
              <Link to="/explorar" className="flex-1">
                <Button fullWidth variant="secondary">
                  Seguir explorando
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Page>
  )
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MapPin
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="size-4 text-clay-500" />
      <span className="text-ink-500">{label}</span>
      <span className="ml-auto text-ink-900">{value}</span>
    </div>
  )
}
