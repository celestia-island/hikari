---
title: RowSelection Selección de fila
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection Selección de fila

`RowSelection` es una superficie de migración heredada: el control de selección de una fila para el crate de Rust —un input que la hoja mantendría fuera de la vista bajo un control dibujado a mano (su clase no tiene hoy regla en ninguna hoja; véase Accesibilidad)—, marcado desde el `selected_keys` del host e informando de la clave de fila al pulsar. Es la mitad por fila de la columna de selección; la columna que dibuja cada fila y la fila de seleccionar todo es [Selection](./selection.md).

El código nuevo debería usar la columna `selectable` de `HkTable`, que renderiza una casilla por fila y su cabecera de seleccionar todo, e informa de las filas elegidas mediante `v-model:selectedRows`. Una casilla autónoma que no trata de filas es `HkCheckbox`.

- Recurra a `RowSelection` mientras migra una página de Rust que dibuja su propio marcado de fila y necesita el control a su cabeza; en una tabla nueva use el `selectable` de `HkTable`.
- Las dos formas que puede dibujar son una casilla con un glifo de marca y un botón de opción con un punto relleno, elegidas por `selection_type`.
- La columna que posee cada fila es [Selection](./selection.md); las celdas de datos que la acompañan son [Cell](./cell.md).

## Importación

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` es una función simple, `RowSelection(RowSelectionProps { … })`. Dentro de `rsx!` `row_key` puede omitirse (cadena vacía) aunque es el único campo sin valor predeterminado: la macro lo rellena, así que toda prop tiene un valor; `selected_keys` vale vacío por defecto, `selection_type` `SelectionType::Checkbox`, `class` `""` y `on_select` `None`. `RowSelectionProps` está en el prelude y `SelectionType` no (tómelo de `hikari_components` cuando lo nombre).

## Una casilla

El control es `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input` (el input que la hoja mantendría fuera de la vista, si una hoja de estilos cubriera su clase; véase Accesibilidad) → `span.hk-row-selection-custom`, que recibe `hk-row-selection-checked` cuando `row_key` está en `selected_keys`. Una casilla marcada añade el SVG de la marca dentro de ese span; una sin marcar lo deja vacío.

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## La forma de botón de opción

`selection_type: SelectionType::Radio` cambia el control dibujado por un punto: un botón de opción marcado renderiza `span.hk-row-selection-radio-dot` en lugar de la marca, y cada instancia comparte `name="hk-selection-radio-group"` para que el navegador los mantenga mutuamente excluyentes.

El nombre del atributo del input se escribe como identificador crudo (`r#type`), así que ningún atributo `type` llega nunca al DOM sea cual sea el modo. La forma visible y el `name` compartido vienen de `selection_type`; el «type» no los sigue: véase Accesibilidad.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## En una fila, y clases del host

El componente no acepta contenido de fila: es el control, y el host lo coloca junto al marcado propio de la fila (los ejemplos de arriba ponen un `span` a su lado en una fila flex). `class` recae en el `div` externo después de `hk-row-selection`, así que es como un host re-piela el control de una fila; no hay prop `style`.

`on_select` es un `EventHandler<String>` que se dispara con `row_key` cuando el input cambia. El componente no conserva estado propio: `selected_keys` es toda la verdad, así que un host que no devuelva la nueva lista ve la marca quedarse donde estaba. Una instantánea nunca ejecuta el manejador.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `RowSelection`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- **El input no es una casilla nativa.** El espejo escribe el atributo como identificador crudo (`r#type`), que rsx emite tal cual: el marcado es `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`. Ningún atributo `type` llega al DOM, así que nada anuncia una casilla; y la clase que ocultaría la caja (`hk-row-selection-input`) no tiene regla en ninguna hoja, así que el input sin tipo también se renderiza como un campo visible y sin posicionar. Verificado renderizando el componente.
- Pulsar la caja dibujada sigue alternando la fila, porque el `<label>` envuelve tanto el input como el span; el estado en sí es correcto, solo su rol expuesto no lo es.
- El input **no tiene nombre accesible**: no hay `<label for>`, no hay texto dentro de la etiqueta y no hay `aria-label`. Su nombre está vacío, así que el texto de la fila tiene que aportar el significado: fuera del control, como en los ejemplos.
- El span dibujado es decorativo (un glifo de marca o un punto), pero es un `<span>` desnudo sin `aria-hidden`; nada lo marca como tal.
- Como no hay ningún atributo `type` vivo, una fila con forma de botón de opción tampoco se anuncia como botón de opción. Use `HkRadioGroup` del host donde importe el significado de «elige uno de estos»: el modo de botón de opción de `Selection` lleva el mismo atributo ausente y no puede sustituirlo.
- Nada escribe `aria-selected` ni `aria-current` en la fila; el estado de selección vive solo en el input.

## Componentes relacionados

- [Selection](./selection.md) — toda la columna de selección, incluida la fila de seleccionar todo.
- `HkTable` — la tabla de Vue cuya columna `selectable` es el reemplazo incorporado de este control.
- `HkCheckbox` — una casilla autónoma con etiqueta, cuando la elección no es una fila de tabla.
- [Cell](./cell.md) — las celdas de datos con las que se empareja una fila.
- [Table](./table.md) — la página del componente tabla de Rust para la que se escribió este control.
