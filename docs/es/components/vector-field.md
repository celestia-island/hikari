---
title: Campo vectorial
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` convierte un vector de incrustación real en una imagen comparable: cada dimensión se vuelve un punto dentro de una esfera o un cubo, y una vista ortográfica fija proyecta esa forma sobre un trazado canvas 2D.

Las entradas positivas, negativas y cero usan tintas de tema distintas, mientras que una escala de ocho pasos de tamaño y opacidad sigue `|value| / max|value|`, de modo que las filas de 768, 1024 y 3072 dimensiones se ven diferentes de un vistazo.

- La leyenda bajo el trazado se construye con la prop `model` y el recuento de dimensiones (`"DeepSeek Embedding · 768 dims"`), manteniendo el vector sin procesar separado de su etiqueta.
- El diseño es determinista para un número de dimensiones y un `shape` dados: sin números aleatorios ni valores inventados, así que el mismo vector siempre pinta el mismo campo.
- `null` y `[]` muestran el estado vacío (texto localizado y contorno discontinuo), y las entradas `NaN` o infinitas se omiten y quedan fuera de las estadísticas.

## Importación

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

El componente es solo de Vue (sin contraparte en Rust), y la misma entrada del paquete exporta los ayudantes puros `vectorFieldStats`, `vectorFieldPoints` y `vectorFieldFrame`, además del alias `HVectorField`.

## Cómo se dibuja el campo

La esfera coloca la dimensión `i` de `n` en una retícula esférica de Fibonacci (la espiral de ángulo áureo de Vogel 1979, revisitada por Roberts 2018), y el cubo la coloca en una secuencia Halton 3D de bases 2, 3 y 5 (Halton 1960). Ambas vistas comparten una proyección ortográfica fija (giro de 45°, luego inclinación `atan(1 / sqrt(2))`) que encaja el cubo en el mismo disco unitario que la esfera.

- El valor no mueve su punto; lo llevan el signo (tintas negativa, cero y positiva) y una escala de ocho pasos de magnitud, así que las dimensiones fuertes se leen por encima de las débiles.
- Una fila de tabla puede montar un `HkVectorField` con `size={40}` y `:show-caption="false"`; un panel de detalle puede usar un `size` mayor y conservar la leyenda predeterminada.
- El canvas lee `--hk-vector-field-ink-positive`, `--hk-vector-field-ink-negative`, `--hk-vector-field-ink-zero` y `--hk-vector-field-ink-frame`, así que el dibujo sigue los temas claro y oscuro sin colores escritos a mano.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

Pasar `vector={null}` o `vector={[]}` produce el contorno vacío discontinuo con la leyenda localizada del estado vacío y ningún elemento `canvas`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## Accesibilidad

- El trazado es `role="img"` y su nombre accesible es `ariaLabel` si se proporciona; si no, el resumen localizado de número de dimensiones, mínimo, máximo, media y norma L2.
- La leyenda y el resumen usan los once locales de hikari bajo `hikari::vectorField.*`; un anfitrión puede sobrescribir el nombre del trazado con `ariaLabel` y formatear los números del resumen con `formatValue`.
- El canvas es `aria-hidden="true"`, y en el estado vacío la leyenda también se oculta a las tecnologías de asistencia porque el nombre accesible del trazado ya describe el estado vacío.
- Todas las dimensiones de una fila comparten un canvas, así que decenas de filas con cientos o miles de dimensiones no añaden nodos DOM por dimensión; un `ResizeObserver` y la limpieza de escuchas mantienen los repintados dentro del diseño visible.

## Componentes relacionados

- [CalendarHeatmap](./calendar-heatmap.md) muestra una rejilla de valores en el tiempo; un campo vectorial es la misma idea aplicada a las dimensiones de un vector.
- [GaugeRing](./gauge-ring.md) es la lectura compacta de un solo valor para las estadísticas que este componente resume en texto.
