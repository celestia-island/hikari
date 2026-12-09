---
title: Logotipo (Rust)
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (Rust) Logotipo (Rust)

`Logo` es un componente nativo del crate de Rust (el original anterior al espejo): el primer logotipo del crate de Rust, un `<img class="hk-logo">` simple con una altura fija, un ancho máximo y `object-fit: contain`. Toma la URL de la imagen como su única prop obligatoria y pone una caja `contain` a su alrededor para que un logotipo ancho y un icono cuadrado encajen en el mismo hueco. Mantiene compilando las páginas de Rust existentes; el código nuevo debería preferir el espejo de la marca de Vue, `theme::logo::Logo`, documentado en [Logo](./logo.md).

- Los dos **no** son espejos uno del otro, a pesar del nombre compartido. Este componente posee el nombre `Logo` de la raíz del crate y renderiza un único `<img>`; el logotipo instrumentado es `theme::logo::Logo`, que renderiza una imagen *o* una cara de marcador de posición dentro de un ancla o un div, con tamaños con nombre, un evento de clic y un glifo de marcador de posición. El mismo nombre en dos módulos significa dos componentes distintos y, de forma insólita en este crate, el *antiguo* es el que se quedó con el nombre corto.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma, y cambie a `theme::logo::Logo` cuando esa página necesite la marca de cabecera o de splash: tamaños con nombre, la cara de iniciales o de glifo, y el enlace `href`.
- Un logotipo en una cara de Vue es [HkLogo](./logo.md): este componente no tiene forma propia en Vue.

## Importación

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

La forma en Rust es una función simple, `Logo(LogoProps { … })`. Dos cosas de ese bloque de importación son determinantes, y ambas se establecieron compilando los fences:

- `use hikari_components::*;` ya trae este `Logo`. Pero un fence también importa globalmente el prelude, y el `LogoProps` del espejo *de tema* llega a través de la reexportación de temas del prelude, así que un bloque `Logo { … }` simple informa de `` error[E0659]: `LogoProps` is ambiguous ``. La importación explícita `LogoProps as LegacyLogoProps` lo resuelve.
- La macro rsx compone el nombre de props a partir de la grafía de la etiqueta del componente (`LegacyLogo` → `LegacyLogoProps`) y no sigue un alias hasta el original, así que los ejemplos aliasan **ambos** nombres juntos y escriben `LegacyLogo { … }`.

## Altura y ancho máximo

`height` es la altura de la caja en píxeles (predeterminado 40) y `max_width` su techo (predeterminado 160); la imagen se fija en `width: auto` con `object-fit: contain`, así que un logotipo ancho queda limitado por el ancho y una marca alta por la altura. Ambos son números, no longitudes CSS: un host que necesite una caja de 2rem pide `32`.

Ambos campos se escriben en el estilo en línea incondicionalmente, así que un bloque que los omita obtiene una caja de 40×0 (`max-width: 0`) que no pinta nada, no una imagen a tamaño natural. En el ejemplo de abajo cada bloque nombra los dos valores que necesita.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

Los ejemplos usan imágenes `data:` en línea para que la página no necesite ningún recurso externo, y por eso también los fences se describen a sí mismos: el mismo literal de URL aparece en cada bloque.

## Texto alternativo y clases del host

`alt` se escribe en la imagen tal cual. Su `#[props(default = "Logo")]` nunca llega a ningún sitio de llamada: la macro `#[component]` reescribe los parámetros `String` en campos `Option<String>`, así que un `alt` omitido renderiza `alt=""` y la marca se anuncia como nada: una imagen con alt vacío es decorativa. Pase un nombre explícitamente siempre que la marca signifique algo. `class` se añade después de la clase propia del componente, que es la vía de escape para un margen puntual o un gancho del host; los estilos están en línea, así que un host no puede retiñir la caja con una clase propia.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Logo`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**Delta entre los dos nombres `Logo`.** Esta tabla es el componente de la raíz del crate, que es al que resuelve el `component.rust: Logo` de una página. El espejo de tema tiene un conjunto de campos distinto —`src: Option<String>`, `alt`, `size: LogoSize`, `href`, `onclick`—, listado en [Logo](./logo.md).

## Notas

- `height` y `max_width` son `u32` en píxeles, no `Option`, así que no hay forma de decir «tamaño natural»: el valor útil más pequeño es el que encaje en la altura de fila del contexto. Pasar `0` es legal y colapsa la caja.
- `src` es obligatorio y no se comprueba el esquema; a diferencia del espejo de tema, que pasa su `href` por la lista de permitidos de la biblioteca. Un valor de `src` procedente de una carga del servidor es cosa del host validarlo.
- La caja usa estilo en línea (`height`, `max-width`, `width:auto`, `object-fit:contain`), así que una hoja de estilos del host que quiera otro modo de encaje tiene que anular estilos en línea en lugar de una regla.
- La marca de Vue [HkLogo](./logo.md) es la grafía preferida para superficies nuevas: tamaños con nombre en lugar de píxeles, una cara de marcador de posición cuando falta la imagen, un enlace `href` con lista de permitidos y un evento `click`.
- El espejo de tema es alcanzable como [`theme::logo::Logo`](./logo.md); es el componente a elegir cuando la marca debe parecerse a la de la biblioteca de Vue.

## Accesibilidad

- La marca es un único `<img>` cuyo nombre es `alt`. El valor predeterminado declarado `"Logo"` no sobrevive a la macro del componente (véase la nota sobre `alt` arriba), así que un `alt` omitido renderiza uno vacío y la marca sale del árbol de accesibilidad. Pase el nombre del producto siempre que el logotipo sea lo único que nombra lo que el usuario está viendo.
- Una imagen cuya URL no carga muestra el recurso de imagen rota del navegador al tamaño de la caja; aquí nada aporta una cara de reserva, que es una de las razones por las que existe el espejo de tema.
- El elemento no es enfocable y no lleva más rol que el propio de la imagen, lo cual es correcto para una marca decorativa pero significa que un logotipo clicable tiene que envolverlo el host en un enlace o un botón real.

## Componentes relacionados

- [Logo](./logo.md) — el espejo de la marca de Vue; el logotipo preferido para páginas nuevas, alcanzable como `theme::logo::Logo`.
- [HkIcon](./icon.md) — un único glifo por nombre, para marcas que no son de la marca.
- [HkAvatar](./avatar.md) — el slot de imagen que sí tiene una cara de marcador de posición.
