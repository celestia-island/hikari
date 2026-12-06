---
title: Guía de pasos
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide Guía de pasos

`HStepGuide` es la lista de pasos ilustrada con ilustraciones grandes, la superficie de «¿qué hago físicamente ahora?» para flujos cercanos al hardware. Cada paso es una tarjeta redondeada: su propia ilustración grande en la cara de la tarjeta, un título corto en imperativo y una descripción de una línea debajo, con el ordinal fijado a la esquina exterior de la tarjeta. Pase el id de un paso en `doneIds` y su ordinal se sustituye por una marca de verificación y la tarjeta gana un borde de éxito, así que la guía hace también de lista de comprobación mientras avanza el flujo.

- Recurra a ella cuando un paso necesite una *imagen*: enchufar un cable, mantener pulsado un botón, señalar un puerto. Para un flujo sin ilustraciones, `HkSteps` y `HkStepper` son superficies más pequeñas.
- La orientación sigue el **ancho disponible**, no la ventana: la guía es su propia raíz de consulta de contenedor, así que un host ancho dispone las tarjetas lado a lado con un cheurón que tiende un puente entre pasos consecutivos y solo las apila cuando se acaba el ancho. `layout="grid"` las envuelve como una cuadrícula auto-fill en su lugar.
- Los pasos documentados son datos, no un asistente: nada avanza por sí solo y nada atrapa el foco.

## Importación

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

La forma en Rust es una función simple, `StepGuide(StepGuideProps { … })`. Note la grafía del lado de Vue: el barrel exporta este componente como **`HStepGuide`**, no `HkStepGuide`; `import { HkStepGuide }` es hoy un `TS2724`, mientras el archivo que hay detrás es `HStepGuide.tsx`. Ambos lados no renderizan **absolutamente nada** para una lista `items` vacía —Vue devuelve `null`, el espejo devuelve un vnode vacío—, así que una guía sin preparar no deja ningún hueco en la página. Dentro de `rsx!` toda prop puede omitirse y se comporta por defecto como las de Vue.

## Pasos, ilustración y el ordinal

Un paso es `{ id, title, description?, icon?, image?, alt? }`. `id` es la clave estable; `title` es la línea en imperativo; `description` es opcional y una **cadena vacía no renderiza ninguna línea** en ninguno de los dos lados (veracidad de JS, espejada a propósito). `icon` gana sobre `image` cuando se dan los dos.

El carril de ilustración es deliberadamente permisivo: `icon` es un componente (un glifo lucide o su propio componente SVG), `image` es una URL de mapa de bits o captura, y sin ninguno la caja de ilustración es `aria-hidden`. Una guía de pasos de texto plano es válida: simplemente se lee como una lista numerada de tarjetas.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** El `title` de Rust es `Option<String>` y el espejo también rechaza un título vacío, así que `title: Some("")` y `None` pintan lo mismo: la guarda `props.title &&` de Vue, fielmente. `alt` sigue la misma regla: `None` recurre al título del paso, mientras `Some("")` se queda como alt vacío.

## Finalización y la lectura de lista de comprobación

`doneIds` es una lista de ids, no una marca por paso: un paso está hecho cuando su id está en ella, y el glifo de marca es un `<svg>` idéntico byte a byte en ambos lados. La tarjeta completada conserva su descripción y su ilustración: solo cambia el ordinal y la hoja añade el borde de éxito, así que un flujo terminado sigue leyéndose como un registro de lo que se hizo.

No hay contador de progreso ni estado de «paso actual»: la guía es una presentación de una lista más un conjunto de ids terminados. Un flujo que necesite el estilo de «usted está aquí» lo hace en el host dando un texto distinto a la `description` del paso actual o poniendo a trabajar el `title` de la guía.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## Disposición, y lo que el espejo deja al host

`layout` es `list` (el predeterminado: tarjetas responsivas al ancho con un cheurón entre pasos consecutivos) o `grid` (una cuadrícula auto-fill, para una hoja de referencia en lugar de una secuencia). La elección se escribe como `data-layout` y todo lo visual de ella es CSS, así que ambas formas llevan el mismo atributo y las hojas hacen el resto.

La única diferencia estructural es el slot de ilustración. Vue llama a `h(item.icon, { class: "hk-step-guide-art-svg" })`, así que cualquier componente pasado como `icon` recibe gratis la clase de dimensionado del 68% de la hoja. Rust toma un **vnode preconstruido** en `item.icon: Option<Element>`, y a un vnode no se le puede inyectar una clase: un host de Rust que quiera ese dimensionado construye su glifo con la clase él mismo (`Icon` o un host de HTML interno son las formas previstas). El gancho `.hk-step-guide-art-svg` sigue siendo CSS puro; el espejo no añade ninguna caja envoltorio que Vue no incluya.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

La tarjeta de Rust deliberadamente no incluye glifos: el conjunto de `MdiIcon` no tiene entrada de descarga o cable, y uno fabricado sería una imagen distinta del trío lucide de arriba. La diferencia de `data-layout` se ve del todo sin ilustración: la lista ajusta con cheurones, la cuadrícula llena filas.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**Propiedades** — `StepGuide`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## Accesibilidad

- Los pasos son un `<ol>` real, así que un lector de pantalla anuncia «3 elements» y la posición de cada tarjeta. El ordinal es visual solo en el sentido de que repite la posición de la lista; la marca de `data-done` lo sustituye por un glifo `aria-hidden`, así que un paso completado **no** se anuncia como completo solo por el marcado.
- El glifo de marca es `aria-hidden="true"` en ambos lados. Si «hecho» debe comunicarse, dígalo en el texto propio del paso o en una palabra de estado hermana.
- La caja de ilustración es `aria-hidden="true"` solo cuando el paso no tiene ninguna ilustración; un `<img>` lleva el `alt` (`alt ?? title` por defecto), y un icono de componente se renderiza tal cual, así que debería ser decorativo o nombrarse por sí mismo.
- El título `title` es un `h4`, lo que asume que la guía está dentro de una página que ya tiene un `h1`–`h3` por encima. Una guía al principio de una página quiere un título propio antes de ella.
- Nada de la guía es interactivo y nada toma el foco, así que un recurso de «marcar como hecho» es el botón del host (véase la segunda sección): las tarjetas no lo son.

## Componentes relacionados

- [UserGuide (legacy)](./user-guide.md) — la superposición de recorrido guiado más antigua del crate de Rust; un componente distinto con un trabajo distinto, conservado para migrar páginas.
