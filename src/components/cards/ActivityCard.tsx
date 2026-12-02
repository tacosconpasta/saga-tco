import { Clock, Users } from 'lucide-react'
import type { Activity } from '../../types'
import { CATEGORY_META } from '../../types'
import { Cover } from '../ui/Cover'
import { Badge, StatusBadge } from '../ui/Badge'
import { categoryEmoji } from '../../lib/cover'
import { money } from '../../lib/format'

export function ActivityCard({
  activity,
  showStatus,
  actions,
}: {
  activity: Activity
  showStatus?: boolean
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft">
      <Cover seed={activity.id} emoji={categoryEmoji(activity.category)} className="h-32">
        <span className="absolute left-3 top-3">
          <Badge tone="clay" className="bg-bone-50/90 ring-0 backdrop-blur">
            {CATEGORY_META[activity.category].label}
          </Badge>
        </span>
        {showStatus && (
          <span className="absolute right-3 top-3">
            <StatusBadge status={activity.status} />
          </span>
        )}
      </Cover>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base leading-snug text-ink-900">{activity.title}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-600">{activity.description}</p>
        <div className="mt-3 flex items-center gap-3 text-xs text-ink-500">
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" /> {activity.duration}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5" /> {activity.capacity}
          </span>
          <span className="ml-auto text-sm font-semibold text-ink-900">
            {money(activity.price)}
          </span>
        </div>
        {actions && <div className="mt-3 flex gap-2 border-t border-bone-100 pt-3">{actions}</div>}
      </div>
    </div>
  )
}
