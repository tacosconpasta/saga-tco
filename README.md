# SAGA TCO — Turismo Comunitario

**Sistema Automatizado de Gestión y Comercialización para el Apoyo del Turismo Comunitario de Pequeña Escala en Comunidades Originarias de Panamá.**

SAGA TCO es un prototipo web de alta fidelidad desarrollado con fines académicos. La plataforma conecta a turistas con comunidades originarias y permite reservar experiencias culturales, artesanías y paquetes turísticos gestionados por proveedores locales.

> Este sistema es un prototipo de simulación. La autenticación no utiliza servicios externos y no debe considerarse adecuada para un entorno de producción. Los datos se almacenan localmente en el navegador mediante IndexedDB y se conservan después de recargar la página. La interfaz sigue un enfoque de diseño adaptable, con prioridad para dispositivos móviles.

---

## Requisitos

Para instalar y ejecutar el proyecto en Windows se necesita:

- Windows 10 u 11.
- Una conexión a Internet durante la instalación inicial.
- Node.js en su versión LTS, que incluye el gestor de paquetes `npm`.
- Una terminal de PowerShell o Windows Terminal.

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

Abre una terminal en la carpeta raíz del proyecto y ejecuta:

```powershell
npm install
npm run dev
```

La aplicación estará disponible, de forma predeterminada, en `http://localhost:5173`. Mantén la terminal abierta mientras utilices el sistema. Para detener el servidor, haz click sobre la pestaña de terminal donde escribiste "npm run dev" (para seleccionarla y a su contenido) y presiona `Ctrl+C`.

### Comandos disponibles

```powershell
npm run dev       # Inicia el servidor de desarrollo
```

### Datos de ejemplo

La base de datos se inicializa automáticamente durante el primer arranque. Incluye tres comunidades, aproximadamente seis proveedores, catorce actividades, cinco paquetes y dos reservas con pagos simulados.

Para restablecer los datos, abre las herramientas para desarrolladores del navegador, entra en **Application**, selecciona **IndexedDB** y elimina la base de datos `saga-tco`. También puedes ejecutar la siguiente instrucción en la consola del navegador:

```js
indexedDB.deleteDatabase("saga-tco");
localStorage.clear();
location.reload();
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

---

## Recorrido de aceptación

El siguiente procedimiento permite verificar el flujo principal del sistema. Los cambios se conservan al recargar el navegador.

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
- Tailwind CSS 4 y variables CSS para el sistema de diseño.
- Framer Motion para transiciones y animaciones, y Lucide para los iconos.
- React Hook Form y Zod para formularios y validación.
- Dexie.js, IndexedDB y dexie-react-hooks para persistencia y consultas reactivas.
- date-fns, nanoid y Sonner como utilidades complementarias.

## Estructura del proyecto

```text
src/
  app/              # Protección de rutas según el rol
  components/
    ui/             # Componentes reutilizables de interfaz
    layout/         # Estructuras de página, navegación y notificaciones
    cards/          # Tarjetas de paquetes, comunidades y actividades
  features/
    auth/  communities/  providers/  activities/
    packages/  reservations/  payments/  messaging/
  lib/              # Base de datos, consultas, estado, animaciones y formatos
  pages/            # Páginas generales
  types/            # Modelo de dominio
```

Cada rol dispone de una estructura de navegación propia. Las notificaciones y el menú del perfil se encuentran en la barra superior.

Consulta [`DESIGN_NOTES.md`](./DESIGN_NOTES.md) para obtener información adicional sobre las decisiones de diseño visual.
