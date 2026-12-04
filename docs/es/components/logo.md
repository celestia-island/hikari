---
title: Logo Logotipo
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo Logotipo

`HkLogo` es la marca de producto: un hueco cuadrado y redondeado que muestra una imagen (`src`) o una cara de marcador de posición: la inicial de `alt`, o un azulejo de tono pleno con el glifo de capas del crate cuando `alt` está vacío. Su tamaño es un paso con nombre (`xs` … `xl`), nunca un número de píxeles, para que una cabecera, una pantalla de presentación y un pie puedan compartir una sola marca en tres escalas sin tres recursos de imagen.

- El quinto glifo de una barra de herramientas o de un menú es [HkIcon](./icon.md); el logotipo es la única marca que representa al producto mismo.
- Un logotipo que navega al inicio es `href`: la raíz pasa a ser un `<a>` y conserva la misma caja.
- Las páginas de Rust tienen **dos** componentes llamados `Logo`. Esta página es el espejo de la marca de Vue, accesible como `theme::logo::Logo`; el ejemplo de abajo lo explicita con una importación con nombre. El `Logo` de la raíz del crate es un componente de imagen más antiguo y no relacionado, documentado en [Logo (heredado)](./logo-legacy.md); los dos **no** son espejos el uno del otro.

## Importación

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

El espejo de Rust es `theme::logo::Logo`, y llegar a él desde el envoltorio de documentación necesita una importación con nombre. La razón: el envoltorio importa con glob la raíz del crate *y* el prelude, y ambos llevan un `LogoProps`: el de la raíz del crate pertenece a [Logo (heredado)](./logo-legacy.md) (`basic::image`), y el del prelude al espejo. Un `Logo { … }` desnudo sobre esos globs informa por lo tanto de `` error[E0659]: `LogoProps` is ambiguous ``; `theme::logo::Logo` desambigua.

La solución es una importación con nombre, que resuelve la ambigüedad y satisface la macro (compone `<Tag>Props` a partir de la grafía de la etiqueta —`Logo` → `LogoProps`— y encuentra la que tiene nombre).

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Todos los ejemplos de Rust de abajo abren con esa línea. Una aplicación que importa nombres en lugar de globs nunca ve la colisión. Esta página no tiene fence que la muestre, así que la razón se queda aquí en el texto: el envoltorio importa con glob, el componente no.

Para una aplicación que no importa con glob la raíz del crate, el componente es:

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

La forma en Rust es una función simple, `Logo(LogoProps { … })`; `LogoSize` lleva los cinco pasos y no está en el prelude.

## Tamaños

Cinco pasos se mapean sobre el registro `sizeMap`: `xs` = 1.25rem, `sm` = 1.625rem, `md` = 2rem (el predeterminado), `lg` = 3.5rem y `xl` = 5rem. El paso define el ancho *y* el alto de la caja interior; el marcador de posición conserva el mismo cuadrado, así que una plantilla que cambia una imagen por la cara de iniciales nunca se reacomoda.

El paso de resolución de Vue es `sizeMap[size] ?? sizeMap.md`, así que un token desconocido (incluida la cadena vacía) resuelve a `md` en lugar de a una longitud que falta. El espejo de Rust lleva el mismo registro como `LOGO_SIZE_MAP` y la misma guarda `??` en `logo_size_from_str`, más un enum `LogoSize` tipado (`Xs`, `Sm`, `Md`, `Lg`, `Xl`) para quienes llaman y quieren resolverlo por adelantado.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## Imagen o marcador de posición

Con `src` la marca es un `<img class="hk-logo-img">` dimensionado por `size`, con `alt` escrito tal cual. Sin él —y un `src` vacío cuenta como ausente, exactamente como la prueba de veracidad de Vue— la marca es un `<div class="hk-logo-placeholder">` relleno con el color primario de la paleta: muestra el primer carácter de `alt`, en mayúscula, y cuando `alt` está vacío recurre al glifo de capas del crate.

El espejo de Rust reproduce esa rama byte a byte (`has_src` es `src` no vacío, así que `None` y `Some("")` toman ambos la cara de marcador de posición), incluido el glifo JSX en línea, que emite mediante `dangerous_inner_html` sobre un host `display:contents` para que el SVG no reciba ninguna caja extra.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

El ejemplo usa una imagen `data:` en línea para que la página no necesite ningún recurso externo. Los dos últimos muestran la rama que lleva el nombre: la inicial es el primer carácter en mayúscula (`"celestia"` → `C`), y sin ningún `alt` el marcador de posición recurre a la palabra localizada «Logo» como nombre accesible.

## Un enlace

`href` convierte el elemento exterior en un `<a class="hk-logo">` en lugar de un `<div class="hk-logo">`; la caja, la marca y el evento de clic son idénticos en ambos casos, lo que hace que un logotipo de cabecera que enlaza al inicio sea un cambio de una línea. El `href` pasa por la misma lista de esquemas permitidos que el resto de la biblioteca (`safeHref`): `http(s)`, `mailto`, `tel`, y rutas relativas.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## Interacción

La marca emite `click` en una pulsación en cualquier parte de la caja, enlace o no. Con `href` la pulsación sigue además al ancla, así que un host que la intercepte debe llamar a `preventDefault` sobre el evento que emite. El espejo de Rust informa de la misma pulsación mediante `onclick` y no guarda estado propio.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

El ejemplo suprime la navegación para que el contador se quede en la página: pulsar la marca lo incrementa en lugar de abandonar el documento. Esta sección no tiene ningún fence de Rust por diseño: el contador es una interacción, y una instantánea estática no puede ejecutarla.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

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

**Delta entre las dos formas.** Lea esto antes de fiarse de la tabla de Rust de arriba. `Logo` es el único nombre compartido del crate, y `component_api` resuelve el `component.rust: Logo` de la página al componente de la raíz del crate en `basic/image.rs`: el antiguo [Logo (heredado)](./logo-legacy.md). Así que la tabla lista los campos de ese componente (`src`, `alt`, `size`, `class`, `style`, `href`) y no los del espejo.

El espejo `theme::logo` que documenta esta página toma una estructura distinta:

| Prop | Tipo | Predeterminado |
| --- | --- | --- |
| `src` | `Option<String>` | `None`: `None` o una cadena vacía renderiza la cara de marcador de posición |
| `alt` | `String` | `""`: `alt` de la imagen, etiqueta del marcador de posición y fuente de la inicial |
| `size` | `LogoSize` | `LogoSize::Md`: `Xs`, `Sm`, `Md`, `Lg`, `Xl` |
| `href` | `Option<String>` | `None`: pasa por `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None`: reemite la pulsación del host |

Esos cinco campos son los que documenta la propia cabecera del espejo y los que construyen sus pruebas unitarias; los fences de esta página no pueden ejercitarlos (véase [Import](#import)), y por eso esta tabla está citada de `packages/components/src/theme/logo.rs` en lugar de generada. [Logo (heredado)](./logo-legacy.md) es la página que posee la lista de campos generada de arriba.

## Accesibilidad

- Con una imagen, el nombre de la marca es su `alt`. Manténgalo corto —el producto o el nombre del sitio, no una frase— porque el ancla de alrededor hereda ese texto como su nombre de enlace.
- Sin imagen, el marcador de posición lleva `role="img"` y un `aria-label` que es `alt` cuando se da y la reserva localizada «Logo» en caso contrario. Un `alt` vacío nombra por lo tanto igualmente la marca; no la hace decorativa. Para ocultar una marca de plantilla del árbol de accesibilidad, no renderice el logotipo en absoluto.
- La cara de iniciales muestra un solo carácter en mayúscula mientras el nombre sigue siendo todo el `alt`: un lector de pantalla lee «Celestia», nunca «C».
- La forma con enlace es un `<a>`, así que está en el orden de tabulación y la hoja le da un contorno `:focus-visible` de dos anillos. La forma `<div>` no es enfocable; un logotipo que no enlaza no debería ser mobiliario pulsable, así que no le ponga un manejador `click` como si fuera un botón. Si la marca debe ser un botón, envuélvala en un `<button>` real y etiquételo.
- Un valor `href` falla cerrado a `#`: un esquema hostil o mal escrito convierte la marca en un ancla inerte que no va a ninguna parte, que es el fallo previsto para un valor en el que el componente no puede confiar.

## Componentes relacionados

- [Logo (heredado)](./logo-legacy.md) — el `Logo` de la raíz del crate: un componente de imagen más antiguo que comparte el nombre de Rust de esta página y no es un espejo de ella.
- [HkIcon](./icon.md) — la primitiva de glifo para toda marca que no sea la de producto.
- [HkAvatar](./avatar.md) — la imagen de identidad con la misma idea de marcador de posición, dimensionada para una persona.
- [EmptyState](./empty-state.md) — donde una marca suele situarse sobre la invitación.
