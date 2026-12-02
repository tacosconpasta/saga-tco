import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { pageVariants } from '../../lib/motion'

/** Envoltorio de página con transición de entrada/salida. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      className="w-full px-4 pb-6 pt-5 sm:px-6"
    >
      {children}
    </motion.div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-clay-500">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl sm:text-[2.1rem] leading-tight">{title}</h1>
        {description && <p className="mt-2 text-[0.95rem] text-ink-600">{description}</p>}
      </div>
      {action}
    </header>
  )
}
