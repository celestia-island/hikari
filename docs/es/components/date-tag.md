---
title: DateTag Etiqueta de fecha
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag Etiqueta de fecha

`HkDateTag` es una píldora de fecha consciente del idioma: una línea horizontal cuyas cifras de calendario se leen en el orden en que el idioma *activo* escribe las fechas —`2024/10/06`, año primero, en chino; `10/06/2024`, año al final, en inglés; `06.10.2024`, día primero, en alemán y ruso—, unidas por los separadores literales propios de ese idioma. La píldora es una pieza de negocio genérica y no un campo de formulario: los hosts renderizan fechas compactas por fila en tablas y tarjetas, y un cambio de idioma reordena la línea en vivo.

- Con `time`, un cuarto segmento atenuado transporta el reloj tras un separador en blanco.
- Un `value` vacío o no analizable renderiza la cáscara de la píldora sin hijos: quien llama posee el estado vacío.
- Cuando el usuario tiene que *elegir* una fecha, este no es el control; un input de fecha posee ese flujo, y la píldora solo muestra lo que guardó.

## Importación

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## Orden de idioma y separadores

El orden de los segmentos y los dos separadores son los que produce `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })`. Vue pregunta al formateador de la plataforma en cada renderizado, así que un `setLocale` del host reordena la línea; el espejo de Rust lleva la misma disposición de nueve idiomas como una tabla y lee el idioma activo del contexto de i18n en cada renderizado.

El mes y el día van con cero a la izquierda, el año nunca. El segmento del año y el segmento opcional de la hora se leen como tinta de contexto atenuada; las cifras del mes y del día llevan la tinta del cuerpo.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

El `value` de Rust es solo la forma de cadena: un `YYYY-M-D` simple, un `THH:MM[:SS]` opcional (o un espacio en lugar de la `T`), o una cadena decimal de época en **mili**segundos, nunca en segundos. Un valor de época se lee como UTC, porque este crate no lleva ninguna base de datos de zonas; Vue renderiza el mismo instante en la zona local del host. El espejo también tolera un `2024-1-6` sin relleno, que el analizador de `Date` de Vue rechaza hacia la píldora vacía. Las fechas fuera de rango (`2026-02-31`) no analizan en ninguna de las dos formas: el espejo valida el calendario en lugar de dejar que un constructor normalizador ruede hasta marzo.

## El segmento de hora

`time` añade el segmento de reloj atenuado: hora y minuto, de dos dígitos. En Vue, `seconds` amplía ese mismo segmento a `hour:minute:second` y no hace nada cuando `time` está desactivado; el espejo de Rust solo tiene la forma `HH:mm`.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `DateTag`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## Accesibilidad

- La píldora es un único elemento en línea de texto, así que un lector de pantalla lee las cifras y los separadores en el orden en que aparecen: el mismo orden que ve un lector vidente.
- Los separadores son tinta atenuada, no glifos ocultos: se quedan en el texto y siguen leyéndose como la puntuación del idioma.
- El segmento de hora va atenuado a propósito, para que un recorrido de fila se pose primero en la fecha; sigue siendo texto, así que sigue anunciándose.
- Una píldora vacía no renderiza ningún texto. Si una fecha ausente importa, renderice el marcador de posición propio de quien llama (una línea de [HkEmptyState](./empty-state.md) o un «—») en lugar de dejar una píldora en blanco sin anuncio.

## Componentes relacionados

- [HkStatusPill](./status-pill.md) — la otra lectura compacta en línea: un estado de salud en lugar de una fecha.
- [HkCountdownDigit](./countdown-digit.md) — un reloj que se mueve, para los segundos restantes y no para un instante.
- [HkEmptyState](./empty-state.md) — el tratamiento vacío propio de quien llama para una fecha ausente.
