// ============================================================
// SAGA TCO — Modelo de dominio (tipos)
// ============================================================

export type Role = 'turista' | 'proveedor' | 'admin'

export type MembershipStatus = 'pendiente' | 'aprobada' | 'rechazada'
export type ActivityStatus = 'esperando_aprobacion' | 'aprobada' | 'rechazada'
export type ReservationStatus = 'confirmada' | 'cancelada' | 'completada'
export type PaymentStatus = 'procesando' | 'completado' | 'reembolsado'
export type PaymentType = 'completo' | 'anticipado'
export type PaymentPolicy = 'completo' | 'anticipado'

export type ActivityCategory =
  | 'artesania'
  | 'gastronomia'
  | 'naturaleza'
  | 'ceremonia'
  | 'aventura'

export type NotificationType =
  | 'afiliacion_nueva'
  | 'afiliacion_resuelta'
  | 'actividad_nueva'
  | 'actividad_resuelta'
  | 'reserva_confirmada'
  | 'reserva_cancelada'
  | 'mensaje_nuevo'

export interface User {
  id: string
  email: string
  role: Role
  name: string
  createdAt: string
  // Turista
  interests?: ActivityCategory[]
  favoriteRegion?: string
  // Proveedor
  businessName?: string
  businessDescription?: string
}

/** Lo que un usuario puede saber de otro con el que tiene relación. */
export interface PublicUser {
  id: string
  role: Role
  name: string
  /** Solo lo recibe el administrador de comunidad, sobre sus proveedores y turistas. */
  email?: string
  businessName?: string
  businessDescription?: string
}

export interface Community {
  id: string
  adminId: string
  name: string
  region: string
  description: string
  photo: string // emoji o url
  language: string
  maxQuota: number
  paymentPolicy: PaymentPolicy
  /** Porcentaje del abono anticipado (1-100), usado si paymentPolicy = anticipado */
  depositPercent: number
  cancellationPolicy: string
  createdAt: string
}

export interface ProviderMembership {
  id: string
  providerId: string
  communityId: string
  status: MembershipStatus
  requestedAt: string
  resolvedAt?: string
  message?: string
}

export interface Activity {
  id: string
  providerId: string
  communityId: string
  title: string
  description: string
  duration: string // p.ej. "3 horas"
  price: number
  photos: string[]
  category: ActivityCategory
  capacity: number
  status: ActivityStatus
  createdAt: string
  reviewNote?: string
}

export interface Package {
  id: string
  communityId: string
  title: string
  description: string
  activityIds: string[]
  dates: string[] // ISO yyyy-MM-dd
  price: number
  quota: number
  photos: string[]
  /** false en un paquete retirado de la oferta, que solo se obtiene por su id. */
  active: boolean
  createdAt: string
}

export interface Reservation {
  id: string
  touristId: string
  packageId: string
  communityId: string
  date: string // ISO yyyy-MM-dd
  partySize: number
  status: ReservationStatus
  totalAmount: number
  contactName: string
  contactPhone: string
  notes?: string
  createdAt: string
  cancellationTitle?: string
  cancellationReason?: string
}

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'otra'

/** Pago de una reserva, con los datos que devolvió la pasarela al aprobarlo. */
export interface Payment {
  id: string
  reservationId: string
  amount: number
  currency: string // código ISO 4217, p.ej. "USD"
  method: string // p.ej. "Tarjeta •••• 4242"
  status: PaymentStatus
  type: PaymentType
  transactionId: string // referencia de la transacción en la pasarela
  authorizationCode: string
  cardBrand: CardBrand
  last4: string
  createdAt: string
}

export interface Refund {
  id: string
  paymentId: string
  reservationId: string
  amount: number
  status: 'emitido'
  reason: string
  createdAt: string
}

export interface Message {
  id: string
  reservationId: string
  senderId: string
  body: string
  createdAt: string
}

export interface AppNotification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  read: boolean
  payload?: Record<string, string>
  createdAt: string
}

export const CATEGORY_META: Record<
  ActivityCategory,
  { label: string; emoji: string }
> = {
  artesania: { label: 'Artesanía', emoji: '🧶' },
  gastronomia: { label: 'Gastronomía', emoji: '🍲' },
  naturaleza: { label: 'Naturaleza', emoji: '🌿' },
  ceremonia: { label: 'Ceremonia', emoji: '🪶' },
  aventura: { label: 'Aventura', emoji: '🛶' },
}
