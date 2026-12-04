---
title: Grid Cuadrícula
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid Cuadrícula

`Grid` es el sistema de columnas exclusivo de Rust: una cuadrícula CSS de `columns` pistas iguales cuyos hijos son `Col`s, cada uno reclamando un span (y opcionalmente un desplazamiento). `Row` es la contrapartida flex de la misma familia: una fila flex envolvente con hueco, justificación y alineación; los dos se documentan juntos aquí porque `Col` no tiene sentido sin su cuadrícula.

Esta página documenta una **superficie de migración heredada**. La familia se asentó en el crate de Rust antes de que existieran las páginas de componentes, y `packages/vue/src` no incluye ningún `HkGrid` / `HkRow` / `HkCol`, así que no hay réplica en Vue ni espejo de hoja de estilos compartida. Para trabajo nuevo, CSS Grid o flexbox corrientes en el propio marcado del host lo reemplazan —la única superficie real del componente es un `grid-template-columns` en línea más un `grid-column` en línea por columna, que CSS hace directamente— o un `Container` cuando la necesidad es un envoltorio de ancho máximo responsivo en lugar de columnas.

- Un esqueleto de página entero es asunto del host; el marco heredado es [Layout](./layout.md).
- El ritmo vertical y los huecos entre bloques son `Space`; una regla entre bloques es [Divider](./divider.md).
- Un bloque de contenido con título que casualmente contiene una cuadrícula es `Section`.

## Importación

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

Cada uno es una función simple: `Grid(GridProps { … })`, `Col(ColProps { … })`, `Row(RowProps { … })`. Las tres tienen `children` como campo obligatorio, y ninguna de las tres estructuras de props la reexporta el prelude: un host que necesite nombrar una la toma de `hikari_components` mismo. Dentro de `rsx!` toda prop puede omitirse salvo el campo de slot obligatorio, y ese campo tiene que nombrarse en esta familia (véase abajo), así que todos los ejemplos lo pasan explícitamente.

## Grid y Col

`Grid` escribe `grid-template-columns: repeat({columns}, minmax(0, 1fr))` en línea, con `columns` valiendo 12 por defecto; `gap` elige un escalón de un conjunto cerrado —`sm` (0.5rem), `md` (1rem, el predeterminado) y `lg` (1.5rem)— y cualquier otra cosa recurre a `md`. El contenido largo no puede reventar la pista, porque `minmax(0, 1fr)` deja que las pistas encojan por debajo del ancho de su contenido.

`Col` escribe `grid-column: span N` en línea a partir de `span`, y `grid-column: {offset + 1} / span N` cuando se define `offset`: el desplazamiento es el número de pistas que saltar, y el `.hk-col` de la hoja solo añade `min-width: 0`. `span` vale 12 por defecto cuando se omite, así que un `Col` desnudo toma toda la fila.

## Nombrar el slot de hijos

En esta familia los hijos llegan a través de un campo literalmente llamado `children`, escrito `children: Some(rsx! { … })` en los tres componentes: la misma forma en `Grid`, `Col` y `Row`. Un `Grid { Col { … } }` desnudo no compila: la macro entrega los nodos del bloque al slot como un nodo simple mientras el slot espera `Option<VNode>` (`E0308: expected Option<VNode>, found VNode`). Omitir el campo del todo entra en pánico en tiempo de renderizado con `` `children` is required but was not provided ``.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## Desplazamiento y Row

`offset` salta pistas antes de que empiece la columna, que es como una columna se empuja al borde final sin una columna de relleno vacía: `span: 4, offset: 4` en una cuadrícula de doce pistas empieza en la pista cinco y abarca cuatro.

`Row` es el hermano flex: `gap` lee los mismos escalones `sm` / `md` / `lg` (predeterminado `md`), `wrap` vale `true` por defecto, `justify` toma `start` (el predeterminado), `center`, `end`, `between` o `around`, y `align` toma `start`, `end`, `stretch` o `center` (el predeterminado). `rtl` anula la dirección de disposición del tema para la instancia, invirtiendo la fila a `row-reverse`. Los estilos en línea que escribe el componente van primero y la prop `style` se añade al final, así que un host puede anular una declaración que no le gustara.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## Spans responsivos

`span_md` y `span_lg` rellenan las clases de utilidad `md:col-span-*` / `lg:col-span-*`, y los puntos de ruptura son los de la propia hoja: `md` desde 768px, `lg` desde 1024px. `span_sm` se declara pero no tiene contrapartida en la hoja de estilos: no hay regla `sm:col-span-*` y nada lo lee, así que omitirlo no cambia nada en pantalla. **No** hay punto de ruptura detrás de la clase base —`.col-responsive` es `grid-column: span 12` y el componente también escribe `grid-column: span N` en línea, así que en una ventana por debajo de 768px una columna sigue abarcando su span base, no doce—. Un host que necesite una verdadera pila mobile-first fija él mismo la declaración en línea o usa sus propias clases.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Grid`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**Propiedades** — `Row`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**Propiedades** — `Col`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- `Grid`, `Col` y `Row` renderizan `div`s simples sin roles, sin referentes y sin nombres; el orden de lectura y de tabulación es el orden del DOM que escribió el host, y la reordenación visual mediante `offset` o una `Row` invertida no lo cambia: mantenga el orden del DOM significativo para usuarios de teclado y de lector de pantalla.
- El ajuste (`Row.wrap`, el predeterminado) puede reordenar visualmente los elementos en ventanas estrechas; nada anuncia el reflujo, así que evite separar una etiqueta de su control a través del ajuste.
- Aquí no hay gestión de foco ni manejo de teclado; las paradas de foco vienen del contenido.
- `Grid` escribe la lista de pistas en línea, así que una hoja de estilos del host no puede añadirle un punto de ruptura sin anular la declaración en línea.

## Componentes relacionados

- [Layout](./layout.md) — el marco de página heredado cuya fila de cuerpo contiene un aside y una región principal.
- `Container` — el envoltorio responsivo de ancho máximo para el contenido de página.
- `Space` — la primitiva de pila y hueco para el ritmo vertical entre filas de cuadrícula.
- [Divider](./divider.md) — la línea de regla, cuando una región necesita un borde visible en lugar de un hueco.
