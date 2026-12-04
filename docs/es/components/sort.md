---
title: Sort Ordenación
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort Ordenación

`Sort` es una superficie de migración heredada: la barra de ordenación del crate de Rust —un `<button>` por cada columna ordenable de la lista `columns`, cada uno imprimiendo el título de la columna y un glifo de dirección, más un botón «Clear» que solo aparece mientras hay una dirección definida—. Dibuja los controles e informa del siguiente estado de ordenación; nunca ordena nada por sí misma, y no renderiza ninguna tabla.

El código nuevo debería ordenar a través de `HkTable`, que hace de la propia cabecera de columna el control de ordenación: `sortable` en la tabla o en una sola columna lo arma, la cabecera alterna ascendente → descendente → desactivado, y las filas se reordenan en el componente.

- Recurra a `Sort` mientras migra una página de Rust cuya tabla está dibujada a mano y necesita la barra a su lado; en una tabla nueva use el `sortable` de `HkTable`.
- `Sort` es una barra de columnas; la ordenación de `HkTable` vive en las cabeceras. Las dos nunca coexisten en una misma tabla.
- Un *filtro* de ordenación sobre registros en lugar de una barra de columnas es [FilterBar](./filter-bar.md); un selector único es `HkSelect`.

## Importación

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` es una función simple, `Sort(SortProps { … })`. Dentro de `rsx!` `column` vale `""` por defecto, `direction` `SortDirection::None`, `columns` una lista vacía, `class` `""` y `on_sort_change` `None`, así que una barra sin columnas es legal y renderiza un `div.hk-sort` vacío. `SortProps` está en el prelude; `SortDirection`, `SortConfig` y `ColumnDef` no, así que un host que los nombre los toma de `hikari_components` (los valores de enum escritos dentro de `rsx!` no necesitan importación).

## La barra

El contenedor es `div.hk-sort` (una fila flex con ajuste y un hueco de 8px), y `class` se añade después. Solo las columnas cuya marca `sortable` está activa reciben un botón: `hk-sort-button`, más `hk-sort-active` cuando esa columna es la activa y la dirección no es `None`. Cada botón contiene `span.hk-sort-title` (el `title` de la columna) y `span.hk-sort-indicator`, el glifo.

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## Dirección y el botón Clear

La dirección se muestra como un carácter, no como un icono: `⇅` cuando no hay nada ordenado, `↑` para ascendente y `↓` para descendente; el indicador de la columna activa recibe la flecha y todas las demás columnas conservan `⇅`. Cuando `direction` no es `None` se añade al final un `button.hk-sort-clear`, que contiene el texto «Clear» y una pequeña cruz SVG; informa de una columna vacía con `SortDirection::None`.

`SortDirection::toggle` recorre `None → Ascending → Descending → None`, y `SortDirection::icon` es lo que produce los tres glifos. La obsoleta `SortDirection::class` sigue existiendo por compatibilidad del código fuente pero devuelve `hk-sort-asc` / `hk-sort-desc`, que ningún componente emite y ninguna hoja estiliza.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## Qué informa una pulsación

`on_sort_change` es un `EventHandler<SortConfig>`, donde `SortConfig` transporta `column` y `direction`. Pulsar la columna activa llama a `SortDirection::toggle`; pulsar una columna distinta siempre empieza en `SortDirection::Ascending`. El botón Clear la llama con una columna vacía y `SortDirection::None`. El host aplica el orden y devuelve el nuevo `column` / `direction`; el componente no guarda estado propio, y una instantánea nunca ejecuta el manejador.

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Sort`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- Todo control es un `<button>` real, así que está en el orden de tabulación, Enter y Espacio lo activan, y un lector de pantalla anuncia un botón nombrado por su texto («Name», «Qty», «Clear»).
- La dirección la transporta un glifo (`⇅` / `↑` / `↓`) que un lector de pantalla puede leer como símbolo o saltarse; no se escribe ningún `aria-sort` en ninguna parte, y el botón activo no recibe ningún `aria-pressed`. Un usuario que no puede ver el glifo no recibe ningún anuncio de qué columna está ordenada ni en qué dirección.
- El estado activo es una clase (`hk-sort-active`) usada para el color del indicador; los glifos y títulos de las columnas no activas son idénticos por lo demás, así que los dos estados solo difieren por el color y por la flecha.
- El nombre del botón de limpiar es su texto visible, «Clear», sin más contexto: en una barra de columnas no dice qué ordenación limpia. Colóquelo junto a la barra con el propio texto del host cuando el significado no sea obvio.
- Las columnas que no están marcadas como `sortable` no producen ningún botón, así que su ausencia no la anuncia nada.

## Componentes relacionados

- `HkTable` — la tabla de Vue cuyas cabeceras de columna son el control de ordenación, con el orden aplicado por usted.
- [Cell](./cell.md) — las celdas de datos que la barra ordena.
- [Selection](./selection.md) — la columna de selección que suele colocarse junto a las columnas ordenadas.
- [FilterBar](./filter-bar.md) — estrechar una lista en lugar de ordenarla.
- [Table](./table.md) — la página del componente tabla de Rust para la que se escribió esta barra.
