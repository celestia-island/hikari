---
title: Pagination Paginación
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination Paginación

`Pagination` es una superficie de migración heredada: la barra de páginas del crate de Rust —una flecha anterior, los números de página (una tirada simple hasta siete páginas, una ventana con botones de puntos suspensivos más allá), una flecha siguiente, y opcionalmente una lectura «x–y de n» y un selector de tamaño de página—. No renderiza filas y no obtiene nada: el host dice cuántos elementos hay, y la barra informa de qué página se pidió.

`PaginationButton` es el botón de una página con el que se construye la barra, y no tiene página propia; esta página lo documenta con la barra que lo dispone. Renderiza una flecha, un número o unos puntos suspensivos y envuelve el resultado en el resplandor que da a la barra su realce de pulsación, y es el único miembro de esta familia que **no es alcanzable desde `rsx!`** en ninguna grafía (véase «PaginationButton» abajo).

El código nuevo debería paginar a través de `HkCardList`, que posee toda la superficie de lista —las filas, el total, el estado vacío y su propio paginador— en lugar de montar una barra junto a una tabla o lista dibujada a mano.

- Recurra a `Pagination` mientras migra una página de Rust que mantiene sus filas y su paginador separados; en una lista nueva use `HkCardList`.
- Las páginas propias de la barra son texto plano más allá de este componente; lo que *contiene* cada página es asunto del host.
- Una lectura de posición de desplazamiento en lugar de páginas es `ScrollProgressDock`; una cola de «cargar más» es [LoadMore](./load-more.md).

## Importación

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` es una función simple, `Pagination(PaginationProps { … })`. Dentro de `rsx!` `current` vale `1` por defecto, `page_size` `10`, `show_size_changer` y `show_total` `false`, `page_size_options` `[10, 20, 50, 100]`, `class` `""`, los dos manejadores `None` e `instance_id` `None`; `total` es el único campo sin valor predeterminado declarado (la macro lo rellena). `PaginationProps` y `PaginationButtonProps` están ambos en el prelude; `PaginationButtonContent` no, así que un host que nombre el enum lo toma de `hikari_components`.

## Páginas y la ventana

El recuento de páginas se deriva de `total` y `page_size` —`(total - 1) / page_size + 1`, con `0` elementos contando como una página—. Hasta siete páginas la barra imprime cada número como un `button.hk-pagination-item`, el actual llevando además `hk-pagination-active`; más allá de siete imprime `1`, unos puntos suspensivos de salto cuando la ventana se ha movido a la derecha, la página actual con sus dos vecinas, unos segundos puntos suspensivos cuando quedan páginas a la derecha, y el último número.

`current` siembra la barra; la barra conserva su propia señal de página a partir de ahí. La flecha anterior queda `disabled` en la página 1, la siguiente en la última página, y ambas son glifos de `Arrow` dentro de la misma cáscara de botón; cada botón —las flechas incluidas— va envuelto en un `Glow` para que el foco primario siga a la pulsación.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## Total, tamaño de página y los puntos suspensivos

`show_total` antepone `div.hk-pagination-total` con la ventana actual como texto; `show_size_changer` antepone `div.hk-pagination-size-selector` con un `select.hk-pagination-size-select` cuyas opciones vienen de `page_size_options`. Cambiar el tamaño recalcula el recuento de páginas y fija la página si ahora se pasa, e informa mediante `on_size_change`.

**El espejo imprime dos de esas cosas como texto literal.** `div.hk-pagination-total` renderiza la cadena `{_start}-{_end} of {total_items}` y cada opción de tamaño renderiza `{size} / page`: una cadena mixta se pasa tal cual en lugar de interpolarse, así que un lector ve las llaves. Lo mismo vale para la línea `Page 1 to {total_pages}` del popover de salto, que además solo existe dentro de una rama de puntos suspensivos abierta y por lo tanto nunca aparece en una instantánea.

Un botón de puntos suspensivos no es texto muerto: abre un pequeño popover con un campo numérico, un botón de flecha y una línea «Page 1 to n», y salta al confirmar. Las dos anclas de puntos suspensivos comparten un único estado de salto por instancia, y por eso existe `instance_id`: dos barras con el mismo id (predeterminado) escriben los mismos dos ids de DOM y abren la misma capa: dé a cada barra el suyo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## Qué informa una pulsación

`on_change` es un `EventHandler<u32>` que se dispara con la página que pidió una pulsación (las flechas, un número o un salto); `on_size_change` es un `EventHandler<u32>` que se dispara con el nuevo tamaño de página. La barra avanza primero su propia señal, así que un host que ignore la devolución de llamada sigue viendo moverse la página local: devuelva `current` solo cuando lleguen los datos. Una instantánea es declarativa: las marcas de los ejemplos vienen solo de `current`.

## PaginationButton

`PaginationButton` es la cáscara de botón que comparten los controles de la barra: un `div.hk-pagination-item` (más `hk-pagination-active` cuando `active`) con la caja en línea fija de 28px, que contiene un `Arrow`, un `Text` o unos `...` literales de `PaginationButtonContent`, envuelto en `Glow` salvo que `disabled`. Sus `glow_blur` / `glow_color` / `glow_intensity` ajustan ese resplandor.

No tiene ejemplo de marcado aquí porque **un bloque `rsx!` no puede construirlo en absoluto**: la forma campo a campo que emite la macro necesita `Default` en la estructura de props, y `PaginationButtonProps` solo deriva `Clone, PartialEq, Props`, así que `PaginationButton { … }` falla. Las tres grafías probadas contra `cargo build` en el propio espacio de documentación de este repositorio, y lo que informó cada una:

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

La llamada directa funciona, fuera de `rsx!` —`PaginationButton(PaginationButtonProps { … })` devuelve el elemento—, pero el fence tiene que terminar en una raíz `rsx!`, así que un ejemplo de documentación no puede mostrarla. Dos cosas de esa llamada merecen saberse si migra el código a mano: `onclick` es un `EventHandler<MouseEvent>` pelado (no `Option<…>`, a diferencia de cualquier otro manejador de esta familia), así que se escribe `onclick: event_handler(|_event: MouseEvent| ())`; y la barra misma **no** usa este componente: `Pagination` construye sus propios elementos `button.hk-pagination-item`, y por eso los controles de la barra son botones reales y la caja de este es un `div`.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Pagination`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**Propiedades** — `PaginationButton`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## Accesibilidad

- Los controles de página de la barra son elementos `<button>` reales, así que están en el orden de tabulación y Enter / Espacio los activa; las flechas deshabilitadas están realmente deshabilitadas, lo que las quita del orden de tabulación y dice a un lector de pantalla que no están disponibles. (El `PaginationButton` autónomo, si un host llega a usarlo, emite un `div` con un manejador de clic en su lugar: sin rol, sin parada de tabulación.)
- Nada marca la página actual como tal a la tecnología de asistencia: `hk-pagination-active` es una clase, y no se escribe ningún `aria-current="page"` (ni `aria-pressed`), así que la página seleccionada se anuncia como cualquier otro número.
- La barra no tiene referente, ni lista, ni rol de grupo, y las flechas no tienen nombre accesible: el único contenido del botón es un glifo SVG sin `aria-label` y sin `title`, así que un lector de pantalla llega a un botón sin nombre para anterior y siguiente.
- Los botones de puntos suspensivos son elementos `<button>` con un icono de puntos, igualmente sin nombre; abren un popover cuyos contenidos (un campo numérico, una flecha de envío, una línea de rango) quedan fuera del nombre del botón.
- El selector de tamaño es un `<select>` nativo con opciones escritas «`<n>` / page»; no tiene `<label>` asociado, así que el control se anuncia sin su propósito más allá del texto de la opción.
- La lectura del total es texto plano sin etiqueta, así que «51-100 of 250» se lee como una tirada de números en lugar de como un rango de un total.

## Componentes relacionados

- `HkCardList` — la lista de Vue que posee filas, total, estado vacío y su paginador; el reemplazo de una barra montada junto a filas sueltas.
- [LoadMore](./load-more.md) e [InfiniteTail](./infinite-tail.md) — hacer crecer una lista en su sitio en lugar de paginarla.
- [Cell](./cell.md) y [Table](./table.md) — las filas que un paginador gobierna, y la tabla de Rust para la que se escribieron.
- `ScrollProgressDock` — dónde está en una lista larga, en lugar de en qué página está.
