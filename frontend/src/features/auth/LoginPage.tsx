import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { AuthLayout, AuthSwitch } from './AuthLayout'
import { Field, Input } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { useAuth, homePathFor } from '../../lib/store'

const schema = z.object({
  email: z.string().email('Correo no válido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
type Form = z.infer<typeof schema>

const DEMO = [
  { label: 'Admin', email: 'admin@saga.com', emoji: '🏛️' },
  { label: 'Proveedor', email: 'proveedor@saga.com', emoji: '🪢' },
  { label: 'Turista', email: 'turista@saga.com', emoji: '🧭' },
]

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: Form) => {
    setBusy(true)
    try {
      const user = await signIn(data.email, data.password)
      toast.success(`¡Bienvenido de vuelta, ${user.name.split(' ')[0]}!`)
      const from = (location.state as { from?: string })?.from
      navigate(from ?? homePathFor(user.role), { replace: true })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const fillDemo = (email: string) => {
    setValue('email', email)
    setValue('password', 'demo1234')
  }

  return (
    <AuthLayout title="Inicia sesión" subtitle="Accede a tu espacio en SAGA TCO.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Correo electrónico" error={errors.email?.message} required>
          <Input type="email" placeholder="tu@correo.com" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Contraseña" error={errors.password?.message} required>
          <Input
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            {...register('password')}
          />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={busy}>
          Entrar
        </Button>
      </form>

      <div className="mt-7">
        <p className="mb-2 text-center text-xs font-medium uppercase tracking-wider text-ink-400">
          Cuentas de demostración
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO.map((d) => (
            <motion.button
              key={d.email}
              whileTap={{ scale: 0.96 }}
              onClick={() => fillDemo(d.email)}
              className="flex flex-col items-center gap-1 rounded-xl border border-bone-200 bg-white px-2 py-3 text-xs font-medium text-ink-600 transition hover:border-clay-300 hover:text-clay-700"
            >
              <span className="text-lg">{d.emoji}</span>
              {d.label}
            </motion.button>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-ink-400">
          Clave para todas: <span className="font-mono text-ink-600">demo1234</span>
        </p>
      </div>

      <AuthSwitch prompt="¿No tienes cuenta?" to="/registro" label="Regístrate" />
    </AuthLayout>
  )
}
