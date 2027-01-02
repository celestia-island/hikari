---
title: Barra de estado
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar Barra de estado

`HkStatusBar` es la píldora de estado de la banda de pie: un punto de semáforo, la versión del panel servido y (opcionalmente) la versión del motor, con una tarjeta de detalles bajo demanda que lista el estado del enlace y su latencia, con una segunda línea bajo los milisegundos que nombra el nivel de protocolo, la región de red y el número de AS, más el progreso de reintento y las filas extra que añada un host. Es la barra que dice a un operador de consola si lo que está mirando sigue hablando con lo que tiene detrás.

- Recurra a ella como slot `footer` de [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) —una banda fija reservada al fondo del marco— o como píldora desnuda dentro de una banda que el host ya posee (`standalone={false}`).
- `compact` la colapsa al punto solo para teléfonos y pies estrechos; el estado entonces viaja en el nombre accesible y las filas de detalle pasan a la tarjeta.
- Una píldora que declara un *enlace* sin ninguna fila de versión es `StatusPill`; una sola fila de pares clave/valor es `StatusRow`.

## Importación

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` está en el barrel de Vue como sí misma y como `HStatusBar`; la barra lee directamente el veredicto de frescura de datos de la página y el almacén de mensajes de estado, así que la mayoría de los hosts no pasan nada más allá de las versiones y el estado de conexión. En el lado de Rust `StatusBar` es un componente de **raíz de crate** con props en el prelude; `StatusBarConnection` (los seis estados) y la forma de detalle extra también están en la raíz del crate.

## La píldora, las versiones y el estado de conexión

`version` es la línea de versión propia del panel y vale `0.1.0` por defecto. `engine_version` añade una segunda celda etiquetada y se oculta cuando falta; `panel_build_hash` y `engine_build_hash` se fusionan en sus líneas mediante la regla basada en conjuntos de la familia: cada token separado por espacios de la línea de versión y después la estampa se clavea, y un duplicado se descarta, así que ningún par de entradas puede imprimir dos veces una misma identidad mientras un commit *distinto* queda siempre visible (esa divergencia es la señal de inclusión obsoleta que merece verse).

`connection_status` es uno de `connected`, `degraded`, `reconnecting`, `connecting`, `disconnected` (el predeterminado) o `idle`, y es lo que pinta el punto: verde para un enlace sano, **amarillo** para uno degradado, ámbar para uno que se reconecta o conecta, rojo para uno desconectado, y el gris neutro para `idle`. `idle` es la luz de reposo de «el shell está vivo pero no hay sesión» que lleva una página de inicio de sesión.

`degraded` es el estado de primera clase de «el enlace sigue funcionando, pero mal»: un carril de respaldo ganó la carrera, o el viaje de ida y vuelta es pobre. El rojo sigue reservado para «ningún carril funciona en absoluto»: antes un enlace lento pero operativo se pintaba de rojo, lo que se leía como una avería que el operador no podía arreglar.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

La primera tarjeta es la forma sana: dos celdas de versión y un punto verde. La segunda está en mitad de una reconexión, donde la tarjeta mostraría la fila de reintento con el presupuesto de intentos y la cuenta atrás rotatoria. El espejo escribe los mismos campos en snake case y toma los valores fusionados directamente, porque `connectionInfo` está aplanado allí.

## La luz degradada

Un enlace degradado se declara, no se oculta. La píldora se vuelve AMARILLA, su palabra de estado dice «Conexión degradada», y la tarjeta de detalles no añade ninguna fila explicativa bajo esa palabra (la fila de sugerencia en cursiva se retiró el 2026-12-29 — la palabra del título porta el veredicto por sí sola). La luz deliberadamente **no** reintenta al pulsarla (no hay nada que reintentar: el carril respondió), no crece ninguna escalera de reintento ni una fila «Click to retry», y el destello de recuperación sigue perteneciendo solo a la luz verde: volver de degradado a sano es una recuperación real y parpadea; la primera conexión en la vida del componente sigue en silencio.

El veredicto es de la sonda, y ambos runtimes lo pliegan igual. Vue pinta degradado cuando el estado de la sonda es `degraded`, cuando una sonda conectada marca `degraded: true` (un carril de respaldo ganó la carrera), o cuando la calidad derivada es `poor`; `useConnectionInfo` hace el mismo pliegue para `HkConnectionInfo.state`. El espejo lleva los mismos tres estados (`StatusBarConnection::Degraded`, `ConnectionStateInput::Degraded`, `ConnectionInfoState::Degraded`) y los mismos dos veredictos de sonda como props (`degraded: bool`, `quality: Option<String>`). Un host que solo conoce un viaje de ida y vuelta en milisegundos no tiene que clasificarlo: lo hace la escala compartida de latencia —`<= 120ms` excelente, `<= 350ms` bueno, `<= 900ms` aceptable, por encima pobre— y es la misma escala que cabalga la tinta del chip de latencia.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

La tarjeta de arriba es la forma amarilla: una píldora, un viaje de ida y vuelta de 640ms y ningún reintento en ninguna parte.

## La tarjeta de detalles: estado, resumen de latencia y reintentos

La tarjeta solo se abre cuando el host lo pide: `popup_open` es controlada en el espejo y propia interna en Vue, y una pulsación en la píldora tiene la misma semántica de «pedir abrir y, cuando el modo lo permita, reintentar» en ambos. Dentro, el encabezado es siempre un estado definido —nunca un marcador de posición de «fetching»—, las filas de versión aparecen de entrada, y las piezas que dependen de la sonda (reintento, la línea de transporte bajo la latencia, detalles extra) se unen solo cuando existen sus hechos.

`transport_tier` es ahora la etiqueta de protocolo en la línea de resumen bajo la cápsula de latencia, no una fila independiente. El valor centinela `none` (y `unknown`) suprime toda la línea de transporte, que es lo que pasa un shell de escritorio cuando «connected» solo significa que la cara local está arriba y no hay transporte que describir. `region`, `asn` e `is_localhost` conservan sus hechos en esa segunda línea como `region · AS<n> · Local`; la región sigue siendo el análisis derivado de ASN del llamador — este cambio solo mueve dónde se muestra y no altera ni el veredicto ni su fuente de datos. `attempt_number` / `max_retries` / `countdown` llenan la fila de reintento. `extra_details` añade filas del host (un endpoint de pasarela, un registro) después de las filas de versión.

La columna de metadatos está limitada a `min(200px, 45vw)` y alineada a la derecha; la etiqueta de protocolo conserva su ancho mientras la celda de red se trunca con puntos suspensivos y la frase completa sigue siendo legible mediante su `title`. Mientras conecta, la etiqueta lee `Probing...` y lleva el tinte de advertencia. Con el centinela `none`/`unknown` se suprime toda la línea de transporte (como antes); una cápsula de latencia, si existe, queda sola.

La tinta del chip de latencia cabalga la misma escala que usa el veredicto degradado: `<= 120ms` y `<= 350ms` se leen como sanas, `<= 900ms` lleva el tinte de advertencia, y solo un viaje de ida y vuelta más lento se vuelve rojo: un panel de 100ms sobre un enlace ascendente lento no es una avería.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

La tarjeta de arriba es la forma de «los hechos están llegando»: una latencia con su resumen de protocolo debajo, un presupuesto de reintento con cuenta atrás, y una fila aportada por el host. La fila de conexión es siempre el encabezado; todo lo demás aparece cuando existen sus hechos.

## Banda autónoma, compactación y los deltas

`standalone` (`true` por defecto) envuelve la píldora en la banda `footer.s-status-bar` propia del shell, fija al fondo de la ventana con el z-index de la barra de herramientas: esa es la forma que quiere el slot `footer` del shell. `standalone={false}` devuelve solo la píldora para que un host que posee su propio pie pueda sentarla en su propia barra.

`compact` colapsa la píldora al punto: sin texto de estado en línea (una dirección permanente: el estado viaja en su lugar en el nombre accesible) y las filas de versión pasan a la tarjeta. `inline_versions` vuelve a mostrar las filas de versión aunque esté en compacto, para pies anchos que comparten la banda con un conmutador centrado; la hoja las vuelve a plegar por debajo de 1024px, donde gana el ancho del conmutador.

**[D]** Los deltas del espejo, tal como los declara su propia cabecera: `connectionInfo` se aplana en las props que el host fusiona; **no hay temporizador de abrir/cerrar al hover ni motor táctil**: el espejo conserva la semántica de toque en `click` y deja que el host impulse `popup_open` desde sus propios eventos de puntero; el destello de recuperación es una marca `recovered` controlada calculada por `status_bar_recover_flash` en lugar de un temporizador interno de 1200ms; la cuenta atrás de reintento usa el componente de dígitos espejado, pero la celda de versión no tiene espejo de marquesina, así que una identidad de rama larga se recorta en lugar de desplazarse; los nombres de región resuelven por la clave de i18n y después por el código en crudo; y los glifos lucide de Vue se mapean a los miembros lucide incluidos que dibujan los nombres de `MdiIcon`. Vue también lee el almacén de mensajes de estado él mismo, mientras el espejo toma `actions` como un slot de elemento.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

La tarjeta de Vue es la forma compacta pero en línea con un veredicto de datos obsoletos: la luz amarilla y la acción de re-ejecutar pertenecen al canal de frescura de Vue, que el espejo no lleva (no tiene props de carril). La tarjeta de Rust es la misma píldora sin la banda, mostrando las dos filas mantenidas en línea.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propiedades** — `StatusBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## Accesibilidad

- La píldora es un elemento `role="button"` con `tabindex="0"` y un `aria-label` que describe el estado del enlace; en modo compacto esa etiqueta es también donde vive el texto de estado, así que el punto nunca es el único portador del significado. Ese nombre pronuncia también la palabra degradada («Conexión degradada · 0.12.3»): un punto amarillo a solas dejaría a un usuario de lector de pantalla con un color y ningún veredicto.
- Las celdas de versión llevan atributos `title` con el texto completo, así que una identidad de rama recortada sigue siendo legible al pasar por encima y por un lector de pantalla que lea el título, incluso donde la marquesina de otro modo la desplazaría.
- La cuenta atrás dentro de la fila de reintento es el dígito rotatorio compartido y es decorativa igual que la cuenta atrás de identificación de pantalla: el presupuesto de reintento se dice en palabras a su lado.
- La tarjeta de detalles es una superficie de popup anclada a la píldora, no un modal: no atrapa el foco ni bloquea la página. Un host que la abra con un toque debería también hacer que funcione el descarte por toque exterior, porque el espejo no lleva ningún temporizador de cierre por hover propio.
- La banda es `position: fixed` al fondo con el z-index de la barra de herramientas; reservar su altura mediante el shell (un slot `footer` relleno o `footer_height`) es lo que mantiene las últimas filas de contenido fuera de debajo.
- El veredicto de datos de la página —cuando un host lo aporta— no gana a nada: un enlace desconectado es rojo y uno conectando es ámbar en cualquier caso, y un veredicto obsoleto solo aparece sobre una luz por lo demás sana, así que la luz nunca miente sobre el enlace para informar de datos obsoletos. Un enlace degradado conserva su veredicto degradado por la misma razón: el carril de datos de la página no puede volver a poner verde un enlace que funciona pero va lento.

## Componentes relacionados

- [AdminShell](./admin-shell.md) — el marco cuyo slot `footer` asienta esta banda, y el componente que reserva la altura de la banda bajo el cuerpo desplazable.
