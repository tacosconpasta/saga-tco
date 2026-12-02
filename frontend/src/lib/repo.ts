import { api } from './api'
import { refreshQueries } from './queryClient'
import {
  fromActivityInput,
  fromCommunityInput,
  fromPackageInput,
  toActivity,
  toCommunity,
  toPackage,
  toReservation,
  toUser,
  type ActivityInput,
  type ApiActividad,
  type ApiComunidad,
  type ApiDisponibilidad,
  type ApiPaquete,
  type ApiReserva,
  type ApiSesion,
  type ApiUsuario,
  type CommunityInput,
  type PackageInput,
} from './mappers'
import type {
  Activity,
  ActivityCategory,
  ActivityStatus,
  Community,
  MembershipStatus,
  Package,
  PaymentType,
  Reservation,
  Role,
  User,
} from '../types'

// ============================================================
// SAGA TCO — Repositorio (escrituras contra la API)
// Toda escritura pasa por aquí. Las reglas de negocio, las
// notificaciones y la identidad de quien actúa las resuelve el
// servidor a partir del token: ninguna función recibe el id del
// usuario que la ejecuta.
//
// Cada escritura termina con refreshQueries(), que repite las
// lecturas visibles para que la pantalla refleje el cambio.
// ============================================================

// ---- Notificaciones ------------------------------------------
export async function markNotificationRead(notifId: string): Promise<void> {
  await api.put(`/notificaciones/${notifId}/leida`)
  await refreshQueries()
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.put('/notificaciones/leidas')
  await refreshQueries()
}

// ---- Autenticación -------------------------------------------
export interface RegisterInput {
  role: Role
  name: string
  email: string
  password: string
  // proveedor
  businessName?: string
  businessDescription?: string
  // turista
  interests?: ActivityCategory[]
  favoriteRegion?: string
  // admin
  community?: CommunityInput
}

/** Sesión recién iniciada: el token que hay que guardar y el perfil del usuario. */
export interface Session {
  token: string
  user: User
}

const toSession = (s: ApiSesion): Session => ({ token: s.accessToken, user: toUser(s.usuario) })

export async function register(input: RegisterInput): Promise<Session> {
  const session = await api.post<ApiSesion>('/auth/register', {
    rol: input.role,
    nombre: input.name,
    email: input.email,
    password: input.password,
    nombreEmprendimiento: input.businessName,
    descripcionEmprendimiento: input.businessDescription,
    intereses: input.interests,
    regionFavorita: input.favoriteRegion,
    comunidad: input.community ? fromCommunityInput(input.community) : undefined,
  })
  return toSession(session)
}

export async function login(email: string, password: string): Promise<Session> {
  return toSession(await api.post<ApiSesion>('/auth/login', { email, password }))
}

/** Perfil del usuario del token guardado. */
export async function fetchCurrentUser(): Promise<User> {
  return toUser(await api.get<ApiUsuario>('/auth/me'))
}

/** Campos del perfil que el usuario puede corregir. */
export type ProfileInput = Pick<
  User,
  'name' | 'businessName' | 'businessDescription' | 'interests' | 'favoriteRegion'
>

export async function updateUser(profile: ProfileInput): Promise<User> {
  const user = toUser(
    await api.put<ApiUsuario>('/auth/me', {
      nombre: profile.name,
      nombreEmprendimiento: profile.businessName,
      descripcionEmprendimiento: profile.businessDescription,
      intereses: profile.interests,
      regionFavorita: profile.favoriteRegion,
    }),
  )
  await refreshQueries()
  return user
}

// ---- Comunidades ---------------------------------------------
export async function createCommunity(data: CommunityInput): Promise<Community> {
  const community = toCommunity(await api.post<ApiComunidad>('/comunidades', fromCommunityInput(data)))
  await refreshQueries()
  return community
}

export async function updateCommunity(communityId: string, data: CommunityInput): Promise<void> {
  await api.put(`/comunidades/${communityId}`, fromCommunityInput(data))
  await refreshQueries()
}

export async function deleteCommunity(communityId: string): Promise<void> {
  await api.delete(`/comunidades/${communityId}`)
  await refreshQueries()
}

// ---- Afiliaciones --------------------------------------------
export async function requestMembership(communityId: string, message?: string): Promise<void> {
  await api.post('/afiliaciones', { comunidadId: communityId, mensaje: message })
  await refreshQueries()
}

export async function resolveMembership(
  membershipId: string,
  status: Exclude<MembershipStatus, 'pendiente'>,
): Promise<void> {
  await api.put(`/afiliaciones/${membershipId}/resolucion`, { estado: status })
  await refreshQueries()
}

export async function leaveMembership(membershipId: string): Promise<void> {
  await api.delete(`/afiliaciones/${membershipId}`)
  await refreshQueries()
}

// ---- Actividades ---------------------------------------------
export async function createActivity(data: ActivityInput): Promise<Activity> {
  const activity = toActivity(await api.post<ApiActividad>('/actividades', fromActivityInput(data)))
  await refreshQueries()
  return activity
}

/** Cualquier edición devuelve la actividad a revisión del administrador. */
export async function updateActivity(activityId: string, data: ActivityInput): Promise<void> {
  await api.put(`/actividades/${activityId}`, fromActivityInput(data))
  await refreshQueries()
}

export async function deleteActivity(activityId: string): Promise<void> {
  await api.delete(`/actividades/${activityId}`)
  await refreshQueries()
}

export async function resolveActivity(
  activityId: string,
  status: Exclude<ActivityStatus, 'esperando_aprobacion'>,
  reviewNote?: string,
): Promise<void> {
  await api.put(`/actividades/${activityId}/resolucion`, { estado: status, notaRevision: reviewNote })
  await refreshQueries()
}

// ---- Paquetes ------------------------------------------------
export async function createPackage(data: PackageInput): Promise<Package> {
  const pkg = toPackage(await api.post<ApiPaquete>('/paquetes', fromPackageInput(data)))
  await refreshQueries()
  return pkg
}

export async function updatePackage(packageId: string, data: PackageInput): Promise<void> {
  await api.put(`/paquetes/${packageId}`, fromPackageInput(data))
  await refreshQueries()
}

/** Retira el paquete de la oferta. Las reservas que ya tiene se conservan. */
export async function deletePackage(packageId: string): Promise<void> {
  await api.delete(`/paquetes/${packageId}`)
  await refreshQueries()
}

// ---- Reservas + pago -----------------------------------------
export interface CardInput {
  number: string
  holder: string
  /** Mes y año, como "12/28". */
  expiry: string
  cvc: string
}

export interface ReservationInput {
  packageId: string
  date: string
  partySize: number
  contactName: string
  contactPhone: string
  notes?: string
  paymentType: PaymentType
  /** Tarjeta que cobra la pasarela del servidor. No se guarda en el navegador. */
  card: CardInput
}

/** Cupo disponible para un paquete en una fecha concreta. */
export async function availableQuota(packageId: string, date: string): Promise<number> {
  const availability = await api.get<ApiDisponibilidad>(
    `/paquetes/${packageId}/disponibilidad?fecha=${encodeURIComponent(date)}`,
  )
  return availability.disponible
}

/**
 * El servidor calcula el total y el cargo con el precio vigente del paquete, cobra en
 * su pasarela de pagos y crea la reserva. Un cobro rechazado llega como error con el
 * motivo de la pasarela.
 */
export async function createReservationWithPayment(input: ReservationInput): Promise<Reservation> {
  const reservation = toReservation(
    await api.post<ApiReserva>('/reservas', {
      paqueteId: input.packageId,
      fecha: input.date,
      personas: input.partySize,
      nombreContacto: input.contactName,
      telefonoContacto: input.contactPhone,
      notas: input.notes,
      tipoPago: input.paymentType,
      tarjeta: {
        numero: input.card.number,
        titular: input.card.holder,
        vencimiento: input.card.expiry,
        cvc: input.card.cvc,
      },
    }),
  )
  await refreshQueries()
  return reservation
}

/** Cancela la reserva; el servidor emite el reembolso y notifica al turista. */
export async function cancelReservation(
  reservationId: string,
  title: string,
  reason: string,
): Promise<void> {
  await api.post(`/reservas/${reservationId}/cancelacion`, { titulo: title, motivo: reason })
  await refreshQueries()
}

// ---- Mensajería ----------------------------------------------
export async function sendMessage(reservationId: string, body: string): Promise<void> {
  await api.post(`/reservas/${reservationId}/mensajes`, { cuerpo: body })
  await refreshQueries()
}
