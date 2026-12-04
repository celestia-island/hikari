---
title: Anchor Ancla
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor Ancla

`Anchor` es el riel de navegación dentro de la página exclusivo de Rust: una lista de `AnchorItem`s renderizados como botones, seguida de los hijos del host, las secciones a las que apuntan. Una pulsación marca ese elemento como activo y, en un destino de navegador, desplaza la página a la sección que nombra.

Esta página documenta una **superficie de migración heredada**. `Anchor` se asentó en el crate de Rust antes de que existieran las páginas de componentes, y `packages/vue/src` no incluye ningún `HkAnchor`, así que no hay réplica en Vue ni espejo de hoja de estilos compartida. Su forma es estrecha —un riel lateral fijo de botones de texto plano más el contenido del host— y el desplazamiento suave solo existe cuando el crate se compila para `wasm32`: en cualquier otro destino el manejador de pulsación solo mueve el marcador activo. Para trabajo nuevo, el propio marcado de tabla de contenidos de un host es el reemplazo; una lista de títulos dentro de una tarjeta, con `scroll-behavior: smooth` en el contenedor de desplazamiento, cubre el mismo terreno sin el posicionamiento fijo y sin el desplazamiento limitado por destino.

- El riel está pensado para un documento largo: cada `href` es un fragmento (`"#section-id"`) y cada objetivo debe ser un elemento que lleve ese `id` en algún punto del mismo documento.
- Un menú que navega entre páginas en lugar de dentro de una es `Menu` o [Sidebar (legacy)](./sidebar-legacy.md).
- Una barra de pasos que muestra la posición en una secuencia, sin enlaces, es [Stepper](./stepper.md).

## Importación

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` declara sus props como parámetros de función en lugar de como una lista de campos de estructura, y `#[component]` construye la estructura a partir de ellos: un parámetro sin `#[props(default = …)]` se convierte en un campo `Option<T>` que el constructor rellena con `Some`. Así que `items` y `children` son obligatorios en la estructura y un bloque tiene que escribirlos como `Some(…)` —`items: Some(vec![…])` y `children: Some(rsx! { … })`—, mientras que `items` se escribe desnudo solo en la documentación de otro sitio que llama a la función directamente. `position`, `offset` y `class` llevan valores predeterminados y se escriben desnudos. `AnchorItem` es la estructura de dos campos propia del crate —`{ href: String, title: String }`— y vive en `hikari_components`, no en el prelude.

## El riel y sus elementos

Todo elemento se convierte en un `<button class="hk-anchor-link">`. Las clases del riel vienen del constructor de utilidades de la paleta —una columna flex, un hueco de 0.5rem, un relleno de 0.75rem—, así que las reglas propias de la hoja de cada botón (relleno de 8px / 12px, nowrap, un tinte al pasar por encima) se apoyan encima de eso. El elemento activo es aquel cuyo `href` se pulsó, y lleva `hk-anchor-active`.

`position` es `"right"` por defecto y elige `hk-anchor-right`; cualquier otro valor recurre a `hk-anchor-left`: la cadena `"left"` es la única que no es el valor predeterminado. Ambas clases son `position: fixed` y van centradas verticalmente, así que el riel se desprende del flujo y flota sobre la página a 20px de ese borde.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## El slot de hijos y el desplazamiento

Los hijos son las secciones, y `Anchor` los renderiza tal cual dentro del mismo envoltorio que el riel: no se fija en ellos más allá de los `href`. El riel es fijo, así que no ocupa ancho en ese envoltorio: el host mantiene su columna de secciones en el flujo mientras los botones flotan a su lado.

`offset` es un `i32` medido en píxeles y vale 20 por defecto. En un destino de navegador una pulsación calcula `rect.y - offset - scrollY` para el elemento objetivo y pide a la capa de plataforma que se desplace en esa cantidad con comportamiento `smooth`, así que la parte superior de la sección se asienta `offset` píxeles por debajo del origen de la ventana. Reservar sitio para una cabecera de página fija es exactamente para lo que sirve ese número; la constante en sí no se suma a nada más.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## De dónde viene el desplazamiento

Solo el manejador de pulsación está limitado por destino. El ayudante `use_scrollspy` del componente —el hook que mantendría el marcador activo siguiendo la posición de desplazamiento— también se declara bajo `#[cfg(target_arch = "wasm32")]`, así que una compilación que no es de navegador no lo compila ni lo exporta. Los ayudantes de desplazamiento exportados tras la pulsación (`get_element_rect_by_id`, `get_scroll_y`, `scroll_to_with_options`) son funciones simples del módulo de plataforma con un stub no-op, así que el ejemplo de arriba renderiza y compila en cualquier destino; lo que pierde un destino que no es navegador es solo el movimiento real.

Esa separación merece conocerse cuando el riel lo renderiza una compilación estática: la instantánea muestra todos los elementos, con el marcador en ninguno de ellos, porque un marcador empieza vacío y solo una pulsación lo rellena.

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Anchor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## Accesibilidad

- El riel es un `div` de `<button>`s sin semántica de lista y sin nombre de grupo: un lector de pantalla se encuentra botones sueltos, no «en esta página». Envuelva el conjunto en un `nav` con un `aria-label` en el marcado del host cuando el riel sea un referente real.
- `title` es el único contenido del botón, así que el nombre accesible es el texto del elemento; `href` nunca se renderiza como enlace ni se describe, lo cual está bien mientras los títulos se lean como títulos y engaña cuando no lo hacen.
- Nada expone qué elemento está activo. `hk-anchor-active` es una clase con solo un cambio de fondo: sin `aria-current` y sin estado pulsado, así que un usuario de lector de pantalla no puede saber dónde está desde el riel.
- Los botones son botones reales: Tab llega a ellos en orden y Enter / Espacio los activa. El desplazamiento de página que disparan es un desplazamiento `smooth`, que las reglas de movimiento del navegador pueden suprimir.
- El riel es `position: fixed` y va centrado verticalmente: en una ventana baja una lista larga de `items` puede desbordar por ambos bordes, porque la hoja no fija altura máxima ni desplazamiento propio.

## Componentes relacionados

- [Sidebar (legacy)](./sidebar-legacy.md) — el árbol de navegación de Rust, cuando los enlaces van a otras páginas en lugar de a otros títulos.
- [Stepper](./stepper.md) — la barra de secuencia, cuando importa la posición y ningún enlace.
- [Layout](./layout.md) — el marco heredado que suele contener las secciones de un documento.
