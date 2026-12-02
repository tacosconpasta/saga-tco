import { getToken } from './session'

// ============================================================
// SAGA TCO — Cliente HTTP de la API
// Todas las peticiones salen por aquí: agrega el token de sesión
// y convierte cualquier fallo en un ApiError con un mensaje que
// se puede mostrar tal cual en un toast.
// ============================================================

/** Prefijo bajo el que el proxy (Vite en desarrollo, NGINX en Docker) publica la API. */
const BASE_URL: string = import.meta.env.VITE_API_URL ?? '/api'

/** Error de una petición a la API. `status` es 0 cuando no hubo respuesta. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let onSessionExpired: (() => void) | null = null

/** Registra qué hacer cuando la API rechaza el token de la sesión activa. */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión expiró. Inicia sesión de nuevo.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró lo que buscabas.',
  409: 'La acción entra en conflicto con el estado actual.',
}

const UNREACHABLE = 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.'

const SERVER_ERROR = 'El servidor no está disponible o tuvo un problema. Intenta de nuevo en un momento.'

/**
 * Extrae el mensaje de una respuesta de error. La API responde texto plano en sus
 * errores de negocio, y un JSON con `errors` (validación) o `detail` en el resto.
 */
async function errorMessage(res: Response): Promise<string> {
  // Un 5xx no trae nada que mostrar: es un fallo interno o el proxy sin backend detrás
  if (res.status >= 500) return SERVER_ERROR

  const fallback = FALLBACK_MESSAGES[res.status] ?? 'Ocurrió un error inesperado.'
  const text = (await res.text().catch(() => '')).trim()
  if (!text) return fallback

  const isJson = (res.headers.get('content-type') ?? '').includes('json')
  if (!isJson) return text.startsWith('<') ? fallback : text

  try {
    const data: unknown = JSON.parse(text)
    if (typeof data === 'string') return data
    if (data && typeof data === 'object') {
      const problem = data as { errors?: Record<string, string[]>; detail?: string; title?: string }
      const firstValidation = problem.errors && Object.values(problem.errors).flat()[0]
      return firstValidation ?? problem.detail ?? problem.title ?? fallback
    }
  } catch {
    // Cuerpo que dice ser JSON y no lo es: se usa el mensaje genérico
  }
  return fallback
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, UNREACHABLE)
  }

  if (!res.ok) {
    // Un 401 con token significa que la sesión dejó de valer; sin token es un
    // login fallido, que la pantalla de acceso maneja por su cuenta
    if (res.status === 401 && token) onSessionExpired?.()
    throw new ApiError(res.status, await errorMessage(res))
  }

  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),

  /** GET de un recurso que puede no existir: un 404 es `null`, no un error. */
  getOrNull: async <T>(path: string): Promise<T | null> => {
    try {
      return await request<T>('GET', path)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },
}
