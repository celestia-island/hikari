---
title: Guía de usuario
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide

`HkUserGuide` en Vue y `UserGuide` en Rust son el mismo componente a ambos lados del límite del crate: la capa de tour guiado — una capa oscurecida a pantalla completa más una tarjeta de tooltip que muestra el paso actual de un onboarding guionizado, con el título, el contador, la descripción, un botón Omitir, la navegación Atrás / Siguiente y una fila de puntos de progreso. La superficie de props es la misma de nueve campos en ambas mitades (`steps`, `current`, `visible`, `showProgress` / `show_progress`, `skippable`, `class`, `onStepChange` / `on_step_change`, `onFinish` / `on_finish`, `onSkip` / `on_skip`), y la tarjeta está totalmente controlada en las dos: nunca avanza sola, los botones solo llaman hacia atrás.

- Nada de ella está anclado: `GuideStep.target` viaja en la estructura y **nunca se lee** en el renderizado, así que la tarjeta es `position: fixed` en una esquina y `placement` solo voltea de qué lado se sienta la decoración de flecha. Un recorrido que deba señalar un elemento es el popover propio del host más una lista de pasos.
- Una secuencia de pasos ilustrados pertenece a [StepGuide](./step-guide.md): semántica real de `<ol>`, disposición por consulta de contenedor y una lista de comprobación final, y se renderiza en ambos lados.

## Importación

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` es una función simple, `UserGuide(UserGuideProps { … })`. `GuideStep` y `GuidePlacement` vienen de la raíz del crate (`display::user_guide` reexporta ambos, y `pub use display::*` los sube); `UserGuideProps` está en el prelude. Dentro de `rsx!` toda prop puede omitirse, y el renderizado predeterminado es **nada en absoluto**: `visible` vale `true` por defecto pero `steps` vale vacío, y una lista vacía devuelve un vnode vacío.

La forma Rust es una función simple, `UserGuide(UserGuideProps { … })`; `GuideStep` y `GuidePlacement` vienen de la raíz del crate. Dentro de `rsx!` se puede omitir cada prop, y el renderizado por defecto es **nada en absoluto** — `visible` es `true` por defecto pero `steps` es vacío, y una lista vacía devuelve un vnode vacío. La forma Vue toma los mismos campos con la ortografía de Vue: `steps` es un array de objetos `{ target, title, description, placement }` con los nombres de colocación en minúsculas (`"top"` / `"bottom"` / `"left"` / `"right"`), los tres reportes son props de función (`onStepChange`, `onFinish`, `onSkip`) donde Rust lee `Option<EventHandler<_>>`, y `showProgress` es la forma camel de `show_progress`.

## Pasos, el índice actual y el fijado

Un paso es `{ target, title, description, placement }`. Solo se pintan `title` y `description`; `target` es inerte y `placement` (`top` / `bottom` / `left` / `right`) elige la clase de colocación.

`current` es un `usize` simple, y se **fija** al último paso antes de usarse: pase `99` con tres pasos y obtiene el tercero. Ese fijado es la única protección: no hay error ni advertencia, así que un host que posea el índice debe fijarlo él mismo si quiere conocer la diferencia entre «último paso» y «fuera de rango».

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Saltar, siguiente, terminar y el índice controlado

La tarjeta está completamente controlada: nunca avanza sola. Los dos botones devuelven la llamada y nada más.

- **Siguiente / Terminar** llama a `on_step_change(current + 1)` en todos los pasos salvo el último, y a `on_finish(())` en el último: la etiqueta cambia a «Finish» y el cheurón final desaparece en ese paso final.
- **Atrás** llama a `on_step_change(current - 1)` y simplemente no se renderiza en el primer paso.
- **Saltar** se renderiza cuando `skippable` (verdadero por defecto) y llama a `on_skip(())` incondicionalmente; no oculta la guía: el host reacciona volteando `visible` o desmontando.

### Qué conmutan las dos marcas

`show_progress` (verdadero por defecto) hace dos cosas: añade el contador (`1 / 3`) junto al título y renderiza la fila de puntos: los puntos solo aparecen cuando hay más de un paso. `visible: false` o un `steps` vacío devuelven un vnode vacío, así que «oculto» y «aún no construido» son el mismo DOM.

Las tres etiquetas de los botones son el único texto que no es una prop, y las dos mitades las rellenan de forma distinta: Vue lee las claves de catálogo `hikari::userGuide.skip` / `next` / `finish`, así que las etiquetas siguen la configuración regional de la página; Rust escribe los literales en inglés `"Skip"` / `"Next"` / `"Finish"`. Pasa tu propio pie a través de una tarjeta construida por el anfitrión si el lado Rust debe igualarlo.

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## Qué renderiza de verdad el espejo, y sus defectos conocidos

El marcado impreso es un fragmento con dos hijos: un `div.hk-user-guide-overlay` vacío y la tarjeta `div.hk-user-guide-container` que lleva la clase de colocación. La superposición es `pointer-events: none` y no lleva manejador, así que no oscurece nada sobre la página ni se traga ningún clic: es decoración. Ambas mitades compilan ahora la misma hoja espejo vendida (`HkUserGuide.scss`), así que la pintura tiene una sola fuente; la entrada difuminada de la tarjeta (`hi-user-guide-fade-in`, 300ms) viaja en esa hoja en ambos lados.

Cuatro cosas de este componente se registran aquí como defectos en lugar de funciones, porque una página en migración no debería construirse sobre ellas:

- **La lista de clases de colocación termina en un espacio suelto en la mitad Rust.** `ClassesBuilder` empuja `class` incluso cuando es `""`, así que la tarjeta de Rust se renderiza con `class="hk-user-guide-container hk-user-guide-placement-right "` y un espacio final. Inofensivo en el DOM, pero significa que un anfitrión no puede emparejar el atributo class exactamente; la mitad Vue descarta una `class` vacía en lugar de añadirla.
- **`GuidePlacement` discrepa de sí mismo en el lado Rust.** El `Default` escrito a mano sobre `GuideStep` dice `Bottom`; el derivado sobre el enum dice `Top`. `#[define_props]` no interviene en la discrepancia: su valor por defecto para `steps` es un `Vec` vacío y nunca construye un paso, así que cuál se aplica depende solo de cómo construya el host el valor — `GuideStep::default()` apunta abajo, un `GuidePlacement::default()` directo apunta arriba. El tipo de paso de Vue no tiene ningún valor por defecto de placement; `placement` es obligatorio en cada paso.
- **`target` es peso muerto.** Está en el struct público y documentado como el ancla, y ninguna ruta de código en ninguna mitad lo lee. El anclaje es trabajo del anfitrión.
- **Las etiquetas de Rust son inglés incrustado.** `"Skip"` / `"Next"` / `"Finish"` no tienen clave i18n en ninguna parte del componente Rust; la mitad Vue lee `hikari::userGuide.skip` / `next` / `finish`, así que las etiquetas se localizan allí pero no en el crate.

Ponga `show_progress` en `false` y el contador «1 / 3» desaparece junto con los puntos: los dos son un solo conmutador, no dos.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

La segunda tarjeta es el fijado y la clase del sitio de llamada en un solo golpe: `current: 5` renderiza el último paso («Then refine», «Finish», sin cheurón), `skippable: false` quita el botón Saltar, y la clase del host se añade tras la clase de colocación, espacio final incluido. Ese espacio final es cosa de la mitad Rust; la mitad Vue descarta la clase vacía.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Propiedades** — `UserGuide`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- La tarjeta **no tiene rol ni nombre accesible**, y nada de ella se anuncia como un todo: la superposición es un `div` desnudo, el título es un `span`, la descripción un `div`. Un lector de pantalla que llega a la tarjeta lee tres tiradas de texto sin relación.
- Nada atrapa el foco ni mueve el foco a la tarjeta cuando aparece, así que un usuario de teclado puede no llegar nunca a ella; y como la superposición es `pointer-events: none`, la página de debajo sigue plenamente operable, que es lo contrario de lo que quiere un recorrido.
- Saltar / Siguiente / Terminar son elementos `<button>` reales con texto visible, así que son la única parte operable; en el primer paso los únicos botones son Saltar y Siguiente, y en el último Saltar y Terminar. Las etiquetas se localizan en la mitad Vue a través de las claves `hikari::userGuide` y permanecen en inglés en la mitad Rust.
- Los puntos de progreso son `div`s decorativos sin etiqueta y sin `aria-current`, así que el lector no obtiene ningún «paso 2 de 3» de ellos; el contador textual (`show_progress`) es la única señal de progreso que un lector de pantalla puede oír.

## Componentes relacionados

- [StepGuide](./step-guide.md) — el sustituto: tarjetas de paso ilustradas con semántica de lista real y una lista de comprobación final opcional, en ambos lados.
