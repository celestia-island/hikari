---
title: StepFlow Flujo de pasos
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow Flujo de pasos

`HkStepFlow` es el contenedor de un formulario de varios pasos o de un cuerpo de asistente: una cabecera de pasos opcional ligada al paso actual, sobre una escena que intercambia el contenido de un paso por el del siguiente con una diapositiva con sentido de dirección. La cabecera es el propio stepper `HkTimeline`, así que la línea de «dónde estoy» y el recurso de «volver ahí» vienen del mismo componente que usa el resto de la aplicación en lugar de uno segundo y ligeramente distinto.

- Para la cabecera sola —una fila de progreso de solo lectura o un stepper seleccionable sin cuerpo adjunto— use [HkTimeline](./timeline.md).
- Dos piezas de contenido que se intercambian sin ningún modelo de pasos son `HkCrossfade`; este componente es el que además deriva, escenifica y anima la cabecera junto al intercambio.
- Un diálogo de ajustes que resulte tener pasos compone este componente en lugar de reimplementar el intercambio; las superficies de ajustes son el sitio donde mirar cuando el flujo vive dentro de una hoja.

## Importación

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `StepFlow(StepFlowProps { … })`. Toda prop tiene un valor predeterminado en Rust, así que nada es obligatorio dentro de `rsx!`: `steps` y `current_key` son obligatorias solo en el lado de Vue (`[]` y `""` aquí); `collapse` vale `auto` por defecto, y la coreografía de los cuerpos la impulsa el host (véase la última sección).

## Cabecera y escena

`steps` es el flujo en orden (`key`, `label`, y opcionalmente `disabled`), y `current_key` nombra el paso en escena. La cabecera deriva el estado de cada paso de ese par exactamente como `HkTimeline`: los pasos anteriores al actual están completados, el actual está activo y lleva `aria-current="step"`, y el resto están pendientes. `timeline_clickable` hace seleccionables los pasos completados e informa de la elección mediante `update:modelValue`: así es como un usuario vuelve a un paso anterior.

`hide_timeline` descarta la cabecera y deja la escena, para un flujo cuyos pasos se nombren en otro sitio. `collapse` se reenvía a la cabecera tal cual; note que la cabecera solo toma su forma de ventana compacta de tres celdas cuando `collapse` es `always`, porque `auto` necesita una medición que el flujo no hace.

`direction` impulsa la diapositiva: un movimiento hacia delante desliza el nuevo cuerpo desde el lado inicial, y uno hacia atrás desde el lado final. En TSX el componente la deriva de su propio historial de índices; en el espejo de Rust es una prop que se le pasa: `step_flow_direction_from_keys` es la derivación que llamar.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

La mitad TSX muestra el flujo junto al [HkTimeline](./timeline.md) desnudo que aloja: los mismos tres pasos, la misma clave actual, así que la cabecera que renderiza el flujo es visiblemente el stepper que usa el resto de la aplicación. La mitad de Rust es el flujo en su segundo paso, con `timeline_clickable` definido para que el paso completado de la cabecera tome su contrato de botón; el `HkTimeline` desnudo a su lado en TSX es la misma cabecera que dibuja el flujo.

## El intercambio: diapositiva y después morfismo

Un cambio de paso se reproduce como dos ventanas secuenciales. En la ventana de **diapositiva** el cuerpo viejo sale mientras el nuevo entra, ambos dibujando la cabecera con ellos, y se pide que la altura de la hoja anfitriona se quede congelada; en la ventana de **morfismo** el nodo viejo se recicla y se le entrega a la hoja su nueva altura para que el plegado, si lo hay, barra solo. Las dos ventanas son separadas a propósito: una única animación concurrente dejaba a las GPU de teléfono atrás y se veía como destellos de toda la región.

El `data-direction` de la escena es `forward` o `back` y las clases del cuerpo escenifican la transición (`hk-stepflow-enter-from` en el cuerpo entrante durante la diapositiva, `hk-stepflow-leave-to` en el saliente). El movimiento reducido y un host sin hoja de estilos asientan ambos al instante, sin diapositiva y sin temporizadores que sobrevivan.

**[D]** El espejo de Rust es la máquina de estados pura de esa coreografía y no conserva ninguno de los temporizadores, mediciones o refs de Vue. Toma todo el intercambio como un solo valor: `swap` (`Some(StepFlowSwap::slide(leaving_key))` abre la ventana de diapositiva, `settle()` pasa a la ventana de morfismo, `None` es inactivo) y renderiza el cuerpo saliente desde `leaving_children`. Los ayudantes que lo deciden están exportados: `step_flow_begin_swap`, `step_flow_direction_from_keys`, `step_flow_bodies`, `step_flow_body_classes`; y `step_flow_is_complete` / `step_flow_completed_count` responden a la pregunta de «¿está terminado el flujo?» para el recurso de finalización que dibuje el host. **[D]** `data-body-id` es el contador de montajes monótono de Vue, pero el espejo no tiene identidades de montaje, así que lleva en su lugar el ordinal de escena del cuerpo (`0` para el saliente, `1` para el actual). **[D]** El evento personalizado `hk-stepflow-swap` con el delta de altura medido no tiene contrapartida en Rust: el host posee tanto la medición como la hoja.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

La mitad de Rust está a mitad de diapositiva y por lo tanto muestra los dos cuerpos en la escena: el saliente primero, escenificado con `hk-stepflow-leave-to`. La mitad TSX no tiene prop equivalente: Vue monta y retira sus dos cuerpos él mismo, junto con las mediciones y temporizadores que cierran las ventanas, así que su escena solo se observa en reposo. Es también por lo que el intercambio no tiene demostración interactiva en esta página: todo estado que merezca mostrarse es un fotograma de mitad de transición, y esos son exactamente los que controlan las props de Rust.

## Cabecera pegajosa y la parte del host

`sticky_header` fija la cabecera a la parte superior del host de desplazamiento, montando el contrato de scroll-pin: la cabecera toma `hk-scroll-pin`, `data-side="top"` y un `data-strategy` de `bleed` (el predeterminado) o `offset`. Vue elige `offset` por sí misma cuando el host de desplazamiento más cercano declara `data-pad-cover`; **[D]** el espejo de Rust toma esa elección como la prop controlada `sticky_strategy`.

**[D]** La hoja de estilos del scroll-pin misma no está espejada en esta ola, así que la cabecera de Rust emite las marcas pero el pin se comporta a ras salvo que el host entregue esa capa. **[D]** El manejo de foco también se queda con el host: Vue desenfoca el campo enfocado del cuerpo saliente antes del primer fotograma animado (un input enfocado hacía parpadear el panel de autocompletar de Android durante toda la diapositiva) mientras mantiene deliberadamente el foco en un paso del timeline que impulsó el cambio, y eso necesita `document.activeElement` más un recorrido vivo del DOM que el espejo no alcanza.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `StepFlow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accesibilidad

- La cabecera es un `HkTimeline` real: el paso activo lleva `aria-current="step"`, y cuando `timeline_clickable` está definido cada paso habilitado es un `role="button"` con `tabindex="0"` que responde a Enter y Espacio además de al clic. Un paso que aún no está completado se queda fuera del orden de tabulación, así que la vía de teclado solo recorre los pasos a los que el usuario puede volver.
- Los cuerpos de paso son `<div>`s simples sin referente propio. Como el cuerpo se remonta en un cambio, anuncie el cambio usted mismo si el flujo importa a la tecnología de asistencia: el `aria-current` de la cabecera se mueve, pero nada anuncia «paso dos de cuatro» de forma automática.
- No haga del flujo un formulario que se envíe con Enter salvo que ese Enter esté acotado al cuerpo: un paso del timeline es un botón, y un Enter perdido sobre uno navegaría en lugar de enviar.
- Un intercambio quita el foco del cuerpo: Vue desenfoca el campo enfocado en el cuerpo saliente antes del primer fotograma animado, así que un usuario de teclado que estaba escribiendo dentro de un paso pierde ese campo al navegar. Mantenga la confirmación dentro del botón propio del cuerpo en lugar de fiarse de Enter en un campo, y mueva el foco a propósito (al primer campo del nuevo paso) cuando el flujo continúe. Con movimiento reducido la diapositiva se elimina y el intercambio asienta al instante, así que ese desenfoque es lo único que queda de la transición.
- Un paso cuyo cuerpo se remonta es un subárbol nuevo; si devuelve el foco a él programáticamente, hágalo después de que el intercambio asiente, no durante la diapositiva.

## Componentes relacionados

- [HkTimeline](./timeline.md) — la cabecera que aloja este componente, y la elección correcta cuando no hay cuerpo que intercambiar.
- `HkCrossfade` — la disolución en el mismo sitio usada cuando dos vistas se intercambian sin modelo de pasos.
- [ScrollPin](./scroll-pin.md) — el contrato de espacios en blanco que monta `sticky_header`.
- [SectionCard](./section-card.md) — el panel titulado sobre el que suele sentarse un flujo de pasos.
