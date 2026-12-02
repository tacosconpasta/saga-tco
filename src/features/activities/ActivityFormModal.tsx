import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Modal } from '../../components/ui/Modal'
import { Field, Input, Textarea, Select } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { createActivity, updateActivity } from '../../lib/repo'
import { CATEGORY_META, type Activity, type ActivityCategory } from '../../types'

interface Props {
  open: boolean
  onClose: () => void
  providerId: string
  communityId: string
  /** Si se pasa, es edición. */
  activity?: Activity | null
}

const empty = {
  title: '',
  description: '',
  duration: '',
  price: '',
  capacity: '',
  category: 'artesania' as ActivityCategory,
}

export function ActivityFormModal({ open, onClose, providerId, communityId, activity }: Props) {
  const [form, setForm] = useState(empty)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setForm(
        activity
          ? {
              title: activity.title,
              description: activity.description,
              duration: activity.duration,
              price: String(activity.price),
              capacity: String(activity.capacity),
              category: activity.category,
            }
          : empty,
      )
    }
  }, [open, activity])

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Completa título y descripción.')
      return
    }
    const price = Number(form.price)
    const capacity = Number(form.capacity)
    if (!price || price <= 0 || !capacity || capacity <= 0) {
      toast.error('Precio y capacidad deben ser mayores a 0.')
      return
    }
    setBusy(true)
    try {
      if (activity) {
        await updateActivity(activity.id, {
          title: form.title.trim(),
          description: form.description.trim(),
          duration: form.duration.trim() || '1 hora',
          price,
          capacity,
          category: form.category,
        })
        toast.success('Actividad actualizada — vuelve a revisión')
      } else {
        await createActivity({
          providerId,
          communityId,
          title: form.title.trim(),
          description: form.description.trim(),
          duration: form.duration.trim() || '1 hora',
          price,
          capacity,
          category: form.category,
          photos: [],
        })
        toast.success('Actividad enviada a aprobación')
      }
      onClose()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={activity ? 'Editar actividad' : 'Nueva actividad'}
      description="Las actividades nuevas o editadas requieren aprobación del administrador."
    >
      <div className="space-y-4">
        <Field label="Título" required>
          <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="p.ej. Taller de cestería" />
        </Field>
        <Field label="Descripción" required>
          <Textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría" required>
            <Select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Duración">
            <Input value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="3 horas" />
          </Field>
          <Field label="Precio ($)" required>
            <Input type="number" min={0} value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="35" />
          </Field>
          <Field label="Capacidad" required>
            <Input type="number" min={1} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} placeholder="8" />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={busy}>
            {activity ? 'Guardar cambios' : 'Crear actividad'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
