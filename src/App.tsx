import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'sonner'
import { initDB } from './lib/db'
import { useAuth, homePathFor } from './lib/store'
import { RequireRole } from './app/RequireRole'
import { Logo } from './components/layout/Logo'

// Layouts
import { TouristShell, ProviderShell, AdminShell } from './components/layout/Shells'

// Páginas públicas
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { ProfilePage } from './features/auth/ProfilePage'

// Turista
import { ExplorePage } from './features/reservations/ExplorePage'
import { CommunitiesPage } from './features/communities/CommunitiesPage'
import { CommunityDetailPage } from './features/communities/CommunityDetailPage'
import { PackageDetailPage } from './features/reservations/PackageDetailPage'
import { ReservationPage } from './features/reservations/ReservationPage'
import { PaymentPage } from './features/payments/PaymentPage'
import { ConfirmationPage } from './features/reservations/ConfirmationPage'
import { MyReservationsPage } from './features/reservations/MyReservationsPage'

// Proveedor
import { ProviderDashboard } from './features/providers/ProviderDashboard'
import { ProviderCommunitiesPage } from './features/providers/ProviderCommunitiesPage'
import { ProviderActivitiesPage } from './features/activities/ProviderActivitiesPage'

// Admin
import { AdminDashboard } from './features/communities/AdminDashboard'
import { AdminCommunityPage } from './features/communities/AdminCommunityPage'
import { AdminRequestsPage } from './features/activities/AdminRequestsPage'
import { AdminPackagesPage } from './features/packages/AdminPackagesPage'
import { AdminReservationsPage } from './features/reservations/AdminReservationsPage'

function BootScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bone-50 saga-grain">
      <div className="animate-pulse">
        <Logo />
      </div>
      <p className="text-sm text-ink-400">Cargando tu espacio…</p>
    </div>
  )
}

/** Redirige usuarios autenticados fuera de las páginas públicas. */
function PublicOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <BootScreen />
  if (user) return <Navigate to={homePathFor(user.role)} replace />
  return <>{children}</>
}

export default function App() {
  const { restore } = useAuth()
  const [ready, setReady] = useState(false)
  const location = useLocation()

  useEffect(() => {
    let active = true
    ;(async () => {
      await initDB()
      await restore()
      if (active) setReady(true)
    })()
    return () => {
      active = false
    }
  }, [restore])

  if (!ready) return <BootScreen />

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#fff',
            border: '1px solid var(--color-bone-200)',
            color: 'var(--color-ink-900)',
            borderRadius: '0.75rem',
          },
        }}
      />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname.split('/')[1] || 'root'}>
          {/* Público */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
          <Route path="/registro" element={<PublicOnly><RegisterPage /></PublicOnly>} />

          {/* Turista */}
          <Route
            element={
              <RequireRole roles={['turista']}>
                <TouristShell />
              </RequireRole>
            }
          >
            <Route path="/explorar" element={<ExplorePage />} />
            <Route path="/explorar/comunidades" element={<CommunitiesPage />} />
            <Route path="/explorar/comunidad/:id" element={<CommunityDetailPage />} />
            <Route path="/paquete/:id" element={<PackageDetailPage />} />
            <Route path="/reservar/:packageId" element={<ReservationPage />} />
            <Route path="/pago" element={<PaymentPage />} />
            <Route path="/reserva/:id/confirmacion" element={<ConfirmationPage />} />
            <Route path="/mis-reservas" element={<MyReservationsPage />} />
            <Route path="/perfil" element={<ProfilePage />} />
          </Route>

          {/* Proveedor */}
          <Route
            element={
              <RequireRole roles={['proveedor']}>
                <ProviderShell />
              </RequireRole>
            }
          >
            <Route path="/proveedor" element={<ProviderDashboard />} />
            <Route path="/proveedor/comunidades" element={<ProviderCommunitiesPage />} />
            <Route path="/proveedor/actividades" element={<ProviderActivitiesPage />} />
            <Route path="/proveedor/perfil" element={<ProfilePage />} />
          </Route>

          {/* Admin */}
          <Route
            element={
              <RequireRole roles={['admin']}>
                <AdminShell />
              </RequireRole>
            }
          >
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/comunidad" element={<AdminCommunityPage />} />
            <Route path="/admin/solicitudes" element={<AdminRequestsPage />} />
            <Route path="/admin/paquetes" element={<AdminPackagesPage />} />
            <Route path="/admin/reservas" element={<AdminReservationsPage />} />
            <Route path="/admin/perfil" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  )
}
