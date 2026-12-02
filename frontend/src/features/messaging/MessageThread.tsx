import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { useReservationMessages, useUsersMap } from '../../lib/queries'
import { sendMessage } from '../../lib/repo'
import { timeOnly } from '../../lib/format'
import { cn } from '../../lib/cn'

/** Hilo de mensajería de una reserva (turista ↔ comunidad). */
export function MessageThread({
  reservationId,
  currentUserId,
}: {
  reservationId: string
  currentUserId: string
}) {
  const messages = useReservationMessages(reservationId)
  const usersMap = useUsersMap()
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages?.length])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = body.trim()
    if (!text) return
    setBusy(true)
    try {
      await sendMessage(reservationId, text)
      setBody('')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-1">
        {!messages || messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-400">
            Aún no hay mensajes. Inicia la conversación 👋
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId
            return (
              <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[80%]', mine ? 'items-end' : 'items-start')}>
                  {!mine && (
                    <p className="mb-0.5 ml-1 text-xs font-medium text-ink-500">
                      {usersMap?.get(m.senderId)?.name ?? 'Comunidad'}
                    </p>
                  )}
                  <div
                    className={cn(
                      'rounded-2xl px-3.5 py-2 text-sm',
                      mine
                        ? 'rounded-br-md bg-clay-500 text-bone-50'
                        : 'rounded-bl-md border border-bone-200 bg-white text-ink-800',
                    )}
                  >
                    {m.body}
                  </div>
                  <p className={cn('mt-0.5 text-[11px] text-ink-400', mine ? 'text-right' : 'ml-1')}>
                    {timeOnly(m.createdAt)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-3 flex gap-2 border-t border-bone-200 pt-3">
        <Input
          className="min-w-0 flex-1"
          placeholder="Escribe un mensaje…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Button type="submit" loading={busy} disabled={!body.trim()} className="shrink-0">
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  )
}
