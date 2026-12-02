import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Compass, HandHeart, ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '../components/layout/Logo'
import { Button } from '../components/ui/Button'
import { useCommunities, usePackages } from '../lib/queries'
import { PackageCard } from '../components/cards/PackageCard'
import { listContainer } from '../lib/motion'

export function LandingPage() {
  const communities = useCommunities()
  const packages = usePackages()
  const communityById = new Map((communities ?? []).map((c) => [c.id, c]))
  const featured = (packages ?? []).slice(0, 3)

  return (
    <div className="min-h-screen bg-bone-50 saga-grain">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-bone-200/70 bg-bone-50/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Logo />
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Iniciar sesión
              </Button>
            </Link>
            <Link to="/registro">
              <Button size="sm">Comenzar</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-clay-200 bg-clay-50 px-3 py-1 text-xs font-semibold text-clay-600"
            >
              <Sparkles className="size-3.5" /> Turismo comunitario originario · Panamá
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 text-5xl leading-[1.05] sm:text-6xl"
            >
              Viaja con sentido.
              <br />
              <span className="text-clay-500">Vive lo ancestral.</span>
            </motion.h1>
            <p className="mt-5 max-w-lg text-lg text-ink-600">
              SAGA TCO conecta a viajeros con comunidades originarias de Panamá. Reserva
              experiencias culturales, artesanías y paquetes directamente con quienes los crean.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/registro">
                <Button size="lg">
                  Crear cuenta gratis <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary">
                  <Compass className="size-4" /> Explorar como demo
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex gap-8">
              <Metric n={`${communities?.length ?? 3}`} label="Comunidades" />
              <Metric n={`${packages?.length ?? 5}`} label="Paquetes" />
              <Metric n="100%" label="Beneficio local" />
            </div>
          </div>

          {/* Mosaico de comunidades */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="grid grid-cols-2 gap-4"
          >
            {(communities ?? []).slice(0, 4).map((c, i) => (
              <div
                key={c.id}
                className="flex flex-col justify-end overflow-hidden rounded-3xl p-5 text-bone-50 shadow-lift"
                style={{
                  background: `linear-gradient(160deg, var(--color-clay-500), var(--color-clay-800))`,
                  marginTop: i % 2 === 1 ? '1.75rem' : 0,
                  minHeight: '11rem',
                }}
              >
                <span className="text-3xl">{c.photo}</span>
                <p className="mt-2 font-serif text-lg">{c.name}</p>
                <p className="text-xs text-clay-100/80">{c.region}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Valores */}
      <section className="border-y border-bone-200 bg-bone-100/50">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 sm:grid-cols-3">
          <Value
            icon={HandHeart}
            title="Directo a la comunidad"
            text="Cada reserva la gestiona la propia comunidad. Sin intermediarios que diluyan el impacto."
          />
          <Value
            icon={ShieldCheck}
            title="Experiencias verificadas"
            text="Las actividades pasan por la aprobación del administrador de cada comunidad."
          />
          <Value
            icon={Sparkles}
            title="Cultura viva"
            text="Cestería, molas, gastronomía, ceremonias y naturaleza guiadas por sus protagonistas."
          />
        </div>
      </section>

      {/* Paquetes destacados */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-clay-500">
              Experiencias destacadas
            </p>
            <h2 className="mt-1 text-3xl">Paquetes para empezar</h2>
          </div>
          <Link to="/registro" className="hidden sm:block">
            <Button variant="soft">Ver todo</Button>
          </Link>
        </div>
        <motion.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {featured.map((p) => (
            <PackageCard key={p.id} pkg={p} community={communityById.get(p.communityId)} />
          ))}
        </motion.div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-clay-700 px-8 py-14 text-center text-bone-50 shadow-lift">
          <div className="saga-grain absolute inset-0 opacity-40" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-4xl text-bone-50">
              Tu próxima historia empieza en una comunidad originaria.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-clay-100/90">
              Regístrate como turista, proveedor o administrador de comunidad.
            </p>
            <Link to="/registro" className="mt-7 inline-block">
              <Button size="lg" variant="sun">
                Crear mi cuenta <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-bone-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-sm text-ink-400 sm:flex-row">
          <Logo compact />
          <p>Prototipo académico · SAGA TCO · {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  )
}

function Metric({ n, label }: { n: string; label: string }) {
  return (
    <div>
      <p className="font-serif text-3xl text-ink-900">{n}</p>
      <p className="text-xs uppercase tracking-wider text-ink-400">{label}</p>
    </div>
  )
}

function Value({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof HandHeart
  title: string
  text: string
}) {
  return (
    <div className="rounded-2xl bg-white/60 p-6">
      <div className="grid size-11 place-items-center rounded-xl bg-clay-500 text-bone-50 shadow-soft">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-4 text-lg">{title}</h3>
      <p className="mt-1.5 text-sm text-ink-600">{text}</p>
    </div>
  )
}
