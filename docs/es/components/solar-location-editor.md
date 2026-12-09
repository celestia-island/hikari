---
title: Editor de ubicación solar
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor Editor de ubicación solar

`HkSolarLocationEditor` es el modal de estrategia de ubicación diurna, extraído del cuerpo de [SolarLocationSetting](./solar-location-setting.md) para que cualquier host pueda abrirlo desde su propio recurso. Pertenece al compuesto del conmutador de tema: la opción automática del panel y la tarjeta de ajustes terminan ambas aquí.

El modal redacta una estrategia —una franja segmentada Reloj / Globo / Marcador de mapa—, enuncia el principio de esa estrategia en una línea bajo la franja y, para los dos peldaños no manuales, lo sigue con una lectura de valor detectado. Aceptar aplica el borrador, refresca el reloj del tema, cierra y dispara `applied`.

Las dos mitades se distribuyen: el `SolarLocationEditor` del crate de Rust es una entrada independiente junto al espejo [SolarLocationSetting](./solar-location-setting.md), y ambas envuelven **un** cuerpo de editor — la tarjeta lo pliega en su propio modal y la entrada monta por sí misma el mismo modal `sm`. La mitad de Rust está CONTROLADA, como todo espejo de aquí: el borrador (estrategia, zona, hemisferio), la lectura detectada y las coordenadas resueltas llegan como props, y los dos momentos de emit de Vue salen como `on_close` (`update:modelValue(false)`) y `on_apply` (`applied`, que transporta la estrategia redactada). La lectura la alimenta el host en lugar de derivarla — la sonda de IP y la correspondencia zone→band son asuntos del motor que este crate no lleva.

### Cuándo usarlo

- Ábralo desde la opción automática del panel (`solarEditor` en [ThemePanelContent](./theme-panel-content.md)) o desde el botón Editar de la tarjeta ([SolarLocationSetting](./solar-location-setting.md)); móntelo directamente cuando ninguno de los dos puntos de entrada encaje.
- A diferencia de la tarjeta, el editor **no lleva puerta de modo automático**: decidir si el recurso se ve gris o se oculta es cosa del host, porque este componente es la superficie de edición misma.

## Importación

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

El nombre de exportación visible es `HkSolarLocationEditor`, y el barrel también lo escribe `HSolarLocationEditor`. `modelValue` gobierna el estado abierto; `update:modelValue` informa de un cierre por cualquier vía, y `applied` transporta la estrategia confirmada.

## La franja de estrategia y la línea de principio

La franja es el `HkTabs` segmentado en modo bloque, con tres opciones: timezone (glifo de reloj), ip (glifo de globo) y manual (glifo de marcador de mapa). Seleccionar una cambia solo el **borrador**: nada se aplica hasta Aceptar. La línea de principio bajo la franja cambia con el borrador, así que el modal siempre dice qué haría la estrategia seleccionada y no qué hace ya la estrategia actual.

Todo el modal es una ventana de ancho `sm` titulada «Ubicación del reloj solar», con un pie Cancelar / Aplicar. Cancelar cierra sin aplicar y descarta el borrador; la siguiente apertura lo vuelve a sembrar.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## La lectura del valor detectado

Para el peldaño **timezone** la lectura muestra el id de zona del dispositivo y, cuando el desplazamiento estándar en horas enteras de la zona es uno de los 24 sectores de la rueda, el nombre traducido de la banda y sus ciudades de ejemplo; las zonas fuera de esa rueda —zonas de media hora como `Asia/Kolkata`, o zonas de hora entera como `Pacific/Apia` en +13— recurren al desplazamiento UTC exacto (`UTC+05:30`, `UTC`) en lugar de etiquetarse como la banda más cercana. Esa reserva es una decisión deliberada de corrección, no un recorte.

Para el peldaño **ip** el modal sondea el motor al entrar en la pestaña e informa solo de los campos que la consulta devolvió realmente: IP, source, sistema autónomo, organización, una cadena de regiones y la zona horaria de la IP. La fila de source nombra **qué fuente de consulta registrada respondió** — el id de la entrada del registro que estampa el escaneo, no una cadena de proveedor del cuerpo de la respuesta — y acompaña a toda lectura que produzca el escaneo, porque el escaneo estampa el id de la entrada que respondió. Solo un host que no tenga registrada **ninguna** fuente de consulta se queda sin fila: el sondeo cortocircuita al estado sin configurar en lugar de construir una lectura. Un **primer** sondeo fallido muestra la línea de fallo; un **refresco** fallido conserva los últimos valores conocidos y lo dice, en lugar de contradecirlos. Mientras un sondeo está en curso la fila muestra un indicador compacto y la frase pendiente viaja en un nodo visualmente oculto, así que la región sigue anunciando lo que ocurre sin que el texto parpadee.

Todo valor es una insignia de copia: haga clic para copiar, el hover lo dice. Los ids técnicos (ids de zona, IPs, ASN) usan la tipografía monoespaciada; los valores de prosa largos (listas de ciudades, cadenas de regiones) se renderizan como chip con ajuste suave en lugar de píldora.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## La entrada de Rust

El espejo de Rust monta la misma superficie desde props: `open` es el `modelValue` de Vue, `draft_strategy` / `draft_time_zone` / `draft_hemisphere` son los refs de siembra, y `detected` / `resolved_geo` llevan las lecturas. Cancelar y la ✕ del modal disparan `on_close`; Aplicar dispara primero `on_close` y después `on_apply` con la estrategia redactada — el orden propio de Vue (`update:modelValue(false)` y luego `applied`).

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## El panel manual: globo y hemisferio

El peldaño manual sustituye la lectura por el selector de globo IANA —24 cuñas iguales de sector horario sobre una esfera de placas continentales sin bordes y en rotación, con una lectura siempre visible en el centro superior— más un grupo segmentado explícito de hemisferio. El globo carga de forma diferida: el globo de Three.js y su tablero solo entran en el grafo del bundle cuando un host abre realmente el panel manual.

**El hemisferio nunca se infiere de la zona.** Elegir una zona mueve solo la zona; el hemisferio sigue siendo la elección explícita del usuario, que por defecto toma el valor norte. Bajo el par hay una línea de coordenadas resueltas calculada por el mismo resolvedor que el motor alimenta al reloj solar, así que la latitud y la longitud que se leen aquí son los números que mueven el tema.

Aplicar llama al motor en un orden fijo: la ubicación manual se guarda solo para el peldaño manual, luego se establece la estrategia, luego `refreshThemeClock()` vuelve a resolver, luego el modal se cierra y se dispara `applied`. Los setters descartan la memo del motor pero no vuelven a resolver por sí mismos, y por eso el refresco explícito forma parte del componente y no es tarea del host.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**Propiedades** — `SolarLocationEditor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## Accesibilidad

- El modal es un diálogo con nombre («Ubicación del reloj solar»); la franja de estrategia de dentro lleva `ariaLabel` = el mismo título, así que el radiogroup nunca es un grupo sin nombre dentro de un popover con nombre.
- La franja es un `radiogroup` de botones `radio` con `aria-checked` y un tabindex móvil, así que las tres estrategias son una sola parada de tabulación alcanzable con las teclas de flecha: el mismo contrato que cualquier otra franja segmentada de la biblioteca.
- La fila en curso del sondeo es `role="status"` con `aria-live="polite"`: el indicador es decorativo y la frase que lo explica está visualmente oculta en lugar de ausente, así que a un usuario de lector de pantalla se le dice que el sondeo está corriendo y después se le da el resultado.
- La línea de fallo es texto visible junto a un botón real «Retry», así que la vía de recuperación es alcanzable sin leer la región de estado.
- Las insignias de copia anuncian una intención de copiar mediante su propio texto de hover y son botones reales; las variantes mono y de ajuste solo cambian la tipografía, no la semántica.
- El grupo de hemisferio es una franja segmentada con etiqueta («Hemisphere»), y la línea de coordenadas resueltas es prosa simple: es una lectura, no un control, y no lleva rol.
- El selector de globo es una superficie 3D interactiva; es un instrumento de puntero dentro del panel manual, y la zona que escribe es el mismo valor que escribiría una lista de zonas internacionalizada, así que un host que necesite una ruta solo de teclado debería ofrecer su propia lista en lugar de depender del globo.

## Componentes relacionados

- [SolarLocationSetting](./solar-location-setting.md) — la tarjeta de ajustes cuyo botón Editar abre este modal, y la única entrada para los hosts que no renderizan el panel de tema.
