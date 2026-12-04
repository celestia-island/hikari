---
title: Breadcrumb (legacy) Ruta de navegación (heredada)
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb (legacy) Ruta de navegación (heredada)

`Breadcrumb` es una superficie de migración heredada: la ruta del crate de Rust —un `<nav aria-label="Breadcrumb">` que contiene `BreadcrumbItem`s, cada uno un ancla (o un span simple) seguido de un cheurón separador—. `BreadcrumbSeparator` es el mismo cheurón como elemento autónomo. Mantiene compilando las páginas de Rust existentes; el código nuevo debería preferir la ruta de Vue, [HkBreadcrumb](./breadcrumb.md).

Las tres piezas no tienen página propia: `BreadcrumbItem` y `BreadcrumbSeparator` se documentan aquí con el contenedor que los dispone.

- Los dos **no** son espejos uno del otro, a pesar del nombre compartido. `HkBreadcrumb` es un componente solo de Vue que toma un array `items` (`{ label, to }`) y renderiza un `<ol>` cuyos elementos genera él; este `Breadcrumb` es un contenedor de Rust cuyos hijos escribe el host, con la elección de enlace/span hecha por elemento a partir de `href` y `onclick`, y no renderiza ni un elemento de lista ni un `separator` propio. El mismo nombre en los dos lenguajes significa dos componentes distintos.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma; en una superficie nueva use [HkBreadcrumb](./breadcrumb.md), que posee la semántica de lista y los escalones de tamaño.
- Una ruta de secciones en un riel lateral es [Sidebar (legacy)](./sidebar-legacy.md); un único enlace de «volver a la lista» es un `Link`.

## Importación

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

Cada uno es una función simple que toma su estructura de props: `Breadcrumb(BreadcrumbProps { … })`, `BreadcrumbItem(BreadcrumbItemProps { … })`, `BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`. Las dos estructuras de props con campos —`BreadcrumbProps` y `BreadcrumbItemProps`— están en el prelude; `BreadcrumbSeparator` declara su único parámetro en línea, así que su estructura no lo está. Todo campo de las tres tiene valor predeterminado, así que dentro de `rsx!` toda prop puede omitirse, incluido `item_key`, que se renderiza entonces como la cadena vacía. Dos grafías **no** funcionan, y ambas vienen de la regla deslizante de slot obligatorio: el `children` final de `Breadcrumb` tiene que escribirse desnudo (`children: rsx! { … }`), y los `children` de un elemento igualmente (`children: rsx! { span { "Home" } }`, atención a la coma final); envolver cualquiera de ellos en `Some(…)` es un error de tipos.

## La ruta y sus elementos

`Breadcrumb` construye su lista de clases a partir de la paleta (`hk-breadcrumb` más fila flex y un hueco de 0.5rem), añade `class` y escribe `aria-label="Breadcrumb"` en el `<nav>`. Sus hijos son los elementos, en orden, y nada más: el componente no añade ninguna hoja ni ningún separador final.

`BreadcrumbItem` toma tres formas, decididas por sus dos campos: con `href` renderiza `<a class="hk-breadcrumb-link">`; sin `href` pero con `onclick` renderiza un `<span class="hk-breadcrumb-link">` que sigue llevando el manejador; sin ninguno de los dos renderiza `<span class="hk-breadcrumb-current">`. En todas las formas se añade un `span.hk-breadcrumb-separator` que contiene el cheurón **después** de la etiqueta, así que una ruta de tres elementos dibuja tres cheurones y el último va detrás de la página actual. `item_key` vale por defecto la cadena vacía y el marcado no lo lee en absoluto.

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## Una pulsación en lugar de un enlace, y `class`

Un elemento con `onclick` y sin `href` es el caso de enrutador propio del host: el span no es enfocable y no lleva rol, pero el manejador está cableado, y la regla `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` de la hoja hace que el texto del último elemento se lea como la página actual y le quita sus eventos de puntero, así que un manejador de clic pertenece a los elementos **anteriores** al último.

`class` en el contenedor se añade después de las clases de paleta, y `class` en un elemento después de las de ese elemento; ambas son las vías de escape para dar espaciado a una ruta concreta.

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## El separador autónomo

`BreadcrumbSeparator` renderiza `span.hk-breadcrumb-separator` y toma una única cadena `separator`, vacía por defecto. Vacía significa el SVG de cheurón de 16px; cualquier valor no vacío se escribe como texto en su lugar, así que `separator: "›".to_string()` da un divisor de carácter. Note que **no** es el `separator` de `BreadcrumbProps`: ese se declara en el contenedor, vale `"/"` por defecto y ninguna ruta de código lo lee, así que nunca llega a un elemento ni a la página.

Un elemento ya añade su propio cheurón, así que un separador colocado entre elementos duplica el divisor: use el elemento autónomo con elementos cuyo cheurón haya suprimido, o como divisor en una ruta escrita a mano.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Breadcrumb`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**Propiedades** — `BreadcrumbItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Propiedades** — `BreadcrumbSeparator`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- El contenedor es un `<nav>` real con nombre «Breadcrumb», así que un usuario de lector de pantalla obtiene un referente `navigation` al que saltar. Dos rutas en una misma página producen dos referentes con el mismo nombre; sepárelos o renombre uno en el marcado del host.
- **No hay lista**: los elementos son `div`s de enlaces y spans, así que el número de niveles y la «página actual» no se anuncian. Ninguno de los dos componentes escribe `aria-current="page"`: el elemento actual se marca solo con la clase `hk-breadcrumb-current` y con la regla de último hijo de la hoja.
- El cheurón separador es un SVG en línea sin `aria-hidden` y sin título, así que un lector de pantalla puede detenerse en él y no anunciar nada. El cheurón final del último elemento es el infractor habitual; la ruta de Vue [HkBreadcrumb](./breadcrumb.md) omite el separador tras el último elemento.
- Un elemento hecho clicable mediante `onclick` sin `href` es un `<span>`: no es enfocable y no tiene rol, así que la acción es solo de puntero. Dé al host un enlace real (un `href`) siempre que la ruta deba ser operable con teclado.
- La hoja quita los eventos de puntero del último elemento, que es la forma correcta para «usted está aquí» y el sitio equivocado para un menú.

## Componentes relacionados

- [HkBreadcrumb](./breadcrumb.md) — la ruta de Vue con el mismo nombre; la grafía preferida para superficies nuevas, y no un espejo de este componente.
- [Sidebar (legacy)](./sidebar-legacy.md) — el árbol de secciones de Rust, cuando la ruta es un riel en lugar de un camino.
- [Stepper](./stepper.md) — la barra de secuencia numerada, cuando importa la posición en un flujo en lugar de la ubicación en una jerarquía.
