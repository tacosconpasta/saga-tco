import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { AuthLayout, AuthSwitch } from './AuthLayout'
import { Field, Input, Textarea, Select } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { useAuth, homePathFor } from '../../lib/store'
import type { ActivityCategory, Role } from '../../types'
import { CATEGORY_META } from '../../types'
import { cn } from '../../lib/cn'

const schema = z
  .object({
    role: z.enum(['turista', 'proveedor', 'admin']),
    name: z.string().min(2, 'Ingresa tu nombre'),
    email: z.string().email('Correo no válido'),
    password: z.string().min(6, 'Mínimo 6 caracteres'),
    confirm: z.string(),
    // proveedor
    businessName: z.string().optional(),
    businessDescription: z.string().optional(),
    // turista
    favoriteRegion: z.string().optional(),
    // admin / comunidad
    communityName: z.string().optional(),
    communityRegion: z.string().optional(),
    communityDescription: z.string().optional(),
    communityPhoto: z.string().optional(),
    communityLanguage: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirm) {
      ctx.addIssue({ path: ['confirm'], code: 'custom', message: 'Las contraseñas no coinciden' })
    }
    if (data.role === 'proveedor' && (!data.businessName || data.businessName.length < 2)) {
      ctx.addIssue({ path: ['businessName'], code: 'custom', message: 'Nombre del emprendimiento requerido' })
    }
    if (data.role === 'admin') {
      if (!data.communityName || data.communityName.length < 2)
        ctx.addIssue({ path: ['communityName'], code: 'custom', message: 'Nombre de la comunidad requerido' })
      if (!data.communityRegion)
        ctx.addIssue({ path: ['communityRegion'], code: 'custom', message: 'Región requerida' })
    }
  })

type Form = z.infer<typeof schema>

const ROLES: { value: Role; label: string; emoji: string; hint: string }[] = [
  { value: 'turista', label: 'Turista', emoji: '🧭', hint: 'Explora y reserva experiencias' },
  { value: 'proveedor', label: 'Proveedor', emoji: '🪢', hint: 'Ofrece actividades y artesanías' },
  { value: 'admin', label: 'Admin', emoji: '🏛️', hint: 'Gestiona una comunidad' },
]

const EMOJIS = ['🌺', '🐚', '⛰️', '🌿', '🪶', '🛶', '🔥', '🌊', '🦜', '🌅']

export function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [interests, setInterests] = useState<ActivityCategory[]>([])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'turista', communityPhoto: '🌺' },
  })

  const role = watch('role')
  const photo = watch('communityPhoto')

  const toggleInterest = (c: ActivityCategory) =>
    setInterests((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))

  const onSubmit = async (data: Form) => {
    setBusy(true)
    try {
      const user = await signUp({
        role: data.role,
        name: data.name,
        email: data.email,
        password: data.password,
        businessName: data.businessName,
        businessDescription: data.businessDescription,
        interests: data.role === 'turista' ? interests : undefined,
        favoriteRegion: data.favoriteRegion,
        community:
          data.role === 'admin'
            ? {
                name: data.communityName!,
                region: data.communityRegion!,
                description: data.communityDescription ?? '',
                photo: data.communityPhoto || '🌺',
                language: data.communityLanguage ?? '',
                maxQuota: 12,
                paymentPolicy: 'anticipado',
                depositPercent: 40,
                cancellationPolicy:
                  'Reembolso del abono si se cancela con más de 7 días de anticipación.',
              }
            : undefined,
      })
      toast.success(`¡Cuenta creada! Bienvenido, ${user.name.split(' ')[0]}.`)
      // Proveedor: directo a buscar comunidad
      const dest = user.role === 'proveedor' ? '/proveedor/comunidades' : homePathFor(user.role)
      navigate(dest, { replace: true })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Únete a la red de turismo comunitario originario."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Tipo de cuenta */}
        <div>
          <label className="saga-label">Tipo de cuenta *</label>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r.value}
                onClick={() => setValue('role', r.value)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center transition',
                  role === r.value
                    ? 'border-clay-400 bg-clay-50 ring-1 ring-clay-200'
                    : 'border-bone-200 bg-white hover:border-clay-200',
                )}
              >
                <span className="text-xl">{r.emoji}</span>
                <span className="text-xs font-semibold text-ink-900">{r.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-ink-400">
            {ROLES.find((r) => r.value === role)?.hint}
          </p>
        </div>

        <Field label="Nombre completo" error={errors.name?.message} required>
          <Input placeholder="Tu nombre" {...register('name')} />
        </Field>
        <Field label="Correo electrónico" error={errors.email?.message} required>
          <Input type="email" placeholder="tu@correo.com" {...register('email')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contraseña" error={errors.password?.message} required>
            <Input type="password" placeholder="••••••" {...register('password')} />
          </Field>
          <Field label="Confirmar" error={errors.confirm?.message} required>
            <Input type="password" placeholder="••••••" {...register('confirm')} />
          </Field>
        </div>

        {/* Campos condicionales */}
        {role === 'proveedor' && (
          <ConditionalBlock>
            <Field label="Nombre del emprendimiento" error={errors.businessName?.message} required>
              <Input placeholder="p.ej. Tejidos de Drua" {...register('businessName')} />
            </Field>
            <Field label="Descripción breve">
              <Textarea
                rows={2}
                placeholder="¿Qué ofreces a los visitantes?"
                {...register('businessDescription')}
              />
            </Field>
            <p className="text-xs text-ink-400">
              Tras registrarte podrás buscar una comunidad y solicitar afiliación.
            </p>
          </ConditionalBlock>
        )}

        {role === 'admin' && (
          <ConditionalBlock>
            <Field label="Nombre de la comunidad" error={errors.communityName?.message} required>
              <Input placeholder="p.ej. Emberá Drua" {...register('communityName')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Región" error={errors.communityRegion?.message} required>
                <Input placeholder="p.ej. Darién" {...register('communityRegion')} />
              </Field>
              <Field label="Idioma originario">
                <Input placeholder="p.ej. Emberá" {...register('communityLanguage')} />
              </Field>
            </div>
            <Field label="Descripción">
              <Textarea
                rows={2}
                placeholder="Describe la comunidad y su entorno"
                {...register('communityDescription')}
              />
            </Field>
            <div>
              <label className="saga-label">Emoji representativo</label>
              <div className="flex flex-wrap gap-1.5">
                {EMOJIS.map((e) => (
                  <button
                    type="button"
                    key={e}
                    onClick={() => setValue('communityPhoto', e)}
                    className={cn(
                      'grid size-10 place-items-center rounded-lg border text-lg transition',
                      photo === e
                        ? 'border-clay-400 bg-clay-50'
                        : 'border-bone-200 bg-white hover:border-clay-200',
                    )}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-ink-400">
              Podrás ajustar cupos y políticas de pago en «Mi comunidad».
            </p>
          </ConditionalBlock>
        )}

        {role === 'turista' && (
          <ConditionalBlock>
            <div>
              <label className="saga-label">Intereses (opcional)</label>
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
            <Field label="Región favorita (opcional)">
              <Select {...register('favoriteRegion')}>
                <option value="">Sin preferencia</option>
                <option value="Darién">Darién</option>
                <option value="Guna Yala">Guna Yala</option>
                <option value="Ngäbe-Buglé">Ngäbe-Buglé</option>
                <option value="Bocas del Toro">Bocas del Toro</option>
              </Select>
            </Field>
          </ConditionalBlock>
        )}

        <Button type="submit" size="lg" fullWidth loading={busy}>
          Crear cuenta
        </Button>
      </form>

      <AuthSwitch prompt="¿Ya tienes cuenta?" to="/login" label="Inicia sesión" />
    </AuthLayout>
  )
}

function ConditionalBlock({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="space-y-4 overflow-hidden rounded-2xl border border-bone-200 bg-bone-100/40 p-4"
    >
      {children}
    </motion.div>
  )
}
