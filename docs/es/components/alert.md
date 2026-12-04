---
title: Alert Alerta
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert Alerta

`HkAlert` es la franja de mensaje estática: un glifo, un título en negrita opcional y una línea de texto de cuerpo, pintados con la tinta de una de cuatro variantes semánticas. Vive en el flujo de una página, una tarjeta o un formulario: no flota, no expira y no toma el foco.

- Cualquier cosa que aparece sola, se desliza desde una esquina y se va por sí misma es una notificación transitoria, no una alerta.
- Una acción que necesita una decisión antes de que la página pueda continuar pertenece a un [HkConfirmDialog](./confirm-dialog.md) o a un [HkModal](./modal.md), no a una franja de mensaje.

## Importación

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Variantes

`variant` es la tinta y el tono del anuncio a la vez: `error` (el predeterminado), `warning`, `info` y `success`. Cada variante también elige su glifo —un triángulo para `error` y `warning`, una marca de información para `info`, una marca de verificación para `success`—, así que un mensaje se lee correctamente incluso antes de que el color esté registrado.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## Título, tamaños y banner

`title` añade un título en negrita sobre el cuerpo. `size` escala la tipografía de `sm` pasando por `md` (predeterminado) hasta `lg`, y `banner` convierte la franja en la presentación a todo el ancho que queda a ras bajo una cabecera de página. `padding` anula el espaciado propio de la caja con uno de los escalones compartidos de contenedor —`none`, `xs`, `sm`, `md`, `lg`—, escrito en la misma propiedad personalizada `--hk-pad` que consume todo contenedor, así que una sola hoja de estilos sirve a los dos renderizadores. El ejemplo de Rust de abajo muestra solo el escalón de tamaño: el campo `padding` existe en el espejo (`Option<HkPad>`), pero el tipo `HkPad` no es alcanzable con las importaciones documentadas `use hikari_components::*` más el prelude, así que el ejemplo no puede escribirlo: un hueco de reexportación que merece arreglo en el nivel superior, no en estas páginas.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## Descarte y contenido personalizado

Con `closable` la franja lleva una ✕ en su borde final, que emite `close`. Vue descarta la instancia misma al pulsar: no hay `v-model`, así que volver a mostrarla significa volver a montarla en el sitio de llamada. El espejo de Rust no tiene estado local donde esconderse: sigue renderizando mientras `visible` es `true`, dispara `on_close`, y el host cambia `visible` (o desmonta la alerta), que es la forma que muestra la segunda etapa de abajo.

El slot `icon` (Rust: la prop de elemento `icon`) sustituye el glifo de la variante, y el slot predeterminado (Rust: `body`) sustituye el texto de `message`.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## Accesibilidad

- La raíz lleva una región viva salvo que lo desactive: `error` y `warning` publican `role="alert"` con `aria-live="assertive"`, `info` y `success` publican `role="status"` con `aria-live="polite"`. Como toda la franja es una sola región, el título y el cuerpo se anuncian juntos.
- Una región viva solo anuncia contenido insertado o cambiado después de registrarse; una alerta ya presente al montar se lee en orden de documento como texto estático. Monte la alerta cuando aparece la condición, que es también como la usan los consumidores del repositorio.
- `ownsLiveRegion={false}` quita el par `role` / `aria-live` conservando lo visual: para una alerta anidada dentro de un contenedor que ya posee la región. Sin ese opt-out una alerta anidada se anunciaría dos veces.
- Nunca confíe solo en el color: el glifo de la variante transporta el mismo significado que la tinta.
- La ✕ es un botón de icono estándar con nombre accesible (`hikari::alert.close`, recurriendo a «Close»), y es la única parte enfocable de la franja.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `close` | — |

### Rust

**Propiedades** — `Alert`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Componentes relacionados

- [HkSpinner](./spinner.md) — un indicador de ocupado en línea, sin mensaje.
- [HkEmptyState](./empty-state.md) — el marcador de posición para una región que aún no tiene contenido, incluida su variante de carga.
- [HkLoadingVeil](./loading-veil.md) — la superposición de bloqueo para una espera que abarca una navegación.
- [Button](./button.md) — la acción de texto a la que una alerta suele apuntar.
- [HkConfirmDialog](./confirm-dialog.md) — preguntar antes de un paso irreversible.
