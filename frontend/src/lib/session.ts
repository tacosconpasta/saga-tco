// ============================================================
// SAGA TCO — Sesión del usuario activo (localStorage)
// Solo guarda el token que emite la API; el perfil se pide a /auth/me.
// ============================================================

const KEY = 'saga.session.token'

export function getToken(): string | null {
  return localStorage.getItem(KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(KEY)
}
