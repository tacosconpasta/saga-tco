import { useState } from 'react'
import type { ComponentType } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LogOut, Plus, UserRound } from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import { Logo } from './Logo'
import { NotificationBell } from './NotificationBell'
import { useAuth } from '../../lib/store'
import { cn } from '../../lib/cn'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<LucideProps>
  end?: boolean
}

/** CTA central elevado (botón "+") de la barra inferior. */
export interface NavCta {
  to: string
  label: string
}

interface ShellProps {
  /** Secciones principales mostradas en la barra inferior. */
  nav: NavItem[]
  /** Botón "+" central opcional (p.ej. crear paquete). */
  cta?: NavCta
  /** Ruta del perfil (accesible desde el menú de avatar). */
  profilePath: string
  roleLabel: string
  roleEmoji: string
}

export function Shell({ nav, cta, profilePath, roleLabel, roleEmoji }: ShellProps) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSignOut = () => {
    signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-bone-50 saga-grain">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-bone-200/70 bg-bone-50/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <Logo compact />
            <span className="hidden items-center gap-1.5 rounded-full bg-clay-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-clay-600 sm:inline-flex">
              <span>{roleEmoji}</span> {roleLabel}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <NotificationBell />
            {/* Avatar menu */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Cuenta"
                className="grid size-9 place-items-center rounded-full bg-jungle-500 text-sm font-semibold text-bone-50 ring-2 ring-bone-50 transition hover:brightness-105"
              >
                {user?.name?.charAt(0).toUpperCase() ?? '?'}
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-bone-200 bg-bone-50 shadow-lift"
                    >
                      <div className="border-b border-bone-200 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
                        <p className="truncate text-xs text-ink-400">{user?.email}</p>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-clay-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay-600">
                          {roleEmoji} {roleLabel}
                        </span>
                      </div>
                      <Link
                        to={profilePath}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-700 transition hover:bg-bone-100"
                      >
                        <UserRound className="size-4 text-ink-400" /> Mi perfil
                      </Link>
                      <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 border-t border-bone-100 px-4 py-2.5 text-sm text-clay-600 transition hover:bg-clay-50"
                      >
                        <LogOut className="size-4" /> Cerrar sesión
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-3xl pb-28">
        <AnimatePresence mode="wait">
          <div key={location.pathname}>
            <Outlet />
          </div>
        </AnimatePresence>
      </main>

      {/* Bottom navigation */}
      <BottomNav nav={nav} cta={cta} roleLabel={roleLabel} />
    </div>
  )
}

function NavTab({ item, roleLabel }: { item: NavItem; roleLabel: string }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-medium transition-colors',
          isActive ? 'text-clay-700' : 'text-ink-500 hover:text-ink-800',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={`bottomnav-${roleLabel}`}
              className="absolute inset-0 rounded-xl bg-clay-100/90 ring-1 ring-inset ring-clay-200"
              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
            />
          )}
          <item.icon className="relative size-[1.3rem] shrink-0" strokeWidth={2} />
          <span className="relative max-w-full truncate leading-none">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

function CtaTab({ cta }: { cta: NavCta }) {
  return (
    <NavLink to={cta.to} aria-label={cta.label} className="flex flex-1 items-stretch">
      <span className="flex w-full items-center justify-center rounded-xl bg-clay-500 text-bone-50 shadow-sm shadow-clay-900/25 transition hover:bg-clay-600 active:scale-95">
        <Plus className="size-[1.4rem]" strokeWidth={2.6} />
      </span>
    </NavLink>
  )
}

function BottomNav({ nav, cta, roleLabel }: { nav: NavItem[]; cta?: NavCta; roleLabel: string }) {
  // Inserta el CTA "+" en el centro, como un item más del contenedor.
  const mid = cta ? Math.ceil(nav.length / 2) : nav.length
  const left = nav.slice(0, mid)
  const right = nav.slice(mid)

  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
      {/* Scrim: blur + degradado de sombra difuminado hacia arriba */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-36"
        style={{
          backdropFilter: 'blur(7px)',
          WebkitBackdropFilter: 'blur(7px)',
          background:
            'linear-gradient(to top, var(--color-bone-50) 14%, rgba(74,36,18,0.07) 48%, transparent 100%)',
          maskImage: 'linear-gradient(to top, black 32%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, black 32%, transparent 100%)',
        }}
      />
      <div className="pointer-events-auto relative px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div className="mx-auto flex max-w-md items-stretch justify-around gap-0.5 rounded-2xl border border-bone-200 bg-bone-50/90 p-1.5 shadow-[0_8px_30px_-8px_rgba(74,36,18,0.3)] backdrop-blur-lg">
          {left.map((item) => (
            <NavTab key={item.to} item={item} roleLabel={roleLabel} />
          ))}
          {cta && <CtaTab cta={cta} />}
          {right.map((item) => (
            <NavTab key={item.to} item={item} roleLabel={roleLabel} />
          ))}
        </div>
      </div>
    </nav>
  )
}
