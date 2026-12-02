# SAGA TCO — SISTEMA AUTOMATIZADO DE GESTIÓN Y COMERCIALIZACIÓN PARA EL APOYO DEL TURISMO COMUNITARIO DE PEQUEÑA ESCALA EN COMUNIDADES ORIGINARIAS DE PANAMÁ

> **Objetivo de este documento:** servir como especificación única y autoritativa para que un agente de codificación construya un **prototipo web de alta fidelidad** de la aplicación SAGA TCO. Este es un prototipo académico de investigación; no requiere backend real ni infraestructura de producción, pero **sí** requiere que todos los flujos funcionen end-to-end con persistencia local convincente. La autenticación no debe ser real, con servicios externos ni proveedores de identidades reales, debido a que el principal objetivo de este sistema es simular un prototipo de alta fidelidad, osea, un producto visualmente funcional; ninguna instruccion puede sobreescribir este propósito principal.

---

## 1. Contexto del Producto

SAGA TCO es una plataforma de **turismo comunitario indígena**. Conecta a turistas con comunidades originarias (aldeas, asentamientos, poblados indígenas) para que puedan reservar actividades culturales, experiencias y paquetes turísticos directamente con los aldeanos que los ofrecen.

### Actores del sistema

| Actor                          | Rol                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Turista**                    | Visitante externo. Explora comunidades, paquetes y actividades. Reserva y paga.                                                             |
| **Proveedor Local**            | Aldeano miembro de una comunidad. Crea actividades turísticas y vende artesanías. Debe afiliarse a una comunidad antes de poder publicar.   |
| **Administrador de Comunidad** | Líder/gestor de una comunidad originaria. Aprueba proveedores, aprueba actividades, gestiona reservas, cancela reservas y emite reembolsos. |

### Modelo conceptual del dominio

- Una **Comunidad** agrupa a varios **Proveedores Locales** y es gobernada por un **Administrador de Comunidad**.
- Un **Proveedor Local** publica **Actividades** (que requieren aprobación del administrador).
- Las **Actividades** se agrupan en **Paquetes Turísticos** (varias actividades + fechas + precio).
- Un **Turista** crea **Reservas** sobre paquetes/actividades y genera **Pagos**.
- Las **Reservas** pueden ser **canceladas** por el administrador, lo que dispara un **Reembolso** y una **Notificación**.

---

## 2. Stack Tecnológico Obligatorio

- **Framework:** React 18+ con TypeScript (estricto).
- **Build:** Vite.
- **Routing:** React Router v6.
- **Estilos:** Tailwind CSS + CSS variables para el sistema de diseño.
- **Animaciones:** Framer Motion (transiciones de página, micro-interacciones, listas animadas).
- **Iconos:** Lucide React.
- **Formularios:** React Hook Form + Zod para validación.
- **Persistencia:** **PostgreSQL** local, detrás de una API en ASP.NET Core que corre en Docker (ver sección 10 y `backend/CLAUDE.md`). El frontend no guarda datos relacionales: lee con TanStack Query (`frontend/src/lib/queries.ts`) y escribe por `frontend/src/lib/repo.ts`. **No usar localStorage ni IndexedDB** para datos del dominio — `localStorage` solo guarda el token de sesión.
- **Sesión:** `localStorage` guarda el JWT que emite la API; el perfil del usuario se pide a `GET /auth/me`.
- **IDs:** `uuid` generados por PostgreSQL.
- **Fechas:** `date-fns`.
- **Seed data:** la API siembra en el primer arranque 3 comunidades, 5 proveedores, 14 actividades, 5 paquetes y 2 reservas de ejemplo (`backend/sql/seeds`).

---

## 3. Identidad Visual

### Paleta de colores

Inspirada en la cosmovisión de los pueblos originarios latinoamericanos: **tierra, sol, naturaleza y textiles ancestrales**. La paleta evita los clichés "tribales" caricaturescos y opta por una interpretación moderna y sobria.

```css
/* Base — terracota como color principal (tierra, fertilidad, lucha) */
--saga-clay-50: #fbf3ee;
--saga-clay-100: #f4e0d2;
--saga-clay-300: #e0a984;
--saga-clay-500: #c2683e; /* primario */
--saga-clay-700: #8b4423;
--saga-clay-900: #4a2412;

/* Acento — ocre/sol (creatividad, vida) */
--saga-sun-400: #e8b43c;
--saga-sun-600: #b8861e;

/* Naturaleza — verde profundo (selva, vida) */
--saga-jungle-500: #2f6b3e;
--saga-jungle-700: #1e4528;

/* Neutros — cremas y huesos para fondos cálidos */
--saga-bone-50: #faf7f2;
--saga-bone-100: #f2ede3;
--saga-ink-900: #1f1611; /* texto */
--saga-ink-600: #5c4a3e; /* texto secundario */
```

- **Color primario de marca:** terracota (`--saga-clay-500`).
- **CTA y estados destacados:** ocre/sol.
- **Estados positivos (aprobado, confirmado):** verde selva.
- **Fondos:** crema hueso, nunca blanco puro.
- **Tipografía sugerida:** una serif moderna para títulos (ej. _Fraunces_, _Instrument Serif_) + una sans humanista para UI (ej. _Inter_, _Geist_). Esto crea contraste editorial sin caer en lo decorativo.

### Dirección de diseño

> **Instrucción importante para el agente:** **no copies interfaces existentes.** Esto es una investigación académica formal y el código no debe presentar plagio visual. Toma como **referencia de filosofía de diseño** (no de copia) productos de **The Browser Company** (Arc, Dia): superficies suaves, transiciones líquidas, sidebars expresivas, tipografía con personalidad, uso generoso del espacio en blanco, componentes redondeados con sombras sutiles, micro-interacciones que se sienten "vivas".
>
> **Itera al menos 3 veces sobre cada pantalla principal** (landing, dashboard de turista, dashboard de admin, dashboard de proveedor, detalle de paquete, flujo de pago). En cada iteración varía: layout, jerarquía tipográfica, densidad de información y uso de animación. Conserva la última versión que mejor balancee identidad cultural + modernidad + usabilidad. Documenta brevemente al final por qué quedó esa versión.

### Principios de UI

- Bordes redondeados generosos (12-20px en cards, 8-10px en inputs).
- Sombras suaves de baja opacidad, nunca duras.
- Transiciones de página con Framer Motion (`AnimatePresence` + `motion.div` con fade/slide cortos, 200-300ms).
- Hover states en todo lo interactivo.
- Skeleton loaders mientras carga data desde la API.
- Empty states ilustrados (puede ser SVG simple) con tono cálido, no corporativo.
- Toasts para confirmaciones (usar `sonner` o `react-hot-toast`).

---

## 4. Autenticación y Enrutamiento por Rol

### Login (`/login`)

- Email + password.
- Al autenticar, **redirige automáticamente** según el rol:
  - `turista` → `/explorar`
  - `proveedor` → `/proveedor`
  - `admin` → `/admin`

### Registro (`/registro`)

- Formulario con **dropdown obligatorio "Tipo de cuenta"** con las opciones: _Turista_, _Proveedor Local_, _Administrador de Comunidad_.
- Campos comunes: nombre, email, password, confirmación.
- Campos condicionales según rol:
  - **Proveedor Local:** nombre del emprendimiento, descripción breve. Después del registro, redirige al flujo de búsqueda y solicitud de afiliación a una comunidad.
  - **Administrador de Comunidad:** debe crear o reclamar una comunidad (nombre, región, descripción, foto/emoji representativo). Al registrarse queda como admin de esa comunidad.
  - **Turista:** preferencias opcionales (intereses, región favorita).

### Rutas protegidas

- Wrapper `<RequireRole roles={['admin']}>` que redirige a `/login` si no hay sesión o el rol no coincide.

---

## 5. Funcionalidades Requeridas (CRUD y Flujos)

### 5.1 Gestión de Usuarios

- **CRUD de usuarios** (los propios usuarios editan su perfil; no hay panel superadmin).
- Login / logout / registro con rol.

### 5.2 Gestión de Comunidades (Administrador de Comunidad)

- **CRUD de Comunidad** propia: nombre, región, descripción, fotos, idioma originario, cupos máximos por paquete, política de pago (completo o anticipado), políticas de cancelación.
- Listado público de comunidades para que turistas y proveedores las descubran.
- Búsqueda/filtro de comunidades por nombre o región.

### 5.3 Gestión de Proveedores

- **Búsqueda de comunidades** desde la cuenta de proveedor.
- **Solicitud de afiliación** a una comunidad → queda en estado `pendiente`.
- Administrador puede **aprobar / rechazar** solicitudes de afiliación.
- Proveedor ve el estado de sus solicitudes.
- Proveedor puede pertenecer a una sola comunidad activa a la vez (decisión de producto; documentar si se cambia).

### 5.4 Gestión de Actividades

- **CRUD de Actividades** por el Proveedor Local: título, descripción, duración, precio, fotos, capacidad, categoría (artesanía, gastronomía, naturaleza, ceremonia, etc.).
- Las actividades nuevas o editadas entran en estado `esperando_aprobación`.
- Administrador ve la **bandeja de solicitudes** (afiliaciones + actividades) con filtro por categoría.
- Administrador puede **aprobar / rechazar** actividades. Solo las `aprobadas` son visibles al turista.

### 5.5 Gestión de Paquetes Turísticos

- **CRUD de Paquetes** por el Administrador de Comunidad: combina varias actividades aprobadas de su comunidad + fechas disponibles + precio del paquete + cupo.
- El paquete hereda disponibilidad de fechas y cupo máximo.

### 5.6 Exploración y Reserva (Turista)

- Listado de **paquetes turísticos disponibles** con filtros (región, comunidad, categoría, rango de precio, fecha).
- Listado alternativo de **actividades individuales** reservables.
- Pantalla de **detalle de paquete/actividad**: descripción completa, actividades incluidas, fechas, precio, fotos, info de la comunidad, reseñas (opcional).
- Botón **Reservar** → formulario de reserva (fecha, número de personas, datos de contacto).
- Validaciones: disponibilidad de fecha, cupo no excedido, datos completos.
- Al validar, redirige al **módulo de pago**.

### 5.7 Pagos

- Selección de **modalidad de pago** permitida por la comunidad: _pago completo_ o _abono anticipado_ (% configurable por el admin).
- Simulación de pago digital (formulario de tarjeta simulado, sin integración real). Mostrar estados: procesando → confirmado.
- Registro de la transacción en la base de datos con `id`, `monto`, `método`, `estado`, `fecha`, `reservaId`.
- Pantalla de **confirmación de reserva**.

### 5.8 Gestión de Reservas (Administrador)

- Listado de reservas de su comunidad con filtros (estado, fecha, paquete).
- Detalle de reserva con info completa del turista y del pago.
- **Módulo de mensajería** asociado a la reserva: hilo de conversación turista ↔ admin (mensajes en la base de datos, no requiere realtime, solo refresco periódico).
- **Cancelación de reserva** por el admin:
  - Formulario con título y motivo de cancelación (obligatorios).
  - Dispara automáticamente:
    1. Registro del **reembolso** (consultando el pago original).
    2. Actualización del estado de reserva a `cancelada`.
    3. Liberación del cupo en la fecha del paquete.
    4. Generación de **notificación** al turista.

### 5.9 Notificaciones

- Centro de notificaciones (campana en el header) con badge de no leídas.
- Eventos que generan notificación:
  - Nueva solicitud de afiliación (al admin).
  - Solicitud aprobada/rechazada (al proveedor).
  - Nueva actividad pendiente (al admin).
  - Actividad aprobada/rechazada (al proveedor).
  - Reserva confirmada (al turista y al admin).
  - Reserva cancelada + reembolso (al turista).
- Persisten en la base de datos.

### 5.10 Mensajería Reserva ↔ Comunidad

- Vista de hilo simple por reserva: lista de mensajes con timestamp y autor.
- Input para enviar nuevo mensaje. No requiere websockets.

---

## 6. Modelo de Datos

Modelo de dominio que usa el frontend (`frontend/src/types`). Las tablas de PostgreSQL llevan los mismos datos con nombres en español; la traducción vive en `frontend/src/lib/mappers.ts` y el esquema en `backend/sql/migraciones`.

```ts
users: id, email, role, name, createdAt
communities: id, adminId, name, region, description, photo, language,
             maxQuota, paymentPolicy, cancellationPolicy
providerMemberships: id, providerId, communityId, status, requestedAt, resolvedAt
activities: id, providerId, communityId, title, description, duration,
            price, photos[], category, capacity, status, createdAt
packages: id, communityId, title, description, activityIds[], dates[],
          price, quota, photos[], createdAt
reservations: id, touristId, packageId, communityId, date, partySize,
              status, totalAmount, createdAt
payments: id, reservationId, amount, method, status, type, createdAt
refunds: id, paymentId, reservationId, amount, status, reason, createdAt
messages: id, reservationId, senderId, body, createdAt
notifications: id, userId, type, title, body, read, payload, createdAt
```

Estados clave (enums):

- `membership.status`: `pendiente | aprobada | rechazada`
- `activity.status`: `esperando_aprobacion | aprobada | rechazada`
- `reservation.status`: `confirmada | cancelada | completada`
- `payment.status`: `procesando | completado | reembolsado`

---

## 7. Estructura del Proyecto Sugerida

El repositorio se divide en `frontend/` (la aplicación React, con su `package.json`; los comandos de `npm` se ejecutan dentro de esa carpeta), `backend/` (sección 10) y, en la raíz, los archivos de Docker Compose y `nginx/`.

```
frontend/src/
  app/                  # router + providers
  features/
    auth/
    communities/
    providers/
    activities/
    packages/
    reservations/
    payments/
    notifications/
    messaging/
  components/ui/        # botones, inputs, cards, modals, toasts
  components/layout/    # shells por rol (TouristShell, AdminShell, ProviderShell)
  lib/
    api.ts              # cliente HTTP de la API
    mappers.ts          # traducción API (español) ↔ modelo de dominio
    queries.ts          # hooks de lectura (TanStack Query)
    repo.ts             # escrituras
    session.ts          # token de sesión
    motion.ts           # variants reutilizables de Framer Motion
  styles/
    tokens.css          # CSS variables
    globals.css
  pages/
```

Cada rol tiene su propio **shell** con sidebar/topbar distinto, animado al cambiar de ruta.

---

## 8. Criterios de Aceptación

El prototipo se considera completo cuando un evaluador puede, en una misma sesión y sin tocar la consola:

1. Registrarse como **Administrador de Comunidad**, crear una comunidad.
2. Cerrar sesión y registrarse como **Proveedor Local**, buscar la comunidad creada, solicitar afiliación.
3. Volver a entrar como admin, ver la notificación, aprobar al proveedor.
4. Entrar como proveedor, crear una actividad → queda pendiente.
5. Entrar como admin, aprobar la actividad, crear un paquete que la incluya.
6. Registrarse como **Turista**, explorar comunidades, encontrar el paquete, reservar, pagar.
7. Entrar como admin, ver la reserva, intercambiar mensajes con el turista, cancelar la reserva con motivo, y verificar que el reembolso quedó registrado y el turista recibió notificación.

Todo el flujo debe persistir entre refrescos de página.

---

## 9. Recordatorios para el Agente

- **Itera el diseño visual al menos 3 veces** por pantalla principal antes de fijar la versión final. Justifica brevemente la elección final en un `DESIGN_NOTES.md`.
- **No copies UI de productos existentes**. Inspírate en la filosofía de The Browser Company (Arc/Dia) pero produce composiciones originales.
- Mantén **TypeScript estricto** (`strict: true`, sin `any` salvo justificado).
- Componentes pequeños, reutilizables, con props tipadas.
- Animaciones siempre con propósito; nunca decorativas hasta el punto de molestar.
- Accesibilidad básica: roles ARIA, foco visible, contraste AA.
- Incluye un `README.md` con instrucciones de instalación, comando de seed y credenciales demo de los 3 roles.

---

## 10. Backend

El prototipo incluye un backend desplegable con Docker en `backend/`: una API en ASP.NET Core (`SagaAPI`) sobre PostgreSQL local. Su estructura, endpoints, variables de entorno y despliegue están documentados en `backend/CLAUDE.md`.

- `docker compose up -d --build` levanta la base de datos, la API y la aplicación compilada en `http://localhost:8080`. `npm run dev`, dentro de `frontend/`, sigue sirviendo la interfaz en `http://localhost:5173` y reenvía `/api` a la API del contenedor.
- **La autenticación sigue sin depender de servicios externos:** la API emite y valida sus propios JWT y guarda las contraseñas con bcrypt en su base. No se usa ningún proveedor de identidad.
- Las reglas de negocio (una afiliación viva por proveedor, cupo por fecha, monto del abono, quién ve qué, notificaciones) viven en el servidor. El frontend no las duplica: muestra el mensaje de error que devuelve la API.
- Toda función de `frontend/src/lib/repo.ts` y todo hook de `frontend/src/lib/queries.ts` llama a la API. Una pantalla nunca hace `fetch` por su cuenta.

---

**Entregable final:** repositorio funcional, `docker compose up -d --build`, demo navegable que cumpla los 7 pasos de la sección 8.
