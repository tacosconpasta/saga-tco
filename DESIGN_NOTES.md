# SAGA TCO — Notas de diseño

Documento breve de las decisiones de diseño visual del prototipo. La consigna pedía iterar cada pantalla principal y conservar la versión que mejor balancee **identidad cultural + modernidad + usabilidad**, sin copiar interfaces existentes y tomando como referencia *filosófica* (no de copia) a productos de The Browser Company (Arc/Dia): superficies suaves, transiciones líquidas, tipografía con personalidad y micro-interacciones “vivas”.

## Dirección final

**Editorial cálido + mobile-first.** La app es de uso móvil, así que toda la navegación se resolvió con una **barra inferior flotante** (pill redondeado, frosted, con un indicador deslizante por `layoutId` de Framer Motion). El perfil y el cierre de sesión se movieron a un **menú de avatar** en la top-bar para no saturar la barra inferior, junto al centro de notificaciones (campana con badge).

### Sistema de color

Paleta derivada de tierra, sol, selva y textiles ancestrales, evitando clichés “tribales”:

- **Terracota (`clay`)** como primario — tierra y fertilidad.
- **Ocre/sol (`sun`)** para acentos y CTAs secundarios.
- **Verde selva (`jungle`)** para estados positivos (aprobado/confirmado/pagado).
- **Cremas hueso (`bone`)** como fondos (nunca blanco puro) + **grano sutil** (`saga-grain`) para calidez.
- **Tinta cálida (`ink`)** para tipografía.

Tokens definidos como CSS variables vía `@theme` de Tailwind v4 (`frontend/src/index.css`), expuestos como utilidades (`bg-clay-500`, `text-ink-600`, etc.).

### Tipografía

Contraste editorial: **Fraunces** (serif moderna, con personalidad) para títulos + **Inter** (sans humanista) para UI. Genera jerarquía sin caer en lo decorativo.

### Componentes

- Bordes redondeados generosos (cards 16px, inputs 10px), sombras suaves de baja opacidad (`shadow-soft` / `shadow-lift`), nunca duras.
- **Portadas generativas** (`Cover` + `coverGradient`): en lugar de imágenes externas (que se rompen y dan ruido), cada entidad obtiene un gradiente cálido determinista a partir de su `id`, con un emoji representativo. Esto mantiene coherencia visual y cero dependencias de red.
- Estados vacíos ilustrados con tono cálido, skeleton loaders durante la carga desde la API y toasts (`sonner`) para confirmaciones.

### Movimiento (con propósito)

- Transiciones de página con `AnimatePresence` (fade + desplazamiento corto, 200–300 ms).
- Indicador de navegación deslizante (`layoutId`) en la bottom-nav y en los tabs.
- Listas con *stagger* (`listContainer`/`listItem`), cards que se elevan en hover, modales con resorte suave.
- Estados de pago animados (procesando → confirmado) y check de confirmación con *spring*.

## Iteraciones consideradas

1. **Sidebar de escritorio + drawer móvil** (primera versión): se descartó al confirmarse que el producto es de uso **exclusivamente móvil**. Habría desperdiciado espacio y obligado a un patrón de menú poco ergonómico en el pulgar.
2. **Bottom-nav fija a todo el ancho**: funcional pero se sentía pesada en pantallas anchas y poco “moderna”.
3. **Bottom-nav flotante tipo pill (elegida)**: centrada, con `max-width`, frosted y sombra suave; respeta `safe-area-inset` para dispositivos con notch. Es la que mejor equilibra ergonomía móvil, modernidad y la estética cálida de la marca.

Para la jerarquía de información se priorizó: en cada pantalla, una **acción principal clara** (CTA terracota), densidad media (cards espaciadas) y *eyebrow + título serif* como encabezado consistente (`PageHeader`).

## Por qué quedó esta versión

Equilibra los tres ejes pedidos: **identidad cultural** (paleta de tierra/sol/selva, grano, emojis representativos, idiomas originarios visibles), **modernidad** (tipografía con contraste, superficies suaves, micro-interacciones líquidas, bottom-nav flotante) y **usabilidad móvil** (navegación al alcance del pulgar, formularios validados, feedback inmediato con toasts y notificaciones, y estados vacíos/cargando bien resueltos).
