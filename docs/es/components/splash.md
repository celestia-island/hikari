---
title: Pantalla de presentación
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash Pantalla de presentación

`HkSplash` es la presentación de marca a toda la ventana: un logotipo, un título, un subtítulo y una descripción opcionales, una insignia de estado, una fila de acciones y una banda de pie. Es la superficie que muestra un producto cuando la aplicación misma es el mensaje: un aviso de mantenimiento, una página de «próximamente», una pantalla sin conexión, un anuncio de versión.

- El componente es una **composición estática**: la hoja de estilos no lleva ningún `@keyframes` ni ningún `transition`, así que nada anima y nada queda oculto tras una línea de tiempo de JS. Lo que se renderiza es lo que muestra una instantánea.
- La insignia de estado es la única pieza de estado: `status` es uno de `online` / `offline` / `loading` / `coming-soon` (`coming-soon` por defecto) y se mapea a una variante de insignia fija.
- Una página de error con vía de reintento es `HkErrorLanding`; un widget decorativo de tema es [ThemeDecor](./theme-decor.md).

## Importación

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

El `Splash` de Rust vive en **`theme::`**, así que el nombre desnudo no está en el glob del crate. El árbol se compiló de cuatro maneras para determinarlo:

| Grafía | Resultado |
| --- | --- |
| `rsx! { Splash { … } }` solo con los globs del crate/prelude | **falla**: `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **falla**: `error: unexpected token` |
| `use hikari_components::theme::Splash;` y después `rsx! { Splash { … } }` | **compila** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` y después la etiqueta desnuda | **compila** |

`SplashProps` **sí** está en el prelude (las estructuras de props de tema se reexportan allí), así que solo la función y el enum de estado necesitan una importación con nombre.

## Logotipo, título, subtítulo y el slot de descripción

`logo` es una URL de imagen; `title` es el encabezado y también el `alt` del logotipo. El encabezado es el único elemento que **siempre** se renderiza: sin `title` definido recurre al slot `title`, y sin ninguno de los dos es un `h1` vacío, y por eso una presentación sin título sigue teniendo una estructura de encabezado correcta (y un encabezado vacío que llenar).

`subtitle` es una línea bajo el encabezado. Algo más largo pertenece al slot `description`, que se renderiza bajo el subtítulo como contenido libre. `logo`, `subtitle` y `title` se comprueban por veracidad en **ambos** lados: una cadena vacía no renderiza nada, así que una presentación dirigida por datos puede pasar `""` para «sin logotipo» sin ramificar en el host.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## La insignia de estado y los dos canales de etiqueta

`status` elige la variante de insignia mediante una tabla fija: `online` → éxito, `offline` → error, `loading` → advertencia, `coming-soon` → primaria. Cualquier cosa no reconocida también acaba en primaria, porque la tabla se consulta con una guarda `|| "primary"`: una errata en una cadena `status` de Vue muestra una insignia primaria en lugar de lanzar. El enum `SplashStatus` de Rust solo tiene los cuatro tokens reales, así que esa guarda se ejercita mediante `splash_badge_variant(raw)` en lugar de por la prop.

El **texto visible** es `statusLabel` cuando está definido, y el token en crudo en caso contrario (`online`, `offline`, `loading`, `coming-soon`). Es el único punto donde la API mira al usuario en ambos lados: un producto que muestra «coming-soon» con guion en lugar de «Coming soon» está mostrando el token, no cometiendo un error.

`statusLabel` está en ambos lados; `status` es el enum en el lado de Rust (`SplashStatus::Offline`) y la unión de cadenas en el lado de Vue.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

Cada una de estas cuatro presentaciones reclama toda la ventana, porque la raíz es una composición de página de altura completa y no una caja. Apilar dos en un ejemplo es por lo tanto una forma solo de documentación: en una página real hay exactamente una presentación.

## La banda de pie y las reservas del encabezado

`footer` es un slot que renderiza una banda `<footer>` al fondo de la composición, fuera del `<main>` centrado. Es el sitio para el número de compilación, una línea legal o una fila de enlaces: contenido que pertenece al mobiliario de la página en lugar de al mensaje. `actions` es una fila dentro de `<main>`, bajo la insignia de estado, y toma cualquier nodo: un botón, un enlace, un formulario pequeño.

`title` (la prop) gana al slot `title`. El slot existe para que un host renderice una marca denominativa estilizada sin renunciar al comportamiento de `alt` de la prop en el logotipo; cuando la prop está definida el slot se ignora del todo, en ambos lados.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**Propiedades** — `Splash`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## Accesibilidad

- El encabezado es un `h1` real y es el único elemento que existe siempre, así que la página tiene siempre un encabezado de nivel superior: vacío cuando no se rellena ni `title` ni el slot. Nunca lo deje vacío en una página real.
- El `alt` del logotipo es el título, recurriendo al «Logo» localizado (`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`) cuando no hay título. Una imagen de logotipo que repite el texto del `h1` adyacente se anuncia dos veces; pase un título y deje que el alt lo repita, o acepte la duplicación: el componente no marca la imagen como decorativa.
- La insignia de estado es visual: la variante de insignia lleva el color, y el texto es `statusLabel` o el token en crudo. No hay `role="status"` ni región viva, así que un cambio de estado no se anuncia: una presentación que pasa de «loading» a «online» necesita que el host mueva el foco o lo anuncie.
- El pie se renderiza como un elemento `<footer>`, que es `contentinfo` solo cuando la presentación es el nivel superior de la página. Anidado dentro de otro artículo o sección pasa a ser un pie con alcance.
- Nada de la composición toma el foco al montar, y la fila de acciones es contenido corriente: ponga un control real en ella en lugar de fiarse de que la presentación sea navegable con teclado por sí misma.

## Componentes relacionados

- [ThemeDecor](./theme-decor.md) — para temas que quieran colocar un widget decorativo en una página, en lugar de sustituir la página por un mensaje.
