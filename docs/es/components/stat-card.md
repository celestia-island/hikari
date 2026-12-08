---
title: Tarjeta de estadística
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard Tarjeta de estadística

`HkStatCard` es una celda KPI para una rejilla de estadísticas de administración: una etiqueta, un número titular y una línea de detalle opcional, envueltos en la superficie de tarjeta que comparte toda la familia. Es la unidad más pequeña de una fila de panel, así que se mantiene discreta: una tarjeta `plain` declara su salud con un punto de color junto a la etiqueta y nunca recolorea el texto.

Cuatro formas comparten esa superficie y solo difieren en cómo se presenta el número: `plain` (el predeterminado, volcado al texto), `chip` (un chip de icono teñido por tono junto al valor y la etiqueta), `ring` (un solo anillo de utilización con el valor dentro) y `bar` (una barra de progreso con color de tono bajo una fila de etiqueta + valor). Recurra a `plain` para un recuento, a `ring` o `bar` cuando el número sea una proporción de un máximo conocido, y a `chip` cuando una fila de iconos deba leerse de un vistazo.

- Una serie temporal es un gráfico, no una celda de estadística: `BarChart` / `TrendChart` dibujan la forma de los datos donde una tarjeta de estadística solo declara una cifra.
- Una luz de estado sin número es `StatusPill`; una tarjeta con título, cuerpo y pie es `SectionCard`.
- La forma de Rust, `StatCard`, es el mismo componente: mismas clases, misma hoja, misma paleta de tonos. Sus deltas documentados se listan en «Deltas entre las dos formas».

## Importación

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` es un `defineComponent` cuyo módulo también exporta el ayudante `statToneColor` y los alias `StatTone` / `StatVariant`; el barrel reexporta el componente tanto como `HkStatCard` como con el alias heredado `HStatCard`, y los dos alias de tipo como `StatTone` / `StatVariant`. La forma de Rust es una función simple, `StatCard(StatCardProps { … })`; `StatTone` y `StatVariant` viven en la raíz del crate y **no** están en el prelude, así que un host que los nombre los importa de `hikari_components::*` (el bloque de arriba lo hace).

## Las cuatro formas

`variant` elige la forma; nada más de la tarjeta cambia. `plain` renderiza una fila `.hk-stat-card-head` (etiqueta + punto), después el valor, después la pista. `chip` renderiza un `.hk-stat-card-chip-body` que contiene un chip de icono opcional, una pila de valor + etiqueta y un slot `aside` opcional. `ring` renderiza un `HkGaugeRing` fijo a 104px con trazo de 7px y el valor (más `unit`) centrado dentro, seguido de una fila de etiqueta que puede llevar el icono a 13px. `bar` renderiza una fila de cabeza de etiqueta + valor sobre un `HkProgressBar` en tamaño `xs`, de un segmento de ancho.

`tone` lo comparten las cuatro y vale `muted` por defecto. La paleta se exporta como `statToneColor(tone)` para que el cromo hermano pueda igualar una tarjeta exactamente en lugar de redeclarar el mapeo; el equivalente de Rust es `StatTone::color()`, y los seis valores son idénticos.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

Ambas tarjetas son las mismas cuatro formas, pero el **icono es donde los dos tiempos de ejecución se separan**: Vue toma una referencia de componente (`icon={Server}`, renderizada a 16px en `chip` y 13px en `ring`), el espejo toma un `Option<MdiIcon>` tipado. Los dos conjuntos de iconos no se solapan mucho: el conjunto lucide incluido no tiene glifo `server` ni `hard-drive`, así que las tarjetas de Rust de arriba llevan una marca de verificación donde las tarjetas TSX llevan un servidor y una CPU. Elija el icono de Rust de la lista de nombres `MdiIcon` (cada nombre es una cadena Display que dibuja un glifo lucide), no copiando el nombre lucide que usó en el lado de Vue.

## Valores, porcentajes y la línea de pista

`value` es `String | Number` en el lado de Vue y una `String` simple en el espejo; la tarjeta nunca lo formatea, así que un host que quiera separadores de miles o una unidad los escribe en la cadena. `pct` alimenta solo `ring` y `bar` y queda **fijado en 0–100** por `clampPct` (`stat_clamp_pct` en el espejo): `null` / `undefined` se fija a 0, así que una barra sin `pct` renderiza una pista vacía en lugar de desaparecer.

`hint` es la línea de detalle bajo el valor. Se renderiza como `.hk-stat-card-hint` y pasa a ser el `title` del elemento, con una excepción que ambos lados respetan: en `chip` la pista **no lleva** atributo `title` (para que la información sobre herramientas del navegador no repita la línea visible), mientras `ring` y `bar` añaden su propio modificador de clase de detalle (`hk-stat-card-ring-detail`, `hk-stat-card-bar-detail`). Una `hint` ausente no renderiza ningún nodo de pista.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

La tercera barra es el fijado hecho visible: `pct: 140` pinta una pista llena, exactamente como `-5` pintaría una vacía. Note que aquí `hint` es *texto libre*: no deriva de `pct`, así que una tarjeta cuya pista dice «72%» y cuyo `pct` es 40 dibuja una barra del 40%. Mantenga los dos en paso en el lado del host; la tarjeta no lo hará.

## Slots, perforación y la tarjeta pulsable

Tres slots de Vue decoran una tarjeta y el espejo toma los mismos tres como props `Option<Element>`: `aside` (solo chip: un elemento final junto a la pila de valor, usado para una insignia de nivel o un delta), `footer` (una fila libre bajo la pista, para cualquier variante) y `action` (un recurso de esquina fijado al borde final de la línea de pista: la esquina inferior derecha de la tarjeta, normalmente un botón de icono). El slot `action` va envuelto en `.hk-stat-card-action` cuyo manejador de clic llama a `stopPropagation`, así que un botón de acción nunca dispara dos veces el clic de una tarjeta `clickable`.

`clickable` convierte toda la tarjeta en un botón: la raíz gana `role="button"` y `tabindex="0"`, un clic emite `click`, y Enter / Espacio en la tarjeta misma emiten el mismo evento tras `preventDefault`. Los eventos de tecla que burbujean desde un elemento enfocable **dentro** de la tarjeta se ignoran (`e.target !== e.currentTarget`), así que un botón de `aside` puede activarse sin perforar además hacia dentro.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

La tarjeta de Rust se **renderiza con `role="button"`, `tabindex="0"` y sin `aria-label`**, lo que es un defecto en lugar de una decisión de diseño: el nombre accesible de ese botón es el texto que acabe dentro de la tarjeta, así que un lector de pantalla anuncia la etiqueta, el valor y la pista seguidas y no ofrece ninguna declaración sobre *qué* hace la tarjeta. Vue tiene el mismo hueco (tampoco define `aria-label` ni `aria-labelledby`), así que trate «tarjeta pulsable» como un control que necesita que el host aporte un nombre, y véase la sección de Accesibilidad.

Dos deltas más pequeños en esta página:

- `padding` escribe una propiedad personalizada `--hk-pad` en la tarjeta para que el sangrado compartido pueda anularse por tarjeta (Vue: `none` / `xs` / `sm` / `md` / `lg`; sin definir conserva el sangrado histórico). El espejo tiene la misma prop, pero su tipo es `HkPad` —el enum de `hikari_components::utils`, que **no** reexportan la raíz del crate ni el prelude—, así que el `padding` del espejo solo es alcanzable desde un host que escriba importaciones a nivel de `let` o se apoye en su propia copia del tipo.
- **[D]** el slot `action` de Vue existe solo cuando el host lo pasa; sin `action` la pista se renderiza desnuda. El espejo envuelve la pista en `.hk-stat-card-foot[data-has-action]` solo cuando `action` es `Some`, y —a diferencia de Vue— sigue emitiendo ese envoltorio de pie cuando `action` está presente pero `hint` falta. Los dos DOM coinciden por lo tanto siempre que ambos slots estén poblados o ambos vacíos, y difieren en ese caso extremo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Propiedades** — `StatCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## Accesibilidad

- Cada tarjeta es un **grupo de texto**, no un referente: la etiqueta es un `<span>`, el valor es un `<div>`, y no hay ningún nivel de encabezado en ningún sitio. Una rejilla de diez tarjetas no añade por lo tanto ninguna entrada al esquema; si la rejilla debe ser navegable como región, el host la envuelve en una `section` con nombre.
- La señal de salud es un punto de color con `aria-hidden="true"`: el tono (`success` / `warning` / `error` …) **no se anuncia en ningún sitio**. Una tarjeta cuyo tono lleve significado necesita ese significado en la etiqueta o en la pista («Hub health — degraded»); de lo contrario un usuario de lector de pantalla lee un «2/2» neutro.
- Los iconos de chip y de anillo son decorativos en ambos lados (`aria-hidden="true"` en el span envolvente), así que el icono nunca es el nombre accesible de nada.
- `clickable` convierte la raíz en un `role="button"` con `tabindex="0"`. Enter y Espacio lo activan, y las teclas pulsadas dentro de un enfocable anidado se dejan a ese elemento. **Ninguna implementación nombra el botón**: no hay `aria-label`, ni `aria-labelledby`, ni `aria-describedby` en la raíz, así que el nombre computado es todo el texto de la tarjeta concatenado. Si la etiqueta y el valor de la tarjeta no se leen como una acción («Deploys today 17 last 12:04»), pase un `footer` o una `hint` que complete la frase: la biblioteca no puede arreglarlo desde dentro.
- El envoltorio del slot `action` detiene la propagación del clic pero no es un objetivo de foco él mismo; el botón que el host ponga dentro trae su propio nombre, y ese botón es la única parte de una tarjeta pulsable que no es también la activación de la tarjeta.
- La `hint` hace de `title` además, así que es alcanzable con el hover del puntero pero no con el foco de teclado; en `plain` / `ring` / `bar` el mismo texto también está visible, lo que la mantiene disponible para todos. En `chip` la pista no lleva `title`; es deliberado y no cuesta nada, porque el texto está en pantalla.

## Componentes relacionados

- [Tabs](./tabs.md) — la tira por la que suele filtrarse una rejilla de estadísticas; el cromo de píldoras que se empareja con estas celdas en una cabecera de panel.
