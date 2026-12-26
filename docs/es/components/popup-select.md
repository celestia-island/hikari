---
title: Selector emergente
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect Selector emergente

`HkPopupSelect` es un selector controlado: un disparador con forma de campo más una lista anclada que emerge, con una hoja inferior en teléfonos. Existe para filas densas que se leerían sobredimensionadas como un `<select>` de serie —el valor de una condición de filtro, la unidad de una barra de herramientas, el propietario de una celda de tabla— y es el componente más pequeño de este grupo que es un *control completo* en lugar de una superficie.

- Recurra a él allí donde un `<select>` nativo no pueda llevar la anatomía de la fila (una segunda línea de descripción, una marca de verificación, un tope de desplazamiento) y donde la fila circundante ya nombre el campo (`hideLabel`). Para un campo de formulario simple use [Select](./select.md); para un panel cuyo contenido no sea una lista de valores use [Popover](./popover.md).
- **Consume el resto de este grupo.** En Vue renderiza `HkPopover` para la capa (`placement="bottom"`, `offset: 4`, `backdrop: false`, `sheetOnMobile`, la etiqueta del campo como título de la hoja) y `HkScrollContainer` para la ventana de desplazamiento. En Rust monta el `Popover` espejado con exactamente esas props —la geometría anclada viene de `feedback::popover::popover_position_style` a través de ese espejo—, así que el comportamiento de superficie de esta página es el de [Popover](./popover.md), y el comportamiento de campo es el suyo.
- Las filas de la lista llevan la misma gramática `data-highlighted` / `data-select-index` / `data-checked` que [SelectPanel](./select-panel.md); los dos componentes son hermanos, no capas el uno del otro.

## Importación

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

La forma en Rust es `PopupSelect(PopupSelectProps { … })`. Vue toma un slot predeterminado de `HkPopupSelectOption`s además de la prop `options`; el espejo de Rust renderiza solo `options`. Una fila personalizada de ese slot recibe un alcance `HkPopupSelectSlot` en cada render — `select(value)` emite y cierra, `close()` solo cierra, y `highlight(i)` con `active(i)` mueve y pinta el cursor del teclado — las mismas conexiones que llevan las filas de serie. El ancla es un `PopoverAnchorRect` (Vue mide su propio `triggerRef`) y se pasa tal cual al `Popover` reutilizado. Las flechas arriba/abajo recorren el cursor según `options.length`, así que una fila añadida por el slot más allá de `options` solo se alcanza con el puntero; el desplazamiento se ancla en el `data-select-index` de la fila.

## El disparador: qué dice y cómo avanza

El texto del disparador es el marcador de posición mientras el modelo está vacío, si no la etiqueta de la opción coincidente, si no el valor en crudo: `popup_select_display_label` es la declaración exportada de esa cadena de reserva, y `popup_select_trigger_value` añade la última guarda (una etiqueta resuelta vacía recurre otra vez al marcador de posición). El cheurón mide 16px en `md` y 14px en `sm`, y `data-state` informa de `open` / `closed`.

Las teclas, reexpresadas como la función pura `popup_select_key_action(key, open)`:

- `Enter` / Espacio: alterna.
- `ArrowDown` / `ArrowUp` con el selector **cerrado**: abre (Vue vuelve a sembrar entonces el cursor desde el modelo con un watcher; `popup_select_open_highlight` es esa semilla).
- `ArrowDown` / `ArrowUp` con el selector **abierto**: avanza el cursor, dando la vuelta.
- `Escape` con el selector abierto: cierra **y consume**, para que una superficie que aloje este selector conserve su propio Escape; cerrado: un no-op discreto que sigue burbujeando.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

Ambas tarjetas muestran el control **cerrado**: `div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]` con un `span.hk-popup-select-value` que lee «Inbox» y el cheurón. No es una limitación del ejemplo de Rust: es el valor predeterminado honesto, porque `open` vale `false` en ambos lados hasta que alguien lo abre. La tarjeta TSX es viva: púlsela, avance con las flechas, elija una fila; la tarjeta de Rust renderiza el marco que describen sus props e informa del valor elegido mediante `on_value_change`.

> **Hueco de procedencia (Rust).** El `Popover` reutilizado no tiene Teleport, así que la capa se pinta en su sitio con geometría en línea `position: fixed` derivada de `anchor`. Dé a un `PopupSelect` de Rust un `anchor` explícito (como hace el segundo ejemplo de abajo) o el popover recurre a la caja predeterminada de la hoja de estilos; y en un renderizado estático el atributo de escudo `data-hk-outside` falta (no hay página donde escuchar), lo que es esperado, no un fallo.

## El marco abierto y la anatomía de la fila

Una opción con `description` crece a un cuerpo de dos líneas (`span.hk-popup-select-item-body` → `-label` + `-desc`); una opción sin ella conserva la fila de serie **exacta**: un span de etiqueta desnudo, sin envoltorio, sin desplazamiento óptico. Esa asimetría es deliberada aguas arriba (el contrato R2): la anatomía descrita no debe filtrarse a filas que no tienen nada que describir.

`open`, `highlighted_index` y `anchor` son controlados en el lado de Rust (escritores `on_open_change` / `on_highlight_change`), porque el crate no almacena nada; Vue guarda los tres en locales y coordina las instancias mediante un singleton de módulo `activePopupId`, para que solo haya un popup abierto a la vez.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

La tarjeta de Rust es el marco **abierto**, escrito como props: `open: true`, el cursor en la fila 1 y un rectángulo de ancla, porque una instantánea no puede pulsar un disparador. Lo que pinta es la capa del popover reutilizado (`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`) con `div.hk-popup-select-viewport` dentro y un `div.hk-popup-select-item` por opción, con `data-highlighted` en la segunda y `data-checked` en la primera. La tarjeta TSX empieza cerrada: púlsela para ver la misma capa de verdad, con la fila de dos líneas y las filas de serie una junto a otra.

`[D]` **Sin singleton entre instancias.** El `activePopupId` de Vue cierra todos los demás popups abiertos cuando uno se abre. El espejo de Rust no almacena nada, así que un host que quiera «uno abierto a la vez» guarda un id abierto compartido en su propio estado y renderiza los demás cerrados.

`[D]` **Sin `scrollIntoView`.** Vue consulta `[data-select-index="…"]` y desplaza el cursor a la vista; el espejo emite el mismo gancho `data-select-index` para que un host pueda hacerlo, pero el cursor mismo solo se mueve.

`[D]` **Sin `HkScrollContainer`.** Ese componente no tiene espejo en Rust, así que `.hk-popup-select-viewport` se renderiza directamente con los dos cometidos del contenedor escritos en línea (`popup_select_viewport_style()`: la columna flex, el hueco y el sangrado `--space-2`, y `overflow-y: auto` para que el propio tope de 240px del panel se desplace en lugar de recortar). El cromo de barra de desplazamiento de superposición falta por la misma regla.

## Tamaño, etiqueta, error y la variante sin leyenda

`size` es el paso de densidad: `md` es el estándar de campo de formulario (disparador de 2.5rem) y `sm` el compacto (2rem) para filas densas: la misma división que llevan `DatePicker` e `Input`. `error` colorea el disparador (`data-error` conserva el mensaje tal cual) y renderiza una línea `p.hk-popup-select-error` bajo el control. `required` añade el marcador `*` dentro de la leyenda.

`hideLabel` suprime la leyenda a la vez que mantiene `label` **semántica**: el disparador la toma como `aria-label` y la hoja la conserva como su encabezado. Esa es la forma que necesita la rejilla `[field | operator | value]` de [FilterPanel](./filter-panel.md): el campo ya está nombrado en la fila, así que una segunda leyenda sobre el control se lee como duplicación.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

Ambas tarjetas renderizan el control sin leyenda y con error: ningún `label.hk-popup-select-label`, `aria-label="Scope"` en el disparador en su lugar, `data-error="Pick a scope before saving."` en él también, y la línea del mensaje debajo. Note lo que hace `required` una vez activado `hideLabel`: el `*` vive dentro de la leyenda, así que no hay leyenda que marcar: la marca `required` no tiene **ningún efecto visible** con esta forma en ninguno de los dos lados. Si la forma debe decir «obligatorio», dígalo en el marcador de posición o en el texto de error.

`[D]` **El marcado del disparador difiere por debajo del paso sm.** Vue renderiza `class={["hk-popup-select-trigger", ""]}` para `md` (una entrada vacía del array); el espejo de Rust descarta el paso vacío para que la lista de clases nunca serialice un espacio doble. Cosmético, pero significa que una comparación estricta de cadenas `class="…"` entre los dos árboles diferirá para todo selector `md`.

`[D]` **El atributo disabled se serializa distinto.** Vue renderiza el booleano desnudo `disabled`; el espejo de Rust escribe `disabled=""`. Ambos son HTML válido y ambos coinciden con `[disabled]`, pero un host que consulte o afirme sobre la cadena exacta del atributo verá una discrepancia. Pruebe con `[disabled]`, nunca con `[disabled="true"]`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `PopupSelect`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Accesibilidad

- El disparador es un `button type="button"` real; cuando la leyenda está oculta lleva el nombre de `aria-label={label}`, así que `hideLabel` nunca le cuesta el nombre al control. Mantenga `label` definida aunque la oculte.
- El popup es el de [Popover](./popover.md): un panel `role="dialog"` nombrado por la etiqueta del campo, acoplado como hoja bloqueante en teléfonos con una agarradera y una ✕. Las filas mismas son divs simples que llevan marcas `data-*`: este control es una listbox solo en apariencia, y no se emite ningún `role="listbox"` / `aria-activedescendant` en ninguno de los dos lados. Si una página necesita semántica de listbox, el host la aporta alrededor de este control.
- Las teclas de flecha mueven un resaltado que es un cursor visual, no la selección: el valor solo cambia cuando se pulsa una fila o se usa `Enter`, y `Escape` cierra una sola capa.
- `error` se renderiza como texto *y* como `data-error` en el disparador; el mensaje no está cableado a `aria-describedby` ni a `aria-invalid` en ninguno de los dos lados. Si un fallo de validación debe anunciarse, el campo de formulario circundante tiene que llevarlo.
- `required` es visual: no hay `aria-required` en el disparador, y en la forma `hideLabel` el marcador no se renderiza en absoluto.
- Un disparador `disabled` no abre con clic ni con ninguna tecla (`popup_select_key_action` solo se consulta cuando no está deshabilitado), pero la leyenda se sigue renderizando, así que un campo deshabilitado conserva su nombre.

## Componentes relacionados

- [Popover](./popover.md) — la capa que monta este control.
- [SelectPanel](./select-panel.md) — la otra superficie desplegable, para contenido propio en lugar de una lista de valores.
- [Select](./select.md) — el campo de serie, cuando basta un control de aspecto nativo.
- [FilterPanel](./filter-panel.md) — la rejilla de filas para la que se diseñó `hideLabel`.
