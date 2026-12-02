import { motion } from 'framer-motion'
import { MapPin, Languages } from 'lucide-react'
import type { Community } from '../../types'
import { Cover } from '../ui/Cover'
import { listItem } from '../../lib/motion'
import { cn } from '../../lib/cn'

export function CommunityCard({
  community,
  packageCount,
  onClick,
  selected,
}: {
  community: Community
  packageCount?: number
  onClick?: () => void
  selected?: boolean
}) {
  return (
    <motion.button
      variants={listItem}
      onClick={onClick}
      className={cn(
        'group block w-full overflow-hidden rounded-2xl border bg-white text-left shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lift',
        selected ? 'border-clay-400 ring-1 ring-clay-200' : 'border-bone-200',
      )}
    >
      <Cover seed={community.id} emoji={community.photo} className="h-36" />
      <div className="p-5">
        <h3 className="text-lg text-ink-900 transition group-hover:text-clay-700">
          {community.name}
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" /> {community.region}
          </span>
          {community.language && (
            <span className="flex items-center gap-1">
              <Languages className="size-3.5" /> {community.language}
            </span>
          )}
        </div>
        <p className="mt-2.5 line-clamp-2 text-sm text-ink-600">{community.description}</p>
        {packageCount !== undefined && (
          <p className="mt-3 text-xs font-medium text-clay-500">
            {packageCount} {packageCount === 1 ? 'paquete' : 'paquetes'} disponibles
          </p>
        )}
      </div>
    </motion.button>
  )
}
