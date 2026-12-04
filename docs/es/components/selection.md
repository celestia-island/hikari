---
title: Selection Selección
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection Selección

`Selection` es una superficie de migración heredada: la columna de selección del crate de Rust —una pila de filas con forma de casilla (o de botón de opción) construida a partir de una lista de claves— la forma dibujada es real, el control nativo no; véase Accesibilidad, más una fila de «seleccionar todo» arriba gobernada por la propia lista del host con todas las claves seleccionables. Solo renderiza la columna: ni tabla, ni cabecera, ni filas de datos.

El código nuevo no debería montarlo junto a una tabla. `HkTable` lleva su propia selección: `selectable` añade por sí mismo la columna de casillas inicial y su cabecera de seleccionar todo, y las filas elegidas se informan mediante `v-model:selectedRows`. La selección sobre una cuadrícula de mosaicos en lugar de filas es `HkSelectionGrid` / `HkSelectionWaterfall`.

- Recurra a `Selection` mientras migra una página de Rust que renderiza esta columna junto a sus celdas; en una tabla nueva use el `selectable` de `HkTable`.
- Su hermano por fila es [RowSelection](./row-selection.md): una casilla auto-dibujada para una fila, mientras que `Selection` dibuja el input de cada fila por sí misma; véase el defecto de input en Accesibilidad antes de confiar en ella.
- Una casilla solitaria con etiqueta es `HkCheckbox`; un chip de valor de filtro es [FilterChip](./filter-chip.md).

## Importación

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` es una función simple, `Selection(SelectionProps { … })`. Todo campo puede omitirse dentro de `rsx!`: `row_keys` y `available_keys` valen por defecto listas vacías, `selection_type` `SelectionType::Checkbox`, `fixed_column` `false`, `class` `""` y `on_change` `None`; pero `total_rows` también tiene un valor predeterminado escrito a mano, `0`, que el componente nunca lee, así que el recuento de filas viene solo de `available_keys`. `SelectionProps` está en el prelude; `SelectionType` no, así que un host que nombre el enum lo toma de `hikari_components` (un valor de enum escrito dentro de `rsx!` no necesita importación).

## Casillas y la fila de seleccionar todo

El `<div>` externo es `hk-row-selection hk-selection-column`, más `hk-selection-fixed` cuando `fixed_column` está activo; un `<div>` interno repite `hk-selection-column` (y `hk-selection-fixed`) y contiene las filas. Cada clave se convierte en un `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox` con la clave como texto.

Para el tipo casilla se añade una fila más **después** de las filas de clave: `div.hk-selection-header` → `label.hk-selection-all` → un input sin texto y sin etiqueta propia. Su `checked` sigue la señal de «todo seleccionado», que el componente deriva de `available_keys`, no de `total_rows`.

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## Botón de opción, claves preseleccionadas y una columna fija

`selection_type: SelectionType::Radio` cambia el tipo del input y da a cada input el `name="hk-selection-radio-group"` compartido, así que el navegador los trata como un único grupo, y la fila de seleccionar todo desaparece. `row_keys` es la selección actual del host: siembra los inputs marcados y es el valor que el componente conserva mientras el usuario pulsa. `fixed_column` es solo una clase (`hk-selection-fixed`); la hoja marca la variante fija, y el posicionamiento es de la tabla.

`class` se añade después de las clases de paleta en el `<div>` externo y es el único gancho de estilo de la columna: no hay prop `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## Qué hace la pulsación

`on_change` es un `EventHandler<Vec<String>>`; se dispara con la nueva lista de claves tras una pulsación: la clave pulsada se elimina si ya estaba seleccionada, se añade si no lo estaba, y en los botones de opción la lista se reduce a solo esa clave. La fila de seleccionar todo escribe una lista vacía cuando todo está seleccionado y la lista completa de `available_keys` en caso contrario, y llama al mismo manejador.

Una instantánea es declarativa y no ejecuta ningún manejador, así que un ejemplo solo muestra el estado que produjo `row_keys`. Note también que una pulsación en una columna de botones de opción **añade la clave a una lista**; el «solo uno» visual viene de que los botones de opción comparten un `name`, no de que el componente imponga una única clave.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Selection`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- **Los inputs nunca llegan a ser controles nativos.** El espejo escribe el nombre del atributo como identificador crudo (`r#type`), que rsx emite tal cual, así que el marcado renderizado es `<input name="" r#type="checkbox" class="hk-selection-checkbox">`: un atributo `type` nunca aparece y el navegador trata el elemento como un input de texto plano. Verificado renderizando el componente: tres filas producen tres elementos así. Hasta que el código fuente escriba una clave `"type"` literal, no describa esto como casillas ni botones de opción, y dé a cualquier formulario real un control dibujado por el host.
- Por eso, el texto de la clave solo es clicable a través del envoltorio `<label>` que el espejo también emite: el clic sigue alternando el estado de la fila, pero la tecnología de asistencia anuncia un input sin tipo, no una casilla.
- El input de seleccionar todo **no tiene ningún nombre accesible**: está en un `label` sin texto, sin `aria-label` y sin `title`. Un usuario de lector de pantalla oye un campo sin nombre y nada asociado; dé a la columna una celda de cabecera real con texto (o una leyenda en la tabla) para que el significado esté disponible.
- No hay `aria-checked="mixed"` en el input de seleccionar todo: el componente rastrea una señal de «indeterminado» pero nunca la escribe en el DOM, así que una selección parcial no se anuncia.
- Nada recibe rol de grupo ni nombre, y las filas son `div`s simples: la columna no se anuncia como lista, y los nombres de sus filas solo se leen uno a uno.
- Las filas no llevan `aria-selected` / `aria-current`; cuando la columna está dentro de una tabla, la semántica de fila viene de la tabla, no de este componente.

## Componentes relacionados

- `HkTable` — la tabla de Vue con una columna de selección incorporada (`selectable` + `v-model:selectedRows`); el reemplazo de un `Selection` colocado a mano.
- [RowSelection](./row-selection.md) — la casilla auto-dibujada de una sola fila.
- [Cell](./cell.md) — las celdas de datos que se sitúan junto a esta columna.
- `HkSelectionGrid` — selección sobre mosaicos en lugar de filas de tabla.
- [Table](./table.md) — la página del componente tabla de Rust para la que se escribió esta columna.
