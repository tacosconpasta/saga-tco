import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, Layers, ArrowUpRight } from 'lucide-react'
import type { Community, Package } from '../../types'
import { Cover } from '../ui/Cover'
import { Badge } from '../ui/Badge'
import { money } from '../../lib/format'
import { listItem } from '../../lib/motion'

export function PackageCard({ pkg, community }: { pkg: Package; community?: Community }) {
  return (
    <motion.div variants={listItem}>
      <Link
        to={`/paquete/${pkg.id}`}
        className="group block overflow-hidden rounded-2xl border border-bone-200 bg-white shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lift"
      >
        <Cover seed={pkg.id} emoji={community?.photo ?? '🌿'} className="h-44">
          <span className="absolute left-3 top-3">
            <Badge tone="neutral" className="bg-white/80 text-ink-900 ring-0 backdrop-blur-sm">
              {pkg.activityIds.length} actividades
            </Badge>
          </span>
        </Cover>
        <div className="p-5">
          {community && (
            <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-clay-500">
              <MapPin className="size-3.5" /> {community.name} · {community.region}
            </p>
          )}
          <h3 className="text-lg leading-snug text-ink-900 transition group-hover:text-clay-700">
            {pkg.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-ink-600">{pkg.description}</p>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <span className="text-xl font-semibold text-ink-900">{money(pkg.price)}</span>
              <span className="text-xs text-ink-400"> / persona</span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-clay-600">
              <span className="flex items-center gap-1 text-xs text-ink-400">
                <Layers className="size-3.5" /> {pkg.dates.length} fechas
              </span>
              <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
