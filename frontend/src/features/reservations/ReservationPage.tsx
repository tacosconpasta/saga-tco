import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, CalendarDays, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Page } from '../../components/ui/Page'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { useCommunity, usePackage } from '../../lib/queries'
import { availableQuota } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { money, longDate } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { ReservationDraft } from './checkout'

const schema = z.object({
  contactName: z.string().min(2, 'Nombre requerido'),
  contactPhone: z.string().min(6, 'Teléfono requerido'),
  notes: z.string().optional(),
})
type Form = z.infer<typeof schema>

export function ReservationPage() {
  const { packageId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const pkg = usePackage(packageId)
  const community = useCommunity(pkg?.communityId)

  const [date, setDate] = useState('')
  const [partySize, setPartySize] = useState(1)
  const [available, setAvailable] = useState<number | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { contactName: user?.name ?? '' },
  })

  useEffect(() => {
    if (pkg && pkg.dates.length && !date) setDate(pkg.dates[0])
  }, [pkg, date])

  useEffect(() => {
    let active = true
    if (pkg && date) {
      // Si la consulta falla, el cupo queda sin mostrar y el servidor lo valida al pagar
      availableQuota(pkg.id, date)
        .then((q) => active && setAvailable(q))
        .catch(() => active && setAvailable(null))
    }
    return () => {
      active = false
    }
  }, [pkg, date])

  if (pkg === undefined) {
    return (
      <Page>
        <div className="saga-skeleton h-72 rounded-2xl" />
      </Page>
    )
  }
  if (!pkg) {
    return (
      <Page>
        <EmptyState emoji="🤔" title="Paquete no encontrado" action={<Link to="/explorar"><Button variant="soft">Volver</Button></Link>} />
      </Page>
    )
  }

  const total = pkg.price * partySize
  const overQuota = available !== null && partySize > available

  const onSubmit = (data: Form) => {
    if (!date) {
      toast.error('Selecciona una fecha.')
      return
    }
    if (overQuota) {
      toast.error('No hay cupo suficiente en esa fecha.')
      return
    }
    const draft: ReservationDraft = {
      packageId: pkg.id,
      date,
      partySize,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      notes: data.notes,
    }
    navigate('/pago', { state: { draft } })
  }

  return (
    <Page>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-clay-700"
      >
        <ArrowLeft className="size-4" /> Volver
      </button>

      <h1 className="text-3xl">Reservar experiencia</h1>
      <p className="mt-1 text-ink-600">Completa los datos para continuar al pago.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {/* Fecha */}
          <section>
            <h2 className="saga-label">Fecha *</h2>
            <div className="flex flex-wrap gap-2">
              {pkg.dates.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDate(d)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm transition',
                    date === d
                      ? 'border-clay-400 bg-clay-50 text-clay-700'
                      : 'border-bone-200 bg-white text-ink-700 hover:border-clay-200',
                  )}
                >
                  <CalendarDays className="size-4" /> {longDate(d)}
                </button>
              ))}
            </div>
            {available !== null && (
              <p className={cn('mt-2 text-xs', overQuota ? 'text-clay-600' : 'text-ink-500')}>
                {available > 0
                  ? `${available} cupos disponibles en esta fecha.`
                  : 'Sin cupos disponibles en esta fecha.'}
              </p>
            )}
          </section>

          {/* Personas */}
          <section>
            <h2 className="saga-label">Número de personas *</h2>
            <div className="inline-flex items-center gap-3 rounded-xl border border-bone-200 bg-white p-1.5">
              <button
                type="button"
                onClick={() => setPartySize((n) => Math.max(1, n - 1))}
                className="grid size-9 place-items-center rounded-lg text-ink-600 transition hover:bg-bone-100"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-lg font-semibold">{partySize}</span>
              <button
                type="button"
                onClick={() => setPartySize((n) => Math.min(pkg.quota, n + 1))}
                className="grid size-9 place-items-center rounded-lg text-ink-600 transition hover:bg-bone-100"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </section>

          {/* Contacto */}
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre de contacto" error={errors.contactName?.message} required>
              <Input {...register('contactName')} />
            </Field>
            <Field label="Teléfono" error={errors.contactPhone?.message} required>
              <Input placeholder="+507 6000 0000" {...register('contactPhone')} />
            </Field>
            <Field label="Notas (opcional)" className="sm:col-span-2">
              <Textarea rows={2} placeholder="Restricciones alimentarias, requerimientos…" {...register('notes')} />
            </Field>
          </section>
        </div>

        {/* Resumen */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-bone-200 bg-white p-5 shadow-lift">
            <Cover seed={pkg.id} emoji={community?.photo ?? '🌿'} className="h-28 rounded-xl" />
            <h3 className="mt-3 text-base text-ink-900">{pkg.title}</h3>
            {community && <p className="text-xs text-ink-500">{community.name}</p>}

            <dl className="mt-4 space-y-2 border-t border-bone-100 pt-4 text-sm">
              <Row label="Precio por persona" value={money(pkg.price)} />
              <Row label="Personas" value={`× ${partySize}`} />
              <div className="flex items-center justify-between border-t border-bone-100 pt-3 text-base font-semibold">
                <span>Total</span>
                <span>{money(total)}</span>
              </div>
            </dl>

            <Button type="submit" fullWidth size="lg" className="mt-5" disabled={overQuota}>
              Continuar al pago <ArrowRight className="size-4" />
            </Button>
          </div>
        </aside>
      </form>
    </Page>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ink-600">
      <span>{label}</span>
      <span className="text-ink-900">{value}</span>
    </div>
  )
}
