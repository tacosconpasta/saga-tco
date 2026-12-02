import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { markAllNotificationsRead, markNotificationRead } from '../../lib/repo'
import type { AppNotification } from '../../types'
import { useAuth } from '../../lib/store'
import { timeAgo } from '../../lib/format'
import { cn } from '../../lib/cn'

const TYPE_EMOJI: Record<string, string> = {
  afiliacion_nueva: '🤝',
  afiliacion_resuelta: '✅',
  actividad_nueva: '🗂️',
  actividad_resuelta: '🎭',
  reserva_confirmada: '🎉',
  reserva_cancelada: '⚠️',
  mensaje_nuevo: '💬',
}

export function NotificationBell() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  const notifications =
    useLiveQuery(
      () =>
        user
          ? db.notifications.where('userId').equals(user.id).reverse().sortBy('createdAt')
          : Promise.resolve([] as AppNotification[]),
      [user?.id],
    ) ?? []

  const unread = notifications.filter((n) => !n.read).length

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Notificaciones"
        className="relative grid size-10 place-items-center rounded-xl text-ink-600 transition hover:bg-bone-100 hover:text-ink-900"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-clay-500 text-[10px] font-bold text-bone-50">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="absolute right-0 z-40 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-bone-200 bg-bone-50 shadow-lift"
            >
              <div className="flex items-center justify-between border-b border-bone-200 px-4 py-3">
                <h3 className="text-sm font-semibold text-ink-900">Notificaciones</h3>
                {unread > 0 && user && (
                  <button
                    onClick={() => markAllNotificationsRead(user.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-clay-600 hover:text-clay-700"
                  >
                    <CheckCheck className="size-3.5" /> Marcar todo
                  </button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-ink-400">
                    Sin notificaciones todavía.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={cn(
                        'flex w-full gap-3 border-b border-bone-100 px-4 py-3 text-left transition hover:bg-bone-100',
                        !n.read && 'bg-clay-50/50',
                      )}
                    >
                      <span className="mt-0.5 text-lg">{TYPE_EMOJI[n.type] ?? '🔔'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-ink-900">
                            {n.title}
                          </span>
                          {!n.read && <span className="size-2 shrink-0 rounded-full bg-clay-500" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-600 line-clamp-2">
                          {n.body}
                        </span>
                        <span className="mt-1 block text-[11px] text-ink-400">
                          {timeAgo(n.createdAt)}
                        </span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
