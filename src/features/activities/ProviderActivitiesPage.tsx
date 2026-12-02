import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Button } from '../../components/ui/Button'
import { ActivityCard } from '../../components/cards/ActivityCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { GridSkeleton } from '../../components/ui/Skeleton'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ActivityFormModal } from './ActivityFormModal'
import { useProviderActivities, useProviderMembership } from '../../lib/queries'
import { deleteActivity } from '../../lib/repo'
import { useAuth } from '../../lib/store'
import type { Activity } from '../../types'

export function ProviderActivitiesPage() {
  const { user } = useAuth()
  const membership = useProviderMembership(user?.id)
  const activities = useProviderActivities(user?.id)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)

  const affiliated = membership?.status === 'aprobada'

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (a: Activity) => {
    setEditing(a)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    await deleteActivity(deleting.id)
    toast.success('Actividad eliminada')
    setDeleting(null)
  }

  if (membership === undefined || activities === undefined) {
    return (
      <Page>
        <PageHeader eyebrow="Catálogo" title="Mis actividades" />
        <GridSkeleton count={3} />
      </Page>
    )
  }

  if (!affiliated) {
    return (
      <Page>
        <PageHeader eyebrow="Catálogo" title="Mis actividades" />
        <EmptyState
          emoji="🔒"
          title={membership ? 'Afiliación pendiente' : 'Sin comunidad'}
          description={
            membership
              ? 'Tu afiliación está pendiente de aprobación. Podrás publicar actividades cuando el administrador la apruebe.'
              : 'Primero debes afiliarte a una comunidad para publicar actividades.'
          }
          action={
            <Link to="/proveedor/comunidades">
              <Button>
                <Lock className="size-4" /> {membership ? 'Ver estado' : 'Buscar comunidad'}
              </Button>
            </Link>
          }
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Catálogo"
        title="Mis actividades"
        description="Crea y gestiona tus experiencias. Cada cambio requiere aprobación."
        action={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Nueva
          </Button>
        }
      />

      {activities.length === 0 ? (
        <EmptyState
          emoji="✨"
          title="Aún no tienes actividades"
          description="Publica tu primera experiencia para la comunidad."
          action={
            <Button onClick={openNew}>
              <Plus className="size-4" /> Crear actividad
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {activities.map((a) => (
            <ActivityCard
              key={a.id}
              activity={a}
              showStatus
              actions={
                <>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(a)}>
                    <Pencil className="size-3.5" /> Editar
                  </Button>
                  <Button variant="ghost" size="sm" className="text-clay-600" onClick={() => setDeleting(a)}>
                    <Trash2 className="size-3.5" /> Eliminar
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}

      {user && membership && (
        <ActivityFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          providerId={user.id}
          communityId={membership.communityId}
          activity={editing}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Eliminar actividad"
        description={`¿Eliminar "${deleting?.title}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        danger
      />
    </Page>
  )
}
