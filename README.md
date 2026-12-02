# SAGA TCO — Turismo Comunitario

**Sistema Automatizado de Gestión y Comercialización para el Apoyo del Turismo Comunitario de Pequeña Escala en Comunidades Originarias de Panamá.**

SAGA TCO es un prototipo web de alta fidelidad desarrollado con fines académicos. La plataforma conecta a turistas con comunidades originarias y permite reservar experiencias culturales, artesanías y paquetes turísticos gestionados por proveedores locales.

> Este sistema es un prototipo de simulación. La autenticación es propia del sistema, no utiliza servicios externos y no debe considerarse adecuada para un entorno de producción. Los datos se almacenan en una base de datos PostgreSQL local, a la que la interfaz accede mediante una API en ASP.NET Core; ambas se ejecutan en contenedores de Docker. La interfaz sigue un enfoque de diseño adaptable, con prioridad para dispositivos móviles.

---

## Requisitos

Para instalar y ejecutar el proyecto en Windows se necesita:

- Windows 10 u 11.
- Una conexión a Internet durante la instalación inicial.
- Docker Desktop, que ejecuta la base de datos y la API.
- Node.js en su versión LTS, que incluye el gestor de paquetes `npm`. Solo es necesario para trabajar sobre la interfaz con recarga automática; la aplicación completa también se ejecuta únicamente con Docker.
- Una terminal de PowerShell o Windows Terminal.

### Instalación de Docker Desktop en Windows

1. Abre PowerShell o Windows Terminal y ejecuta el siguiente comando:

   ```powershell
   winget install -e --id Docker.DockerDesktop
   ```

2. Reinicia el equipo si el instalador lo solicita y abre **Docker Desktop**. Espera a que indique que el motor está en ejecución.
3. Comprueba la instalación con este comando:

   ```powershell
   docker compose version
   ```

### Instalación de Node.js en Windows

1. Abre PowerShell o Windows Terminal. No es necesario abrir la terminal como administrador en la mayoría de los equipos.
2. Ejecuta el siguiente comando:

   ```powershell
   winget install -e --id OpenJS.NodeJS.LTS
   ```

3. Acepta los términos del instalador si la terminal los solicita y espera a que finalice el proceso.
4. Cierra todas las ventanas de PowerShell o Windows Terminal y abre una nueva. Este paso permite que Windows cargue la actualización de la variable de entorno `PATH`.
5. Comprueba la instalación con estos comandos:

   ```powershell
   node --version
   npm --version
   ```

Si ambos comandos muestran un número de versión, Node.js y `npm` están configurados correctamente. De lo contrario, continua a la siguiente sección "Si salta error".

### Si salta error ('node' No se reconoce como comando)...

El instalador de Node.js normalmente añade de forma automática la carpeta `C:\Program Files\nodejs\` a la variable `PATH`. Si Windows indica que `node` o `npm` no se reconocen como comandos, realiza esta configuración manual:

1. Abre el menú Inicio y busca **Editar las variables de entorno del sistema**.
2. Selecciona **Variables de entorno**.
3. En **Variables del sistema**, selecciona la variable **Path** y pulsa **Editar**.
4. Pulsa **Nuevo** y añade esta ruta:

   ```text
   C:\Program Files\nodejs\
   ```

5. Confirma los cambios en todas las ventanas abiertas.
6. Cierra la terminal, abre una nueva y vuelve a ejecutar `node --version` y `npm --version`.

Si el comando `winget` no está disponible, instala o actualiza **Instalador de aplicación** desde Microsoft Store y repite el procedimiento.

---

## Puesta en marcha

### 1. Variables de entorno

Abre una terminal en la carpeta raíz del proyecto y crea el archivo de variables de entorno a partir del ejemplo. Este paso se realiza una sola vez:

```powershell
Copy-Item .env.example .env.dev
```

Los valores del ejemplo funcionan tal cual en un equipo local. El archivo `.env.dev` no se incluye en el repositorio.

### 2. Base de datos, API y aplicación

Con Docker Desktop en ejecución, ejecuta:

```powershell
docker compose up -d --build
```

El comando construye y levanta tres contenedores:

| Servicio   | Función                                                        | Dirección                       |
| ---------- | -------------------------------------------------------------- | ------------------------------- |
| `saga-db`  | Base de datos PostgreSQL. Conserva los datos en un volumen.    | `localhost:5433`                |
| `saga-api` | API en ASP.NET Core. Crea las tablas y los datos de ejemplo.   | `http://localhost:5054/swagger` |
| `saga-web` | Aplicación compilada, servida por NGINX junto con la API.      | `http://localhost:8080`         |

La aplicación estará disponible en `http://localhost:8080`. La primera construcción tarda algunos minutos.

### 3. Servidor de desarrollo (opcional)

Para modificar la interfaz con recarga automática, mantén los contenedores en ejecución, entra en la carpeta `frontend` y ejecuta:

```powershell
cd frontend
npm install
npm run dev
```

La aplicación estará disponible, de forma predeterminada, en `http://localhost:5173`, y sus peticiones a `/api` se reenvían a la API del contenedor. Mantén la terminal abierta mientras utilices el sistema. Para detener el servidor, haz click sobre la pestaña de terminal donde escribiste "npm run dev" (para seleccionarla y a su contenido) y presiona `Ctrl+C`.

### Comandos disponibles

```powershell
docker compose up -d --build   # Construye y levanta la base de datos, la API y la aplicación
docker compose logs -f saga-api # Muestra el registro de la API
docker compose down            # Detiene los contenedores y conserva los datos
docker compose down -v         # Detiene los contenedores y borra los datos
npm run dev                    # Inicia el servidor de desarrollo de la interfaz (desde la carpeta frontend)
```

### Datos de ejemplo

La API inicializa la base de datos automáticamente durante el primer arranque. Incluye tres comunidades, cinco proveedores, catorce actividades, cinco paquetes y dos reservas con pagos simulados.

Para restablecer los datos, elimina el volumen de la base de datos y vuelve a levantar los contenedores:

```powershell
docker compose down -v
docker compose up -d
```

---

## Credenciales de demostración

La contraseña de todas las cuentas de demostración es **`demo1234`**.

| Rol                        | Correo electrónico   | Funciones disponibles                                           |
| -------------------------- | -------------------- | --------------------------------------------------------------- |
| Administrador de comunidad | `admin@saga.com`     | Administración de Emberá Drua, solicitudes, paquetes y reservas |
| Proveedor local            | `proveedor@saga.com` | Gestión de actividades como proveedor afiliado a Emberá Drua    |
| Turista                    | `turista@saga.com`   | Exploración, reservas, pagos simulados y mensajería             |

La pantalla de inicio de sesión contiene opciones para completar automáticamente las credenciales de cada cuenta.

### Pago simulado

La API incluye una pasarela de pagos simulada: no se realiza ningún cargo real y el número de la tarjeta no se guarda. Se aprueba cualquier tarjeta con formato válido y vencimiento vigente, por ejemplo `4242 4242 4242 4242`, `12/28` y `123`. Para provocar un rechazo, utiliza la tarjeta `4000 0000 0000 0002` (fondos insuficientes) o una fecha de vencimiento pasada.

---

## Recorrido de aceptación

El siguiente procedimiento permite verificar el flujo principal del sistema. Los cambios se conservan al recargar el navegador y son visibles desde cualquier otro navegador conectado a la misma base de datos.

1. Registra una cuenta con el rol **Administrador de comunidad** y crea una comunidad.
2. Cierra la sesión, registra una cuenta con el rol **Proveedor local**, busca la comunidad y solicita la afiliación.
3. Inicia sesión como administrador, abre la notificación, entra en **Solicitudes** y aprueba al proveedor.
4. Inicia sesión como proveedor, entra en **Mis actividades** y crea una actividad. La actividad quedará en estado de revisión.
5. Inicia sesión como administrador, aprueba la actividad desde **Solicitudes** y crea desde **Paquetes** un paquete que la incluya.
6. Registra una cuenta con el rol **Turista**, localiza el paquete, realiza una reserva y completa el pago simulado.
7. Inicia sesión como administrador, abre la reserva desde **Reservas**, intercambia mensajes, cancela la reserva con un título y un motivo, y comprueba el reembolso y la notificación enviada al turista.

---

## Tecnologías principales

- React 19 y TypeScript con configuración estricta.
- Vite 8 para desarrollo y generación de la versión de producción.
- React Router para el enrutamiento y Zustand para el estado de la sesión.
- TanStack Query para las lecturas de la API y su actualización después de cada cambio.
- Tailwind CSS 4 y variables CSS para el sistema de diseño.
- Framer Motion para transiciones y animaciones, y Lucide para los iconos.
- React Hook Form y Zod para formularios y validación.
- ASP.NET Core 10 y Npgsql para la API, con autenticación propia mediante JWT.
- PostgreSQL 17 para la persistencia, con migraciones SQL que la API aplica al arrancar.
- Docker Compose y NGINX para la ejecución y el despliegue.
- date-fns y Sonner como utilidades complementarias.

## Estructura del proyecto

```text
frontend/           # Interfaz en React y Vite
  src/
    app/            # Protección de rutas según el rol
    components/
      ui/           # Componentes reutilizables de interfaz
      layout/       # Estructuras de página, navegación y notificaciones
      cards/        # Tarjetas de paquetes, comunidades y actividades
    features/
      auth/  communities/  providers/  activities/
      packages/  reservations/  payments/  messaging/
    lib/            # Cliente de la API, consultas, estado, animaciones y formatos
    pages/          # Páginas generales
    types/          # Modelo de dominio
  Dockerfile        # Imagen que compila la interfaz y la sirve con NGINX
backend/
  SagaAPI/          # API en ASP.NET Core: controladores, modelos y acceso a datos
  sql/              # Migraciones del esquema y datos de ejemplo
nginx/              # Configuración de NGINX para desarrollo y producción
compose.yaml        # Contenedores de desarrollo
compose.prod.yaml   # Contenedores de producción
```

La interfaz no accede a la base de datos: toda lectura pasa por `frontend/src/lib/queries.ts` y toda escritura por `frontend/src/lib/repo.ts`, que llaman a la API. La documentación de la API, sus variables de entorno y el despliegue de producción se encuentra en [`backend/CLAUDE.md`](./backend/CLAUDE.md).

Cada rol dispone de una estructura de navegación propia. Las notificaciones y el menú del perfil se encuentran en la barra superior.

Consulta [`DESIGN_NOTES.md`](./DESIGN_NOTES.md) para obtener información adicional sobre las decisiones de diseño visual.
