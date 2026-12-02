import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import {
  toActivity,
  toCommunity,
  toMembership,
  toMessage,
  toNotification,
  toPackage,
  toPayment,
  toPublicUser,
  toRefund,
  toReservation,
  type ApiEventoAgenda,
} from './mappers'
import { useAuth } from './store'
import type { ProviderMembership, PublicUser } from '../types'

// ============================================================
// SAGA TCO — Hooks de lectura (API vía TanStack Query)
//
// Convención de retorno, de la que dependen las pantallas:
//   undefined → todavía cargando (se pinta un skeleton)
//   null      → el recurso no existe (solo en hooks de un elemento)
//   []        → lista vacía, o falta el id del que depende la lista
// ============================================================

/** Cada cuánto se repiten solas las lecturas que otro usuario puede cambiar. */
const NOTIFICATIONS_INTERVAL_MS = 15_000
const MESSAGES_INTERVAL_MS = 5_000

const EMPTY: never[] = []

/** Lista que depende de un id: sin id es vacía y no se consulta. */
function useList<T>(key: readonly unknown[], enabled: boolean, load: () => Promise<T[]>, refetchInterval?: number) {
  const { data } = useQuery({ queryKey: key, queryFn: load, enabled, refetchInterval })
  return enabled ? data : (EMPTY as T[])
}

/** Elemento que puede no existir: sin id sigue en `undefined` y no se consulta. */
function useItem<T>(key: readonly unknown[], enabled: boolean, load: () => Promise<T | null>) {
  const { data } = useQuery({ queryKey: key, queryFn: load, enabled })
  return data
}

const list = async <A, T>(path: string, map: (item: A) => T): Promise<T[]> =>
  (await api.get<A[]>(path)).map(map)

const item = async <A, T>(path: string, map: (item: A) => T): Promise<T | null> => {
  const found = await api.getOrNull<A>(path)
  return found ? map(found) : null
}

// ---- Comunidades ---------------------------------------------
export function useCommunities() {
  return useList(['communities'], true, () => list('/comunidades', toCommunity))
}

export function useCommunity(id?: string) {
  return useItem(['community', id], !!id, () => item(`/comunidades/${id}`, toCommunity))
}

/** Comunidad gestionada por un admin; `null` si todavía no creó ninguna. */
export function useAdminCommunity(adminId?: string) {
  return useItem(['community', 'mine', adminId], !!adminId, () =>
    item('/comunidades/mia', toCommunity),
  )
}

/** Suma de los pagos completados de las reservas de una comunidad. */
export function useCommunityRevenue(communityId?: string) {
  const { data } = useQuery({
    queryKey: ['revenue', communityId],
    queryFn: async () => (await api.get<{ total: number }>(`/comunidades/${communityId}/ingresos`)).total,
    enabled: !!communityId,
  })
  return data
}

// ---- Actividades ---------------------------------------------
/** Actividades aprobadas de todas las comunidades. */
export function useActivities() {
  return useList(['activities'], true, () => list('/actividades', toActivity))
}

/** Actividades del proveedor con sesión, en cualquier estado. */
export function useProviderActivities(providerId?: string) {
  return useList(['activities', 'mine', providerId], !!providerId, () => list('/actividades/mias', toActivity))
}

/** Actividades de una comunidad: todas para su administrador, las aprobadas para el resto. */
export function useCommunityActivities(communityId?: string) {
  return useList(['activities', 'community', communityId], !!communityId, () =>
    list(`/comunidades/${communityId}/actividades`, toActivity),
  )
}

// ---- Paquetes ------------------------------------------------
export function usePackages() {
  return useList(['packages'], true, () => list('/paquetes', toPackage))
}

export function usePackage(id?: string) {
  return useItem(['package', id], !!id, () => item(`/paquetes/${id}`, toPackage))
}

export function useCommunityPackages(communityId?: string) {
  return useList(['packages', 'community', communityId], !!communityId, () =>
    list(`/comunidades/${communityId}/paquetes`, toPackage),
  )
}

// ---- Afiliaciones --------------------------------------------
const loadMyMemberships = () => list('/afiliaciones/mias', toMembership)

const pickLiveMembership = (all: ProviderMembership[]) =>
  all.find((m) => m.status !== 'rechazada') ?? null

/** Afiliación activa o pendiente del proveedor con sesión (no rechazada); `null` si no tiene. */
export function useProviderMembership(providerId?: string) {
  const { data } = useQuery({
    queryKey: ['memberships', 'mine', providerId],
    queryFn: loadMyMemberships,
    enabled: !!providerId,
    select: pickLiveMembership,
  })
  return data
}

export function useProviderMemberships(providerId?: string) {
  return useList(['memberships', 'mine', providerId], !!providerId, loadMyMemberships)
}

export function useCommunityMemberships(communityId?: string) {
  return useList(['memberships', 'community', communityId], !!communityId, () =>
    list(`/comunidades/${communityId}/afiliaciones`, toMembership),
  )
}

// ---- Reservas ------------------------------------------------
export function useTouristReservations(touristId?: string) {
  return useList(['reservations', 'mine', touristId], !!touristId, () =>
    list('/reservas/mias', toReservation),
  )
}

export function useCommunityReservations(communityId?: string) {
  return useList(['reservations', 'community', communityId], !!communityId, () =>
    list(`/comunidades/${communityId}/reservas`, toReservation),
  )
}

export function useReservation(id?: string) {
  return useItem(['reservation', id], !!id, () => item(`/reservas/${id}`, toReservation))
}

export function useReservationPayment(reservationId?: string) {
  return useItem(['payment', reservationId], !!reservationId, () =>
    item(`/reservas/${reservationId}/pago`, toPayment),
  )
}

export function useRefund(reservationId?: string) {
  return useItem(['refund', reservationId], !!reservationId, () =>
    item(`/reservas/${reservationId}/reembolso`, toRefund),
  )
}

/** Hilo de una reserva en orden cronológico. Se repite solo mientras el hilo está abierto. */
export function useReservationMessages(reservationId?: string) {
  return useList(
    ['messages', reservationId],
    !!reservationId,
    () => list(`/reservas/${reservationId}/mensajes`, toMessage),
    MESSAGES_INTERVAL_MS,
  )
}

/** Un día ocupado de la agenda: una reserva confirmada. */
export interface AgendaEvent {
  date: string
  title: string
  /** Primer nombre del turista. */
  tourist: string
  people: number
}

/**
 * Agenda del usuario con sesión: las reservas confirmadas de su comunidad si es
 * administrador, o las de los paquetes que incluyen sus actividades si es proveedor.
 */
export function useAgenda(userId?: string) {
  return useList(['agenda', userId], !!userId, async () =>
    (await api.get<ApiEventoAgenda[]>('/reservas/agenda')).map(
      (e): AgendaEvent => ({ date: e.fecha, title: e.titulo, tourist: e.turista, people: e.personas }),
    ),
  )
}

// ---- Notificaciones ------------------------------------------
/** Notificaciones del usuario con sesión, de la más reciente a la más antigua. */
export function useNotifications(userId?: string) {
  return useList(
    ['notifications', userId],
    !!userId,
    () => list('/notificaciones', toNotification),
    NOTIFICATIONS_INTERVAL_MS,
  )
}

// ---- Usuarios ------------------------------------------------
const loadDirectory = () => list('/usuarios', toPublicUser)

const toUsersMap = (users: PublicUser[]) => new Map(users.map((u) => [u.id, u]))

/**
 * Mapa por id de los usuarios con los que el usuario con sesión tiene relación (para
 * resolver nombres). No es un listado de todos los usuarios: la API devuelve solo a
 * los proveedores y turistas de la comunidad de un administrador, o a los
 * administradores de las comunidades donde un turista reservó.
 */
export function useUsersMap() {
  const userId = useAuth((s) => s.user?.id)
  const { data } = useQuery({
    queryKey: ['users', userId],
    queryFn: loadDirectory,
    enabled: !!userId,
    select: toUsersMap,
  })
  return data
}

/** Un usuario del directorio; `null` si no existe o no hay relación con él. */
export function useUser(id?: string) {
  return useItem(['user', id], !!id, () => item(`/usuarios/${id}`, toPublicUser))
}
