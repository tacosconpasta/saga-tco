import { create } from 'zustand'
import type { User } from '../types'
import { db } from './db'
import { clearSession, getSessionUserId, setSessionUserId } from './session'
import { login as repoLogin, register as repoRegister, type RegisterInput } from './repo'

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

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  loading: true,

  restore: async () => {
    const sessionId = getSessionUserId()
    if (sessionId) {
      const user = await db.users.get(sessionId)
      set({ user: user ?? null, loading: false })
    } else {
      set({ loading: false })
    }
  },

  signIn: async (email, password) => {
    const user = await repoLogin(email, password)
    setSessionUserId(user.id)
    set({ user })
    return user
  },

  signUp: async (input) => {
    const user = await repoRegister(input)
    setSessionUserId(user.id)
    set({ user })
    return user
  },

  signOut: () => {
    clearSession()
    set({ user: null })
  },

  refreshUser: async () => {
    const current = get().user
    if (!current) return
    const fresh = await db.users.get(current.id)
    if (fresh) set({ user: fresh })
  },

  setUser: (user) => set({ user }),
}))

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
