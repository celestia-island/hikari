---
title: Número de cuenta atrás
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber Número de cuenta atrás

`HkCountdownNumber` renderiza una cadena numérica ya formateada — `147`, `1.2k`, `9.8s`, `15`, `12,345` — como una fila de celdas de volteo: cada dígito recibe su propia celda de cuentakilómetros de `1ch`, y cualquier otro carácter (`k`, `.`, `s`, `,`, `:`, `%`, un espacio) permanece como texto estático. Un valor numérico se convierte a cadena tal cual; el componente no aplica formato propio.

- Un cambio solo voltea las celdas numéricas cuyo carácter cambió, con los mismos fotogramas clave `hk-flip-out` / `hk-flip-in` que usa [HkCountdownDigit](./countdown-digit.md) (el dígito saliente sale hacia arriba, el entrante entra desde abajo, 300 ms). Cada nuevo volteo recoloca la clave de la celda para que los fotogramas clave empiecen otra vez al 0 %.
- Un cambio en la longitud de la cadena reconstruye toda la fila — los dígitos nunca se alinean por posición entre longitudes, así que `99` a `100` es una fila nueva en lugar de un desajuste de dígitos viejos.
- El grosor y el tamaño se heredan del texto que rodea: el componente no impone negrita ni tamaño em fijo. Las celdas numéricas usan cifras tabulares, celdas `1ch`, altura de línea `1em` y desbordamiento recortado.
- `[D]` Solo Vue: este componente no tiene espejo en Rust.

## Importación

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## Pasos estáticos

El primer render es una celda por dígito más un span estático por separador, sin nada que voltee. El ejemplo siguiente avanza cada 800 ms — un valor decimal formateado — y solo rueda el dígito que cambió.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## Un fotograma de una rodada

Un fotograma de volteo es un par dentro de la celda numérica cambiada: el dígito saliente (`hk-flip-out`, animado hacia arriba y fuera) y el entrante (`hk-flip-in`, absoluto dentro de la ventana `1ch` y animado desde abajo). Las celdas numéricas sin cambios conservan su nodo DOM y no se animan; un valor repetido no hace nada. Cuando la longitud de la cadena cambia, en su lugar todas las celdas se reconstruyen en reposo.

El ejemplo siguiente recorre duraciones formateadas de igual longitud que puede llevar una tira de estadísticas del registro de tareas: solo los dígitos que cambian voltean, mientras los separadores y la unidad final quedan fijos. Un cambio de longitud de cadena reconstruiría toda la fila en su lugar.

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es un `span` con `role="img"` y un nombre accesible: `label` cuando se pasa, si no el texto de la propia value actual (`12,345`).
- Cada celda numérica lleva `aria-hidden="true"`: durante un volteo contiene a la vez el dígito viejo y el nuevo, y la tecnología de asistencia debe leer el único nombre de la raíz en lugar de ambos dígitos.
- Pasa `label` cuando la cadena formateada cruda necesita contexto — `147 rows processed` en vez de `147` — porque el lector de pantalla solo anuncia esa etiqueta.
- Una lectura que cambia cada 200 ms a 1 s no debe ir envuelta en una región viva. Anuncia los hitos o la frase alrededor y deja el número que rueda como retroalimentación visual silenciosa.
- El volteo es solo animación. Cuando las animaciones están en pausa (`prefers-reduced-motion` o `html[data-css-animations="0"]`), un respaldo de cronBus por celda fija el volteo en el dígito nuevo 350 ms después del cambio, para que el dígito viejo no se quede.

## Componentes relacionados

- [HkCountdownDigit](./countdown-digit.md) — una única celda de cuenta atrás rodante con unidad final.
- [HkRollingNumber](./rolling-number.md) — una lectura por carácter con una rodada deslizante de 100 ms.
- [HkStatusPill](./status-pill.md) — una lectura compacta junto al número cuando importa el estado de un servicio en vivo.
