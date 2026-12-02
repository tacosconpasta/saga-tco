import { useEffect, useState } from 'react'
import { Plus, X, CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '../../components/ui/Modal'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { createPackage, updatePackage } from '../../lib/repo'
import { CATEGORY_META, type Activity, type Community, type Package } from '../../types'
import { longDate } from '../../lib/format'
import { cn } from '../../lib/cn'

interface Props {
  open: boolean
  onClose: () => void
  community: Community
  approvedActivities: Activity[]
  pkg?: Package | null
}

const emptyForm = { title: '', description: '', price: '', quota: '' }

export function PackageFormModal({ open, onClose, community, approvedActivities, pkg }: Props) {
  const [form, setForm] = useState(emptyForm)
  const [selected, setSelected] = useState<string[]>([])
  const [dates, setDates] = useState<string[]>([])
  const [dateInput, setDateInput] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      if (pkg) {
        setForm({ title: pkg.title, description: pkg.description, price: String(pkg.price), quota: String(pkg.quota) })
        setSelected(pkg.activityIds)
        setDates(pkg.dates)
      } else {
        setForm(emptyForm)
        setSelected([])
        setDates([])
      }
      setDateInput('')
    }
  }, [open, pkg])

  const toggle = (id: string) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const addDate = () => {
    if (!dateInput) return
    if (dates.includes(dateInput)) {
      toast('Esa fecha ya está agregada')
      return
    }
    setDates((d) => [...d, dateInput].sort())
    setDateInput('')
  }

  const submit = async () => {
    if (!form.title.trim()) return toast.error('El título es obligatorio.')
    if (selected.length === 0) return toast.error('Selecciona al menos una actividad.')
    if (dates.length === 0) return toast.error('Agrega al menos una fecha.')
    const price = Number(form.price)
    const quota = Number(form.quota)
    if (!price || price <= 0) return toast.error('Precio inválido.')
    if (!quota || quota <= 0) return toast.error('Cupo inválido.')
    if (quota > community.maxQuota)
      return toast.error(`El cupo no puede superar ${community.maxQuota} (máx. de la comunidad).`)

    setBusy(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        activityIds: selected,
        dates,
        price,
        quota,
        photos: [],
      }
      if (pkg) {
        await updatePackage(pkg.id, payload)
        toast.success('Paquete actualizado')
      } else {
        await createPackage(payload)
        toast.success('Paquete creado')
      }
      onClose()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <Modal open={open} onClose={onClose} title={pkg ? 'Editar paquete' : 'Nuevo paquete'} size="lg">
      <div className="space-y-5">
        <Field label="Título" required>
          <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="p.ej. Inmersión Emberá · 1 día" />
        </Field>
        <Field label="Descripción">
          <Textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>

        {/* Actividades */}
        <div>
          <label className="saga-label">Actividades incluidas *</label>
          {approvedActivities.length === 0 ? (
            <p className="rounded-lg bg-bone-100 p-3 text-sm text-ink-500">
              No hay actividades aprobadas todavía. Aprueba actividades en «Solicitudes».
            </p>
          ) : (
            <div className="grid max-h-52 gap-2 overflow-y-auto rounded-xl border border-bone-200 p-2 sm:grid-cols-2">
              {approvedActivities.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  onClick={() => toggle(a.id)}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border p-2 text-left text-sm transition',
                    selected.includes(a.id)
                      ? 'border-clay-400 bg-clay-50'
                      : 'border-bone-200 bg-white hover:border-clay-200',
                  )}
                >
                  <span className="text-base">{CATEGORY_META[a.category].emoji}</span>
                  <span className="min-w-0 flex-1 truncate">{a.title}</span>
                  {selected.includes(a.id) && <span className="text-xs font-semibold text-clay-600">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fechas */}
        <div>
          <label className="saga-label">Fechas disponibles *</label>
          <div className="flex gap-2">
            <Input type="date" min={today} value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            <Button type="button" variant="secondary" onClick={addDate}>
              <Plus className="size-4" /> Agregar
            </Button>
          </div>
          {dates.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dates.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 rounded-lg bg-bone-100 px-2.5 py-1 text-xs text-ink-700">
                  <CalendarDays className="size-3.5 text-clay-500" />
                  {longDate(d)}
                  <button type="button" onClick={() => setDates((x) => x.filter((y) => y !== d))} className="ml-1 text-ink-400 hover:text-clay-600">
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio del paquete ($)" required>
            <Input type="number" min={0} value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
          </Field>
          <Field label="Cupo" hint={`Máx. ${community.maxQuota}`} required>
            <Input type="number" min={1} max={community.maxQuota} value={form.quota} onChange={(e) => setForm((f) => ({ ...f, quota: e.target.value }))} />
          </Field>
        </div>

        <div className="flex items-center justify-between border-t border-bone-100 pt-3">
          <Badge tone="neutral">{selected.length} actividades · {dates.length} fechas</Badge>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button onClick={submit} loading={busy}>{pkg ? 'Guardar' : 'Crear paquete'}</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
