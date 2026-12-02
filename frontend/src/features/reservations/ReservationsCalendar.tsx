import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Users } from 'lucide-react'
import { longDate } from '../../lib/format'
import { cn } from '../../lib/cn'

const WEEK_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Un evento ocupado del calendario. */
export interface CalendarEvent {
  date: string // yyyy-MM-dd
  title: string
  meta?: string // texto pequeño a la derecha (p.ej. nombre del turista)
  people: number
}

/** Calendario del mes que resalta los días ocupados a partir de eventos. */
export function ReservationsCalendar({ events }: { events: CalendarEvent[] }) {
  const [cursor, setCursor] = useState(() => new Date())
  const [selected, setSelected] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>()
    for (const e of events) {
      const arr = m.get(e.date) ?? []
      arr.push(e)
      m.set(e.date, arr)
    }
    return m
  }, [events])

  const gridStart = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const selectedList = selected ? byDay.get(selected) ?? [] : []
  const occupiedThisMonth = days.filter(
    (d) => isSameMonth(d, cursor) && byDay.has(format(d, 'yyyy-MM-dd')),
  ).length

  return (
    <div className="rounded-2xl border border-bone-200 bg-white p-4 shadow-soft">
      {/* Encabezado */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base capitalize text-ink-900">
            {format(cursor, 'MMMM yyyy', { locale: es })}
          </h3>
          <p className="text-xs text-ink-500">
            {occupiedThisMonth} {occupiedThisMonth === 1 ? 'día ocupado' : 'días ocupados'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            aria-label="Mes anterior"
            onClick={() => {
              setSelected(null)
              setCursor((c) => subMonths(c, 1))
            }}
            className="grid size-8 place-items-center rounded-lg text-ink-500 transition hover:bg-bone-100 hover:text-ink-900"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            onClick={() => {
              setSelected(null)
              setCursor(new Date())
            }}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-clay-600 transition hover:bg-clay-50"
          >
            Hoy
          </button>
          <button
            aria-label="Mes siguiente"
            onClick={() => {
              setSelected(null)
              setCursor((c) => addMonths(c, 1))
            }}
            className="grid size-8 place-items-center rounded-lg text-ink-500 transition hover:bg-bone-100 hover:text-ink-900"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Etiquetas de día */}
      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEK_LABELS.map((w, i) => (
          <div key={i} className="py-1 text-center text-[11px] font-medium text-ink-400">
            {w}
          </div>
        ))}
      </div>

      {/* Cuadrícula */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const ds = format(day, 'yyyy-MM-dd')
          const inMonth = isSameMonth(day, cursor)
          const occupied = byDay.has(ds) && inMonth
          const isSelected = selected === ds
          return (
            <button
              key={ds}
              onClick={() => setSelected(isSelected ? null : ds)}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition',
                !inMonth && 'text-ink-300',
                inMonth && !occupied && 'text-ink-700 hover:bg-bone-100',
                occupied && !isSelected && 'bg-clay-50 font-semibold text-clay-700 hover:bg-clay-100',
                isSelected && 'bg-clay-500 font-semibold text-bone-50',
                isToday(day) && !isSelected && 'ring-1 ring-inset ring-clay-300',
              )}
            >
              {format(day, 'd')}
              {occupied && (
                <span
                  className={cn(
                    'absolute bottom-1 size-1.5 rounded-full',
                    isSelected ? 'bg-bone-50' : 'bg-clay-500',
                  )}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Leyenda / detalle del día */}
      {selected ? (
        <div className="mt-3 border-t border-bone-100 pt-3">
          <p className="mb-2 text-xs font-medium text-ink-500">{longDate(selected)}</p>
          {selectedList.length === 0 ? (
            <p className="text-sm text-ink-400">Sin reservas este día.</p>
          ) : (
            <div className="space-y-1.5">
              {selectedList.map((e, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg bg-bone-100/60 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate text-ink-800">{e.title}</span>
                  {e.meta && <span className="shrink-0 text-xs text-ink-500">{e.meta}</span>}
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-clay-600">
                    <Users className="size-3.5" /> {e.people}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 border-t border-bone-100 pt-3 text-xs text-ink-400">
          <span className="size-2.5 rounded-full bg-clay-500" /> Día con reservas · toca un día para ver
          el detalle
        </div>
      )}
    </div>
  )
}
