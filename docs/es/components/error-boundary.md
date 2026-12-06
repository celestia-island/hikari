---
title: Frontera de errores
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary Frontera de errores

`HkErrorBoundary` es el guardia de fallos en línea: envuelve un subárbol, captura lo que un descendiente lance durante el renderizado o en un gancho de ciclo de vida, impide que el error siga propagándose, y sustituye el subárbol por la landing de errores compartida —la misma tarjeta que usan las tomas de control de página completa, en su variante `inline`— con un icono de tono, el nombre del error como chip, el mensaje, el nombre, mensaje y pila en crudo en un panel de detalles de altura fija y un botón de reintentar.

`ErrorBoundary` es el espejo de Rust. **No** es un capturador: la forma de Rust es una ranura de error controlada, porque el framework no tiene gancho de captura de errores.

- Recurra a él alrededor de cualquier subárbol que pueda fallar de forma independiente —un panel de ajustes, un panel de datos, un widget de terceros— para que un solo fallo cueste una región en lugar de la página.
- Para toda la página, el hermano de nivel de página es [ErrorLanding](./error-landing.md) en su variante `page`; para errores que nada atrapó, monte `createErrorReporting` y deje que [ErrorReportingOverlay](./error-reporting-overlay.md) tome el control.
- La frontera renderiza la landing, no una reserva hecha a medida: el aspecto de la familia es un solo diseño, y un host que quiera otra tarjeta pasa `fallback`.

## Importación

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

La importación de Rust es deliberadamente larga. `ErrorBoundary` se declara en `theme/error_boundary.rs` y la reexportación propia `pub use theme::{ … }` de la raíz del crate lista la **API** de tema (`ThemeProvider`, las paletas, el registro) y no este componente, así que ni `use hikari_components::*` ni un `ErrorBoundary { … }` desnudo lo traen. Se probaron dos grafías contra el control y fallan:

- un `ErrorBoundary { … }` desnudo sobre los globs del envoltorio del ejemplo: `error[E0425]: cannot find function, tuple struct or tuple variant 'ErrorBoundary' in this scope`;
- `rsx! { hikari_components::theme::ErrorBoundary { … } }`: `error: unexpected token` bajo el nombre del componente (un bloque de componente `rsx!` acepta un identificador, no una ruta).

Un `use hikari_components::theme::ErrorBoundary;` a nivel de bloque antes del `rsx!` es lo que funciona, y es lo que hace cada fence de esta página. La función toma su estructura de props, así que un fence también nombra `ErrorBoundaryProps`: está en el prelude, y los ejemplos lo importan junto a la función para que el fence se lea igual sea lo que sea lo que los globs del envoltorio importen.

A diferencia de una etiqueta de componente, el espejo toma una estructura de props como argumento, así que cada fence de Rust de esta página lo renderiza como expresión hija —`{ErrorBoundary(ErrorBoundaryProps { … })}`— en lugar de como un bloque `ErrorBoundary { … }`. La forma de expresión entre llaves compila y pinta la tarjeta (verificado contra el control; la misma forma que `status_bar.rs` y `admin_table_page.rs` usan en el árbol).

## El modelo de captura: Vue captura, Rust recibe

En Vue la frontera posee la captura. `onErrorCaptured` intercepta el error de renderizado de un descendiente, lo registra bajo `[ErrorBoundary:<name>]`, lo guarda en un ref local y devuelve `false` para detener la propagación. Mientras el ref no es nulo el componente renderiza la reserva (o la landing incorporada) en lugar del slot; `retry()` limpia el ref y el slot vuelve a renderizarse.

`[D]` La forma de Rust convierte la frontera en una **ranura de error controlada**: el host captura, convierte a cadena e inyecta el error mediante `error`, y `error: None` renderiza los hijos tal cual: el equivalente exacto de la rama «sin error capturado» de Vue. `on_retry` es el verbo de reintentar: el `retry()` de Vue limpiaba el ref local; aquí el host vuelve a poner `error` en `None` cuando la devolución de llamada se dispara. La migaja de `console.error` también es del lado del host: el espejo renderiza, no registra.

`BoundaryError { name, message, stack }` es la forma capturada, y `error_boundary_capture(name, message, stack)` es la normalización de Vue: un `name` vacío pasa a `"Error"`, que es con lo que llega una excepción que no es `Error`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

La tarjeta TSX lanza durante el renderizado, la atrapa la frontera y muestra la landing en línea; la tarjeta de Rust muestra la misma tarjeta a partir de un error que suministró el host. Esa es toda la diferencia entre los dos lados en una imagen.

## Qué contiene la reserva

Sin prop `fallback` la landing incorporada es [ErrorLanding](./error-landing.md) en modo `inline`, alimentada como sigue:

- `title`: `errorTitle`, o el valor predeterminado traducido «Something went wrong»;
- `description`: el `message` del error;
- `code`: el `name` del error, renderizado como chip emparejado con el tono;
- `copyText`: el error formateado, `Name: message` más una línea en blanco y la pila cuando hay una, entregado a la acción de copiar incorporada de la landing (cuya etiqueta `copyErrorLabel` puede anularse);
- el slot de detalles: un [JsonTree](./json-tree.md) de `{ name, message, stack?, boundary? }`, donde `boundary` es el nombre de la frontera;
- la fila de acciones: un único botón `Retry` cuya etiqueta `retryLabel` puede anular.

`[D]` El glifo del botón de reintentar es `MdiIcon::Loading`, la marca de flecha circular de MDI incluida: el conjunto de iconos no tiene el `RefreshCw` de lucide. Y la acción de copiar de la landing no tiene portapapeles en este tiempo de ejecución: dispara `on_copy`, y un host de Rust realiza la escritura y posee la respuesta.

`fallback` sustituye toda la tarjeta. En Vue es una función de `(formattedError, retry)`: el cierre de reintento se entrega, así que la tarjeta del host puede reintentar sin tocar la frontera. `[D]` En Rust solo toma el error formateado: `Option<Rc<dyn Fn(&str) -> Element>>`, con el verbo de reintentar en manos del host como la captura misma.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

Las dos reservas son deliberadamente formas distintas: la de Vue recibe el texto formateado y el cierre de reintento; la de Rust recibe el texto y construye ella misma la tarjeta. Ninguna es un defecto del espejo: el tipo del cierre es distinto a propósito.

## Salud, recuperación y el registro de detalles

Mientras la frontera está sana renderiza el slot predeterminado tal cual: sin envoltorio, sin marcador de posición, sin `div` extra. Eso importa para CSS: una frontera colocada entre un padre flex y sus hijos no cambia nada en la disposición hasta que falla.

La recuperación la posee quien llama en ambos lenguajes, pero el mecanismo difiere. En Vue `retry()` es interno, y el botón incorporado lo llama directamente; un `fallback` del host lo recibe como segundo argumento. En Rust nada dentro del componente conoce el error, así que el botón Retry incorporado solo llama a `on_retry`, y el host tiene que reiniciar su propia señal. La reactividad es del host: una frontera que siga renderizando `error: Some(…)` sigue renderizando la tarjeta.

El registro de detalles es puro y comprobable: `name` y `message` siempre, `stack` solo cuando está presente, `boundary` solo cuando el nombre no es `"unknown"`. Esa última regla es por lo que el nombre predeterminado deja la clave fuera del todo en lugar de escribir `"boundary": "unknown"`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

La tarjeta de Rust renderiza la rama sana (la instantánea se genera con `healthy` falso), que es el mismo brazo de «slot tal cual» que toma Vue una vez que `retry()` ha limpiado su ref.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**Propiedades** — `ErrorBoundary`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## Accesibilidad

- La reserva es contenido, no un diálogo: la variante `inline` de la landing no tiene superposición, ni trampa de foco, ni `role="alert"`. Nada anuncia el fallo: un usuario de lector de pantalla lo descubre releyendo la región. Un host que deba anunciarlo debería envolver la frontera en una región viva cortés.
- El icono de tono es decorativo (`aria-hidden`), y el chip del nombre del error se renderiza como texto, así que el nombre técnico se lee una vez.
- La etiqueta del panel de detalles («Raw error details») es ella misma `aria-hidden`; el árbol de dentro aporta la estructura. El panel es de altura fija y se desplaza, así que una pila larga es alcanzable pero exige desplazarse dentro de la tarjeta en lugar de en la página.
- El botón Retry es un botón ordinario con una etiqueta real, alcanzable en orden de lectura tras el mensaje. Nada recibe el foco al fallar: el fallo no mueve el foco a ningún sitio, así que un usuario de teclado se queda donde estaba, que puede ser un control que ya no existe.
- En Rust todo el subárbol simplemente falta mientras `error` es `Some`: los hijos no se renderizan ni se ocultan, así que nada del árbol fallido se queda en el árbol de accesibilidad.
- La clave `boundary` del registro de detalles es la única forma en que un informe dice dónde ocurrió el fallo; una frontera que se quede con su nombre predeterminado produce un registro sin ubicación alguna.

## Componentes relacionados

- [ErrorLanding](./error-landing.md) — la tarjeta que la reserva renderiza, en su variante `inline`.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — la toma de control a toda la ventana para errores que nada atrapó.
- [JsonTree](./json-tree.md) — el visor del registro de detalles en crudo.
