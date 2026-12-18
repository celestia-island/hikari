---
title: Paginación
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Paginación

`HkPagination` es la barra de páginas numeradas: flechas de anterior/siguiente, la serie de páginas plegada (primera página, una ventana alrededor de la actual, la última, una elipsis donde se plegó cada tramo), más el contador total y el selector de tamaño opcionales. Existe para que las listas paginadas dejen de tomar prestada la cola de «cargar más» cuando el productor ya conoce el número de páginas, y para que toda página de lista muestre la misma forma de paginador.

- Es un componente **controlado** que no almacena nada: `page` entra y cada petición sale verbatim por `update:page` (y el emit `change`) — sin acotar, sin copia local. El valor lo posee el anfitrión; un anfitrión que ignora una petición conserva su página.
- `pageCount` es la división del propio anfitrión, nunca se deduce aquí: un productor que conoce el tamaño de ventana y el total cuenta sus páginas y envía el número. La barra pinta lo que le dicen.
- Para una lista cuya longitud es genuinamente desconocida (un flujo, una cola que crece), usa [LoadMore](./load-more.md) — el paginador exige un recuento de páginas con autoridad.

## Importar

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

La forma Rust es una función simple, `Pagination(PaginationProps { … })`; dentro de `rsx!` la forma elemento es `Pagination { … }` y toda prop salvo `page` / `page_count` puede omitirse. El par `update:page` + `change` de Vue es allí el único `on_page_change`, y la cadena `size` es el enum `PaginationSize` — `Small`, `Medium` (por defecto), `Large`.

## La serie de páginas plegada

La serie muestra la página 1, una ventana de ancho `siblings` alrededor de la actual, la página `pageCount`, y una marca `…` donde se plegó cada tramo de páginas no listadas. Los anclajes siempre llevan los extremos: una página de la ventana que ES un extremo es el propio anclaje, y el cuadro nunca se pinta dos veces. `siblings` vale `1` por defecto, lo que mantiene cinco cuadros y dos flechas en una serie larga — la forma que un usuario cuenta de un vistazo. Un `pageCount` degenerado (`<= 1`) pinta el único cuadro de la primera página, sin elipsis.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## Contador total y selector de tamaño

`showTotal` pinta la línea localizada «inicio–fin de total» y necesita TANTO `total` COMO `pageSize` — si falta cualquiera, se omite la línea en vez de imprimir un denominador adivinado. `showSizer` pinta el `<select>` de tamaño con la lista por defecto histórica (`10 / 20 / 50 / 100`) más el tamaño del anfitrión cuando no está en la lista; una elección emite `update:pageSize` + `sizeChange` y quien recalcula `pageCount` es EL ANFITRIÓN (la barra nunca repite la división ni el acote).

## Conectarla a una página

La barra informa de la intención, la página posee los datos: guarda `page` en un ref (o el modelo de datos de la surface), vuelve a consultar en `change` y pinta la ventana devuelta. `disabled` rechaza cada control de la barra — flechas, cuadros, selector — para una instantánea que no debe navegar.

## Accesibilidad

- La barra es un hito `<nav>` con `aria-label` («Paginación»): un lector de pantalla la nombra y el usuario puede saltar entre las barras de un documento largo.
- El cuadro actual lleva `aria-current="page"` — el estado lo anuncia el propio botón, no un envoltorio.
- Las flechas son botones reales con `aria-label` localizados («Página anterior» / «Página siguiente») y pintan `disabled` en sus extremos; una flecha deshabilitada sale del orden de tabulación en vez de anunciarse como rota.
- Las marcas `…` son spans `aria-hidden`: las páginas plegadas no son controles alcanzables, y una elipsis no es un botón — anunciarla sugeriría una affordance que no existe.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**Propiedades** — `Pagination`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## Componentes relacionados
