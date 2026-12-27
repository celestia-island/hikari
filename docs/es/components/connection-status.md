---
title: Estado de conexión
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus Estado de conexión

`HkConnectionStatus` es el pie de conexión con todo incluido: una píldora de estado que declara el enlace, un segundo semáforo opcional para un backend, y las tres bandas de una barra de estado de administración (izquierda, centro, derecha). Compone `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar` para que un host no tenga que ensamblar a mano el mismo pie en cada cara.

La propiedad importante es lo que **no** hace: nunca toca la red. La sonda se inyecta. Cuando un padre proporciona `HK_CONNECTION_PROBE`, esa sonda, y su `retryNow`, se usan tal cual; sin inyección el envoltorio renderiza un estado desconocido inerte y nunca emite una petición. La mitad de salud del motor tiene la misma forma: un host proporciona un ref del sobre de `/api/health` mediante `HK_ENGINE_HEALTH`.

- Una luz de estado sin versiones, sin sonda y sin bandas es `StatusPill`; una única fila de pares clave/valor es `StatusRow`.
- Una fila de acciones de página es [ActionBar](./action-bar.md); este componente es un pie, no una barra de herramientas.
- La forma de Rust, `ConnectionStatus`, es el mismo envoltorio con la inyección **aplanada en props**: ese es su delta principal, y se documenta abajo.

## Importación

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

El barrel de Vue exporta el componente (también como `HConnectionStatus`) y las dos claves de inyección, así que un host puede proporcionar una fuente de sonda. El lado de Rust necesita el `use` de alcance de bloque desde `theme::` antes de que el componente pueda escribirse en `rsx!`: `ConnectionStatus` no está en la raíz del crate, y su enum de sonda `ConnectionStateInput` tampoco está en el prelude: **ambos** vienen de `hikari_components::theme`. `ConnectionStatusProps` y `ConnectionBackendStatus` sí vienen de la raíz del crate.

## Las bandas y la luz del backend

`standalone` (predeterminado `true`) envuelve las tres bandas en el `footer.s-status-bar` propio del envoltorio; `standalone={false}` devuelve el fragmento desnudo, que es lo que quiere cuando compone el pie en una banda que el host ya posee. Dentro, la banda izquierda contiene la píldora de estado de `HkStatusBar` (con `standalone={false}`), después la etiqueta opcional `backendStatus`, y después el slot `left`. La banda central está siempre presente y siempre vacía: es un espaciador que usa la cuadrícula de la hoja. La banda derecha contiene el slot `right`.

`backendStatus` es `{ label, state }` con `state` uno de `ok` / `warn` / `error` / `unknown`. Renderiza un `.s-status-bar-tag` con un punto de color cuyo color viene del estado, la etiqueta y la palabra de estado; las palabras vienen de `hikari::statusBar.backend.<state>` (OK / Degraded / Error / Unknown), así que un host localizado no tiene que pasarlas.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

Lea las dos tarjetas juntas y el delta central de la página se ve de inmediato. La tarjeta TSX **no recibe sonda**: nada proporciona `HK_CONNECTION_PROBE` en una vista previa; así que la píldora es inerte y muestra el estado de reposo neutro/desconocido; la etiqueta de backend a su lado se sigue renderizando, porque esa mitad es una prop simple. A la tarjeta de Rust se le dice lo que habría dicho la sonda (`probe_state: ConnectionStateInput::Connected`, `latency_ms: Some(12.0)`) y por lo tanto pinta la luz conectada y la línea de latencia. **El mismo componente, con el autor opuesto**: Vue lee su estado de una sonda inyectada, Rust lo toma como trece props explícitas.

## Derivación del estado y la anulación de inactivo

Ambos lados pliegan los mismos seis estados crudos de la sonda (`connected`, `degraded`, `disconnected`, `connecting`, `reconnecting`, `failed`) en los cuatro de la píldora (`connected`, `degraded`, `reconnecting`, `disconnected`), y ambos dan a `idle` la última palabra. `degraded` es un veredicto propio y no un matiz de `disconnected`: el enlace sigue respondiendo, así que la píldora es amarilla («Conexión degradada») y nunca roja; el rojo está reservado para «ningún carril funciona en absoluto». `idle` fija la luz y la línea de estado en el estado de reposo gris neutro —«el shell está vivo, aún sin sesión»— **diga lo que diga la sonda**, porque eso es una afirmación sobre el shell y no un veredicto sobre el enlace. Las superficies de autenticación sin sesión lo activan; las superficies con sesión iniciada nunca. Todo lo demás —versiones, filas de información, acciones— conserva el único cableado.

La *información* de conexión (tier, calidad, latencia, región, contadores de reintento) se deriva, no se pasa, en el lado de Vue: `useConnectionInfo` pliega el estado, recurre a un tier de transporte consciente de localhost (`?? (isLocalhostUrl() ? "local" : "ws")`), deriva la calidad (primero el veredicto propio de la sonda, después la escala compartida de latencia y después la tabla de tiers) y el veredicto degradado (el indicador de la sonda, el estado mismo o una calidad pobre), pone por defecto los contadores con `?? 0` / `?? 3` / `?? null`, e informa siempre de un `asn` nulo. El espejo porta esos pasos como funciones puras —`connection_info`, `connection_tier`, `connection_quality`, `connection_quality_from_latency`, `connection_quality_derived`, `connection_is_degraded`, `connection_info_state`, `connection_status` / `connection_status_with_probe`, `connection_is_localhost`, `connection_detect_region`—, así que un host de Rust puede reproducir cualquiera de ellas exactamente.

El veredicto degradado merece la frase extra, porque es el estado que un operador ve más a menudo y el que una sonda no debería tener que clasificar por sí misma: el shell pinta degradado cuando el estado de la sonda es `degraded`, cuando una sonda conectada marca `degraded: true` (un carril de respaldo ganó la carrera), o cuando la calidad derivada es `poor`. Una sonda que solo conoce un viaje de ida y vuelta deja ambos veredictos vacíos y responde la escala compartida —`<= 120ms` excelente, `<= 350ms` bueno, `<= 900ms` aceptable, por encima pobre—, la misma escala que cabalga el chip de latencia de la barra de estado.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

El espejo toma los mismos tres hechos como props —`probe_state: ConnectionStateInput::Degraded`, `degraded: bool`, `quality: Option<String>`— y los pliega con `connection_status_with_probe`, así que un host de Rust reproduce la luz amarilla sin poseer un objeto de sonda.

La superposición de salud del motor es el único lugar donde el servidor gana a la suposición local: una `region` no vacía distinta del centinela desconocido `"XX"` del backend reemplaza la región detectada, y un `asn` no nulo reemplaza el local. Eso es `merge_engine_network` en el espejo y el computed `mergedInfo` en Vue.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

Este es el par que demuestra la anulación. A la tarjeta de Rust se le da una sonda en *reconexión* con una cuenta atrás de reintento en vivo, y pinta la misma luz neutra de inactivo que muestra la tarjeta TSX, porque `idle` gana sobre la sonda en ambos lados. Ponga `idle: false` en el espejo y aparecen esos contadores de reintento; ese único booleano es la diferencia entre «listo para iniciar sesión» y «estamos intentándolo otra vez».

## Deltas

- **Inyección → props.** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` pasan a ser props explícitas en el espejo (`probe_state`, `transport_tier`, `latency_ms`, `degraded`, `quality`, `attempt_number`, `retry_total`, `countdown`, `engine_version`, `engine_build_hash`, `engine_region`, `engine_asn`, `locale`, `localhost`, `on_retry`), cuyos valores predeterminados son la sonda inerte tal cual. Sin búsqueda de contexto, sin fetch, nunca.
- **Una peculiaridad conservada tal cual.** El envoltorio de Vue pasa `attemptNumber` también como `retryCount` del hook de información (`ProbeResult.retryCount` es el alias obsoleto). El espejo reproduce ese cableado —`retry_count: Some(props.attempt_number)`— así que un host que lea el contador de reintentos ve el mismo número en ambos lados.
- **Dos hechos del host pasan a ser props.** `detectRegion()` lee `navigator.language` e `isLocalhostUrl()` lee `window.location.hostname` en Vue; un host wasip2 no tiene ninguno de los dos, así que el espejo toma `locale` (predeterminado `"en"`) y `localhost` (predeterminado `false`).
- **Forma de la superposición de red.** Vue fusiona un objeto `network` cuando el sobre de salud lleva uno; el espejo toma `engine_region` / `engine_asn` como dos props opcionales, y que cualquiera de las dos esté presente significa que el objeto de red existía. Un objeto de red sin ninguno de los dos campos no fusiona nada de todos modos, así que los resultados coinciden.
- **[D] `inlineVersions` es solo de Vue.** `HkStatusBar` tiene una opción de modo compacto para mantener las filas de versión en línea por debajo de 1024px; `HkConnectionStatus` la reenvía, pero `ConnectionStatusProps` del espejo no tiene tal campo y su llamada a `StatusBar` no pasa ninguno. Un pie de Rust en modo compacto por lo tanto pliega las versiones como el valor predeterminado, quiera lo que quiera el host.
- **[D] Claves de i18n.** Las palabras de backend leen `components.hk.statusBar.backend.{ok,warn,error,unknown}` en Rust frente a `hikari::statusBar.backend.*` de Vue, con las mismas reservas inglesas (OK / Degraded / Error / Unknown).
- **Obsolescencia.** El envoltorio de Vue lee el almacén de frescura de datos de la página (`useDataFreshness`) y reenvía `dataStatus` más los carriles obsoletos, así que la píldora puede ponerse amarilla cuando un carril de sondeo se retrasa. El espejo no tiene almacén y no modela nada de eso: un pie de Rust informa del enlace, no de los datos de la página.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `ConnectionStatus`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## Accesibilidad

- La píldora de estado es un control real, no decoración: la etiqueta es un `<span role="button" tabindex="0">` que abre el popover de detalles. Maneja Enter y Espacio por sí mismo (con `preventDefault`), así que toda la píldora es alcanzable y operable con teclado.
- En modo `compact` la píldora colapsa al punto y recibe un `aria-label` que deletrea el estado y ambas versiones; en modo completo las etiquetas son texto visible, así que no se añade `aria-label` y el nombre viene del contenido. Ese nombre es la misma palabra que usa la línea de estado visible, así que un enlace degradado se anuncia como «Conexión degradada», nunca como conectado ni como desconectado. Esa división es la que impide que la forma colapsada se convierta en un botón sin nombre.
- El punto de backend transporta su estado **solo en color**: el span del punto no tiene `aria-hidden`, pero tampoco tiene texto, y la palabra de estado se sitúa a su lado en `.s-status-bar-tag-value`, así que el anuncio dice «Backend, Degraded» en lugar de depender de un tono. Mantenga `label` corta y la palabra de estado hace el trabajo.
- La banda central es un `<div>` vacío sin rol y sin contenido; es puramente un espaciador de cuadrícula y no aporta nada al árbol de accesibilidad.
- Los slots `left`, `right` y `actions` se reenvían tal cual: los nombres, roles y orden de foco vienen todos de lo que el host ponga dentro. El slot `actions` viaja en el borde derecho de la fila de estado, que es el único recurso de recuperación del popover tras retirarse el reintento con etiqueta.
- Cuando el sondeo está desconectado y el host no cableó ninguna acción, el popover renderiza una línea «Click to retry» con `role="button" tabindex="0"` que maneja Enter y Espacio, así que la vía de reintento existe incluso sin un slot del host.
- La anulación de inactivo cambia el anuncio, no solo la pintura: un envoltorio inactivo dice que está inactivo incluso mientras una sonda se reconecta, que es el propósito de la prop y se lee correctamente para un usuario de lector de pantalla.

## Componentes relacionados

- [ActionBar](./action-bar.md) — el otro contenedor `theme::` de esta capa: una fila de acciones en lugar de un pie de estado.
