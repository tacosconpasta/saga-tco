import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Logo } from '../../components/layout/Logo'

/** Lienzo de autenticación: panel editorial + formulario. */
export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: ReactNode
  title: string
  subtitle: string
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <aside className="relative hidden overflow-hidden bg-clay-700 lg:block">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 100% at 0% 0%, #c2683e 0%, #8b4423 45%, #4a2412 100%)',
          }}
        />
        <div className="saga-grain absolute inset-0 opacity-50" />
        <div className="relative flex h-full flex-col justify-between p-12 text-bone-50">
          <Logo className="[&_span:last-child]:text-bone-50" />
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-md text-4xl leading-[1.1] text-bone-50"
            >
              El turismo que nace de la comunidad, vuelve a la comunidad.
            </motion.h1>
            <p className="mt-5 max-w-sm text-[0.95rem] text-clay-100/90">
              Conecta directamente con comunidades originarias de Panamá: experiencias,
              artesanías y paquetes culturales gestionados por sus propios aldeanos.
            </p>
            <div className="mt-8 flex gap-6 text-clay-100/80">
              <Stat n="3" label="Comunidades" />
              <Stat n="14" label="Experiencias" />
              <Stat n="5" label="Paquetes" />
            </div>
          </div>
          <p className="text-xs text-clay-200/70">
            Prototipo académico · Sistema Automatizado de Gestión y Comercialización
          </p>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-[1.7rem] leading-tight">{title}</h2>
          <p className="mt-1.5 text-[0.95rem] text-ink-600">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </main>
    </div>
  )
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div>
      <p className="font-serif text-2xl text-sun-300">{n}</p>
      <p className="text-xs uppercase tracking-wider">{label}</p>
    </div>
  )
}

export function AuthSwitch({
  prompt,
  to,
  label,
}: {
  prompt: string
  to: string
  label: string
}) {
  return (
    <p className="mt-6 text-center text-sm text-ink-600">
      {prompt}{' '}
      <Link to={to} className="font-semibold text-clay-600 hover:text-clay-700">
        {label}
      </Link>
    </p>
  )
}
