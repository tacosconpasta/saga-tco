import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Languages, MapPin, ShieldCheck, Users, Wallet } from 'lucide-react'
import { Page } from '../../components/ui/Page'
import { Cover } from '../../components/ui/Cover'
import { Button } from '../../components/ui/Button'
import { PackageCard } from '../../components/cards/PackageCard'
import { ActivityCard } from '../../components/cards/ActivityCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { useCommunity, useCommunityActivities, useCommunityPackages } from '../../lib/queries'

export function CommunityDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const community = useCommunity(id)
  const packages = useCommunityPackages(id)
  const activities = useCommunityActivities(id)

  if (community === undefined) {
    return (
      <Page>
        <div className="saga-skeleton h-64 rounded-2xl" />
      </Page>
    )
  }
  if (!community) {
    return (
      <Page>
        <EmptyState emoji="🤔" title="Comunidad no encontrada" action={<Link to="/explorar/comunidades"><Button variant="soft">Volver</Button></Link>} />
      </Page>
    )
  }

  const approvedActivities = (activities ?? []).filter((a) => a.status === 'aprobada')

  return (
    <Page>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-clay-700"
      >
        <ArrowLeft className="size-4" /> Volver
      </button>

      <Cover seed={community.id} emoji={community.photo} className="h-44 rounded-2xl sm:h-56 sm:rounded-3xl">
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink-900/60 to-transparent p-4 sm:p-6">
          <h1 className="text-2xl text-bone-50 wrap-break-word sm:text-3xl">{community.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-bone-100">
            <span className="flex items-center gap-1">
              <MapPin className="size-4" /> {community.region}
            </span>
            {community.language && (
              <span className="flex items-center gap-1">
                <Languages className="size-4" /> {community.language}
              </span>
            )}
          </p>
        </div>
      </Cover>

      <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <p className="text-[0.95rem] leading-relaxed text-ink-700">{community.description}</p>
        </div>
        <aside className="space-y-3 rounded-2xl border border-bone-200 bg-white p-4 shadow-soft sm:p-5">
          <InfoRow icon={Users} label="Cupo máx. por paquete" value={`${community.maxQuota} personas`} />
          <InfoRow
            icon={Wallet}
            label="Política de pago"
            value={
              community.paymentPolicy === 'completo'
                ? 'Pago completo'
                : `Abono del ${community.depositPercent}%`
            }
          />
          <InfoRow icon={ShieldCheck} label="Cancelación" value={community.cancellationPolicy} />
        </aside>
      </div>

      <section className="mt-8 sm:mt-10">
        <h2 className="mb-4 text-xl sm:text-2xl">Paquetes</h2>
        {(packages ?? []).length === 0 ? (
          <EmptyState emoji="📦" title="Aún sin paquetes" description="Esta comunidad todavía no publica paquetes." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages!.map((p) => (
              <PackageCard key={p.id} pkg={p} community={community} />
            ))}
          </div>
        )}
      </section>

      {approvedActivities.length > 0 && (
        <section className="mt-8 sm:mt-10">
          <h2 className="mb-4 text-xl sm:text-2xl">Actividades</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {approvedActivities.map((a) => (
              <ActivityCard key={a.id} activity={a} />
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users
  label: string
  value: string
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-clay-500" />
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
        <p className="text-sm text-ink-800">{value}</p>
      </div>
    </div>
  )
}
