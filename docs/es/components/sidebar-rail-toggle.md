---
title: SidebarRailToggle Conmutador de raíl de barra lateral
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle Conmutador de raíl de barra lateral

`HkSidebarRailToggle` es el pequeño botón circular que colapsa una barra lateral a su raíl de iconos y la deja volver. Se sienta a caballo del borde del panel orientado al contenido —el centro del círculo está sobre la línea del borde, así que la mitad queda sobre el contenido— y es invisible y no pulsable hasta que se pasa por encima o se enfoca la región de la barra lateral. La geometría, la revelación y el fundido viven en la hoja de estilos del raíl, no en el marcado de este componente.

- El control pertenece a un panel capaz de raíl. En Vue, la prop `collapsible` de [Sidebar](./sidebar.md) lo monta por usted y cablea el clic a la máquina de estados del raíl; esta página documenta el botón que se obtiene cuando un host lo coloca él mismo.
- La entrega de contenido entre el raíl y las densidades a todo el ancho es `SidebarRailSwap`; este componente solo pide el volteo. El panel y la máquina de estados son [Sidebar](./sidebar.md).
- Es un control de cromo, no una fila de navegación: para las filas dentro del panel use [NavItem](./nav-item.md) o [NavSidebar](./nav-sidebar.md).

## Importación

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `SidebarRailToggle(SidebarRailToggleProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y un `expanded` omitido vale `true`: el mismo valor predeterminado que en Vue.

## El estado y la dirección del glifo

`expanded` describe la *barra lateral*, no el botón: `true` (el predeterminado) significa que el panel está a todo el ancho y una pulsación lo colapsará, y `false` significa que es un raíl de iconos y una pulsación lo expandirá. Una pulsación emite `toggle` sin carga; el componente no voltea nada él mismo, así que el host posee el estado y devuelve el nuevo valor.

El glifo sigue esa dirección, y es la dirección de la *acción*, no la del panel. A todo el ancho el botón muestra los dos cheurones convergiendo (›‹, «aprieta la barra lateral»); en el raíl los muestra divergiendo (‹›, «déjala volver»). El par es especular, así que una disposición de derecha a izquierda no necesita voltear el glifo, y los cheurones se dibujan sin eje para que se lean como un apretón en lugar de como flechas hacia un destino.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

El ejemplo de Vue es vivo: una pulsación emite `toggle` y el host voltea su propia marca, lo que invierte el glifo y la etiqueta. La instantánea de Rust es un fotograma fijo (no ejecuta manejador), así que muestra los dos estados lado a lado; un host vivo guarda `expanded` igual y recibe el volteo por `on_toggle`.

Cualquiera de los dos ejemplos se dibuja contra una caja clara simple en lugar de una barra lateral real, así que nada recibe hover y la región no lleva la clase `hk-sidebar-rail-host`: los dos círculos están en `opacity: 0`. Son el control vivo, fundido: mueva el puntero sobre la caja (o entre con Tab) y aparecen.

## Dónde tiene que situarse: la revelación y la prueba de impacto

El botón es `opacity: 0; pointer-events: none` hasta que su región ancestro se engancha. Los selectores de revelación se anclan en un ancestro que lleve `hk-sidebar-rail-host`.

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

Así que en un host que no lleve esa clase el control se renderiza invisible e inalcanzable: presente en el marcado, pero ni visto ni pulsable. [Sidebar](./sidebar.md) estampa la clase ella misma cuando `collapsible` está definido; un host a medida debe añadirla. La misma clase declara los tokens de geometría que lee la posición del círculo (`--hk-sidebar-rail-toggle-size: 24px`, `--hk-sidebar-rail-border-width: 1px`), así que un reajuste tiene que recaer en el host o entre el host y el conmutador, nunca en un ancestro por encima.

Como el círculo se sienta sobre la propia superficie de hover del raíl, un puntero parado sobre el botón armaría de otro modo el vistazo de hover del panel y abriría el cajón bajo el cursor. Los hosts lo evitan pasando una prueba de contención geométrica a la máquina de estados: `isPointerOverRailToggle(host, x, y)` busca `.hk-sidebar-rail-toggle` dentro del host e informa de si el punto está a menos de dos píxeles de su caja. La geometría y no `event.target` es deliberado: antes de la revelación el botón es `pointer-events: none`, así que el objetivo del puntero es el elemento de debajo y una prueba de contención sobre el objetivo diría «no está sobre el conmutador».

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

El host de arriba lleva sus propios nombres de clase solo para la demostración (no define `hk-sidebar-rail-host`), así que el botón se muestra aquí por el estilo propio del documento; la prueba de impacto es la parte que merece leerse: es la misma llamada que [Sidebar](./sidebar.md) hace en cada movimiento y entrada de puntero.

## Nombre accesible y estado

El círculo es un botón de icono estándar en su paso de 24px con la variante fantasma, y el par de cheurones mide 14px. La forma redonda no es incorporada: `.hk-icon-button` dibuja sus esquinas desde `--hi-icon-button-radius`, que vale por defecto la esquina de 8px. La hoja del raíl reapunta esa variable en `.hk-sidebar-rail-toggle .hk-icon-button`, así que el botón es circular solo dentro de un envoltorio `.hk-sidebar-rail-toggle`, que este componente renderiza siempre.

El nombre accesible viene de la tabla de traducción y sigue al estado —`hikari::sidebar.collapse` («Collapse sidebar») a todo el ancho, `hikari::sidebar.expand` («Expand sidebar») en el raíl—, así que el botón describe siempre la acción que va a realizar. `aria-expanded` se renderiza siempre como el literal `"true"` / `"false"`, mientras el atributo `data-expanded` del envoltorio está presente solo a todo el ancho; el marcado de estado es para la hoja de estilos, y el estado ARIA para la tecnología de asistencia.

El nombre se resuelve por búsqueda, así que las cadenas son las mismas en ambas formas; el espejo de Rust lee sus propias claves de bundle (`components.hk.sidebarRailToggle.*`) con el mismo inglés como reserva, y las dos familias de claves tienen que mantenerse en paso por quien publique las entradas de locale.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `toggle` | — |

### Rust

**Propiedades** — `SidebarRailToggle`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## Accesibilidad

- El control es un `<button type="button">` real, así que se alcanza con Tab, se pulsa con Enter o Espacio, y nunca envía un formulario.
- Su nombre dice siempre la acción para el estado actual («Collapse sidebar» / «Expand sidebar»), que es lo que un usuario de lector de pantalla necesita antes de pulsarlo; los cheurones mismos son `aria-hidden`.
- `aria-expanded` espeja el estado en ambos lados. Note la dirección: informa de si la *barra lateral* está expandida, así que a todo el ancho el botón que anuncia «Collapse sidebar» lleva también `aria-expanded="true"`: coherente con un control de despliegue, pero el nombre y el estado apuntan en sentidos opuestos; esa oposición se sigue por construcción de etiquetar la acción a la vez que publicar el estado del panel, y no es un fallo.
- La vía de teclado al botón pasa por la revelación `:focus-within` de la región: entrar con Tab en la barra lateral hace visible el círculo, y Tab lo alcanza en orden de documento (es el último hijo del panel, tras el recorte). Un host a medida que renderice el conmutador fuera de una región enfocable pierde ese recurso.
- Pulsar Escape mientras el cajón de vistazo de hover está abierto cierra el vistazo; ese enlace pertenece a la máquina de estados de [Sidebar](./sidebar.md), no al botón.
- La caja del círculo es de 24px, por debajo de la guía de 44px para objetivos táctiles. Su anillo lo dibuja la hoja con una sombra de pelo, y sus cambios de tinta al hover y al foco vienen de la familia de botones de icono, así que sigue legible a ese tamaño, pero en una disposición solo táctil el host debería colocarlo en un área de impacto mayor.

## Componentes relacionados

- [Sidebar](./sidebar.md) — el panel capaz de raíl que monta este botón, lo revela y posee el estado de colapso.
- [SidebarRailSwap](./sidebar-rail-swap.md) — la entrega de contenido raíl/ancho completo que impulsa un volteo.
- [NavItem](./nav-item.md) — las filas dentro del panel, en sus densidades de icono y completa.
- [NavSidebar](./nav-sidebar.md) — una banda lista de esas filas.
