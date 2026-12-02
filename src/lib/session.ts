// ============================================================
// SAGA TCO — Sesión del usuario activo (localStorage)
// ============================================================

const KEY = 'saga.session.userId'

export function getSessionUserId(): string | null {
  return localStorage.getItem(KEY)
}

export function setSessionUserId(id: string): void {
  localStorage.setItem(KEY, id)
}

export function clearSession(): void {
  localStorage.removeItem(KEY)
}
