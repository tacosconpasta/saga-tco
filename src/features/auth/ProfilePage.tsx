import { useState } from 'react'
import { toast } from 'sonner'
import { Page, PageHeader } from '../../components/ui/Page'
import { Card, CardBody } from '../../components/ui/Card'
import { Field, Input, Textarea, Select } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../lib/store'
import { updateUser } from '../../lib/repo'
import { CATEGORY_META, type ActivityCategory } from '../../types'
import { cn } from '../../lib/cn'

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    name: user?.name ?? '',
    businessName: user?.businessName ?? '',
    businessDescription: user?.businessDescription ?? '',
    favoriteRegion: user?.favoriteRegion ?? '',
  })
  const [interests, setInterests] = useState<ActivityCategory[]>(user?.interests ?? [])

  if (!user) return null

  const save = async () => {
    setBusy(true)
    try {
      await updateUser(user.id, {
        name: form.name,
        businessName: user.role === 'proveedor' ? form.businessName : undefined,
        businessDescription: user.role === 'proveedor' ? form.businessDescription : undefined,
        favoriteRegion: user.role === 'turista' ? form.favoriteRegion : undefined,
        interests: user.role === 'turista' ? interests : undefined,
      })
      await refreshUser()
      toast.success('Perfil actualizado')
    } finally {
      setBusy(false)
    }
  }

  const toggleInterest = (c: ActivityCategory) =>
    setInterests((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))

  return (
    <Page>
      <PageHeader eyebrow="Cuenta" title="Mi perfil" description="Actualiza tu información personal." />

      <div className="max-w-2xl">
        <Card>
          <CardBody className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="grid size-16 place-items-center rounded-2xl bg-jungle-500 text-2xl font-semibold text-bone-50">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-ink-900">{user.email}</p>
                <p className="text-sm capitalize text-ink-500">
                  {user.role === 'admin' ? 'Administrador de comunidad' : user.role}
                </p>
              </div>
            </div>

            <Field label="Nombre completo">
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </Field>
            <Field label="Correo (no editable en demo)">
              <Input value={user.email} disabled />
            </Field>

            {user.role === 'proveedor' && (
              <>
                <Field label="Nombre del emprendimiento">
                  <Input
                    value={form.businessName}
                    onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
                  />
                </Field>
                <Field label="Descripción">
                  <Textarea
                    rows={3}
                    value={form.businessDescription}
                    onChange={(e) => setForm((f) => ({ ...f, businessDescription: e.target.value }))}
                  />
                </Field>
              </>
            )}

            {user.role === 'turista' && (
              <>
                <div>
                  <label className="saga-label">Intereses</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(CATEGORY_META) as ActivityCategory[]).map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => toggleInterest(c)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                          interests.includes(c)
                            ? 'border-clay-400 bg-clay-50 text-clay-700'
                            : 'border-bone-200 bg-white text-ink-600 hover:border-clay-200',
                        )}
                      >
                        {CATEGORY_META[c].emoji} {CATEGORY_META[c].label}
                      </button>
                    ))}
                  </div>
                </div>
                <Field label="Región favorita">
                  <Select
                    value={form.favoriteRegion}
                    onChange={(e) => setForm((f) => ({ ...f, favoriteRegion: e.target.value }))}
                  >
                    <option value="">Sin preferencia</option>
                    <option value="Darién">Darién</option>
                    <option value="Guna Yala">Guna Yala</option>
                    <option value="Ngäbe-Buglé">Ngäbe-Buglé</option>
                    <option value="Bocas del Toro">Bocas del Toro</option>
                  </Select>
                </Field>
              </>
            )}

            <div className="pt-1">
              <Button onClick={save} loading={busy}>
                Guardar cambios
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </Page>
  )
}
