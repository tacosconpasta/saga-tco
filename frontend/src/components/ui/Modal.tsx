import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { dialogVariants, overlayVariants } from '../../lib/motion'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

export function Modal({ open, onClose, title, description, children, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-ink-900/30 backdrop-blur-sm"
            variants={overlayVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn(
              'relative z-10 w-full bg-bone-50 shadow-[0_24px_70px_-20px_rgba(74,36,18,0.4)]',
              'rounded-t-2xl sm:rounded-2xl border border-bone-200',
              sizes[size],
            )}
            variants={dialogVariants}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 border-b border-bone-200 px-6 pb-4 pt-5">
                <div>
                  {title && <h2 className="text-xl">{title}</h2>}
                  {description && (
                    <p className="mt-1 text-sm text-ink-600">{description}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="rounded-lg p-1.5 text-ink-400 transition hover:bg-bone-100 hover:text-ink-900"
                >
                  <X className="size-5" />
                </button>
              </div>
            )}
            <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
