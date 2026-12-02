import { nanoid } from 'nanoid'
import { db, hashPassword, verifyPassword } from './db'
import type {
  Activity,
  ActivityStatus,
  AppNotification,
  Community,
  MembershipStatus,
  NotificationType,
  Package,
  Reservation,
  Role,
  User,
} from '../types'

// ============================================================
// SAGA TCO — Repositorio (mutaciones + efectos)
// Toda escritura pasa por aquí para mantener invariantes y
// disparar notificaciones de forma consistente.
// ============================================================

const id = () => nanoid(12)
const ts = () => new Date().toISOString()

// ---- Notificaciones ------------------------------------------
async function notify(
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  payload?: Record<string, string>,
): Promise<void> {
  const n: AppNotification = {
    id: id(),
    userId,
    type,
    title,
    body,
    read: false,
    payload,
    createdAt: ts(),
  }
  await db.notifications.add(n)
}

export async function markNotificationRead(notifId: string): Promise<void> {
  await db.notifications.update(notifId, { read: true })
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const items = await db.notifications.where('userId').equals(userId).toArray()
  await Promise.all(
    items.filter((n) => !n.read).map((n) => db.notifications.update(n.id, { read: true })),
  )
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
  interests?: Activity['category'][]
  favoriteRegion?: string
  // admin
  community?: {
    name: string
    region: string
    description: string
    photo: string
    language: string
    maxQuota: number
    paymentPolicy: Community['paymentPolicy']
    depositPercent: number
    cancellationPolicy: string
  }
}

export async function register(input: RegisterInput): Promise<User> {
  const existing = await db.users.where('email').equals(input.email.toLowerCase()).first()
  if (existing) {
    throw new Error('Ya existe una cuenta con ese correo.')
  }
  const user: User = {
    id: id(),
    email: input.email.toLowerCase(),
    passwordHash: hashPassword(input.password),
    role: input.role,
    name: input.name,
    createdAt: ts(),
    businessName: input.businessName,
    businessDescription: input.businessDescription,
    interests: input.interests,
    favoriteRegion: input.favoriteRegion,
  }
  await db.users.add(user)

  if (input.role === 'admin' && input.community) {
    const community: Community = {
      id: id(),
      adminId: user.id,
      createdAt: ts(),
      ...input.community,
    }
    await db.communities.add(community)
  }

  return user
}

export async function login(email: string, password: string): Promise<User> {
  const user = await db.users.where('email').equals(email.toLowerCase()).first()
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error('Correo o contraseña incorrectos.')
  }
  return user
}

export async function updateUser(userId: string, patch: Partial<User>): Promise<void> {
  await db.users.update(userId, patch)
}

// ---- Comunidades ---------------------------------------------
export async function createCommunity(
  data: Omit<Community, 'id' | 'createdAt'>,
): Promise<Community> {
  const community: Community = { ...data, id: id(), createdAt: ts() }
  await db.communities.add(community)
  return community
}

export async function updateCommunity(
  communityId: string,
  patch: Partial<Community>,
): Promise<void> {
  await db.communities.update(communityId, patch)
}

export async function deleteCommunity(communityId: string): Promise<void> {
  await db.communities.delete(communityId)
}

// ---- Afiliaciones --------------------------------------------
export async function requestMembership(
  providerId: string,
  communityId: string,
  message?: string,
): Promise<void> {
  // Una afiliación activa/pendiente a la vez
  const existing = await db.providerMemberships
    .where('providerId')
    .equals(providerId)
    .toArray()
  const blocking = existing.find((m) => m.status !== 'rechazada')
  if (blocking) {
    throw new Error(
      blocking.status === 'pendiente'
        ? 'Ya tienes una solicitud pendiente.'
        : 'Ya perteneces a una comunidad. Sal de ella antes de solicitar otra.',
    )
  }
  await db.providerMemberships.add({
    id: id(),
    providerId,
    communityId,
    status: 'pendiente',
    requestedAt: ts(),
    message,
  })

  const community = await db.communities.get(communityId)
  const provider = await db.users.get(providerId)
  if (community) {
    await notify(
      community.adminId,
      'afiliacion_nueva',
      'Nueva solicitud de afiliación',
      `${provider?.businessName ?? provider?.name ?? 'Un proveedor'} quiere unirse a ${community.name}.`,
      { communityId },
    )
  }
}

export async function resolveMembership(
  membershipId: string,
  status: Exclude<MembershipStatus, 'pendiente'>,
): Promise<void> {
  const m = await db.providerMemberships.get(membershipId)
  if (!m) return
  await db.providerMemberships.update(membershipId, { status, resolvedAt: ts() })
  const community = await db.communities.get(m.communityId)
  await notify(
    m.providerId,
    'afiliacion_resuelta',
    status === 'aprobada' ? 'Afiliación aprobada' : 'Afiliación rechazada',
    status === 'aprobada'
      ? `Ya eres parte de ${community?.name ?? 'la comunidad'}. Puedes publicar actividades.`
      : `Tu solicitud para ${community?.name ?? 'la comunidad'} fue rechazada.`,
    { communityId: m.communityId },
  )
}

export async function leaveMembership(membershipId: string): Promise<void> {
  await db.providerMemberships.delete(membershipId)
}

// ---- Actividades ---------------------------------------------
export async function createActivity(
  data: Omit<Activity, 'id' | 'createdAt' | 'status'>,
): Promise<Activity> {
  const activity: Activity = {
    ...data,
    id: id(),
    status: 'esperando_aprobacion',
    createdAt: ts(),
  }
  await db.activities.add(activity)
  const community = await db.communities.get(data.communityId)
  if (community) {
    await notify(
      community.adminId,
      'actividad_nueva',
      'Actividad pendiente de aprobación',
      `"${activity.title}" espera tu revisión.`,
      { activityId: activity.id },
    )
  }
  return activity
}

export async function updateActivity(
  activityId: string,
  patch: Partial<Activity>,
): Promise<void> {
  // Cualquier edición vuelve a requerir aprobación
  const next: Partial<Activity> = { ...patch, status: 'esperando_aprobacion' }
  await db.activities.update(activityId, next)
  const activity = await db.activities.get(activityId)
  if (activity) {
    const community = await db.communities.get(activity.communityId)
    if (community) {
      await notify(
        community.adminId,
        'actividad_nueva',
        'Actividad editada pendiente',
        `"${activity.title}" fue editada y espera aprobación.`,
        { activityId },
      )
    }
  }
}

export async function deleteActivity(activityId: string): Promise<void> {
  await db.activities.delete(activityId)
}

export async function resolveActivity(
  activityId: string,
  status: Exclude<ActivityStatus, 'esperando_aprobacion'>,
  reviewNote?: string,
): Promise<void> {
  await db.activities.update(activityId, { status, reviewNote })
  const activity = await db.activities.get(activityId)
  if (activity) {
    await notify(
      activity.providerId,
      'actividad_resuelta',
      status === 'aprobada' ? 'Actividad aprobada' : 'Actividad rechazada',
      status === 'aprobada'
        ? `"${activity.title}" ya es visible para los turistas.`
        : `"${activity.title}" fue rechazada${reviewNote ? `: ${reviewNote}` : '.'}`,
      { activityId },
    )
  }
}

// ---- Paquetes ------------------------------------------------
export async function createPackage(
  data: Omit<Package, 'id' | 'createdAt'>,
): Promise<Package> {
  const pkg: Package = { ...data, id: id(), createdAt: ts() }
  await db.packages.add(pkg)
  return pkg
}

export async function updatePackage(
  packageId: string,
  patch: Partial<Package>,
): Promise<void> {
  await db.packages.update(packageId, patch)
}

export async function deletePackage(packageId: string): Promise<void> {
  await db.packages.delete(packageId)
}

// ---- Reservas + pago -----------------------------------------
export interface ReservationInput {
  touristId: string
  pkg: Package
  date: string
  partySize: number
  contactName: string
  contactPhone: string
  notes?: string
  paymentType: 'completo' | 'anticipado'
  depositPercent: number
  method: string
}

/** Cupo disponible para un paquete en una fecha concreta. */
export async function availableQuota(pkg: Package, date: string): Promise<number> {
  const reservations = await db.reservations
    .where('packageId')
    .equals(pkg.id)
    .toArray()
  const used = reservations
    .filter((r) => r.date === date && r.status === 'confirmada')
    .reduce((sum, r) => sum + r.partySize, 0)
  return Math.max(0, pkg.quota - used)
}

export async function createReservationWithPayment(
  input: ReservationInput,
): Promise<Reservation> {
  const total = input.pkg.price * input.partySize
  const reservation: Reservation = {
    id: id(),
    touristId: input.touristId,
    packageId: input.pkg.id,
    communityId: input.pkg.communityId,
    date: input.date,
    partySize: input.partySize,
    status: 'confirmada',
    totalAmount: total,
    contactName: input.contactName,
    contactPhone: input.contactPhone,
    notes: input.notes,
    createdAt: ts(),
  }
  const charge =
    input.paymentType === 'anticipado'
      ? Math.round(total * (input.depositPercent / 100) * 100) / 100
      : total

  await db.transaction('rw', [db.reservations, db.payments], async () => {
    await db.reservations.add(reservation)
    await db.payments.add({
      id: id(),
      reservationId: reservation.id,
      amount: charge,
      method: input.method,
      status: 'completado',
      type: input.paymentType,
      createdAt: ts(),
    })
  })

  const community = await db.communities.get(input.pkg.communityId)
  const tourist = await db.users.get(input.touristId)
  await notify(
    input.touristId,
    'reserva_confirmada',
    'Reserva confirmada',
    `Tu reserva para "${input.pkg.title}" está confirmada.`,
    { reservationId: reservation.id },
  )
  if (community) {
    await notify(
      community.adminId,
      'reserva_confirmada',
      'Nueva reserva',
      `${tourist?.name ?? 'Un turista'} reservó "${input.pkg.title}" (${input.partySize} pers.).`,
      { reservationId: reservation.id },
    )
  }
  return reservation
}

export async function cancelReservation(
  reservationId: string,
  title: string,
  reason: string,
): Promise<void> {
  const reservation = await db.reservations.get(reservationId)
  if (!reservation) return

  const payment = await db.payments
    .where('reservationId')
    .equals(reservationId)
    .first()

  await db.transaction(
    'rw',
    [db.reservations, db.payments, db.refunds],
    async () => {
      await db.reservations.update(reservationId, {
        status: 'cancelada',
        cancellationTitle: title,
        cancellationReason: reason,
      })
      if (payment) {
        await db.payments.update(payment.id, { status: 'reembolsado' })
        await db.refunds.add({
          id: id(),
          paymentId: payment.id,
          reservationId,
          amount: payment.amount,
          status: 'emitido',
          reason,
          createdAt: ts(),
        })
      }
    },
  )

  const pkg = await db.packages.get(reservation.packageId)
  await notify(
    reservation.touristId,
    'reserva_cancelada',
    `Reserva cancelada: ${title}`,
    `Tu reserva de "${pkg?.title ?? 'paquete'}" fue cancelada. ${
      payment ? `Se emitió un reembolso de $${payment.amount}. ` : ''
    }Motivo: ${reason}`,
    { reservationId },
  )
}

// ---- Mensajería ----------------------------------------------
export async function sendMessage(
  reservationId: string,
  senderId: string,
  body: string,
): Promise<void> {
  await db.messages.add({
    id: id(),
    reservationId,
    senderId,
    body,
    createdAt: ts(),
  })
  const reservation = await db.reservations.get(reservationId)
  if (!reservation) return
  const community = await db.communities.get(reservation.communityId)
  // Notifica a la contraparte
  const recipientId =
    senderId === reservation.touristId
      ? community?.adminId
      : reservation.touristId
  const sender = await db.users.get(senderId)
  if (recipientId && recipientId !== senderId) {
    await notify(
      recipientId,
      'mensaje_nuevo',
      'Nuevo mensaje',
      `${sender?.name ?? 'Alguien'}: ${body.slice(0, 60)}`,
      { reservationId },
    )
  }
}
