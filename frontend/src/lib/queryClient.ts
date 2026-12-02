import { QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from './api'

// ============================================================
// SAGA TCO — Caché de lecturas de la API (TanStack Query)
// ============================================================

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      // El 401 ya lo atiende el cierre de sesión; no hace falta además un toast
      if (error instanceof ApiError && error.status === 401) return
      // El id fijo evita apilar un toast por cada lectura que falla a la vez
      toast.error(error.message, { id: 'saga-lectura-fallida' })
    },
  }),
  defaultOptions: {
    queries: {
      // Los datos los cambian también otros usuarios desde otros navegadores, así
      // que una lectura se considera vieja enseguida y se repite al volver a la pestaña
      staleTime: 5_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) =>
        failureCount < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

/**
 * Marca todas las lecturas como viejas y espera a que las visibles se repitan.
 * Lo llama cada escritura del repositorio: la aplicación es pequeña y repetir las
 * lecturas activas es más simple y seguro que decidir cuáles afectó cada cambio.
 */
export function refreshQueries(): Promise<void> {
  return queryClient.invalidateQueries()
}
