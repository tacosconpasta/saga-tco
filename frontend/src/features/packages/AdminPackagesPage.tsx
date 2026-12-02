import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, CalendarDays, Users, Layers } from 'lucide-react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PackageFormModal } from './PackageFormModal'
import { useAdminCommunity, useCommunityActivities, useCommunityPackages } from '../../lib/queries'
import { deletePackage } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import { money } from '../../lib/format'
import type { Package } from '../../types'

export function AdminPackagesPage() {
  const { user } = useAuth()
  const community = useAdminCommunity(user?.id)
  const packages = useCommunityPackages(community?.id)
  const activities = useCommunityActivities(community?.id)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Package | null>(null)
  const [deleting, setDeleting] = useState<Package | null>(null)

  const approved = useMemo(
    () => (activities ?? []).filter((a) => a.status === 'aprobada'),
    [activities],
  )

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (p: Package) => {
    setEditing(p)
    setFormOpen(true)
  }
  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await deletePackage(deleting.id)
      toast.success('Paquete eliminado')
    } catch (e) {
      toast.error((e as Error).message)
    }
    setDeleting(null)
  }

  if (community === undefined || packages === undefined) {
    return (
      <Page>
        <PageHeader eyebrow="Oferta" title="Paquetes" />
        <GridSkeleton count={2} />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Oferta"
        title="Paquetes turísticos"
        description="Combina actividades aprobadas con fechas, precio y cupo."
        action={
          community && (
            <Button onClick={openNew}>
              <Plus className="size-4" /> Nuevo
            </Button>
          )
        }
      />

      {!community ? (
        <EmptyState emoji="🏛️" title="Crea tu comunidad primero" description="Necesitas una comunidad para publicar paquetes." />
      ) : packages.length === 0 ? (
        <EmptyState
          emoji="📦"
          title="Aún no hay paquetes"
          description="Crea tu primer paquete combinando actividades aprobadas."
          action={
            <Button onClick={openNew}>
              <Plus className="size-4" /> Crear paquete
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {packages.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft">
              <Cover seed={p.id} emoji={community.photo} className="h-28" />
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base text-ink-900">{p.title}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-600">{p.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                  <span className="flex items-center gap-1"><Layers className="size-3.5" /> {p.activityIds.length} act.</span>
                  <span className="flex items-center gap-1"><CalendarDays className="size-3.5" /> {p.dates.length} fechas</span>
                  <span className="flex items-center gap-1"><Users className="size-3.5" /> cupo {p.quota}</span>
                  <span className="ml-auto text-sm font-semibold text-ink-900">{money(p.price)}</span>
                </div>
                <div className="mt-3 flex gap-2 border-t border-bone-100 pt-3">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>
                    <Pencil className="size-3.5" /> Editar
                  </Button>
                  <Button variant="ghost" size="sm" className="text-clay-600" onClick={() => setDeleting(p)}>
                    <Trash2 className="size-3.5" /> Eliminar
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {community && (
        <PackageFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          community={community}
          approvedActivities={approved}
          pkg={editing}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Eliminar paquete"
        description={`¿Eliminar "${deleting?.title}"?`}
        confirmLabel="Eliminar"
        danger
      />
    </Page>
  )
}
