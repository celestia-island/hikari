---
title: Select Selector
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select Selector

`HkSelect` es el campo de elección desplegable: una leyenda, un botón disparador que muestra la etiqueta de la opción elegida (o el marcador de posición mientras no hay nada elegido) y un cheurón, y —una vez abierto— la lista de opciones. En escritorio la lista es un emergente anclado; por debajo de 768px pasa a ser una hoja inferior. Recurra a él cuando de una lista fija y ordenada sale un valor y el conjunto completo es demasiado largo para mostrarlo de una vez.

- Un puñado de opciones que caben todas en la página están mejor como un control cada una: [HkRadio](./radio.md) para una elección, [HkCheckbox](./checkbox.md) para muchas.
- Una decisión de activado/desactivado es un [HkSwitch](./switch.md), y un valor en una pista continua es un [HkSlider](./slider.md): ambos dicen su estado sin abrir una superficie.
- Un campo de filtro que estrecha una lista según se escribe es un [HkSearchInput](./search-input.md).

## Importación

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

La forma en Rust es una función simple, `Select(SelectProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y una prop omitida toma su valor predeterminado. La forma de Vue es controlada (`modelValue` + `update:modelValue`); la forma de Rust es una foto fija, así que sus ejemplos pasan el valor que contiene el campo. Ambas formas mantienen el estado de despliegue —y, en Rust, la fila resaltada— fuera del componente; véase [Abrir y resaltar](#opening-and-highlighting).

## Opciones y estados

`options` es la lista: cada entrada lleva un `value` (lo que se emite), un `label` (lo que leen la fila y el disparador) y un `disabled` opcional. El disparador muestra la etiqueta de la opción que coincide con `modelValue`; cuando nada coincide, se muestra el valor en crudo, y mientras `modelValue` está vacío ocupa su sitio el `placeholder`. `label` dibuja la leyenda, `required` añade el marcador `*`, `error` pone el disparador en rojo e imprime una línea debajo, y `disabled` pone en gris todo el campo y lo saca del orden de tabulación.

El panel no está en la instantánea: una captura de esta página muestra cada etapa de abajo solo con su disparador, cerrado. La primera etapa de la siguiente sección muestra en su lugar el emergente abierto: una foto fija no puede pulsar un botón, así que ese ejemplo pulsa él mismo el disparador una vez montado el campo.

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## La superficie abierta

Pulsar el disparador alterna la superficie. En escritorio es un emergente anclado al disparador, con `placement` decidiendo el lado y la alineación —`bottom-start` (el predeterminado), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`— y crece hacia arriba para los valores `top-*`, que es lo que necesita un campo fijado al final de la ventana. Por debajo de 768px la misma lista se acopla como hoja inferior con agarradera, título y ✕, diga lo que diga `placement`. `panelTitle` nombra la superficie abierta sin dibujar una leyenda en el campo mismo, así que un campo etiquetado por una fila con título alrededor sigue registrando la superficie con un nombre.

El ejemplo de Vue pulsa su propio disparador tras montar, que es la única forma en que una foto fija puede mostrar el panel abierto: el emergente se ancla al campo, lista las mismas opciones con la actual marcada, y cada fila es un `div` simple; pulsar el disparador en la página en vivo alterna la superficie.

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## Abrir y resaltar

El despliegue es interno a Vue: el componente posee `isOpen`, y pulsar el disparador lo alterna. El espejo de Rust no tiene estado por instancia donde guardarlo, así que allí la misma marca es un par de props: `open` + `on_open_change`, que informa del estado solicitado para una pulsación del disparador, una confirmación de fila, Escape o un clic fuera del campo, y el host lo vuelve a escribir. Quien llama desde Vue lee el valor elegido de `update:modelValue`; no necesita enlazar `open`.

El resaltado es un segundo par, y es la diferencia real entre las dos formas. Vue guarda `highlightedIndex` en un ref local, lo siembra con la selección actual al abrir el panel y lo mueve con las teclas de flecha y el puntero. El espejo de Rust no tiene estado por instancia donde guardarlo, así que el índice es `highlighted_index` + `on_highlight_change`: el host lo guarda y lo devuelve, y las filas dibujan su `data-highlighted` a partir de lo que el host registró por última vez. En un emergente de escritorio las filas también informan de un hover de puntero por el mismo canal.

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `Select`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## Accesibilidad

- El disparador es un `<button type="button">` real: Enter y Espacio abren el campo, las teclas de flecha mueven el resaltado y Enter confirma la fila resaltada; una fila deshabilitada rechaza la confirmación en silencio.
- Escape cierra el panel abierto y detiene la propagación, así que una sola pulsación nunca cierra el desplegable y el diálogo en el que está. Un campo cerrado deja pasar Escape a su host.
- `required` se dibuja como el marcador `*` en la leyenda, no como el atributo `aria-required`; pase el requisito también en el texto circundante si la tecnología de asistencia debe oírlo.
- La leyenda es un `<label>` simple sin `for` en ninguna de las dos formas, y el disparador no lleva `aria-labelledby`. Mantenga el nombre del campo corto y repítalo en el título de la superficie (`panelTitle`) cuando la leyenda propia del campo viva en una cabecera de fila.
- La superficie abierta lleva `aria-label` de `panelTitle` (o `label`); la hoja móvil es un `role="dialog"` con `aria-modal`, así que un lector de pantalla anuncia la lista, no el estado del disparador.
- Una fila no es un control nativo: lea su estado por las etiquetas que pase, no por los recursos de selección.

## Componentes relacionados

- [HkRadio](./radio.md) — una elección de una lista corta, con todas las opciones visibles.
- [HkCheckbox](./checkbox.md) — varias elecciones que no necesitan una superficie.
- [HkSwitch](./switch.md) — un estado de activado/desactivado que no ocupa sitio.
- [HkSlider](./slider.md) — un valor a lo largo de una pista continua.
- [HkSearchInput](./search-input.md) — un campo que filtra una lista según se escribe.
- [HkFormField](./form-field.md) — el envoltorio compartido para una leyenda, un control y su línea de mensaje.
