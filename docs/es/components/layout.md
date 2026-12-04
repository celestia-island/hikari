---
title: Layout Disposición
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout Disposición

`Layout` es el esqueleto de aplicación exclusivo de Rust: un fondo fijo, una cabecera a todo el ancho, una fila de cuerpo que contiene un aside y una región principal desplazable, y un pie a todo el ancho. Las cuatro piezas que coloca —`Header`, `Aside`, `Content`, `Footer`— no tienen página propia; esta página las documenta junto con el marco que las dispone.

Esta página documenta una **superficie de migración heredada**. `Layout` se asentó en el crate de Rust antes de que existieran las páginas de componentes, y `packages/vue/src` no incluye ningún `HkLayout`, así que no hay réplica en Vue ni espejo de hoja de estilos compartida. Trate su forma como congelada, no como el patrón de la casa. Para trabajo nuevo, el propio esqueleto de página del host (una cuadrícula CSS o un shell flex alrededor de las regiones reales de la página) reemplaza a `Layout`: el componente codifica una caja `100vh`, un cuerpo `calc(100vh - 60px)` pese a una cabecera de 64px, y una capa `Background` en cada árbol, lo que pelea con una página que ya posee su disposición; y `Header` / `Aside` / `Footer` siguen siendo usables por su cuenta dentro de ese shell.

- Una barra flotante sobre una página o un lienzo es [DockBar](./dock-bar.md); un esqueleto de página es el marcado propio del host.
- Tras el marco, el contenido son secciones corrientes: `Section` para un bloque con título, `Space` para los huecos, [Divider](./divider.md) para las reglas.
- Un sistema de columnas responsivo es [Grid](./grid.md).

## Importación

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

Cada uno es una función simple que toma sus props directamente: `Layout(LayoutProps { … })`, `Header(HeaderProps { … })`. `Layout` / `Header` / `Content` / `Aside` se declaran con listas de parámetros en línea, así que sus estructuras `*Props` no las reexporta el prelude: impórtelas explícitamente si un host necesita nombrar el tipo. `Footer` es el que declara un `FooterProps`, y está en el prelude; `Grid` / `Row` / `Col` siguen la misma división (véase [Grid](./grid.md)). Dentro de `rsx!` toda prop puede omitirse salvo el slot `children` obligatorio, que no tiene valor predeterminado en ninguno de los cinco (omitirlo entra en pánico con `` `children` is required but was not provided ``). En estos ejemplos `children` se escribe como `children: Some(rsx! { … })` en `Layout`, `Header` y `Aside` —la forma que la macro acepta aquí— y como el `children: rsx! { … }` desnudo que toman los bloques `Footer` y `Content`; `header`, `aside` y `right_content` son slots `Option` escritos como `Some(rsx! { … })`.

## El marco (Layout, Header, Aside, Footer)

`Layout` tiene tres props de slot y un slot predeterminado: `header` renderiza a todo el ancho arriba, `aside` pasa a ser la barra lateral y activa la clase `hk-layout-has-sidebar` (una columna fija de 260px al lado de la región principal), `footer` renderiza a todo el ancho abajo, y los hijos llenan `<main class="hk-layout-content">`, la única región desplazable del marco. `glassmorphism` y `background_color` se declaran pero la hoja ignora ambos: la raíz es `transparent` y `hk-layout-light` anula su propio fondo, así que lo único que se pinta detrás del marco es el elemento `Background` que el componente siempre emite primero.

El marco es `height: 100vh` con `overflow: hidden`, así que reclama toda la ventana allí donde se monte; dentro de un ejemplo de documento llena por lo tanto el escenario en lugar de quedar encajado en él.

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header y Aside

`Header` es la barra superior fija: 64px de alto, `position: sticky` en `top: 0`, `z-index: 100`, un borde inferior hasta que `bordered: false` lo cambia a la variante transparente. Sus hijos son el grupo inicial; `right_content` es un elemento final fijado al borde opuesto. `show_menu_toggle` añade la hamburguesa, que es `display: none` por encima de 768px y solo pasa a ser alcanzable en ventanas estrechas, y `on_menu_toggle` es el manejador del host para ella.

`Aside` es la columna de barra lateral: `width` es uno de `sm` / `md` / `lg` (200 / 260 / 320px según los propios valores de la hoja; `Layout` codifica 260px para la columna que dispone), `variant` es `light` o cualquier otra cosa para `dark`, y `header` / `footer` son slots de elemento opcionales que enmarcan la región de contenido desplazable. `rtl` anula la dirección de disposición del tema para esta instancia. Dos props se declaran pero son inertes: `collapsible` e `initial_open` siembran un `use_signal` local que ninguna regla de la hoja lee, así que el cajón en realidad nunca se cierra alrededor del panel; un host que necesite el colapso se lo queda de su lado.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content y Footer

`Content` es el envoltorio del área principal: `background_color` vale `var(--hi-background, #f5f5f5)` por defecto, `padding` vale por defecto la cadena `"p-6 lg:p-10"`, que el componente escribe tal cual en `style="padding: …"`, así que el valor predeterminado solo funciona como declaración de relleno para un valor CSS, y un host que quiera el sangrado previsto pase una longitud real. `scrollable` (el predeterminado) añade `overflow-y-auto`.

`Footer` es una franja centrada con 24px de relleno y un borde superior; sus hijos son el único contenido. Tanto `Header` como `Aside` están dentro de la fila de cuerpo del marco, mientras `Content` es el envoltorio al que se recurriría cuando una región principal no sea el `<main>` propio del marco.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Layout`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**Propiedades** — `Aside`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**Propiedades** — `Content`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**Propiedades** — `Header`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**Propiedades** — `Footer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- El marco renderiza elementos reales `header`, `main` y `footer`, así que la tecnología de asistencia obtiene referentes `banner` y `contentinfo` de los nombres de etiqueta, pero solo cuando el marco es la disposición de nivel superior de la página; anidarlo dentro de otro artículo o sección convierte esos referentes en referentes acotados.
- `Aside` renderiza un `<aside>` desnudo, que solo es un referente complementario cuando tiene nombre; dé a su slot de cabecera un título real (`h2`) para que la columna pueda saltarse con un salto de referente o de título.
- La región desplazable es `<main class="hk-layout-content">`; un usuario de teclado solo llega a ella como caja de desplazamiento enfocable cuando tiene el foco, así que mantenga el contenido enfocado dentro de ella en lugar de confiar en la región misma como parada.
- El conmutador de menú que `Header` puede renderizar tiene un `aria-label="Toggle menu"` codificado y lo oculta el CSS por encima de 768px; apuntar `on_menu_toggle` a un cajón mantiene el botón honesto solo mientras ese cajón exista.
- `Layout` pinta un elemento `Background` en cada árbol y no le da texto; es decorativo y no lleva nombre.

## Componentes relacionados

- [DockBar](./dock-bar.md) — la barra flotante para docks que viven sobre una página o un lienzo.
- [Grid](./grid.md) — el sistema de columnas que un host puede usar para construir su propio esqueleto.
- `Section` — un bloque de contenido con título, con `Spacer` para los huecos.
- `Container` — el envoltorio responsivo de ancho máximo para el contenido de página.
- [Divider](./divider.md) — la regla entre regiones de un esqueleto construido a mano.
