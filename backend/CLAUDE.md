# Project (Backend)

SAGA TCO API — ASP.NET Core server and PostgreSQL schema behind the SAGA TCO web app
(React + Vite, in `frontend/`). The frontend holds no data of its own: every
read and write goes through this API.

Testing context (non-functional requirements, facts that condition a test, pending test
cases) lives in section 0 of the root `CLAUDE.md`.

Structure and conventions follow the group's other ASP.NET backend (LikidationAPI).
The differences are listed under "Differences from LikidationAPI".

---

## Stack

- Language: C# (.NET 10)
- Framework: ASP.NET Core, OOP controllers
- Database: PostgreSQL 17, accessed with Npgsql (no ORM)
- Auth: JWT signed by this API (HS256). No external identity provider, by project rule
  (root `CLAUDE.md`: authentication must not depend on external services).
- Key libraries: Npgsql, Microsoft.AspNetCore.Authentication.JwtBearer, Swashbuckle (Development only)
- Containers: Docker Compose — `saga-db`, `saga-api`, `saga-web` (NGINX)

---

## Structure

- [SagaAPI/] — the .NET project.
  - [SagaAPI/Controllers] — one controller per module. Those that need to know who is
    calling inherit `Models/Utilities/Autorizacion/ControladorAutenticado`.
  - [SagaAPI/Models/DTOs] — one class per table, plus the enums of its columns.
  - [SagaAPI/Models/Requests] — request bodies, validated with data annotations.
  - [SagaAPI/Models/Responses] — shapes that do not mirror a single table.
  - [SagaAPI/Models/Utilities] — `ControladorAutenticado`, `NombresEnum` and the typed
    outcomes (`Resultado*`) the data layer returns.
  - [SagaAPI/Libraries/BasesDeDatos] — data access, one class per module, all on
    `BaseDatos`. `Migrador` applies the schema at startup.
  - [SagaAPI/Libraries/Autenticacion] — `EmisorTokens`, which signs the session JWT.
  - [SagaAPI/Libraries/Pagos] — `PasarelaSimulada`, the simulated payment gateway.
- [sql/migraciones] — numbered schema migrations. [sql/seeds] — demo data.
- Outside this folder: `compose.yaml`, `compose.prod.yaml`, `nginx/` and `.env.example`
  at the repository root, and `frontend/Dockerfile` (web image).

---

## Database

Tables and column names are in Spanish. `sql/migraciones/001_esquema_inicial.sql` is
the reference; every column constraint is commented there.

| Table | Holds | Notes |
|---|---|---|
| `usuarios` | Accounts of the three roles | `password_hash` is bcrypt from pgcrypto and is never selected into the app |
| `comunidades` | One community per admin | Unique index on `admin_id` |
| `afiliaciones` | Provider → community requests | Partial unique index: one non-rejected row per provider |
| `actividades` | Activities published by providers | Visible to the public only when `aprobada` |
| `paquetes` | Tourist packages of a community | `activo = false` is a withdrawn package; rows are never deleted |
| `paquetes_actividades` | Activities of a package, ordered | Cascades from both sides |
| `paquetes_fechas` | Dates a package is offered | |
| `reservas` | Reservations | `ON DELETE RESTRICT` towards user, package and community |
| `pagos` | One payment per reservation, with what the gateway returned | `transaccion_id`, `codigo_autorizacion`, `marca_tarjeta`, `ultimos_4`, `moneda`. No column holds the card number, holder, expiry or CVC |
| `reembolsos` | Refund issued by a cancellation | |
| `mensajes` | Reservation thread, tourist ↔ admin | |
| `notificaciones` | Per-user notifications | `datos` (jsonb) points at the object: `reservaId`, `actividadId`, `comunidadId` |

Enum-like columns are `varchar` with a `CHECK`. Their values are the lowercase
snake_case names of the C# enums (`EstadoActividad.EsperandoAprobacion` ↔
`esperando_aprobacion`); `NombresEnum` converts both ways with the same policy as the
JSON converter, so the database, the API and the client share one spelling. Adding an
enum member means a migration that widens the `CHECK`.

### Migrations

`Migrador` runs before the API accepts requests: it waits for the database, takes a
PostgreSQL advisory lock, and applies every file of `sql/migraciones` not yet recorded
in `migraciones_aplicadas`, each in its own transaction, in name order. A failed
migration stops the startup.

- To change the schema, add `002_<what>.sql`. Never edit a file that was already applied.
- `sql/seeds` runs only when `DATOS_DEMO=true` **and** `usuarios` is empty.
- The `.sql` files travel next to the assembly (`<Content>` in `SagaAPI.csproj`), so the
  Docker image and `dotnet run` find them in the same place. `SQL_DIR` overrides it.

---

## Authentication and authorization

- `POST /auth/register` and `POST /auth/login` answer `LoginResponse`: the JWT and the
  profile. The token carries the user id in `sub` and lasts `JWT_HORAS_VIGENCIA` hours.
- Passwords are hashed and compared inside PostgreSQL: `crypt(@password, gen_salt('bf', 10))`
  on register, `password_hash = crypt(@password, password_hash)` on login.
- `ControladorAutenticado.RequiereRol(...)` resolves the token against `usuarios` on
  every request. The role and `activo` come from the row, not from the token.
- **The caller's identity is never taken from the request.** No body or query carries
  the id of the acting user; the tourist of a reservation, the author of a message and
  the admin of a community are always the user of the token.
- **A row that belongs to someone else answers 404, not 403.** Ownership is part of the
  `WHERE` of each query (`AND admin_id = @admin_id`), so "not yours" and "does not exist"
  are the same outcome. 403 is reserved for "your role cannot do this at all".

---

## Endpoints

JSON is camelCase with Spanish field names; enums travel as lowercase snake_case text.
Errors of business rules answer plain text in Spanish, ready to show to the user;
validation errors answer the standard `ValidationProblemDetails`. Swagger lists every
route at `http://localhost:5054/swagger` in Development.

| Route | Who | What |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | anyone | Session |
| `GET` / `PUT /auth/me` | session | Own profile |
| `GET /usuarios`, `GET /usuarios/{id}` | session | Directory: only users the caller has a relationship with (see `BaseDatosAuth.ObtenerDirectorioAsync`). Email only for admins. |
| `GET /comunidades`, `GET /comunidades/{id}` | anyone | Public listing |
| `GET /comunidades/mia`, `POST /comunidades`, `PUT`/`DELETE /comunidades/{id}` | admin | Own community. Second one is 409. Delete is 409 with reservations. |
| `GET /comunidades/{id}/actividades` | anyone | Approved only; every state for that community's admin |
| `GET /comunidades/{id}/paquetes` | anyone | Packages on offer |
| `GET /comunidades/{id}/afiliaciones`, `/reservas`, `/ingresos` | its admin | 404 for anyone else |
| `GET /afiliaciones/mias`, `POST /afiliaciones`, `DELETE /afiliaciones/{id}` | proveedor | One live membership; a second request is 409 |
| `PUT /afiliaciones/{id}/resolucion` | admin | `aprobada` or `rechazada`, only from `pendiente` |
| `GET /actividades` | anyone | Approved activities |
| `GET /actividades/mias`, `POST /actividades`, `PUT`/`DELETE /actividades/{id}` | proveedor | Needs an approved membership (409 without). Any edit returns it to `esperando_aprobacion`. |
| `PUT /actividades/{id}/resolucion` | admin | Approve or reject |
| `GET /paquetes`, `GET /paquetes/{id}`, `GET /paquetes/{id}/disponibilidad?fecha=` | anyone | By id also returns withdrawn packages (`activo: false`) |
| `POST /paquetes`, `PUT`/`DELETE /paquetes/{id}` | admin | `DELETE` withdraws, it does not delete |
| `GET /reservas/mias`, `POST /reservas` | turista | `POST` charges the card in the gateway and creates reservation + payment; 409 without quota, 402 when the gateway declines |
| `GET /reservas/agenda` | admin, proveedor | Calendar of confirmed reservations |
| `GET /reservas/{id}`, `/pago`, `/reembolso`, `/mensajes`, `POST /reservas/{id}/mensajes` | its tourist or its admin | 404 for anyone else |
| `POST /reservas/{id}/cancelacion` | admin | Cancels, refunds and notifies; 409 unless `confirmada` |
| `GET /notificaciones`, `PUT /notificaciones/{id}/leida`, `PUT /notificaciones/leidas` | session | Own notifications |

Rules that are easy to break:

- **Money is computed on the server.** `POST /reservas` carries no amount: the total is
  the package price × people, and the charge is the community's `porcentaje_abono` when
  the tourist chose `anticipado`. Both are read in the same transaction that writes them.
- **The gateway decides the charge, and only its answer is stored.** `POST /reservas`
  carries the card (`tarjeta`: `numero`, `titular`, `vencimiento` as `MM/AA`, `cvc`).
  `PasarelaSimulada.Cobrar` approves any well-formed card, and declines an expired one and
  the test card `4000 0000 0000 0002` (insufficient funds). It runs inside the
  transaction, after the quota check and before any write, so a declined charge leaves
  no reservation and no payment and answers 402 with the reason. It adds no delay: the
  response time of `POST /reservas` is the real processing time. The card never reaches
  a table or a log; `pagos.metodo` (`Tarjeta •••• 4242`) is built by the server.
- **Quota is checked under a lock.** `BaseDatosReservas.CrearAsync` takes `FOR UPDATE`
  on the package row, so two simultaneous reservations are applied one after the other.
  Availability counts only `confirmada` reservations, which is why cancelling frees quota
  without any extra write.
- **Notifications are written inside the transaction of the change that causes them**
  (`BaseDatos.NotificarAsync`). There is no endpoint to create one.
- **A package keeps an activity that went back to review.** `PUT /paquetes/{id}` requires
  new activities to be approved but keeps the ones the package already had, so editing a
  price does not silently drop an activity its provider is correcting.
- **Activities under review stay hidden.** Every public read filters on `aprobada`; the
  override depends on the caller being that community's admin, never on a parameter.

---

## Development Environment

### Environment Variables

`.env.dev` for development and `.env.prod` for production, both created from
`.env.example` at the repository root and both ignored by git.

| Variable | Para qué |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Development` enables Swagger and JWT error details. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Read by the `saga-db` container to create the database on first start. |
| `DATABASE_URL` | Npgsql connection string of the API. Host is the compose service name (`saga-db`); the password must match `POSTGRES_PASSWORD`. |
| `JWT_SECRET` | Signing key of the session tokens, at least 32 characters. Outside `Development` the API refuses to start with the example value. |
| `JWT_HORAS_VIGENCIA` | Optional. Session length in hours, 168 by default. |
| `DATOS_DEMO` | `true` seeds the demo data into an empty database. |
| `SQL_DIR` | Optional. Folder holding `migraciones/` and `seeds/`; by default `sql/` next to the assembly. |
| `APP_DOMAIN`, `CERTS_PATH` | Production only. Domain served by NGINX and host path of `fullchain.pem` / `privkey.pem`. Both are required by `compose.prod.yaml`. |

### Containerization

Two compose files at the repository root, one per environment, as in LikidationAPI.

- `compose.yaml` — development; what plain `docker compose up -d --build` loads.
  `saga-db` is published on host port 5433, `saga-api` on 5054 (Swagger, and the target
  of the Vite proxy of `npm run dev`, run inside `frontend/`), `saga-web` on 8080. Data lives in the
  `saga-db-data` volume; `docker compose down -v` deletes it.
- `compose.prod.yaml` — production, with its own project name (`saga-prod`). It must be
  named explicitly:

  ```
  docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
  docker compose -f compose.prod.yaml down
  ```

  Only `saga-web` publishes ports (80 and 443). The API uses `expose`, not `ports`:
  **`Program.cs` depends on this**, because it trusts `X-Forwarded-Proto` from any proxy,
  which is only safe while the API cannot be reached directly. The database publishes
  nothing.

`saga-web` is NGINX serving the compiled React app (`frontend/Dockerfile`, built with `frontend/` as context)
and proxying `/api/` to `saga-api`, stripping the prefix: the browser calls
`/api/auth/login` and the API sees `/auth/login`. Browser and API share one origin, so
the API configures no CORS. `nginx/nginx.dev.conf` is a complete `nginx.conf` in clear
HTTP; `nginx/nginx.prod.conf.template` is an `envsubst` template that terminates TLS and
redirects port 80.

Running the API outside Docker: start only the database (`docker compose up -d saga-db`)
and run `dotnet run --project SagaAPI` with `DATABASE_URL` pointing at
`Host=localhost;Port=5433;...` and `JWT_SECRET` set in the environment.

---

## Development Patterns

- **Data layer returns typed outcomes, not bools.** When a write can fail for more than
  one expected reason, it returns a `Resultado*` enum and the controller maps it to
  404 / 409 / 400 with a `switch`. A bool with two causes forces one answer for both.
- **Expected failures are outcomes; unexpected ones are exceptions.** The data layer does
  not catch what it cannot handle: the exception reaches `UseExceptionHandler`, is logged,
  and the client receives a 500 `ProblemDetails`. It catches only the PostgreSQL errors
  that mean something (`UniqueViolation`, `ForeignKeyViolation`).
- **Every write that touches more than one row is one transaction.**
- **One reader per entity.** Each class has a single column list (`ColumnasReserva`,
  `SeleccionPaquete`) and a single mapper, so the listing, the detail and the answer of
  a write return the same shape.
- **`numeric` columns are `float` in DTOs and responses**, read with `GetDecimal()` and
  cast. Amounts are computed in `decimal` and stored as `numeric(10,2)`.
- **Collections are never null** in a response; absence is `[]`.
- **Enums in a request body are nullable** (`TipoPago?`) so `[Required]` can tell
  "missing" from the first member.
- **Every endpoint declares its responses** with `[ProducesResponseType]`.
- Naming: Spanish for tables, DTOs, routes and members; `PascalCase` in C#.

### Comments

- Don't decorate in-method comments with "---" or any other decoration, just text. The
  only separators are the section rulers between groups of methods in the data classes.
- Use `<summary>` for classes and public methods in Utilities and Libraries, with
  parameters and return value where they are not obvious.
- For Controllers, a simple comment above each action: its route, and what a caller
  would not guess from the signature.
- Comments describe the code as it is: no references to a request, to earlier versions,
  or to time ("now", "new", "recently").

---

## Differences from LikidationAPI

- **No Supabase.** The API issues and validates its own JWT (`EmisorTokens`).
- **One connection pool.** `NpgsqlDataSource` is registered once and injected into every
  `BaseDatos*`, instead of one pool per class.
- **Migrations run at startup** (`Migrador`) instead of by hand with `psql`.
- **The data layer lets unexpected exceptions through** instead of logging and returning
  `false` or `null` (see Development Patterns).
- **Explicit namespaces** (`SagaAPI.Models.DTOs`, ...) with `GlobalUsings.cs`.
- **The database is a compose service** with a local volume, not a remote instance.
- **NGINX also serves the frontend**, and the API hangs from `/api`.
