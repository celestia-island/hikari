---
title: Timeline Línea de tiempo
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline Línea de tiempo

`HkTimeline` es el indicador de pasos del sistema de diseño: una fila (o columna) ordenada de pasos, cada uno completado, activo o pendiente respecto a una única clave actual, unidos por conectores, con los pasos completados seleccionables de forma opcional. Su indicador hace también de marcador de posición: una marca de verificación para un paso que ya ha quedado atrás, el número del paso en caso contrario.

- Es un indicador de **pasos**, no un flujo de eventos: muestra el progreso por una secuencia fija. Las notas del módulo del espejo de Rust lo dicen al registrar que los retirados envoltorios `TimelineItem` de flujo de eventos fueron reemplazados por esta superficie de indicador, y la página agregada más antigua que dibujaba una lista de eventos con fecha es justo la forma que este componente *no* es.
- `HkTimeline` es también la cabecera que aloja `HkStepFlow`, así que un indicador que gobierna un cuerpo que cambia pertenece a [StepFlow](./step-flow.md) en lugar de armarse a mano aquí. El `Stepper` independiente del crate es otra barra de pasos: su propia familia de clases `hk-step*`, un simple par `current` / `total` y sin nombres por paso, y no es un segundo nombre para este.
- La cabecera se sitúa sobre el contenido de la página; para contenido que se mantiene visible mientras una región se desplaza, el contrato de fijación es [ScrollPin](./scroll-pin.md).

## Importación

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `Timeline(TimelineProps { … })`. Dentro de `rsx!` toda prop puede omitirse; `current_key` vale entonces la cadena vacía, que no coincide con ningún paso y deja todos los pasos pendientes: la misma forma que tiene Vue cuando `currentKey` no nombra nada.

Las dos líneas de la importación TSX de arriba merecen una nota porque no son simétricas. `HkTimeline` se reexporta desde la raíz del paquete, pero los tipos de paso no: el barrel solo exporta el enlace `default` del componente, así que `TimelineStep` (y `TimelineCollapse`) vienen de la ruta de módulo propia del componente, `@celestia-island/hikari/components/HkTimeline`, que cubre la exportación de subruta `./components/*` del paquete. Un `import type { TimelineStep } from "@celestia-island/hikari"` de nivel raíz falla en `vue-tsc` con `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## Estado a partir de la clave actual

Todo estado se deriva solo de `current_key`: los pasos anteriores son `completed` y dibujan una marca de verificación en el indicador, el que está en ella es `active` y lleva `aria-current="step"`, y los posteriores son `pending` y dibujan su índice basado en 1. Solo el último paso se marca con `data-last`, y todos los demás llevan un conector detrás.

`orientation` convierte el mismo indicador en columna —`horizontal` (el predeterminado) o `vertical`— con los conectores siguiendo el eje.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## Pasos clicables

Con `clickable`, un paso completado que no está deshabilitado pasa a ser accionable: toma `data-clickable`, `role="button"` y `tabindex="0"`, e informa de su propia clave al hacer clic o al pulsar Enter / Espacio sobre él. Nada más escucha: el paso activo y los pendientes no toman ningún manejador, así que el indicador solo puede moverse siempre hacia atrás, hacia trabajo que el usuario ya hizo. En un indicador no clicable ningún paso es accionable, así que no añade ninguna parada de tabulación.

`disabled` es lo que mantiene un paso fuera de esa vía sin ocultarlo: el ejemplo de abajo tiene un paso `Archive` que no debe visitarse aún, así que se lee en el flujo y se queda no clicable. La mitad de Rust es el mismo indicador con los atributos de cara al teclado en su sitio, ya que una instantánea nunca dispara el manejador.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## La ventana compacta, y dónde difieren las dos formas

`collapse` decide qué hace el indicador cuando la fila no cabe en su host: `always` renderiza la forma compacta de ventana (los pasos anterior, actual y siguiente como tres celdas fijas, con la superposición de enlace difuminándose en un lado que aún oculta pasos), `never` renderiza siempre la fila completa, y `auto` mide primero. La ventana solo tiene sentido para más pasos de los que puede mostrar: una línea de tiempo de tres pasos es su propia ventana, y se queda en modo completo diga lo que diga `collapse`.

**[D]** `auto` es la columna que las dos formas no pueden compartir. Vue mide el ancho natural de la fila con un clon fuera de pantalla de `max-content` bajo un `ResizeObserver`, con una histéresis de 16px antes de expandirse otra vez. El espejo de Rust no mide nada: `collapsed` es una **prop controlada** que informa el host, así que `auto` activa la ventana solo cuando el host lo dice. **[D]** `nav_dir` (la dirección desde la que la ventana compacta se barre) es igualmente una prop en lugar de un historial de índices; `None` mantiene `data-dir` ausente, así que nada se anima en el primer renderizado, exactamente el contrato de Vue. **[D]** `TimelineStep::icon` existe en ambos tipos pero ningún renderizador lo dibuja: se transporta solo por paridad de tipos.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` es la forma portable de la ventana: no necesita medición, así que los dos ejemplos coinciden sin que el host informe `collapsed`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `string` |

### Rust

**Propiedades** — `Timeline`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## Accesibilidad

- El paso activo lleva `aria-current="step"`, que es lo que permite a un usuario de lector de pantalla situarse en el flujo sin leer todas las etiquetas.
- El indicador es `aria-hidden="true"` y el número o la marca de verificación de dentro es decoración; el nombre accesible del paso es su texto de etiqueta, así que nombre los pasos por lo que son, no por su posición.
- En un indicador clicable los pasos completados toman `role="button"`, un `tabindex="0"` y manejo de Enter / Espacio; un paso que no puede seleccionarse no está en el orden de tabulación, así que un indicador puramente informativo no añade ninguna parada de teclado.
- Un paso `disabled` se queda en la lista y sigue legible: es inerte, no oculto, así que la forma del flujo sobrevive a una puerta.
- En la ventana compacta la superposición de enlace es `aria-hidden="true"`; las tres celdas siguen llevando los mismos estados y el mismo marcador `aria-current`, así que la vista reducida no pierde la semántica: solo se omiten los pasos que no están en pantalla.

## Componentes relacionados

- [HkStepFlow](./step-flow.md) — el indicador como cabecera de un cuerpo que cambia entre pasos.
- [Stepper](./stepper.md) — la otra barra de pasos del crate: cajas numeradas sobre un par `current` / `total`, sin nombres por paso ni selección.
- `HkCrossfade` — la disolución en su sitio para cambiar entre vistas que no tienen modelo de pasos.
- [ScrollPin](./scroll-pin.md) — fija una cabecera sobre una región de desplazamiento.
- [SectionCard](./section-card.md) — el panel con título sobre el que un indicador suele situarse en una página de ajustes.
