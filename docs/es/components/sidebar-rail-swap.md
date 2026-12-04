---
title: SidebarRailSwap Intercambio de raíl de barra lateral
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap Intercambio de raíl de barra lateral

`HkSidebarRailSwap` es la entrega de contenido de una barra lateral plegable: se le dan las dos densidades de un cuerpo de barra lateral —el raíl de iconos y la columna a todo el ancho— y las intercambia mediante una disolución de opacidad, cada generación fijada a su propio ancho. Cierra el defecto que tenía todo raíl hecho a mano: el `width` del panel anima mientras la densidad cambia al instante, así que un único cuerpo montado se re-dis pone a un ancho que está animando: filas a todo el ancho se aprietan en un panel aún de 56px al expandir, y se deslizan fuera de uno aún ancho al colapsar.

- El intercambio es la mitad de CONTENIDO de la capacidad de raíl; el conmutador de hover que lo impulsa es [SidebarRailToggle](./sidebar-rail-toggle.md), y el contenedor de recorte en el que el intercambio debe s sentarse es el `.hk-sidebar-rail-clip` del host del raíl (véase el contrato del host abajo). [Sidebar](./sidebar.md) monta los dos cuando `collapsible` está definido, así que solo ensambla esto a mano en un host a medida.
- Para dos vistas que simplemente se intercambian en su sitio sin ancho de por medio, la disolución subyacente es `HkCrossfade`: este componente la compone en lugar de inventar un segundo fundido.
- Para una barra lateral cuyas secciones colapsan a cabeceras dentro de una columna, eso es un acordeón, no un volteo de densidad; este componente solo intercambia un cuerpo por otro.

## Importación

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `SidebarRailSwap(SidebarRailSwapProps { … })`. Toda prop puede omitirse dentro de `rsx!`; un `rail` omitido vale `false` y los anchos valen por defecto `56px` / `280px`, exactamente los valores predeterminados de Vue. La forma de Rust del intercambio está **controlada**, no se autoimpulsa: un host que quiera la disolución pasa `phase` / `previous` / `previous_key` a su propia máquina de estados (véase la última sección).

## Dos generaciones, una disolución

`rail` elige qué generación está en escena: `true` es el raíl de iconos (la densidad colapsada), `false` es la barra lateral completa, incluido el vistazo. La generación se renderiza dentro de un elemento con clave cuyo `data-crossfade-key` es `"rail"` o `"full"`, y la generación de raíl —y solo ella— lleva `data-rail="true"`. Limite el vestido de densidad a ese envoltorio, nunca a la raíz del intercambio: un atributo de nivel de host cambio con el estado y reestilizaría la copia saliente congelada a mitad de disolución.

Los anchos son cadenas CSS opacas fijadas en línea en la generación. Dejarlos sin definir usa `56px` / `280px`; una referencia `var()` pasa tal cual, así que un host que reajuste el ancho de su panel mediante un token solo tiene que pasar el mismo token. Dé al intercambio el ancho al que su panel descansa de verdad: la hoja encoge el intercambio para que quepa la generación más ancha, que es lo que hace estructural la garantía de «ancho de contenido original» en lugar de fotograma a fotograma.

El ejemplo TSX de abajo impulsa `rail` desde una casilla para que el intercambio pueda observarse; el ejemplo de Rust son los dos estados asentados lado a lado, porque una instantánea nunca ejecuta un manejador de eventos.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## El contrato del host

El intercambio emite dos clases que pertenecen a la hoja compartida de la familia de raíl, no a la suya: `hk-sidebar-rail-swap` va en la raíz de la disolución y `hk-sidebar-rail-generation` envuelve el cuerpo. Ninguna se declara aquí: el componente de Vue importa `HkSidebarRail.scss` para la geometría y no incluye hoja propia, y el `styles()` del espejo de Rust está vacío por la misma razón. De ahí se siguen dos reglas, y un host tiene que sostener las dos:

- El intercambio debe ser **hijo directo** de `.hk-sidebar-rail-clip`. La regla de dimensionado de la hoja es un combinador de hijos; un intercambio anidado un nivel más profundo no obtiene pista flex y colapsa a su ancho de contenido dentro de la columna de recorte.
- El recorte necesita un ancestro `.hk-sidebar-rail-host`, que es lo que lleva el ancho del panel y los tokens del raíl.

Abajo está esa estructura en miniatura: al recorte se le da una ventana de 120px, y cada generación de dentro queda fijada a su propio ancho (`56px` para el raíl, `200px` para la completa), así que el recorte tiene algo que cortar. El ejemplo de Rust renderiza las dos generaciones en ese único recorte lado a lado: `rsx!` no puede ramificar sobre una variable del host dentro del elemento, y un `let` tampoco puede vivir dentro de él, así que los dos cuerpos se construyen antes del `rsx!`.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## Qué cuesta un volteo, y en qué difieren las dos formas

Cada volteo **monta la generación entrante de nuevo**, igual que un intercambio de panel de pestañas: un cuerpo desplazado empieza la copia entrante arriba, y el estado no controlado dentro del slot no se traslada. Los hosts que necesiten que el estado sobreviva a un volteo lo suben por encima del intercambio (un almacén provide/inject) en lugar de mantenerlo en un ref de instancia dentro del slot. El estado de plegado propio de un menú es la excepción documentada y no es cosa de este componente: el shell del raíl lo mantiene por encima del intercambio.

El foco es el otro coste. Cuando la disolución termina, la generación saliente se desmonta con `inert` y `aria-hidden` sobre ella, así que un descendiente enfocado se desenfoca; las propias vías de cierre del kit de raíl entregan el foco al conmutador, pero un host a medida que impulse sus propias vías de cierre posee esa entrega. Mientras la disolución corre, las dos generaciones están en pantalla y la saliente suelta los eventos de puntero.

La capa de vuelo de iconos —iconos deslizándose de su posición expandida a la columna del raíl— es solo del lado de Vue, mediante `useRailIconFlight`; no forma parte de las props propias del intercambio, y un icono que participe debe llevar `data-flip-icon="<row key>"` (estampado por los menús). **[D]** El espejo de Rust declara el vocabulario del vuelo y su matemática de tiempos (`RAIL_FLIP_ICON_ATTR`, `rail_flight_window_ms`, `rail_flight_sweep_ms` y compañía) pero no incluye vuelo: el artefacto entregado no tiene DOM que medir o clonar, así que allí la entrega es la disolución.

**[D]** La disolución misma está **controlada** en Rust en lugar de ser propia: el `Crossfade` espejado no tiene ganchos de transición, así que el intercambio reenvía `phase` / `previous` / `previous_key` y con el `Idle` predeterminado se monta exactamente una generación. **[D]** El parámetro `{ rail }` del slot predeterminado no tiene equivalente en tairitsu: `children` se renderiza tal cual, así que el host ramifica él mismo sobre el mismo valor `rail`. **[D]** Un ancho vacío no renderiza ningún ancho en línea en Rust (Vue emitiría un `style=""` vacío).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**Propiedades** — `SidebarRailSwap`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## Accesibilidad

- El intercambio no añade rol, nombre ni referente propios; el envoltorio de generación es un `<div>` simple, así que la semántica propia de la barra lateral (`<nav>`, `aria-label`, la lista de enlaces) viaja con el cuerpo que renderice dentro.
- La generación saliente lleva `inert` y `aria-hidden` durante la disolución, así que un usuario de lector de pantalla oye una barra lateral, nunca una copia obsoleta de ella, y una pulsación de Tab no puede alcanzar la copia congelada.
- Porque esa congelación desenfoca lo que esté enfocado dentro de la copia saliente, mueva el foco a propósito en un colapso: el kit de raíl se lo entrega a su conmutador cuando el nodo enfocado vivía dentro de la ventana intercambiada: el conmutador es el control que el usuario necesita después.
- El movimiento reducido conserva un intercambio corto de opacidad y elimina los deslizamientos de ancho, así que la entrega se degrada a una bajada rápida; nunca aprieta el contenido, que es todo el sentido de fijar cada generación a su propio ancho.

## Componentes relacionados

- [SidebarRailToggle](./sidebar-rail-toggle.md) — el conmutador circular de hover que voltea `rail` en el host del raíl.
- [Sidebar](./sidebar.md) — el panel que monta el conmutador y este intercambio cuando es plegable.
- [DockBar](./dock-bar.md) — cromo flotante para un borde; el intercambio es contenido de panel en el flujo, en su lugar.
- [ScrollContainer](./scroll-container.md) — la región de desplazamiento dentro de la que suele ponerse un cuerpo de barra lateral largo.
- `HkCrossfade` — la primitiva de disolución en el mismo sitio sobre la que se construye este componente.
