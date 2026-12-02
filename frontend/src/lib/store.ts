import { create } from 'zustand'
import type { User } from '../types'
import { ApiError, setSessionExpiredHandler } from './api'
import { queryClient } from './queryClient'
import { clearToken, getToken, setToken } from './session'
import {
  fetchCurrentUser,
  login as repoLogin,
  register as repoRegister,
  type RegisterInput,
  type Session,
} from './repo'

// ============================================================
// SAGA TCO — Estado global de sesión (Zustand)
// ============================================================

interface AuthState {
  user: User | null
  loading: boolean
  /** Carga el usuario de la sesión persistida (al iniciar la app). */
  restore: () => Promise<void>
  signIn: (email: string, password: string) => Promise<User>
  signUp: (input: RegisterInput) => Promise<User>
  signOut: () => void
  refreshUser: () => Promise<void>
  setUser: (user: User) => void
}

export const useAuth = create<AuthState>((set, get) => {
  /** Guarda el token y deja al usuario como sesión activa. */
  const start = (session: Session): User => {
    // Lo que quedó en caché es de la sesión anterior, que pudo ser de otro usuario
    queryClient.clear()
    setToken(session.token)
    set({ user: session.user })
    return session.user
  }

  return {
    user: null,
    loading: true,

    restore: async () => {
      if (!getToken()) {
        set({ loading: false })
        return
      }
      try {
        set({ user: await fetchCurrentUser(), loading: false })
      } catch (e) {
        // Un token rechazado se descarta. Si el servidor no respondió, se conserva
        // para que al recargar con el backend arriba la sesión siga ahí.
        if (e instanceof ApiError && e.status === 401) clearToken()
        set({ user: null, loading: false })
      }
    },

    signIn: async (email, password) => start(await repoLogin(email, password)),

    signUp: async (input) => start(await repoRegister(input)),

    signOut: () => {
      clearToken()
      queryClient.clear()
      set({ user: null })
    },

    refreshUser: async () => {
      if (!get().user) return
      set({ user: await fetchCurrentUser() })
    },

    setUser: (user) => set({ user }),
  }
})

// La API rechazó el token de la sesión activa (expiró o la cuenta fue dada de
// baja): se cierra la sesión y las rutas protegidas llevan al login.
setSessionExpiredHandler(() => useAuth.getState().signOut())

/** Ruta destino tras autenticarse según rol. */
export function homePathFor(role: User['role']): string {
  switch (role) {
    case 'turista':
      return '/explorar'
    case 'proveedor':
      return '/proveedor'
    case 'admin':
      return '/admin'
  }
}
