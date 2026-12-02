import { addDays, format } from 'date-fns'
import type { SagaDB } from './db'
import { hashPassword } from './db'
import type {
  Activity,
  Community,
  Package,
  ProviderMembership,
  Reservation,
  Payment,
  User,
} from '../types'

// ============================================================
// SAGA TCO — Datos semilla (primer arranque)
// ============================================================

// Fecha de referencia de los datos semilla: 30 de noviembre de 2026, 10:00 (hora local).
// Las fechas de creación y las fechas de los paquetes se calculan a partir de ella.
const now = new Date(2026, 10, 30, 10, 0, 0)
const iso = (d: Date) => d.toISOString()
const day = (offset: number) => format(addDays(now, offset), 'yyyy-MM-dd')
const ago = (days: number) => iso(addDays(now, -days))

const PW = hashPassword('demo1234')

export async function seedDatabase(db: SagaDB): Promise<void> {
  // ---- Usuarios -------------------------------------------------
  const users: User[] = [
    {
      id: 'u-admin',
      email: 'admin@saga.com',
      passwordHash: PW,
      role: 'admin',
      name: 'Eduardo Membora',
      createdAt: ago(60),
    },
    {
      id: 'u-admin2',
      email: 'admin.guna@saga.com',
      passwordHash: PW,
      role: 'admin',
      name: 'Iguaibilikinya Pérez',
      createdAt: ago(58),
    },
    {
      id: 'u-admin3',
      email: 'admin.ngabe@saga.com',
      passwordHash: PW,
      role: 'admin',
      name: 'Nidia Jiménez',
      createdAt: ago(55),
    },
    {
      id: 'u-prov',
      email: 'proveedor@saga.com',
      passwordHash: PW,
      role: 'proveedor',
      name: 'Lucía Cunampia',
      businessName: 'Tejidos de Drua',
      businessDescription:
        'Cestería tradicional en chunga y wérregue, tinturada con tintes naturales.',
      createdAt: ago(40),
    },
    {
      id: 'u-prov2',
      email: 'mateo@saga.com',
      passwordHash: PW,
      role: 'proveedor',
      name: 'Mateo Opua',
      businessName: 'Río Vivo Expediciones',
      businessDescription: 'Recorridos en cayuco y senderos de selva guiados.',
      createdAt: ago(38),
    },
    {
      id: 'u-prov3',
      email: 'sofia@saga.com',
      passwordHash: PW,
      role: 'proveedor',
      name: 'Sofía Tigre',
      businessName: 'Cocina de Fogón',
      businessDescription: 'Gastronomía emberá: patacón, sábalo ahumado y chicha.',
      createdAt: ago(35),
    },
    {
      id: 'u-prov4',
      email: 'kantule@saga.com',
      passwordHash: PW,
      role: 'proveedor',
      name: 'Olonibiginya Kantule',
      businessName: 'Molas de Cartí',
      businessDescription: 'Molas cosidas a mano con técnica de aplicación inversa.',
      createdAt: ago(33),
    },
    {
      id: 'u-prov5',
      email: 'bbuilgwa@saga.com',
      passwordHash: PW,
      role: 'proveedor',
      name: 'Demetrio Bukota',
      businessName: 'Chácaras Ngäbe',
      businessDescription: 'Bolsos de fibra de pita y talleres de tejido.',
      createdAt: ago(30),
    },
    // ---- Turistas ----
    {
      id: 'u-tur',
      email: 'turista@saga.com',
      passwordHash: PW,
      role: 'turista',
      name: 'Camila Restrepo',
      interests: ['artesania', 'naturaleza'],
      favoriteRegion: 'Darién',
      createdAt: ago(20),
    },
    {
      id: 'u-tur2',
      email: 'james@saga.com',
      passwordHash: PW,
      role: 'turista',
      name: 'James Walker',
      interests: ['aventura', 'ceremonia'],
      createdAt: ago(15),
    },
  ]

  // ---- Comunidades ---------------------------------------------
  const communities: Community[] = [
    {
      id: 'c-embera',
      adminId: 'u-admin',
      name: 'Emberá Drua',
      region: 'Darién',
      description:
        'Comunidad emberá a orillas del río Chagres. Vida en cayuco, cestería de chunga y danzas ancestrales rodeadas de selva tropical.',
      photo: '🌺',
      language: 'Emberá',
      maxQuota: 12,
      paymentPolicy: 'anticipado',
      depositPercent: 40,
      cancellationPolicy:
        'Reembolso del 100% del abono si se cancela con más de 7 días de anticipación.',
      createdAt: ago(60),
    },
    {
      id: 'c-guna',
      adminId: 'u-admin2',
      name: 'Cartí Sugdup',
      region: 'Guna Yala',
      description:
        'Isla guna en el archipiélago de San Blas. Molas de colores, cabañas sobre el mar turquesa y navegación entre cayos.',
      photo: '🐚',
      language: 'Dulegaya',
      maxQuota: 16,
      paymentPolicy: 'anticipado',
      depositPercent: 50,
      cancellationPolicy:
        'Reembolso del 70% del abono hasta 5 días antes de la fecha reservada.',
      createdAt: ago(58),
    },
    {
      id: 'c-ngabe',
      adminId: 'u-admin3',
      name: 'Soloy',
      region: 'Ngäbe-Buglé',
      description:
        'Poblado ngäbe en las montañas de Chiriquí. Cascadas, balsería, cacao orgánico y tejido de chácaras de pita.',
      photo: '⛰️',
      language: 'Ngäbere',
      maxQuota: 10,
      paymentPolicy: 'completo',
      depositPercent: 100,
      cancellationPolicy:
        'Reembolso del 100% hasta 10 días antes; 50% entre 10 y 3 días.',
      createdAt: ago(55),
    },
  ]

  // ---- Afiliaciones --------------------------------------------
  const memberships: ProviderMembership[] = [
    {
      id: 'm-prov-embera',
      providerId: 'u-prov',
      communityId: 'c-embera',
      status: 'aprobada',
      requestedAt: ago(40),
      resolvedAt: ago(39),
    },
    {
      id: 'm-prov2-embera',
      providerId: 'u-prov2',
      communityId: 'c-embera',
      status: 'aprobada',
      requestedAt: ago(38),
      resolvedAt: ago(37),
    },
    {
      id: 'm-prov3-embera',
      providerId: 'u-prov3',
      communityId: 'c-embera',
      status: 'pendiente',
      requestedAt: ago(2),
      message: 'Quiero ofrecer experiencias gastronómicas para los visitantes.',
    },
    {
      id: 'm-prov4-guna',
      providerId: 'u-prov4',
      communityId: 'c-guna',
      status: 'aprobada',
      requestedAt: ago(33),
      resolvedAt: ago(32),
    },
    {
      id: 'm-prov5-ngabe',
      providerId: 'u-prov5',
      communityId: 'c-ngabe',
      status: 'aprobada',
      requestedAt: ago(30),
      resolvedAt: ago(29),
    },
  ]

  // ---- Actividades ---------------------------------------------
  const activities: Activity[] = [
    {
      id: 'a-cesteria',
      providerId: 'u-prov',
      communityId: 'c-embera',
      title: 'Taller de cestería en chunga',
      description:
        'Aprende a tejer una canasta con fibra de chunga junto a maestras tejedoras, usando tintes naturales de jagua y achiote.',
      duration: '3 horas',
      price: 35,
      photos: [],
      category: 'artesania',
      capacity: 8,
      status: 'aprobada',
      createdAt: ago(36),
    },
    {
      id: 'a-jagua',
      providerId: 'u-prov',
      communityId: 'c-embera',
      title: 'Pintura corporal de jagua',
      description:
        'Diseños tradicionales kipará con tinte de jagua aplicados a mano. Una experiencia de identidad y arte efímero.',
      duration: '1 hora',
      price: 18,
      photos: [],
      category: 'ceremonia',
      capacity: 10,
      status: 'aprobada',
      createdAt: ago(34),
    },
    {
      id: 'a-cayuco',
      providerId: 'u-prov2',
      communityId: 'c-embera',
      title: 'Travesía en cayuco por el Chagres',
      description:
        'Navegación en piragua de madera por el río Chagres hasta una cascada escondida en la selva.',
      duration: 'Medio día',
      price: 45,
      photos: [],
      category: 'aventura',
      capacity: 6,
      status: 'aprobada',
      createdAt: ago(33),
    },
    {
      id: 'a-sendero',
      providerId: 'u-prov2',
      communityId: 'c-embera',
      title: 'Sendero de plantas medicinales',
      description:
        'Caminata guiada por el botánico de la comunidad para conocer plantas curativas y su uso ancestral.',
      duration: '2 horas',
      price: 25,
      photos: [],
      category: 'naturaleza',
      capacity: 12,
      status: 'aprobada',
      createdAt: ago(31),
    },
    {
      id: 'a-danza',
      providerId: 'u-prov2',
      communityId: 'c-embera',
      title: 'Danza y música tradicional',
      description:
        'Presentación de danzas emberá con flautas y tambores, con invitación a participar.',
      duration: '1.5 horas',
      price: 20,
      photos: [],
      category: 'ceremonia',
      capacity: 20,
      status: 'aprobada',
      createdAt: ago(30),
    },
    {
      id: 'a-fogon',
      providerId: 'u-prov',
      communityId: 'c-embera',
      title: 'Almuerzo de fogón emberá',
      description:
        'Sábalo fresco envuelto en hoja de bijao, patacones y chicha de maíz, cocinado a fuego de leña.',
      duration: '2 horas',
      price: 22,
      photos: [],
      category: 'gastronomia',
      capacity: 16,
      status: 'esperando_aprobacion',
      createdAt: ago(1),
    },
    // ---- Guna ----
    {
      id: 'a-mola',
      providerId: 'u-prov4',
      communityId: 'c-guna',
      title: 'Taller de mola: aplicación inversa',
      description:
        'Cose tu propia mola con la técnica de capas y aplicación inversa que distingue al arte guna.',
      duration: '3 horas',
      price: 40,
      photos: [],
      category: 'artesania',
      capacity: 8,
      status: 'aprobada',
      createdAt: ago(28),
    },
    {
      id: 'a-cayos',
      providerId: 'u-prov4',
      communityId: 'c-guna',
      title: 'Navegación entre cayos de San Blas',
      description:
        'Recorrido en lancha por cayos de arena blanca, piscinas naturales y snorkel sobre arrecife.',
      duration: 'Día completo',
      price: 60,
      photos: [],
      category: 'aventura',
      capacity: 12,
      status: 'aprobada',
      createdAt: ago(26),
    },
    {
      id: 'a-pescado',
      providerId: 'u-prov4',
      communityId: 'c-guna',
      title: 'Pesca artesanal y almuerzo isleño',
      description:
        'Sal a pescar con redes tradicionales y cocina tu captura con coco rallado al estilo guna.',
      duration: 'Medio día',
      price: 38,
      photos: [],
      category: 'gastronomia',
      capacity: 8,
      status: 'aprobada',
      createdAt: ago(24),
    },
    {
      id: 'a-cabana',
      providerId: 'u-prov4',
      communityId: 'c-guna',
      title: 'Noche en cabaña sobre el mar',
      description:
        'Hospedaje en cabaña de caña sobre pilotes, con cena, fogata y relatos de la cosmovisión guna.',
      duration: 'Pernocta',
      price: 55,
      photos: [],
      category: 'naturaleza',
      capacity: 10,
      status: 'aprobada',
      createdAt: ago(22),
    },
    // ---- Ngäbe ----
    {
      id: 'a-chacara',
      providerId: 'u-prov5',
      communityId: 'c-ngabe',
      title: 'Tejido de chácara de pita',
      description:
        'Extrae la fibra de la pita y aprende los nudos del bolso tradicional ngäbe con tintes vegetales.',
      duration: '4 horas',
      price: 30,
      photos: [],
      category: 'artesania',
      capacity: 6,
      status: 'aprobada',
      createdAt: ago(20),
    },
    {
      id: 'a-cascada',
      providerId: 'u-prov5',
      communityId: 'c-ngabe',
      title: 'Cascadas de Soloy',
      description:
        'Caminata a tres cascadas escalonadas con baño en pozas de agua cristalina de montaña.',
      duration: 'Medio día',
      price: 28,
      photos: [],
      category: 'naturaleza',
      capacity: 14,
      status: 'aprobada',
      createdAt: ago(18),
    },
    {
      id: 'a-cacao',
      providerId: 'u-prov5',
      communityId: 'c-ngabe',
      title: 'Ruta del cacao orgánico',
      description:
        'De la mazorca a la taza: cosecha, fermentación y molienda para preparar chocolate caliente ngäbe.',
      duration: '3 horas',
      price: 26,
      photos: [],
      category: 'gastronomia',
      capacity: 12,
      status: 'aprobada',
      createdAt: ago(16),
    },
    {
      id: 'a-balseria',
      providerId: 'u-prov5',
      communityId: 'c-ngabe',
      title: 'Demostración de balsería',
      description:
        'Conoce la balsería, el juego ritual ngäbe, con narración de su significado y simbolismo.',
      duration: '2 horas',
      price: 22,
      photos: [],
      category: 'ceremonia',
      capacity: 20,
      status: 'esperando_aprobacion',
      createdAt: ago(1),
    },
  ]

  // ---- Paquetes ------------------------------------------------
  const futureDates = [day(7), day(14), day(21), day(30)]
  const packages: Package[] = [
    {
      id: 'p-embera-full',
      communityId: 'c-embera',
      title: 'Inmersión Emberá Drua · 1 día',
      description:
        'Un día completo en Emberá Drua: travesía en cayuco, cestería, danza y almuerzo de fogón a orillas del Chagres.',
      activityIds: ['a-cayuco', 'a-cesteria', 'a-danza'],
      dates: futureDates,
      price: 95,
      quota: 10,
      photos: [],
      createdAt: ago(28),
    },
    {
      id: 'p-embera-arte',
      communityId: 'c-embera',
      title: 'Arte y cuerpo Emberá',
      description:
        'Tarde dedicada al arte: pintura de jagua, cestería de chunga y sendero de plantas medicinales.',
      activityIds: ['a-jagua', 'a-cesteria', 'a-sendero'],
      dates: [day(10), day(17), day(24)],
      price: 70,
      quota: 8,
      photos: [],
      createdAt: ago(25),
    },
    {
      id: 'p-guna-islas',
      communityId: 'c-guna',
      title: 'San Blas Esencial · 2 días',
      description:
        'Dos días entre los cayos: navegación, mola, pesca artesanal y pernocta en cabaña sobre el mar.',
      activityIds: ['a-cayos', 'a-mola', 'a-pescado', 'a-cabana'],
      dates: [day(9), day(16), day(23), day(35)],
      price: 180,
      quota: 12,
      photos: [],
      createdAt: ago(21),
    },
    {
      id: 'p-guna-dia',
      communityId: 'c-guna',
      title: 'Cayos de San Blas en un día',
      description:
        'Escapada de un día: navegación entre cayos y almuerzo isleño con pesca artesanal.',
      activityIds: ['a-cayos', 'a-pescado'],
      dates: [day(8), day(15), day(22)],
      price: 90,
      quota: 12,
      photos: [],
      createdAt: ago(19),
    },
    {
      id: 'p-ngabe-montana',
      communityId: 'c-ngabe',
      title: 'Montaña Ngäbe · Cacao y Cascadas',
      description:
        'Aventura de montaña en Soloy: cascadas, ruta del cacao orgánico y tejido de chácara de pita.',
      activityIds: ['a-cascada', 'a-cacao', 'a-chacara'],
      dates: [day(12), day(19), day(26)],
      price: 78,
      quota: 10,
      photos: [],
      createdAt: ago(15),
    },
  ]

  // ---- Reservas + pagos ----------------------------------------
  const reservations: Reservation[] = [
    {
      id: 'r-1',
      touristId: 'u-tur',
      packageId: 'p-embera-full',
      communityId: 'c-embera',
      date: futureDates[0],
      partySize: 2,
      status: 'confirmada',
      totalAmount: 190,
      contactName: 'Camila Restrepo',
      contactPhone: '+507 6123 4567',
      notes: 'Una persona es vegetariana.',
      createdAt: ago(5),
    },
    {
      id: 'r-2',
      touristId: 'u-tur2',
      packageId: 'p-guna-islas',
      communityId: 'c-guna',
      date: day(9),
      partySize: 3,
      status: 'confirmada',
      totalAmount: 540,
      contactName: 'James Walker',
      contactPhone: '+1 305 555 0199',
      createdAt: ago(3),
    },
  ]

  const payments: Payment[] = [
    {
      id: 'pay-1',
      reservationId: 'r-1',
      amount: 76, // 40% de 190
      method: 'Tarjeta •••• 4242',
      status: 'completado',
      type: 'anticipado',
      createdAt: ago(5),
    },
    {
      id: 'pay-2',
      reservationId: 'r-2',
      amount: 270, // 50% de 540
      method: 'Tarjeta •••• 1881',
      status: 'completado',
      type: 'anticipado',
      createdAt: ago(3),
    },
  ]

  await db.transaction(
    'rw',
    [
      db.users,
      db.communities,
      db.providerMemberships,
      db.activities,
      db.packages,
      db.reservations,
      db.payments,
    ],
    async () => {
      await db.users.bulkAdd(users)
      await db.communities.bulkAdd(communities)
      await db.providerMemberships.bulkAdd(memberships)
      await db.activities.bulkAdd(activities)
      await db.packages.bulkAdd(packages)
      await db.reservations.bulkAdd(reservations)
      await db.payments.bulkAdd(payments)
    },
  )
}
