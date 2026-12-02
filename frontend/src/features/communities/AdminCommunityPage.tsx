import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Pencil, Languages, Users, Wallet, ShieldCheck, Inbox } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Page, PageHeader } from '../../components/ui/Page'
import { Card, CardBody } from '../../components/ui/Card'
import { Field, Input, Textarea, Select } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import { ActivityCard } from '../../components/cards/ActivityCard'
import { useAdminCommunity, useCommunityActivities, useUsersMap } from '../../lib/queries'
import { createCommunity, updateCommunity } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { CATEGORY_META, type ActivityCategory, type Community, type PaymentPolicy } from '../../types'
import { cn } from '../../lib/cn'

const EMOJIS = ['🌺', '🐚', '⛰️', '🌿', '🪶', '🛶', '🔥', '🌊', '🦜', '🌅', '🏝️', '🌾']

interface FormState {
  name: string
  region: string
  description: string
  photo: string
  language: string
  maxQuota: string
  paymentPolicy: PaymentPolicy
  depositPercent: string
  cancellationPolicy: string
}

const blank: FormState = {
  name: '',
  region: '',
  description: '',
  photo: '🌺',
  language: '',
  maxQuota: '12',
  paymentPolicy: 'anticipado',
  depositPercent: '40',
  cancellationPolicy: 'Reembolso del abono si se cancela con más de 7 días de anticipación.',
}

const fromCommunity = (c: Community): FormState => ({
  name: c.name,
  region: c.region,
  description: c.description,
  photo: c.photo,
  language: c.language,
  maxQuota: String(c.maxQuota),
  paymentPolicy: c.paymentPolicy,
  depositPercent: String(c.depositPercent),
  cancellationPolicy: c.cancellationPolicy,
})

type Tab = 'info' | 'actividades'

export function AdminCommunityPage() {
  const { user } = useAuth()
  const community = useAdminCommunity(user?.id)
  const [tab, setTab] = useState<Tab>('info')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<FormState>(blank)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (community === null) {
      setForm(blank)
      setEditing(true)
    } else if (community) {
      setForm(fromCommunity(community))
    }
  }, [community])

  if (community === undefined) {
    return (
      <Page>
        <PageHeader eyebrow="Gestión" title="Mi comunidad" />
        <GridSkeleton count={1} />
      </Page>
    )
  }

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const startEdit = () => {
    if (community) setForm(fromCommunity(community))
    setEditing(true)
  }
  const cancelEdit = () => {
    if (community) setForm(fromCommunity(community))
    setEditing(false)
  }

  const save = async () => {
    if (!user) return
    if (!form.name.trim() || !form.region.trim()) {
      toast.error('Nombre y región son obligatorios.')
      return
    }
    setBusy(true)
    try {
      const payload = {
        name: form.name.trim(),
        region: form.region.trim(),
        description: form.description.trim(),
        photo: form.photo,
        language: form.language.trim(),
        maxQuota: Math.max(1, Number(form.maxQuota) || 1),
        paymentPolicy: form.paymentPolicy,
        depositPercent: Math.min(100, Math.max(1, Number(form.depositPercent) || 1)),
        cancellationPolicy: form.cancellationPolicy.trim(),
      }
      if (community) {
        await updateCommunity(community.id, payload)
        toast.success('Comunidad actualizada')
      } else {
        await createCommunity(payload)
        toast.success('Comunidad creada')
      }
      setEditing(false)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const editForm = (
    <Card>
      <Cover seed={community?.id ?? 'new'} emoji={form.photo} className="h-32 rounded-t-[calc(var(--radius-card)-1px)]" />
      <CardBody className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" required>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Región" required>
            <Input value={form.region} onChange={(e) => set('region', e.target.value)} />
          </Field>
        </div>
        <Field label="Descripción">
          <Textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Idioma originario">
            <Input value={form.language} onChange={(e) => set('language', e.target.value)} placeholder="p.ej. Emberá" />
          </Field>
          <Field label="Cupo máx. por paquete">
            <Input type="number" min={1} value={form.maxQuota} onChange={(e) => set('maxQuota', e.target.value)} />
          </Field>
        </div>

        <div>
          <label className="saga-label">Emoji representativo</label>
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                onClick={() => set('photo', e)}
                className={cn(
                  'grid size-10 place-items-center rounded-lg border text-lg transition',
                  form.photo === e ? 'border-clay-400 bg-clay-50' : 'border-bone-200 bg-white hover:border-clay-200',
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Política de pago">
            <Select value={form.paymentPolicy} onChange={(e) => set('paymentPolicy', e.target.value as PaymentPolicy)}>
              <option value="completo">Pago completo</option>
              <option value="anticipado">Abono anticipado</option>
            </Select>
          </Field>
          <Field label="% de abono anticipado" hint="Solo aplica si permites abono">
            <Input
              type="number"
              min={1}
              max={100}
              value={form.depositPercent}
              disabled={form.paymentPolicy !== 'anticipado'}
              onChange={(e) => set('depositPercent', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Política de cancelación">
          <Textarea rows={2} value={form.cancellationPolicy} onChange={(e) => set('cancellationPolicy', e.target.value)} />
        </Field>

        <div className="flex gap-2 pt-1">
          <Button onClick={save} loading={busy}>
            {community ? 'Guardar cambios' : 'Crear comunidad'}
          </Button>
          {community && (
            <Button variant="ghost" onClick={cancelEdit} disabled={busy}>
              Cancelar
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  )

  // Sin comunidad → flujo de creación directo (sin pestañas).
  if (!community) {
    return (
      <Page>
        <PageHeader eyebrow="Gestión" title="Crear comunidad" description="Crea tu comunidad para empezar." />
        {editForm}
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Gestión"
        title="Mi comunidad"
        action={
          tab === 'info' && !editing ? (
            <Button onClick={startEdit}>
              <Pencil className="size-4" /> Editar
            </Button>
          ) : tab === 'info' && editing ? (
            <Badge tone="sun">Editando</Badge>
          ) : undefined
        }
      />

      {/* Pestañas internas */}
      <div className="mb-5 inline-flex rounded-xl border border-bone-200 bg-white p-1">
        {(['info', 'actividades'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
              tab === t ? 'text-clay-700' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {tab === t && (
              <motion.span
                layoutId="community-tab"
                className="absolute inset-0 rounded-lg bg-clay-50 ring-1 ring-inset ring-clay-200"
              />
            )}
            <span className="relative">{t === 'info' ? 'Información' : 'Actividades'}</span>
          </button>
        ))}
      </div>

      {tab === 'info' ? (
        editing ? (
          editForm
        ) : (
          <CommunityInfo community={community} />
        )
      ) : (
        <CommunityActivities communityId={community.id} />
      )}
    </Page>
  )
}

function CommunityInfo({ community }: { community: Community }) {
  return (
    <Card>
      <Cover seed={community.id} emoji={community.photo} className="h-40 rounded-t-[calc(var(--radius-card)-1px)]">
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink-900/55 to-transparent p-5">
          <h2 className="text-2xl text-bone-50">{community.name}</h2>
          <p className="text-sm text-bone-100">{community.region}</p>
        </div>
      </Cover>
      <CardBody className="space-y-5">
        {community.description ? (
          <p className="text-[0.95rem] leading-relaxed text-ink-700">{community.description}</p>
        ) : (
          <p className="text-sm italic text-ink-400">Sin descripción todavía.</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <InfoRow icon={Languages} label="Idioma originario" value={community.language || '—'} />
          <InfoRow icon={Users} label="Cupo máx. por paquete" value={`${community.maxQuota} personas`} />
          <InfoRow
            icon={Wallet}
            label="Política de pago"
            value={
              community.paymentPolicy === 'completo'
                ? 'Pago completo'
                : `Abono anticipado · ${community.depositPercent}%`
            }
          />
          <InfoRow icon={ShieldCheck} label="Cancelación" value={community.cancellationPolicy || '—'} />
        </div>
      </CardBody>
    </Card>
  )
}

const STATUS_FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'aprobada', label: 'Aprobadas' },
  { id: 'esperando_aprobacion', label: 'En revisión' },
  { id: 'rechazada', label: 'Rechazadas' },
] as const

function CommunityActivities({ communityId }: { communityId: string }) {
  const activities = useCommunityActivities(communityId)
  const usersMap = useUsersMap()
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]['id']>('todas')
  const [category, setCategory] = useState<'' | ActivityCategory>('')

  const pendingCount = useMemo(
    () => (activities ?? []).filter((a) => a.status === 'esperando_aprobacion').length,
    [activities],
  )

  const filtered = useMemo(
    () =>
      (activities ?? [])
        .filter((a) => (status === 'todas' ? true : a.status === status))
        .filter((a) => (category ? a.category === category : true))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [activities, status, category],
  )

  if (activities === undefined) return <GridSkeleton count={3} />

  if (activities.length === 0) {
    return (
      <EmptyState
        emoji="🎭"
        title="Aún no hay actividades"
        description="Cuando tus proveedores publiquen experiencias, las verás aquí. Las nuevas llegan a «Solicitudes» para tu aprobación."
      />
    )
  }

  return (
    <div className="space-y-4">
      {pendingCount > 0 && (
        <Link
          to="/admin/solicitudes"
          className="flex items-center gap-3 rounded-2xl border border-sun-400/40 bg-sun-300/15 px-4 py-3 transition hover:bg-sun-300/25"
        >
          <Inbox className="size-5 text-sun-600" />
          <p className="flex-1 text-sm text-ink-700">
            <span className="font-semibold">{pendingCount}</span>{' '}
            {pendingCount === 1 ? 'actividad espera' : 'actividades esperan'} tu aprobación.
          </p>
          <span className="text-xs font-medium text-clay-600">Revisar →</span>
        </Link>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatus(f.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                status === f.id
                  ? 'border-clay-400 bg-clay-50 text-clay-700'
                  : 'border-bone-200 bg-white text-ink-600 hover:border-clay-200',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value as ActivityCategory)}
          className="ml-auto w-auto"
        >
          <option value="">Todas las categorías</option>
          {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState emoji="🔍" title="Sin coincidencias" description="Ajusta los filtros para ver más actividades." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((a) => (
            <ActivityCard
              key={a.id}
              activity={a}
              showStatus
              actions={
                <p className="text-xs text-ink-400">
                  Por {usersMap?.get(a.providerId)?.businessName ?? usersMap?.get(a.providerId)?.name ?? 'proveedor'}
                </p>
              }
            />
          ))}
        </div>
      )}
    </div>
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
    <div className="flex gap-3 rounded-xl bg-bone-100/50 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-clay-500" />
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
        <p className="text-sm text-ink-800">{value}</p>
      </div>
    </div>
  )
}
