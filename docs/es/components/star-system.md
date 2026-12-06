---
title: Sistema estelar
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem Sistema estelar

`HkStarSystem` es una escena 3D de negocio lista para usar: los centros se sientan en el origen y en un anillo de ángulo áureo como soles del sistema, los nodos orbitan alrededor como planetas, y cada cuerpo lleva un chip de etiqueta con su nombre, estado y detalle. Pertenece al compuesto board-3d porque renderiza [Board3D](./board-3d.md) y nada más: la raíz, el hueco de lienzo, la capa de etiquetas y la superposición son todas del tablero.

El host posee la plantilla y la selección; el componente posee la **disposición** determinista: a qué estrella pertenece un planeta, su radio de órbita, su periodo y su giro. Esa división es el punto: la disposición nunca adivina la topología, deriva posiciones de hashes estables de los ids para que la misma plantilla dibuje siempre la misma escena.

### Cuándo usarlo

- Recurra a él cuando una página muestre una flota, un clúster o cualquier topología de centro y radios que se lea mejor como sistema que como grafo.
- El tablero solo, con los objetos propios de la página, es [Board3D](./board-3d.md); el minimapa de esquina que acopla es [Minimap3D](./minimap-3d.md).
- Una topología 2D es [Board](./board.md); este componente es una escena, no un editor de grafos.

## Importación

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` es obligatorio en ambos lados y es la única entrada que necesita la disposición. En el lado de Vue cada cuerpo es `{ id, label, role, status, online, endpointCount?, detail? }` con `role` bien `"star"` bien `"planet"`; en el lado de Rust es un `StarSystemBodyInput` con `role: StarSystemRole` y los mismos campos, con `endpoint_count: u32` y `detail: String` en posición. Todo campo salvo el id son datos que la disposición copia en los chips, no algo que interprete, excepto `role`, que decide sol o planeta, y `endpoint_count`, que dibuja el sistema de lunas.

`minimap_slot` es obligatorio en el espejo de Rust y monta el [Minimap3D](./minimap-3d.md) del host; `children` es la capa de superposición.

## La gramática de disposición

Un solo centro se sienta en el origen como el sol del sistema. Varios centros toman un anillo de ángulo áureo, con un hueco lo bastante ancho para que no se apilen dos soles. Un planeta se asigna a una estrella por un hash estable de su propio id, que es solo disposición y nunca topología; su radio de órbita viene de su orden dentro de la camada de esa estrella, así que los radios nunca colisionan dentro de un sistema. Los periodos son de sabor kepleriano (`T ∝ r^1.5`) y los giros escalan con el nivel, así que un planeta exterior tarda visiblemente más que uno interior.

El hash está portado byte a byte del código de Vue, incluido el detalle de que su última multiplicación es una multiplicación doble de JavaScript cuyo producto redondeado decide los bits bajos. Eso importa: un hash entero «más limpio» asignaría planetas a soles distintos de los que usa la escena de Vue, y las dos vistas previas discreparían sobre la misma plantilla.

Las lunas están limitadas por cuerpo (un centro con sesenta estaciones no debe sepultar la escena en guijarros), mientras el chip de etiqueta sigue informando del recuento real.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Etiquetas, selección y la cámara

El chip de cada cuerpo muestra `label · status · detail`, unidos con un punto medio y saltando las partes vacías; el chip central de la plantilla dice «Core» por defecto. Los chips son la contrapartida DOM de las etiquetas CSS2D del tablero, así que se sientan en el árbol de accesibilidad de la página como texto y pueden pulsarse para seleccionar. Seleccionar emite `update:selectedId`; un clic explícito sobre el cuerpo ya seleccionado sigue recentrando la cámara, y solo una **deselección** es idempotente. Una selección cuyo cuerpo sale de la plantilla se limpia y se emite como `null`.

La cámara es la del tablero, fijada por este componente: `fov` 45, ventana de distancia 3 … 420, fondo transparente y un ojo inicial en `[22, -19, 34]`. La escena vuela cuando una selección es explícita, pero un **remontaje restaura el cursor sin vuelo**: un viaje escena → lista → escena no debe secuestrar la cámara. Vue también expone `focusBody(id)` y `frameFleet(ms)` para un host que quiera impulsar esos vuelos directamente.

`[D]` Los dos lados llevan la escena de forma distinta. Vue construye un `holographicFleetScene` sobre el motor del tablero —poliedros, coronas, lunas, anillos orbitales, luces— y libera él mismo cada recurso de GPU. El espejo de Rust compone la superficie del tablero espejada y le entrega la cámara que usaría la flota más los chips proyectados; todo lo que un host necesita para dibujar los cuerpos está exportado (`star_system_build_spec`, `star_system_body_position_at`, `star_system_satellite_orbit`, `star_system_fleet_enclosure`, `star_system_focus_flight_pose`, `star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## El reloj, el formateador de chip y lo que es del host

La escena de Vue corre sobre el bucle de animación del tablero y posa cada cuerpo en `elapsed`; los fotogramas vienen del renderizador, así que el único trabajo del host es la plantilla. `makeLabel` y `makeCoreLabel` permiten a un host acuñar sus propios elementos de chip —localizados, enriquecidos, con su propio comportamiento de clic—, mientras el predeterminado construye un `div.hk-star-system-chip` con el texto unido.

`[D]` El espejo de Rust sustituye los tres: `t` es una **prop controlada** (segundos desde el inicio de la escena), así que la proyección, los anclajes y el enmarcado son funciones puras de `(bodies, t)`; y `label_formatter` es una devolución de llamada cuerpo → cadena, porque un renderizador WASI no puede acuñar nodos de DOM. El cromo del chip (`.hk-star-system-chip[.is-core]`) es el de la hoja en ambos lados e idéntico.

`[D]` El watcher de selección desaparecida pasa a ser un predicado puro en el lado de Rust (`star_system_selected_still_exists`), así que el reducer propio del host lo aplica sin watcher. `[D]` La lista `bodies` de Rust se vuelve a disponer en cada renderizado —la disposición determinista lo hace barato—, mientras Vue reconstruye la escena solo cuando cambia la referencia de la plantilla.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**Propiedades** — `StarSystem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## Accesibilidad

- La escena hereda la accesibilidad del tablero: **sin rol, sin nombre y sin tabindex** en la raíz, y toda la interacción de cámara es solo de puntero. Los chips son el único contenido al que llega un lector de pantalla.
- Los chips son texto DOM real (`label · status · detail`), así que un lector oye la identidad y el estado de cada cuerpo aunque los cuerpos mismos sean mallas 3D. El `makeLabel` de Vue permite a un host poner una forma más fuerte ahí (un encabezado, un botón); el `label_formatter` de Rust devuelve solo texto, así que sus chips no pueden llevar rol propio.
- Los chips son pulsables para seleccionar, lo que los hace recursos de puntero sin vía de teclado; un host que necesite selección por teclado debería renderizar su propia plantilla en el slot de superposición e impulsar `selectedId` desde ella.
- No hay región viva que anuncie un cambio de selección ni un cuerpo que se pone fuera de línea: `online` solo cambia el dibujo. Un host que informe de transiciones de estado debería hacerlo en su propio cromo, dentro de la superposición.
- El minimapa que acopla el tablero lleva sus propios nombres en cada botón; véase [Minimap3D](./minimap-3d.md).
- Con `failed` el tablero cambia a su slot de reserva, que aporta el host; haga de ese slot un mensaje real en lugar de un elemento vacío, ya que nada anuncia el cambio.

## Componentes relacionados

- [Board3D](./board-3d.md) — la superficie 3D sobre la que se renderiza esta escena, y la página que documenta la cámara, la capa de etiquetas y el contrato de selección.
