import Dexie, { type Table } from 'dexie'
import type {
  User,
  Community,
  ProviderMembership,
  Activity,
  Package,
  Reservation,
  Payment,
  Refund,
  Message,
  AppNotification,
} from '../types'
import { seedDatabase } from './seed'

// ============================================================
// SAGA TCO — Base de datos local (IndexedDB vía Dexie)
// ============================================================

export class SagaDB extends Dexie {
  users!: Table<User, string>
  communities!: Table<Community, string>
  providerMemberships!: Table<ProviderMembership, string>
  activities!: Table<Activity, string>
  packages!: Table<Package, string>
  reservations!: Table<Reservation, string>
  payments!: Table<Payment, string>
  refunds!: Table<Refund, string>
  messages!: Table<Message, string>
  notifications!: Table<AppNotification, string>

  constructor() {
    super('saga-tco')
    this.version(1).stores({
      users: 'id, email, role',
      communities: 'id, adminId, region, name',
      providerMemberships: 'id, providerId, communityId, status',
      activities: 'id, providerId, communityId, status, category',
      packages: 'id, communityId',
      reservations: 'id, touristId, packageId, communityId, status',
      payments: 'id, reservationId, status',
      refunds: 'id, paymentId, reservationId',
      messages: 'id, reservationId, senderId',
      notifications: 'id, userId, read',
    })
  }
}

export const db = new SagaDB()

/** Simple "hash" — NO es seguridad real, solo simulación de prototipo. */
export function hashPassword(plain: string): string {
  return `saga$${btoa(unescape(encodeURIComponent(plain)))}`
}

export function verifyPassword(plain: string, hash: string): boolean {
  return hashPassword(plain) === hash
}

let initPromise: Promise<void> | null = null

/** Inicializa la base y siembra datos en el primer arranque. */
export function initDB(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open()
      const count = await db.users.count()
      if (count === 0) {
        await seedDatabase(db)
      }
    })()
  }
  return initPromise
}
