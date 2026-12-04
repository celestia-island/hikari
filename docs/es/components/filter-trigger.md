---
title: FilterTrigger Disparador de filtros
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger Disparador de filtros

`HkFilterTrigger` es el recurso de filtro de la cabecera: un botón de icono fantasma en la escalera de acciones de cromo (fantasma/32 en pantallas anchas, fantasma/28 estrecho) que ancla un [FilterPanel](./filter-panel.md) en un popover en escritorio y en una hoja inferior en móvil, y lleva un punto verde inferior-derecho mientras alguna condición lleva valor. Es el hermano colapsado de [FilterBar](./filter-bar.md): el mismo panel, el mismo estado, pero la página solo muestra un botón marcado hasta que alguien lo pide.

- Recurra a él cuando los filtros no deban ocupar una banda de la página: la fila de acciones de la cabecera, junto al recurso de búsqueda. Recurra a [FilterBar](./filter-bar.md) cuando los campos sean la interacción principal de la página.
- Su gemelo es [SearchTrigger](./search-trigger.md): el mismo paso de cromo, el mismo punto de esquina, la misma interacción de un panel, a un glifo de distancia. Una página lleva normalmente los dos, uno al lado del otro en la fila de acciones de la cabecera, con el filtro antes que la búsqueda.
- La semántica de aplicación es deliberada: **escritorio no tiene botón de confirmar** (las ediciones se comprometen en vivo y el panel se descarta haciendo clic fuera); **móvil tiene exactamente un botón de confirmar** que cierra la hoja. No hay cancelar, y limpiar una condición significa reabrir el panel y vaciar su valor.

## Importación

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

La forma en Rust es `FilterTrigger(FilterTriggerProps { … })`. Toma las props del panel (`fields`, `model_value`, `disabled`, `label`) más las suyas (`placement`, `narrow`, `open`) y pasa los tres pares de estado controlado del panel directamente (`add_menu_open` / `add_highlight` / `open_row` y sus manejadores). Dentro de `rsx!` toda prop puede omitirse salvo las dos entradas del panel, que valen vacías por defecto.

## El punto activo, la escalera de cromo y el panel

El punto está encendido precisamente cuando al menos una condición lleva un valor no vacío, incluida una condición en un campo que la página ya no declara, así que un estado obsoleto sigue leyéndose como «esta página está filtrada». Es una marca, no un verbo: vive en la forma de punto del chip de esquina (tono `success`, inferior derecho, desplazamiento de 1px), `aria-hidden`, y no intercepta nada.

El paso del botón es la escalera de cromo compartida (`ghost/32` ancho, `ghost/28` estrecho: el mismo paso que los botones de búsqueda y de ajustes), así que el conjunto de la cabecera se lee como una fila. Ese paso, y nada más, es lo que la prop `narrow` de Rust cambia en su propio lado: el espejo gasta `narrow` en el paso de cromo **y** en el pie de confirmación móvil, que Vue deriva de `useBreakpoint()`.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

Ambas tarjetas muestran el disparador cerrado con su punto encendido. La tarjeta TSX abre un popover real al hacer clic; la tarjeta de Rust solo renderiza lo que dice su prop `open`: el popover/panel es un estado, no una interacción, aquí.

## Un `open` controlado, dos huellas

Vue guarda `open` en un ref local y entrega el mismo booleano a su popover. La forma de Rust toma `open` como prop y emite `on_open_change`, así que un host cablea un solo booleano al disparador y a la capa; el estado controlado propio del panel viaja intacto (`on_value_change` es la escritura de estado, y se dispara en vivo, exactamente como en escritorio).

El marco `open` difiere según la forma: en la huella estrecha la capa lleva un pie con un solo botón primario «Apply», y Apply cierra la hoja (las ediciones ya se comprometieron). En la huella ancha no hay pie alguno.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Los dos disparadores de Rust son el mismo panel abierto en cada huella: el izquierdo es ancho (sin pie), el derecho es `narrow` (botón fantasma/28 más el pie de Apply) y se coloca sobre su ancla para que el panel abierto se quede dentro del marco. La tarjeta TSX empieza cerrada: pulse el embudo para ver el marco ancho abierto. Solo el tiempo de ejecución de Vue sabe cuándo la huella pasa a estrecha, así que el pie móvil aparece ahí sin prop: esa es la única forma que la tarjeta TSX no puede mostrar en una vista previa de escritorio.

`aboveChrome` es una prop solo de Vue (los hosts `isNative()` la reenvían): eleva el panel sobre la banda de título de la ventana. La capa de Rust es un cuerpo posicionado absolutamente colocado por `filter_popup_layer_style` contra el `position: relative` del propio disparador, así que no tiene consciencia de la banda de título y no acepta tal prop.

## Deshabilitado, colocación y lo que posee el host

`disabled` llega al botón del disparador, al botón Apply del pie y a todo control dentro del panel (que a su vez queda `disabled`). El disparador conserva su punto si un estado sigue activo: un botón de filtro deshabilitado en una página filtrada debería seguir diciendo que la página está filtrada.

`placement` es la relación con el ancla (`bottom-end` por defecto en ambos lados). La capa de Rust es geometría en línea: sin medición, sin volteo automático, sin fijado a la ventana, y sin cierre por clic exterior: el host posee el descarte (clic fuera, Escape, cambio de ruta) y pasa una colocación `Top*` cuando el disparador está en una banda inferior. Vue obtiene todo eso de su tiempo de ejecución de popover.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

Un disparador deshabilitado: el botón lleva `disabled`, el panel de dentro es inerte, y un estado activo sigue encendiendo el punto: la tarjeta de Rust muestra exactamente eso (deshabilitada, punto encendido). La tarjeta TSX está deshabilitada sin nada activo aún. Púlsela en la tarjeta TSX y no se abre nada; ese es todo el contrato de deshabilitado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Propiedades** — `FilterTrigger`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## Accesibilidad

- El disparador es un botón real etiquetado por `label` («Filters»), con `aria-haspopup="dialog"` y un `aria-expanded` vivo. Pase un nombre que diga qué filtra cuando la página tenga más de una superficie de filtro.
- El punto activo es decoración `aria-hidden`. Nada del árbol de accesibilidad dice «los filtros están activos» salvo que su página lo diga en otro sitio: una pista de recuento activo en la etiqueta del disparador, o la línea propia de la lista «mostrando N de M».
- La fila de acciones de la cabecera mantiene un orden fijo —acción de crear, después el botón de filtro, después el recurso de búsqueda— para que los dos puntos de entrada nunca cambien de sitio entre páginas. Ese orden pertenece al cromo de la página, no a este componente.
- En escritorio el panel se descarta haciendo clic fuera y se compromete en vivo; no hay ningún botón de confirmar que anunciar. En móvil el único botón Apply es el verbo de cierre. No añada un botón de cancelar: su ausencia es el diseño.
- El panel mismo es un [FilterPanel](./filter-panel.md) y lleva el contrato de accesibilidad de esa página (grupos de operador etiquetados, estados pulsados, el patrón de menú del selector).
- La capa de Rust no tiene gestión de foco: el host debe mover el foco al panel cuando se abre y devolverlo al disparador cuando se cierra, y debe cerrarlo con Escape.

## Componentes relacionados

- [SearchTrigger](./search-trigger.md) — el recurso gemelo: el mismo paso de cromo, el mismo punto, un panel de palabra clave en lugar de condiciones.
- [FilterPanel](./filter-panel.md) — las filas de condiciones que muestra este disparador.
- [FilterBar](./filter-bar.md) — la tira siempre visible, cuando los filtros merecen una fila propia.
- [FilterChip](./filter-chip.md) — el disparador de chip de una sola faceta, para una tira de facetas junto a las acciones de la cabecera.
