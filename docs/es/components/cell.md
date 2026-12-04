---
title: Cell Celda
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell Celda

`Cell` es una superficie de migración heredada: la celda de tabla única del crate de Rust. Emite un `<td>` cuya lista de clases se lee del `ColumnDef` que pasa el host (`hk-cell` más la alineación de la columna), estampa los índices de fila y columna como atributos `data-*`, y o bien imprime su `value` o lo entrega a un renderizador que aporte el host. No dibuja una cabecera de columna, ni una fila, ni una tabla, ni un `thead`: el host los ensambla.

El código nuevo no debería construir un cuerpo a base de `Cell`. La superficie de Vue incluye `HkTable`, que posee toda la tabla: toma un array `columns` y un array `rows`, renderiza él mismo el `<thead>` / `<tbody>` / `<caption>` y añade el dimensionado, el rayado, el hover, la ordenación, la selección, las acciones de fila y los recursos de copia que una página construida con celdas sueltas tiene que reinventar.

- Recurra a ella solo mientras migra una página de Rust que ya renderiza esta forma. En una superficie nueva use `HkTable`: una celda allí es un valor en un objeto de fila, no un componente.
- `HkTable` también da a cada celda de cabecera `scope="col"` y permite marcar una columna como ordenable; `Cell` incluye una marca `sortable` en su columna, pero la celda misma nunca dibuja un recurso de ordenación (`Sort` es la barra separada que lo hace: véase [Sort](./sort.md)).
- Una única columna inicial de casillas, en lugar de celdas de datos, es [Selection](./selection.md) o [RowSelection](./row-selection.md); las filas sobre las celdas son [ListRow](./list-row.md).

## Importación

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` es una función simple, `Cell(CellProps { … })`. Dentro de `rsx!` toda prop puede omitirse salvo `column`, el único campo obligatorio (`ColumnDef` implementa `Default`, así que `column: ColumnDef::default()` compila: solo renderiza una celda con un `data-key` vacío y la alineación izquierda). `CellProps` y `ColumnProps` están en el prelude; `ColumnDef`, `ColumnAlign`, `CellRenderer` y `create_cell_renderer` no, así que un host que los nombre los toma de `hikari_components`, como hace la línea de importación de arriba. Un cierre `render` va envuelto por la función libre `create_cell_renderer`, que es el único constructor público del tipo.

## Una celda

La lista de clases se construye a partir de la columna, no de la celda: `hk-cell`, después `hk-align-left` / `hk-align-center` / `hk-align-right` por `ColumnDef::align`, después `hk-cell-hover` en cada instancia, después `hk-cell-editable` cuando `editable` está activo, y por último lo que añada `class` del host. El `<td>` siempre lleva `data-row-index`, `data-col-index` (ambos `"0"` salvo que se den) y `data-key` (el `column_key` de la columna), y —solo en la vía predeterminada— `data-editable`.

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## Un renderizador personalizado

`render` toma un `CellRenderer`, un `Rc<dyn Fn(&str, usize, usize) -> Element>`; `create_cell_renderer` construye uno a partir de un cierre que recibe el `value` y los dos índices. Con un renderizador el componente devuelve el `td` **antes** de ejecutar la vía predeterminada, así que `data-editable` no se estampa y `editable` solo llega a la lista de clases. La celda sigue sin imprimir envoltorio propio: lo que devuelva el cierre recae directamente dentro del `<td>`.

El renderizador no forma parte de `PartialEq` en `CellProps` (solo se comparan `value`, `column`, los dos índices, `class` y `editable`), así que un re-renderizado no lo provoca cambiar por un cierre distinto con los mismos valores.

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## Notas sobre la forma

- `Cell` **no** renderiza el `title` de `ColumnDef`: es el texto de cabecera que coloca otro componente (el `<th>` de `HkTable`, o `Column`). Una celda construida con una columna con título solo muestra `value`.
- `width`, `min_width`, `max_width`, `fixed`, `sortable`, `filterable`, `resizable` y el `class` propio de la columna no los lee nadie dentro de `Cell`; la lista de clases viene solo de `align` y del `class` del host.
- `class` se añade después de las clases de paleta sin un espacio separador propio, así que las columnas basadas en `..Default::default()` y un `class` vacío conservan el espacio final que deja el constructor de la paleta: cosmético en el marcado, inofensivo en CSS.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Cell`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## Accesibilidad

- El componente emite un `<td>` real, así que hereda la semántica de la tabla en la que el host lo envuelva, pero no escribe ningún `scope`, ninguna asociación de cabecera ni ningún `role`. `HkTable` emite `<th scope="col">` para cada cabecera; una tabla construida a mano tiene que aportar ella misma la fila de cabecera y su `scope`.
- Los índices `data-*` son ganchos para el CSS y las pruebas del host, no para la tecnología de asistencia: la posición de fila y columna nunca se anuncia a partir de ellos.
- `editable` es solo una clase y (en la vía predeterminada) un atributo `data-editable`. No hay `<input>`, ni `contenteditable`, ni `aria-readonly`, así que una celda marcada como editable sigue siendo texto plano: el recurso de edición es cosa del host construirlo.
- El texto es el cuerpo de la celda; la salida de un renderizador personalizado se inserta tal cual dentro del `<td>` y es por lo tanto responsabilidad del host en cuanto a nombre y rol.

## Componentes relacionados

- `HkTable` — la tabla de Vue que reemplaza un cuerpo de celdas ensamblado a mano: definiciones de columna, ordenación, selección y acciones de fila en un componente.
- [Sort](./sort.md) — la barra de ordenación que pertenece a un conjunto de columnas, en lugar de a un recurso en una celda.
- [Selection](./selection.md) y [RowSelection](./row-selection.md) — la columna de selección inicial y la casilla por fila.
- [ListRow](./list-row.md) — la forma de fila para una lista, cuando los datos no son una cuadrícula.
- [Table](./table.md) — la página del componente tabla de Rust para la que se escribió esta celda.
