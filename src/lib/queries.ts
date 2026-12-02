import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'

// ============================================================
// SAGA TCO — Hooks de lectura reactiva (Dexie live queries)
// ============================================================

export function useCommunities() {
  return useLiveQuery(() => db.communities.toArray(), [], undefined)
}

export function useCommunity(id?: string) {
  return useLiveQuery(() => (id ? db.communities.get(id) : undefined), [id], undefined)
}

/** Comunidad gestionada por un admin. */
export function useAdminCommunity(adminId?: string) {
  return useLiveQuery(
    () => (adminId ? db.communities.where('adminId').equals(adminId).first() : undefined),
    [adminId],
    undefined,
  )
}

export function useActivities() {
  return useLiveQuery(() => db.activities.toArray(), [], undefined)
}

export function useProviderActivities(providerId?: string) {
  return useLiveQuery(
    () => (providerId ? db.activities.where('providerId').equals(providerId).toArray() : []),
    [providerId],
    undefined,
  )
}

export function useCommunityActivities(communityId?: string) {
  return useLiveQuery(
    () => (communityId ? db.activities.where('communityId').equals(communityId).toArray() : []),
    [communityId],
    undefined,
  )
}

export function usePackages() {
  return useLiveQuery(() => db.packages.toArray(), [], undefined)
}

export function usePackage(id?: string) {
  return useLiveQuery(() => (id ? db.packages.get(id) : undefined), [id], undefined)
}

export function useCommunityPackages(communityId?: string) {
  return useLiveQuery(
    () => (communityId ? db.packages.where('communityId').equals(communityId).toArray() : []),
    [communityId],
    undefined,
  )
}

/** Afiliación activa o pendiente de un proveedor (no rechazada). */
export function useProviderMembership(providerId?: string) {
  return useLiveQuery(
    async () => {
      if (!providerId) return undefined
      const all = await db.providerMemberships.where('providerId').equals(providerId).toArray()
      return all.find((m) => m.status !== 'rechazada') ?? null
    },
    [providerId],
    undefined,
  )
}

export function useProviderMemberships(providerId?: string) {
  return useLiveQuery(
    () => (providerId ? db.providerMemberships.where('providerId').equals(providerId).toArray() : []),
    [providerId],
    undefined,
  )
}

export function useCommunityMemberships(communityId?: string) {
  return useLiveQuery(
    () =>
      communityId
        ? db.providerMemberships.where('communityId').equals(communityId).toArray()
        : [],
    [communityId],
    undefined,
  )
}

export function useTouristReservations(touristId?: string) {
  return useLiveQuery(
    () => (touristId ? db.reservations.where('touristId').equals(touristId).toArray() : []),
    [touristId],
    undefined,
  )
}

export function useCommunityReservations(communityId?: string) {
  return useLiveQuery(
    () => (communityId ? db.reservations.where('communityId').equals(communityId).toArray() : []),
    [communityId],
    undefined,
  )
}

export function useReservation(id?: string) {
  return useLiveQuery(() => (id ? db.reservations.get(id) : undefined), [id], undefined)
}

export function useReservationPayment(reservationId?: string) {
  return useLiveQuery(
    () =>
      reservationId
        ? db.payments.where('reservationId').equals(reservationId).first()
        : undefined,
    [reservationId],
    undefined,
  )
}

export function useReservationMessages(reservationId?: string) {
  return useLiveQuery(
    async () => {
      if (!reservationId) return []
      const msgs = await db.messages.where('reservationId').equals(reservationId).toArray()
      return msgs.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    },
    [reservationId],
    undefined,
  )
}

export function useUser(id?: string) {
  return useLiveQuery(() => (id ? db.users.get(id) : undefined), [id], undefined)
}

export function useRefund(reservationId?: string) {
  return useLiveQuery(
    () =>
      reservationId
        ? db.refunds.where('reservationId').equals(reservationId).first()
        : undefined,
    [reservationId],
    undefined,
  )
}

/** Mapa de usuarios por id (para resolver nombres). */
export function useUsersMap() {
  return useLiveQuery(
    async () => {
      const users = await db.users.toArray()
      return new Map(users.map((u) => [u.id, u]))
    },
    [],
    undefined,
  )
}
