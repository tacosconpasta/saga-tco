import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, CreditCard, Loader2, Lock, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Page } from '../../components/ui/Page'
import { Field, Input } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { db } from '../../lib/db'
import { createReservationWithPayment } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { money } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { ReservationDraft } from '../reservations/checkout'
import type { Community, Package, PaymentType } from '../../types'

type Phase = 'form' | 'processing' | 'done'

export function PaymentPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const draft = (location.state as { draft?: ReservationDraft } | null)?.draft

  const [pkg, setPkg] = useState<Package | null>(null)
  const [community, setCommunity] = useState<Community | null>(null)
  const [phase, setPhase] = useState<Phase>('form')
  const [paymentType, setPaymentType] = useState<PaymentType>('completo')
  const [card, setCard] = useState({ number: '', name: '', exp: '', cvc: '' })

  useEffect(() => {
    if (!draft) return
    db.packages.get(draft.packageId).then((p) => {
      if (p) {
        setPkg(p)
        db.communities.get(p.communityId).then((c) => {
          if (c) {
            setCommunity(c)
            setPaymentType(c.paymentPolicy === 'anticipado' ? 'anticipado' : 'completo')
          }
        })
      }
    })
  }, [draft])

  if (!draft) return <Navigate to="/explorar" replace />
  if (!pkg || !community || !user) {
    return (
      <Page>
        <div className="saga-skeleton h-72 rounded-2xl" />
      </Page>
    )
  }

  const total = pkg.price * draft.partySize
  const charge =
    paymentType === 'anticipado'
      ? Math.round(total * (community.depositPercent / 100) * 100) / 100
      : total
  const canDeposit = community.paymentPolicy === 'anticipado'

  const validCard =
    card.number.replace(/\s/g, '').length >= 12 && card.name.length > 1 && card.exp.length >= 4 && card.cvc.length >= 3

  const pay = async () => {
    if (!validCard) {
      toast.error('Completa los datos de la tarjeta.')
      return
    }
    setPhase('processing')
    const last4 = card.number.replace(/\s/g, '').slice(-4)
    try {
      await new Promise((r) => setTimeout(r, 1600))
      const reservation = await createReservationWithPayment({
        touristId: user.id,
        pkg,
        date: draft.date,
        partySize: draft.partySize,
        contactName: draft.contactName,
        contactPhone: draft.contactPhone,
        notes: draft.notes,
        paymentType,
        depositPercent: community.depositPercent,
        method: `Tarjeta •••• ${last4 || '0000'}`,
      })
      setPhase('done')
      await new Promise((r) => setTimeout(r, 900))
      navigate(`/reserva/${reservation.id}/confirmacion`, { replace: true })
    } catch (e) {
      toast.error((e as Error).message)
      setPhase('form')
    }
  }

  if (phase !== 'form') {
    return (
      <Page>
        <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-center">
          {phase === 'processing' ? (
            <>
              <Loader2 className="size-12 animate-spin text-clay-500" />
              <h2 className="mt-6 text-2xl">Procesando pago…</h2>
              <p className="mt-1 text-ink-600">Estamos confirmando tu reserva de forma segura.</p>
            </>
          ) : (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <CheckCircle2 className="size-14 text-jungle-500" />
              <h2 className="mt-6 text-2xl">¡Pago confirmado!</h2>
              <p className="mt-1 text-ink-600">Preparando tu confirmación…</p>
            </motion.div>
          )}
        </div>
      </Page>
    )
  }

  return (
    <Page>
      <h1 className="text-3xl">Pago</h1>
      <p className="mt-1 text-ink-600">Simulación de pago digital — no se realiza ningún cargo real.</p>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {/* Modalidad */}
          <section className="rounded-2xl border border-bone-200 bg-white p-5 shadow-soft">
            <h2 className="mb-3 text-lg">Modalidad de pago</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <ModalityOption
                active={paymentType === 'completo'}
                onClick={() => setPaymentType('completo')}
                title="Pago completo"
                desc="Paga el total ahora."
                amount={money(total)}
              />
              <ModalityOption
                active={paymentType === 'anticipado'}
                onClick={() => canDeposit && setPaymentType('anticipado')}
                disabled={!canDeposit}
                title={`Abono ${community.depositPercent}%`}
                desc={canDeposit ? 'Paga una parte ahora.' : 'No habilitado por la comunidad.'}
                amount={money(Math.round(total * (community.depositPercent / 100) * 100) / 100)}
              />
            </div>
          </section>

          {/* Tarjeta */}
          <section className="rounded-2xl border border-bone-200 bg-white p-5 shadow-soft">
            <h2 className="mb-3 flex items-center gap-2 text-lg">
              <CreditCard className="size-5 text-clay-500" /> Datos de la tarjeta
            </h2>
            <div className="space-y-4">
              <Field label="Número de tarjeta">
                <Input
                  inputMode="numeric"
                  placeholder="4242 4242 4242 4242"
                  value={card.number}
                  onChange={(e) =>
                    setCard((c) => ({
                      ...c,
                      number: e.target.value
                        .replace(/[^\d]/g, '')
                        .slice(0, 16)
                        .replace(/(.{4})/g, '$1 ')
                        .trim(),
                    }))
                  }
                />
              </Field>
              <Field label="Nombre en la tarjeta">
                <Input
                  placeholder="Como aparece en la tarjeta"
                  value={card.name}
                  onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Vencimiento">
                  <Input
                    placeholder="MM/AA"
                    value={card.exp}
                    onChange={(e) =>
                      setCard((c) => ({
                        ...c,
                        exp: e.target.value
                          .replace(/[^\d]/g, '')
                          .slice(0, 4)
                          .replace(/(\d{2})(\d)/, '$1/$2'),
                      }))
                    }
                  />
                </Field>
                <Field label="CVC">
                  <Input
                    inputMode="numeric"
                    placeholder="123"
                    value={card.cvc}
                    onChange={(e) => setCard((c) => ({ ...c, cvc: e.target.value.replace(/[^\d]/g, '').slice(0, 4) }))}
                  />
                </Field>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-ink-400">
                <Lock className="size-3.5" /> Entorno de demostración. Usa cualquier número.
              </p>
            </div>
          </section>
        </div>

        {/* Resumen */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-bone-200 bg-white p-5 shadow-lift">
            <h3 className="text-base text-ink-900">{pkg.title}</h3>
            <p className="text-xs text-ink-500">{community.name}</p>
            <dl className="mt-4 space-y-2 border-t border-bone-100 pt-4 text-sm text-ink-600">
              <div className="flex justify-between">
                <span>Total experiencia</span>
                <span className="text-ink-900">{money(total)}</span>
              </div>
              <div className="flex justify-between">
                <span>{paymentType === 'anticipado' ? `Abono (${community.depositPercent}%)` : 'A pagar ahora'}</span>
                <span className="text-ink-900">{money(charge)}</span>
              </div>
              {paymentType === 'anticipado' && (
                <div className="flex justify-between text-xs text-ink-400">
                  <span>Saldo al llegar</span>
                  <span>{money(total - charge)}</span>
                </div>
              )}
            </dl>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-clay-50 px-3 py-2.5">
              <span className="text-sm font-medium text-clay-700">Cargo ahora</span>
              <span className="font-serif text-xl text-clay-700">{money(charge)}</span>
            </div>
            <Button fullWidth size="lg" className="mt-4" onClick={pay} disabled={!validCard}>
              Pagar {money(charge)}
            </Button>
            <p className="mt-2 flex items-center justify-center gap-1 text-xs text-ink-400">
              <ShieldCheck className="size-3.5" /> Pago simulado seguro
            </p>
          </div>
        </aside>
      </div>
    </Page>
  )
}

function ModalityOption({
  active,
  onClick,
  title,
  desc,
  amount,
  disabled,
}: {
  active: boolean
  onClick: () => void
  title: string
  desc: string
  amount: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'rounded-xl border p-4 text-left transition disabled:opacity-50',
        active ? 'border-clay-400 bg-clay-50 ring-1 ring-clay-200' : 'border-bone-200 bg-white hover:border-clay-200',
      )}
    >
      <p className="text-sm font-semibold text-ink-900">{title}</p>
      <p className="mt-0.5 text-xs text-ink-500">{desc}</p>
      <p className="mt-2 font-serif text-lg text-clay-600">{amount}</p>
    </button>
  )
}
