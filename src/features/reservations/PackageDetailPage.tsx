import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, MapPin, Users } from 'lucide-react'
import { Page } from '../../components/ui/Page'
import { Cover } from '../../components/ui/Cover'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { useActivities, useCommunity, usePackage } from '../../lib/queries'
import { money, longDate } from '../../lib/format'
import { categoryEmoji } from '../../lib/cover'
import { CATEGORY_META } from '../../types'
import { useAuth } from '../../lib/store'

export function PackageDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const pkg = usePackage(id)
  const community = useCommunity(pkg?.communityId)
  const allActivities = useActivities()

  const included = useMemo(
    () => (pkg && allActivities ? allActivities.filter((a) => pkg.activityIds.includes(a.id)) : []),
    [pkg, allActivities],
  )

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
        <EmptyState emoji="🤔" title="Paquete no encontrado" action={<Link to="/explorar"><Button variant="soft">Volver a explorar</Button></Link>} />
      </Page>
    )
  }

  const isTourist = user?.role === 'turista'

  return (
    <Page>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-clay-700"
      >
        <ArrowLeft className="size-4" /> Volver
      </button>

      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <Cover seed={pkg.id} emoji={community?.photo ?? '🌿'} className="h-64 rounded-3xl" />

          <div className="mt-6">
            {community && (
              <Link
                to={`/explorar/comunidad/${community.id}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-clay-600 hover:text-clay-700"
              >
                <MapPin className="size-4" /> {community.name} · {community.region}
              </Link>
            )}
            <h1 className="mt-2 text-3xl leading-tight wrap-break-word sm:text-4xl">{pkg.title}</h1>
            <p className="mt-3 text-[0.97rem] leading-relaxed text-ink-700 wrap-break-word">{pkg.description}</p>
          </div>

          {/* Actividades incluidas */}
          <section className="mt-8 min-w-0">
            <h2 className="mb-3 text-xl">Qué incluye</h2>
            <div className="space-y-3">
              {included.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-4 rounded-2xl border border-bone-200 bg-white p-3.5 shadow-soft"
                >
                  <Cover seed={a.id} emoji={categoryEmoji(a.category)} className="size-16 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <h3 className="min-w-0 truncate text-base text-ink-900">{a.title}</h3>
                      <Badge tone="clay" className="shrink-0">{CATEGORY_META[a.category].label}</Badge>
                    </div>
                    <p className="line-clamp-1 text-sm text-ink-600">{a.description}</p>
                    <p className="mt-0.5 text-xs text-ink-400">{a.duration}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Fechas */}
          <section className="mt-8">
            <h2 className="mb-3 text-xl">Fechas disponibles</h2>
            <div className="flex flex-wrap gap-2">
              {pkg.dates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-bone-200 bg-white px-3 py-2 text-sm text-ink-700"
                >
                  <CalendarDays className="size-4 text-clay-500" /> {longDate(d)}
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Panel de reserva */}
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-bone-200 bg-white p-6 shadow-lift">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-3xl text-ink-900">{money(pkg.price)}</span>
              <span className="text-sm text-ink-400">/ persona</span>
            </div>

            <ul className="mt-4 space-y-2 text-sm text-ink-700">
              <li className="flex items-center gap-2">
                <Check className="size-4 text-jungle-500" /> {included.length} actividades incluidas
              </li>
              <li className="flex items-center gap-2">
                <Users className="size-4 text-jungle-500" /> Cupo del paquete: {pkg.quota} personas
              </li>
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 text-jungle-500" /> {pkg.dates.length} fechas disponibles
              </li>
            </ul>

            {community && (
              <div className="mt-4 rounded-xl bg-bone-100/70 p-3 text-xs text-ink-600">
                {community.paymentPolicy === 'completo'
                  ? 'Pago completo al reservar.'
                  : `Permite abono anticipado del ${community.depositPercent}%.`}
              </div>
            )}

            {isTourist ? (
              <Button
                fullWidth
                size="lg"
                className="mt-5"
                onClick={() => navigate(`/reservar/${pkg.id}`)}
              >
                Reservar
              </Button>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-bone-300 p-3 text-center text-xs text-ink-500">
                {user ? 'Inicia sesión como turista para reservar.' : (
                  <Link to="/login" className="font-medium text-clay-600">
                    Inicia sesión para reservar
                  </Link>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </Page>
  )
}
