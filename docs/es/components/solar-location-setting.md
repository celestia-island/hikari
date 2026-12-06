---
title: Ajuste de ubicación solar
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting Ajuste de ubicación solar

`HkSolarLocationSetting` es la tarjeta de ubicación para la luz diurna: una tarjeta estándar cuyo cuerpo nombra la estrategia que sigue ahora mismo el reloj solar, con un resumen vivo y un único botón Editar solo de icono que abre [SolarLocationEditor](./solar-location-editor.md). Pertenece al compuesto de conmutación de tema porque el tematizado solar de hikari resuelve una posición geográfica mediante una estrategia que el usuario puede ver y cambiar.

La escalera de estrategias tiene tres peldaños, y la tarjeta nombra cuál está en vigor: **timezone** (el predeterminado, totalmente sin conexión: la longitud se deriva de la zona IANA del dispositivo, sin petición y sin aviso de permiso), **ip** (la cascada web clásica: geolocalización del navegador ya concedida → consulta de IP → estimación por zona horaria) y **manual** (una zona IANA elegida explícitamente más un hemisferio).

### Cuándo usarlo

- Póngala al final de una página de ajustes cuando el host quiera que el reloj solar sea visible y editable; la tarjeta más el modal del editor cubren toda la interacción.
- Cuando el host quiera que la entrada vaya en la tira de modo en su lugar —la forma que usa el panel de tema—, pase `solarEditor` a [ThemePanelContent](./theme-panel-content.md) y sáltese esta tarjeta.
- Es una pieza de negocio genérica, no un control de formulario: lee el estado de tema por sí misma en Vue, así que colocarla bajo un conmutador de modo no necesita cableado.

## Importación

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

El componente de Rust está en la raíz del crate con sus tipos de valor: esta es la única página del compuesto de conmutación de tema que no necesita importación `theme::`, porque `SolarLocationSetting` vive en `layout`, no en `theme`. `SolarLocationSettingProps` también está en el prelude, así que las dos líneas de arriba son las ordinarias.

Los cuatro enums que un host nombra directamente son `SolarLocationStrategy` (`Timezone` / `Ip` / `Manual`), `SolarHemisphere` (`North` / `South`), `SolarManualLocation` y `SolarGeo`; cada estrategia tiene además un `token()` que devuelve la cadena de unión que guarda Vue (`"timezone"`, `"ip"`, `"manual"`), que es también el atributo `data-strategy` que escribe la tarjeta.

## La línea de resumen y los iconos de estrategia

El cuerpo es una fila: un glifo, el texto de resumen y la acción Editar. El glifo sigue a la estrategia —un reloj para la zona horaria, un globo para la IP, un marcador de mapa para manual— y es `aria-hidden`, porque el texto de resumen ya dice lo mismo.

El resumen tiene formas fijas para leerse con coherencia: `Auto · By time zone`, `Auto · IP location` o `Manual · {zone} · {hemisphere}`. Solo el peldaño manual fija una zona concreta en la línea; la zona del dispositivo del peldaño de zona horaria vive en la lectura de valor detectado del editor, así que la tarjeta no la repite.

`title` anula la cabecera de la tarjeta; una **cadena vacía** oculta la cabecera del todo, para hosts que pongan su propia etiqueta de sección sobre la tarjeta.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## El recurso de edición y la puerta de modo automático

Editar es un botón de icono fantasma estándar en tamaño 28 con un glifo de lápiz, no una píldora de texto. Está condicionado al modo automático: el reloj solar solo impulsa el tema cuando el modo es `system`, así que en un modo claro u oscuro manual el botón está deshabilitado y en gris.

La puerta se explica dos veces, deliberadamente. El envoltorio posee el `title` nativo, porque un botón deshabilitado no recibe eventos de puntero y nunca mostraría una información sobre herramientas; y la misma frase («Switch to Auto mode to change the daylight location») va en un span visualmente oculto al que el botón se refiere mediante `aria-describedby`, porque un control deshabilitado de forma nativa no es enfocable y un usuario de teclado nunca sabría por qué.

`[D]` Vue deriva la puerta ella misma de `useTheme().currentMode`, así que la tarjeta no necesita cableado. El espejo de Rust no tiene motor de tema y toma `editor_disabled` como prop; un host que le dé `current_mode != System` reproduce exactamente el comportamiento de Vue.

`[D]` El id del span de motivo es estático (`hk-solar-edit-reason`) en el lado de Rust, mientras Vue asigna un id con contador por instancia para que una página con dos tarjetas no colisione. Un host de Rust que monte varias tarjetas tiene que delimitar sus propios ids.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## El editor que abre, y la frontera del motor

Pulsar Editar abre [SolarLocationEditor](./solar-location-editor.md) como un modal pequeño. Vuelve a sembrar un borrador desde el motor en cada apertura, así que un host que deje los dos montados obtiene un borrador nuevo en cada visita. Al aplicar, el editor llama a los escritores del motor, refresca el reloj de tema, cierra y dispara `applied`, que esta tarjeta reemite. El editor autónomo no lleva puerta de modo automático: condicionar el *recurso* es decisión del host, y esta tarjeta es el host que la condiciona.

`[D]` El motor no está espejado en absoluto. La tarjeta de Rust toma la estrategia, la posición manual guardada y el id de zona del sistema como props, y la lectura de valor detectado del editor llega terminada como una prop `detected`; el host posee la sonda de IP y su reintento. Hay una consecuencia que merece nombrarse: el crate renderiza el bloque de lectura para **cualquier** estrategia del borrador cuando `detected` es `Some`, incluida la manual, donde Vue lo oculta siempre. Un host que espeje a Vue debería pasar `None` para un borrador manual.

`[D]` Al aplicar, Vue también llama a `refreshThemeClock()`. No hay tal llamada que hacer en el lado de Rust; el host aplica la estrategia del borrador mediante `on_apply` y refresca su propio reloj.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**Propiedades** — `SolarLocationSetting`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## Accesibilidad

- El control Editar es un `<button>` real con el nombre accesible «Edit»; su estado deshabilitado es nativo (`disabled`), así que también lo retira del orden de tabulación, que es exactamente por lo que la explicación tiene que existir en otro sitio.
- Esa explicación está disponible en dos canales: un `title` en el span envoltorio para usuarios de puntero, y un nodo de texto visualmente oculto referenciado por `aria-describedby` para usuarios de teclado y de tecnología de asistencia. El segundo canal es el importante; un host que reestilice la tarjeta debe mantener el nodo referenciado en el DOM.
- El glifo de resumen es `aria-hidden`, así que la fila anuncia las palabras de la estrategia una vez en lugar de también como imagen sin nombre.
- La cabecera de la tarjeta es un título de tarjeta real (un `h3` dentro de la cabecera) cuando se muestra; con `title=""` no hay encabezado alguno, y la etiqueta propia de la sección circundante pasa a ser el único encabezado, que es el uso previsto de esa prop.
- El modal que abre es un diálogo con nombre y un pie Cancelar / Aplicar; sus propios hechos de accesibilidad (la tira segmentada de estrategia, las insignias copiables de valor detectado, la región de estado de la sonda) pertenecen a [SolarLocationEditor](./solar-location-editor.md). Esa página documenta el lado solo de Vue; el espejo de Rust de esta tarjeta incrusta un modal espejado cuyo comportamiento de foco es el del marco, sin trampa.

## Componentes relacionados

- [SolarLocationEditor](./solar-location-editor.md) — el modal de estrategia que abre esta tarjeta, y la superficie que montar directamente cuando el host posee su propio punto de entrada.
