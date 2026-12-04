---
title: Waterfall Cascada
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall Cascada

`HkWaterfall` es la vista base para cascadas de tarjetas agrupadas en cubos: un flujo de elementos agrupado en secciones ordenadas (los cubos diarios de una vista de informes o historial), cada sección dispuesta en columnas independientes, todo dentro de una única región de desplazamiento que el componente posee. Es el padre que comparten las cascadas de chat: posee el mecanismo (agrupación en cubos, columnas, ventana, seguimiento del cubo activo) y ninguno del contenido, que llega por slots.

- Un conjunto acotado de tarjetas que vive dentro de la superficie de desplazamiento propia del host —el cuerpo de un modal, una sección de página— y solo necesita empaquetado denso es [HkMasonry](./masonry.md): la misma idea de columnas, sin posesión del desplazamiento y sin virtualización.
- Una lista vertical simple sin columnas es un `HkCardList`; la cascada es para contenido cuyas tarjetas difieren en altura y deben empaquetarse en lugar de formar bandas.
- Los slots de dock que la cascada reenvía (`dockTop` / `dockBottom`) pertenecen a [HkScrollContainer](./scroll-container.md); un dock que flota sobre una página es [HkDockBar](./dock-bar.md).

## Importación

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Waterfall(WaterfallProps { … })`. Las dos formas difieren en un aspecto estructural: Vue toma un flujo plano `items` más una devolución de llamada `bucketOf(item, index)` y lo agrupa ella misma, mientras el espejo de Rust toma las secciones como datos (`buckets: Vec<WaterfallBucket>`); un host que aún tenga un único flujo plano lo agrupa con `waterfall_group_buckets`, que lee el campo `bucket` propio de cada elemento y conserva el orden de primera aparición que hace el mapa de Vue.

## Cubos y columnas

Las secciones vienen de `bucketOf`: se le llama con el elemento y su índice en el flujo **completo** (a diferencia de `itemKeyOf`), y las claves conservan su orden de primera aparición. Una clave `null`, `undefined` o `""` recae en la misma sección sin nombre, y sin ningún `bucketOf` la lista es una sola sección plana. Cada sección lleva su clave en un atributo `data-*` (predeterminado `data-waterfall-bucket`) para que un salto pueda dirigirse a ella.

`columns` es un recuento o `"auto"`; `"auto"` deriva el recuento del ancho medido y de `columnMinWidth`. Dentro de una sección, los elementos se recorren **del más antiguo al más reciente** y cada uno se suelta en la columna actualmente más corta, así que un elemento recién antepuesto (el más nuevo) es el último paso del recorrido y ningún elemento anterior cambia de columna. Una sección con menos tarjetas que columnas deja columnas «vacías» que colapsan a ancho cero en lugar de comerse una parte de la fila.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

En ambas formas la segunda sección tiene una tarjeta a lo ancho de dos columnas, así que su segunda columna colapsa en lugar de dejar un fantasma a medio ancho a su lado. En el ejemplo de Rust la columna final `data-empty` es visible en el marcado exactamente por eso.

## Columnas automáticas y el riel

Con `columns="auto"` el recuento es `floor(width / columnMinWidth)`, nunca por debajo de uno; Vue lee ese ancho mediante un `ResizeObserver` en su propia raíz, mientras el espejo de Rust lo toma como la prop `width` (0 significa «desconocido» y da una columna). El slot `rail` se dibuja sobre el desplazador como hermano: recibe los cubos, la clave activa y una función `jumpToBucket` en el lado de Vue, y en el espejo de Rust es un `Option<Element>` simple que el host construye con los mismos datos; el espejo no incluye ningún `jumpToBucket` propio: deja el mecanismo de desplazamiento al host y exporta las funciones de decisión puras (`waterfall_active_bucket`, `waterfall_back_top_visible`) en su lugar.

La forma de Vue también expone `jumpToBucket`, `backToTop`, `getScrollTop`, `refresh` y los refs vivos `activeBucket` / `backTopVisible`, y emite `update:activeBucket` / `update:backTopVisible` para que el botón de volver arriba de un consumidor viaje en la misma pasada de desplazamiento en lugar de añadir su propio escucha.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## Estado vacío

El slot `empty` se renderiza en lugar de las secciones cuando no hay ningún cubo: un array `items` vacío en el lado de Vue, un vector `buckets` vacío en el lado de Rust. La región de desplazamiento, el riel y la superposición siguen montados a su alrededor, así que un botón de volver arriba o un dock de composición no parpadean fuera con el contenido.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**Propiedades** — `Waterfall`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## Accesibilidad

- La región toma su nombre de `ariaLabel` (`aria-label` en la raíz de la cascada); sin él la raíz es un `div` sin nombre, así que pase uno siempre que la cascada sea una región distinguible de la página.
- Cada tarjeta es contenido del slot del host, así que el orden de lectura es el orden de renderizado de las columnas: la colocación de más antiguo a más reciente hace que el orden del DOM siga a las columnas, no al flujo de elementos; una tarjeta que deba alcanzarse en el orden del flujo debería llevar su propio título.
- La ventana de Vue solo mantiene montadas las pantallas cercanas a la ventana (`overscanScreens`); el espejo de Rust no tiene ventana y monta todas las tarjetas, así que una sección muy larga cuesta el DOM completo en ese lado.
- Los saltos programáticos leen `prefers-reduced-motion` en el lado de Vue y recurren a un desplazamiento instantáneo; el espejo de Rust exporta las funciones de decisión puras para un host que posee su propio elemento de desplazamiento.

## Componentes relacionados

- [Masonry](./masonry.md) — empaquetado medido y sin virtualización para conjuntos acotados de tarjetas dentro de la superficie de desplazamiento propia del host.
- [Card](./card.md) — la tarjeta habitual dentro del slot `card`.
- `CardList` — la lista simple de tarjetas en una sola columna.
- [ScrollContainer](./scroll-container.md) — el host de desplazamiento cuyos slots de dock reenvía la cascada.
