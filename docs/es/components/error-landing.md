---
title: Landing de errores
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding Landing de errores

`HkErrorLanding` es la única tarjeta de error de la familia. Dibuja un icono de tono, el código de error de la red y/o el estado HTTP como chips, un titular, una descripción, un panel de detalles en crudo siempre abierto y una fila de acciones, ya sea como página a toda la ventana (`variant="page"`, el valor predeterminado) o como tarjeta en el flujo que llena la región que la capturó (`variant="inline"`).

- Recurra a `page` para una página de error autónoma o una toma de control a nivel de ruta; recurra a `inline` cuando la tarjeta viva dentro de un panel: [ErrorBoundary](./error-boundary.md) es el cliente incorporado.
- La tarjeta es solo presentación y no conoce rutas: nunca toca un enrutador, así que una superposición de SPA, un modal y una página de error renderizada por el servidor pueden montarla todos.
- Todo lo que un host traduciría llega ya traducido (`title`, `description`), y las acciones incorporadas toman sus palabras también del host; el componente traduce solo sus propias etiquetas.

`ErrorLanding` es el espejo de Rust, en el módulo `theme` del crate.

## Importación

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

La importación de Rust tiene que ser con nombre: el `pub use theme::{ … }` de la raíz del crate lista la API de tema, no esta tarjeta, así que `use hikari_components::*` a solas deja `ErrorLanding` sin resolver, y `rsx! { theme::ErrorLanding { … } }` no se analiza (un bloque de componente `rsx!` toma un identificador, no una ruta). Ambas se comprobaron contra el control. Como su hermano, el espejo toma una estructura de props, así que un fence lo renderiza como `{ErrorLanding(ErrorLandingProps { … })}`.

## Página e inline, y el marco de detalles permanente

`variant` es `"page"` (un telón a toda la ventana, para páginas de error autónomas y superposiciones) o `"inline"` (sin telón; la tarjeta llena la altura de la región de su host en lugar de la ventana, así que la misma tarjeta se centra dentro del panel que la capturó).

`fill` solo tiene sentido en `inline`, y el componente lo impone: la clase `is-fill` se añade cuando `fill` es verdadero **y** la variante es inline, igual que la prueba compuesta de Vue. Fill vuelve a asentar la tarjeta como la región encogible de un panel flex de altura definida: crece en el espacio restante y comprime su marco de detalles hasta un suelo, así que una tarjeta más alta que su panel nunca empuja la página a desplazarse. El host tiene que cumplir su parte del trato disponiendo la tarjeta como hijo flex de altura definida.

El panel de detalles nunca respira con su contenido: es un **marco permanente de altura fija** (el mayor de 9rem y unos 20vh), y plegar o desplegar un nodo JSON solo cambia lo que se renderiza dentro. Una pila larga se desplaza dentro del marco en lugar de estirar la tarjeta. Es una reversión deliberada: un marco que abrazaba el contenido hacía saltar toda la tarjeta de error entre estados de plegado en móvil.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

La variante `page` está encajada en una caja aquí a propósito: posee toda la ventana, y una instancia sin caja en un escenario de documento pintaría sobre toda la página.

## Tonos, chips y la acción de copiar

`tone` es `"error"` (el predeterminado), `"warning"` o `"info"`. Gobierna el icono (`TriangleAlert` para error y advertencia, `Info` para info), la clase raíz `is-{tone}` y —la parte fácil de pasar por alto— la **variante de insignia del chip de código**, así que el chip, el icono y el lavado de la tarjeta hablan siempre de la misma gravedad.

`code` se renderiza como una insignia monoespaciada `sm` que lleva la clase `__code` propia de la landing; `status` se renderiza como una insignia monoespaciada atenuada que lee `HTTP {status}`. Cualquiera de las dos puede faltar; cuando faltan las dos no hay ninguna fila meta. Una cadena `code` vacía cuenta como ausente: el chip se omite, nunca se renderiza vacío.

La acción de copiar incorporada es el estándar del diseño: pase `copyText` (la información completa del error que el host quiera en el portapapeles) y la tarjeta coloca un botón «Copy error details» como **primera** acción, a la izquierda de lo que renderice el slot `actions`. Un `copyText` vacío lo deshabilita. Vue ejecuta la vía compartida de portapapeles con toast, y el texto del botón nunca cambia a «Copied»: el toast es la única respuesta. `copyLabel` anula la redacción.

`[D]` El espejo de Rust no tiene portapapeles: el botón dispara `on_copy`, el host realiza la escritura y posee toda la respuesta, y la etiqueta y el glifo se quedan constantes porque no hay estado copiado que espejar.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## Detalles, acciones y el contrato de etiquetado

El slot predeterminado **es** el panel de detalles en crudo: cuando un host lo aporta, la tarjeta renderiza el marco permanente con una etiqueta «Raw error details» sobre el contenido del slot. Sin el slot no hay ningún bloque de detalles. Los hosts suelen renderizar ahí un [JsonTree](./json-tree.md).

El slot `actions` se renderiza tras el botón de copiar incorporado, dentro de una fila que es `aria-live="polite"`. La fila aparece cuando el slot existe **o** `copyText` no está vacío, así que una tarjeta solo de copia obtiene igualmente su fila. El slot `brand` se renderiza en la parte más alta de la tarjeta, sobre el icono, sin envoltorio propio.

Tres etiquetas son propias del componente y se traducen del bundle: el titular predeterminado («Something went wrong» cuando `title` está vacío: una prueba de veracidad, así que `title: ""` recurre), la etiqueta de detalles, y la etiqueta del botón de copiar. Todo lo demás, incluida `description`, se toma tal cual se escribe.

`[D]` Dos diferencias del espejo merecen conocerse antes de estilizar: el conjunto de iconos incluido no tiene los glifos `Braces` ni `Copy` de lucide, así que la etiqueta de detalles monta `MdiIcon::Code` y el botón de copiar `MdiIcon::ContentCopy`; y la barra de desplazamiento de superposición que la tarjeta de Vue une al panel de detalles en ambos ejes no tiene contrapartida en Rust: el panel se sigue desplazando (`overflow: auto` de la hoja), solo falta el pulgar pintado.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `ErrorLanding`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## Accesibilidad

- El titular es un `h1`. La variante `inline` es la que suele acabar anidada dentro de una página que ya tiene un `h1`, y allí añade un segundo título de nivel superior: revise el esquema cuando la tarjeta esté dentro de un panel.
- El icono de tono está dentro de un `div` con `aria-hidden="true"`, así que la gravedad la transportan la clase `is-{tone}` y el color del chip, no una etiqueta: un usuario de lector de pantalla oye el texto del código, no «error».
- Los chips de código y de estado son insignias, es decir texto; el atributo monoespaciado `data-mono` es presentación. No llevan `aria-live`, así que un cambio de estado en una tarjeta ya montada no se anuncia.
- La fila de acciones es `aria-live="polite"`, que es lo que hace que se anuncie una confirmación de copia o una acción recién añadida. Note que la etiqueta propia del botón de copiar nunca cambia; el anuncio, si lo hay, es el toast del host.
- Una `description` escrita con saltos de línea la renderiza la hoja con `white-space: pre-line`, así que un diagnóstico multilínea conserva sus saltos en pantalla; la tecnología de asistencia la sigue leyendo como un bloque de texto.
- El panel de detalles es una región de desplazamiento de altura fija sin `tabindex`: un usuario de teclado solo llega a su contenido a través de los elementos enfocables del propio contenido, y un usuario sin ratón no puede desplazar una pila que no tenga ninguno. La etiqueta de encima es `aria-hidden`, así que el panel mismo no tiene nombre anunciado.
- Vue une la barra de desplazamiento de superposición de la familia al panel en ambos ejes. La tarjeta de Rust se desplaza sin pulgar pintado: el comportamiento de teclado y de lector de pantalla del panel es el mismo, solo falta el recurso visible.

## Componentes relacionados

- [ErrorBoundary](./error-boundary.md) — el guardia de fallos en línea que renderiza esta tarjeta en su variante inline.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — la toma de control a toda la ventana construida sobre esta tarjeta.
- [JsonTree](./json-tree.md) — el contenido habitual del panel de detalles en crudo.
- [Badge](./badge.md) — el chip como el que se renderizan el código y el estado.
