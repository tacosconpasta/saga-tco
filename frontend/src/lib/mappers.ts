import type {
  Activity,
  ActivityCategory,
  ActivityStatus,
  AppNotification,
  CardBrand,
  Community,
  MembershipStatus,
  Message,
  NotificationType,
  Package,
  Payment,
  PaymentPolicy,
  PaymentStatus,
  PaymentType,
  ProviderMembership,
  PublicUser,
  Refund,
  Reservation,
  ReservationStatus,
  Role,
  User,
} from '../types'

// ============================================================
// SAGA TCO — Traducción entre la API y el modelo de dominio
// La API nombra sus campos en español (igual que la base de
// datos); la interfaz trabaja con los tipos de src/types. Este
// archivo es el único lugar donde se cruzan los dos vocabularios.
// ============================================================

/** Un campo opcional llega como `null` desde la API y es `undefined` en el dominio. */
const opt = <T>(value: T | null | undefined): T | undefined => value ?? undefined

// ---- Formas que devuelve la API -------------------------------

export interface ApiUsuario {
  id: string
  email: string
  rol: Role
  nombre: string
  intereses: ActivityCategory[]
  regionFavorita: string | null
  nombreEmprendimiento: string | null
  descripcionEmprendimiento: string | null
  createdAt: string
}

export interface ApiSesion {
  accessToken: string
  expiraAt: string
  usuario: ApiUsuario
}

export interface ApiUsuarioPublico {
  id: string
  rol: Role
  nombre: string
  email: string | null
  nombreEmprendimiento: string | null
  descripcionEmprendimiento: string | null
}

export interface ApiComunidad {
  id: string
  adminId: string
  nombre: string
  region: string
  descripcion: string
  foto: string
  idioma: string
  cupoMaximo: number
  politicaPago: PaymentPolicy
  porcentajeAbono: number
  politicaCancelacion: string
  createdAt: string
}

export interface ApiAfiliacion {
  id: string
  proveedorId: string
  comunidadId: string
  estado: MembershipStatus
  mensaje: string | null
  solicitadaAt: string
  resueltaAt: string | null
}

export interface ApiActividad {
  id: string
  proveedorId: string
  comunidadId: string
  titulo: string
  descripcion: string
  duracion: string
  precio: number
  fotos: string[]
  categoria: ActivityCategory
  capacidad: number
  estado: ActivityStatus
  notaRevision: string | null
  createdAt: string
}

export interface ApiPaquete {
  id: string
  comunidadId: string
  titulo: string
  descripcion: string
  actividadIds: string[]
  fechas: string[]
  precio: number
  cupo: number
  fotos: string[]
  activo: boolean
  createdAt: string
}

export interface ApiDisponibilidad {
  fecha: string
  cupo: number
  reservado: number
  disponible: number
}

export interface ApiReserva {
  id: string
  turistaId: string
  paqueteId: string
  comunidadId: string
  fecha: string
  personas: number
  estado: ReservationStatus
  montoTotal: number
  nombreContacto: string
  telefonoContacto: string
  notas: string | null
  tituloCancelacion: string | null
  motivoCancelacion: string | null
  createdAt: string
}

export interface ApiPago {
  id: string
  reservaId: string
  monto: number
  moneda: string
  metodo: string
  estado: PaymentStatus
  tipo: PaymentType
  transaccionId: string
  codigoAutorizacion: string
  marcaTarjeta: CardBrand
  ultimos4: string
  createdAt: string
}

export interface ApiReembolso {
  id: string
  pagoId: string
  reservaId: string
  monto: number
  estado: 'emitido'
  motivo: string
  createdAt: string
}

export interface ApiMensaje {
  id: string
  reservaId: string
  autorId: string
  cuerpo: string
  createdAt: string
}

export interface ApiNotificacion {
  id: string
  usuarioId: string
  tipo: NotificationType
  titulo: string
  cuerpo: string
  leida: boolean
  datos: Record<string, string>
  createdAt: string
}

export interface ApiEventoAgenda {
  fecha: string
  titulo: string
  turista: string
  personas: number
}

// ---- API → dominio --------------------------------------------

export const toUser = (u: ApiUsuario): User => ({
  id: u.id,
  email: u.email,
  role: u.rol,
  name: u.nombre,
  createdAt: u.createdAt,
  interests: u.intereses,
  favoriteRegion: opt(u.regionFavorita),
  businessName: opt(u.nombreEmprendimiento),
  businessDescription: opt(u.descripcionEmprendimiento),
})

export const toPublicUser = (u: ApiUsuarioPublico): PublicUser => ({
  id: u.id,
  role: u.rol,
  name: u.nombre,
  email: opt(u.email),
  businessName: opt(u.nombreEmprendimiento),
  businessDescription: opt(u.descripcionEmprendimiento),
})

export const toCommunity = (c: ApiComunidad): Community => ({
  id: c.id,
  adminId: c.adminId,
  name: c.nombre,
  region: c.region,
  description: c.descripcion,
  photo: c.foto,
  language: c.idioma,
  maxQuota: c.cupoMaximo,
  paymentPolicy: c.politicaPago,
  depositPercent: c.porcentajeAbono,
  cancellationPolicy: c.politicaCancelacion,
  createdAt: c.createdAt,
})

export const toMembership = (a: ApiAfiliacion): ProviderMembership => ({
  id: a.id,
  providerId: a.proveedorId,
  communityId: a.comunidadId,
  status: a.estado,
  requestedAt: a.solicitadaAt,
  resolvedAt: opt(a.resueltaAt),
  message: opt(a.mensaje),
})

export const toActivity = (a: ApiActividad): Activity => ({
  id: a.id,
  providerId: a.proveedorId,
  communityId: a.comunidadId,
  title: a.titulo,
  description: a.descripcion,
  duration: a.duracion,
  price: a.precio,
  photos: a.fotos,
  category: a.categoria,
  capacity: a.capacidad,
  status: a.estado,
  createdAt: a.createdAt,
  reviewNote: opt(a.notaRevision),
})

export const toPackage = (p: ApiPaquete): Package => ({
  id: p.id,
  communityId: p.comunidadId,
  title: p.titulo,
  description: p.descripcion,
  activityIds: p.actividadIds,
  dates: p.fechas,
  price: p.precio,
  quota: p.cupo,
  photos: p.fotos,
  active: p.activo,
  createdAt: p.createdAt,
})

export const toReservation = (r: ApiReserva): Reservation => ({
  id: r.id,
  touristId: r.turistaId,
  packageId: r.paqueteId,
  communityId: r.comunidadId,
  date: r.fecha,
  partySize: r.personas,
  status: r.estado,
  totalAmount: r.montoTotal,
  contactName: r.nombreContacto,
  contactPhone: r.telefonoContacto,
  notes: opt(r.notas),
  createdAt: r.createdAt,
  cancellationTitle: opt(r.tituloCancelacion),
  cancellationReason: opt(r.motivoCancelacion),
})

export const toPayment = (p: ApiPago): Payment => ({
  id: p.id,
  reservationId: p.reservaId,
  amount: p.monto,
  currency: p.moneda,
  method: p.metodo,
  status: p.estado,
  type: p.tipo,
  transactionId: p.transaccionId,
  authorizationCode: p.codigoAutorizacion,
  cardBrand: p.marcaTarjeta,
  last4: p.ultimos4,
  createdAt: p.createdAt,
})

export const toRefund = (r: ApiReembolso): Refund => ({
  id: r.id,
  paymentId: r.pagoId,
  reservationId: r.reservaId,
  amount: r.monto,
  status: r.estado,
  reason: r.motivo,
  createdAt: r.createdAt,
})

export const toMessage = (m: ApiMensaje): Message => ({
  id: m.id,
  reservationId: m.reservaId,
  senderId: m.autorId,
  body: m.cuerpo,
  createdAt: m.createdAt,
})

/** Claves de `datos` de una notificación y su nombre en el dominio. */
const PAYLOAD_KEYS: Record<string, string> = {
  reservaId: 'reservationId',
  comunidadId: 'communityId',
  actividadId: 'activityId',
}

export const toNotification = (n: ApiNotificacion): AppNotification => ({
  id: n.id,
  userId: n.usuarioId,
  type: n.tipo,
  title: n.titulo,
  body: n.cuerpo,
  read: n.leida,
  payload: Object.fromEntries(
    Object.entries(n.datos ?? {}).map(([key, value]) => [PAYLOAD_KEYS[key] ?? key, value]),
  ),
  createdAt: n.createdAt,
})

// ---- Dominio → cuerpos de petición ----------------------------

/** Datos editables de una comunidad. */
export type CommunityInput = Pick<
  Community,
  | 'name'
  | 'region'
  | 'description'
  | 'photo'
  | 'language'
  | 'maxQuota'
  | 'paymentPolicy'
  | 'depositPercent'
  | 'cancellationPolicy'
>

/** Datos editables de una actividad. El proveedor y la comunidad los resuelve la API. */
export type ActivityInput = Pick<
  Activity,
  'title' | 'description' | 'duration' | 'price' | 'capacity' | 'category'
> & { photos?: string[] }

/** Datos editables de un paquete. La comunidad es la del administrador que lo guarda. */
export type PackageInput = Pick<
  Package,
  'title' | 'description' | 'activityIds' | 'dates' | 'price' | 'quota' | 'photos'
>

export const fromCommunityInput = (c: CommunityInput) => ({
  nombre: c.name,
  region: c.region,
  descripcion: c.description,
  foto: c.photo,
  idioma: c.language,
  cupoMaximo: c.maxQuota,
  politicaPago: c.paymentPolicy,
  porcentajeAbono: c.depositPercent,
  politicaCancelacion: c.cancellationPolicy,
})

export const fromActivityInput = (a: ActivityInput) => ({
  titulo: a.title,
  descripcion: a.description,
  duracion: a.duration,
  precio: a.price,
  capacidad: a.capacity,
  categoria: a.category,
  fotos: a.photos,
})

export const fromPackageInput = (p: PackageInput) => ({
  titulo: p.title,
  descripcion: p.description,
  actividadIds: p.activityIds,
  fechas: p.dates,
  precio: p.price,
  cupo: p.quota,
  fotos: p.photos,
})
