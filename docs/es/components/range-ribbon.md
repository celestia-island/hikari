---
title: Cinta de rango
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon Cinta de rango

`HkRangeRibbon` es una cascada de cinta de secuencia en dos capas proyectadas desde una única secuencia aportada por el host. La capa superior (`data-layer="minimap"`) es una tira compacta que pinta los segmentos de cada carril recortados al **dominio** y nunca sigue a la ventana, así que el sitio que está mirando sigue siendo localizable; posee la superficie de cepillo, el marco de la ventana, los dos telones exteriores, las dos asas de borde y el botón de restablecer. La capa inferior (`data-layer="detail"`) es la lista de carriles más alta centrada en la ventana seleccionada, con la pista normalizada a esa ventana.

- Recurra a él cuando una secuencia larga tenga una estructura que haya que señalar —los fotogramas de una repetición, las ranuras de una agenda, la caída de un presupuesto— y el lector tenga que elegir un subrango sin perder el conjunto.
- La cinta no posee **ningún vocabulario de contenido**: `lanes` es su estructura de filas, `segments` son sus partes, y `domain` es el eje sobre el que se miden (`[0, 1]` por defecto, el conocido 0%…100%).
- El modo `minimal` es la barra de rango de dos asas desnuda, sin filas de carril ni capa de detalle, para un valor de formulario en lugar de un gráfico. Una cantidad de progreso simple es `HkProgressBar`; un gráfico de serie temporal es [TrendChart](./trend-chart.md).

## Importación

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` **no tiene contrapartida en Rust**: el crate no incluye ningún `RangeRibbon`, así que una página de Rust solo obtiene la barra alojando la isla de Vue. Las tres secciones de abajo son fences TSX por esa razón.

## Carriles, segmentos y el eje de dominio

Un carril es `{ key, label }` y un segmento es `{ id, lane, start, end, label }` más un `tone` opcional (`success` / `secondary` / `warning` / `error` / `muted`), un `status` (`pending` / `error`), un `kind` de forma libre reenviado como `data-kind` para ganchos de estilización, y una tarjeta `tip` (`{ title, lines? }`) mostrada al pasar por encima o al recibir foco.

`start` y `end` son **coordenadas absolutas sobre el eje de dominio de quien llama**, nunca fracciones de la vista ampliada. Una ventana de `[0.35, 0.67]` empieza el detalle en 0 y lo termina en el 100% por cómo esté colocado el dominio; con el eje predeterminado esas coordenadas son el conocido 35%…67%. El contenido fuera del dominio se recorta, y el espacio dentro de él que el contenido no llena se queda en blanco: una entrada del 10% es simplemente entrada en blanco.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` está controlada cuando la pasa y no controlada cuando la omite del todo (`undefined`), y `window === null` es una vista completa controlada. Como el valor emitido está siempre en coordenadas de dominio, puede filtrar su propia lista de filas con él sin cambios: no hay reescalado en el host.

## Cepillado, teclado y restablecer

Arrastre sobre la tira para cepillar una nueva ventana, arrastre cualquiera de las asas de borde para redimensionarla, y restablezca con el botón de restablecer, un doble clic en la tira, Escape en cualquier punto de la cinta, o Inicio mientras la superficie de rango (tira, asa o botón de restablecer) tiene el foco. La tira misma es un `role="slider"` enfocable: las teclas de flecha deslizan la ventana y Mayús más flechas la redimensionan, en pasos del 5% de la extensión del eje. Cada asa es un deslizador propio y solo empuja su borde.

`minWindow` es el suelo del ancho de ventana en unidades de dominio (`0.02` por defecto), limitado a la extensión del eje. `windowEnabled={false}` es el interruptor de apagado: la cinta pasa a ser una vista estática de dominio completo, una ventana aportada se ignora, y todo recurso de ventana —asas, telones, restablecer— desaparece.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

Un segmento es un `role="button"` con `tabindex={0}` que emite `select` al hacer clic y con Enter o Espacio, así que existen los dos canales que un lector necesita: elegir un rango y elegir un segmento. `selectedId` es del host: devuelva el id y el segmento se pinta como seleccionado.

## El eje, `headroom` y el modo minimal

`domain` es el eje sobre el que se mide todo. Se sanea: dos números finitos con extensión positiva, un par invertido se ordena, y todo lo demás (no un array, miembros no finitos, ancho cero) recurre al eje unidad. Así se expresan un presupuesto del 200% (`[0, 2]`), un eje centrado (`[-0.5, 1.5]`) o una ventana ampliada de interés (`[0.2, 0.8]`).

`headroom` es el atajo **obsoleto** para el caso de eje final: un valor positivo significa que el eje es `[0, 1 + headroom]`, así que la lectura «110%» es `headroom={0.1}`, y un `domain` válido gana sobre él. Es compatible a nivel de código con la antigua prop pero deliberadamente **no** compatible en comportamiento: no hay un fijado de cola especial, la cinta entera lee `[0, 1 + headroom]` como su sistema de coordenadas, así que la antigua cola reservada pasa a ser eje seleccionable y el final del eje —no el 100% del contenido— es el estado de restablecimiento. El código nuevo debería pasar `domain`.

`minimal` suprime las filas de carril del minimapa y toda la capa de detalle a la vez que conserva la barra desnuda en el contenedor de visión general. `segments` y `selectedId` se ignoran en ese modo (no hay DOM de segmentos del que elegir), y las agarraderas se pintan solo para una ventana no nula, así que una lectura controlada de «todo seleccionado» quiere `window={[0, 1]}` sobre el dominio predeterminado.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## Accesibilidad

- La tira es `role="slider"` con `aria-orientation="horizontal"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow` y un `aria-valuetext` que nombra los dos extremos de la ventana («35% – 67%»), nombrada por `aria-label` («Observation range») y descrita por un elemento de pista que lleva la instrucción de arrastre. Con `windowEnabled={false}` pasa a `aria-disabled="true"` y su tabindex baja a `-1`.
- Las dos asas de borde son `role="slider"` propias, llamadas «Window start» y «Window end», cada una con sus propios mín / máx / actual para que el par no pueda cruzarse en silencio.
- Los segmentos son `role="button"` y toman el foco: Enter y Espacio emiten `select`, y pasar por encima o enfocar un segmento hace flotar su tarjeta de pista como `role="tooltip"`. La pista es decoración: la etiqueta propia del segmento es el nombre accesible.
- Escape se devuelve al host cuando la cinta no tiene ventana ni arrastre vivo, así que un diálogo sobre la cinta sigue cerrándose con el primer Escape. Inicio solo restablece mientras la superficie de rango misma tiene el foco, lo que mantiene intacto el comportamiento nativo de Inicio de un segmento enfocado.
- La columna de etiquetas se mide con JS y se publica como variable CSS de raíz, así que las dos capas empiezan en la misma x en línea; un host que estilice sobre las etiquetas mantiene la alineación mientras no las oculte.

## Componentes relacionados

- [TrendChart](./trend-chart.md) — la misma idea de ventana como gráfico, cuando el lector necesita la forma de los valores en lugar de la estructura de la secuencia.
