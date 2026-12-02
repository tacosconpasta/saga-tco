import {
  Compass,
  Tent,
  CalendarCheck,
  LayoutDashboard,
  Sparkles,
  Inbox,
  ClipboardList,
  Home,
  Users,
  Search,
} from 'lucide-react'
import { Shell, type NavItem } from './Shell'

const touristNav: NavItem[] = [
  { to: '/explorar', label: 'Explorar', icon: Compass, end: true },
  { to: '/explorar/comunidades', label: 'Comunidades', icon: Tent },
  { to: '/mis-reservas', label: 'Reservas', icon: CalendarCheck },
]

const providerNav: NavItem[] = [
  { to: '/proveedor', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/proveedor/comunidades', label: 'Comunidad', icon: Search },
  { to: '/proveedor/actividades', label: 'Actividades', icon: Sparkles },
]

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Inicio', icon: Home, end: true },
  { to: '/admin/reservas', label: 'Reservas', icon: ClipboardList },
  { to: '/admin/solicitudes', label: 'Solicitudes', icon: Inbox },
  { to: '/admin/comunidad', label: 'Comunidad', icon: Users },
]

export const TouristShell = () => (
  <Shell nav={touristNav} profilePath="/perfil" roleLabel="Turista" roleEmoji="🧭" />
)
export const ProviderShell = () => (
  <Shell nav={providerNav} profilePath="/proveedor/perfil" roleLabel="Proveedor" roleEmoji="🪢" />
)
export const AdminShell = () => (
  <Shell
    nav={adminNav}
    cta={{ to: '/admin/paquetes', label: 'Nuevo paquete' }}
    profilePath="/admin/perfil"
    roleLabel="Admin"
    roleEmoji="🏛️"
  />
)
