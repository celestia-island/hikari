---
title: Price Precio
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price Precio

`HkPrice` es el átomo de visualización monetaria: los dígitos de la unidad menor del código de una moneda (o una `precision` explícita), un sufijo de unidad opcional como `/1M`, una conversión de referencia opcional y `tabular-nums` para que una columna de cifras se alinee dígito a dígito. Nunca adivina: un importe sin rellenar es una raya discreta con el nombre accesible «Not set», y una conversión de referencia solo se renderiza cuando su tasa es un número finito mayor que cero.

- Para un valor que se anima mientras el usuario mira, use [HkRollingNumber](./rolling-number.md); el precio es una cifra fija.
- Para un importe editable, el campo es tarea de HkMoneyInput, no de este componente: `HkPrice` no tiene input, ni objetivo de foco, ni modelo.
- Una proporción de un total («8,231 of 20,000») es tarea de [HkShareBar](./share-bar.md); un precio es un importe, no una ratio.

## Importación

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` es un objeto simple —`{ code, symbol?, name?, decimals }`—, no una cadena de código: el número de dígitos de la unidad menor es lo que decide la precisión predeterminada, así que un host que ya tenga una fila de ajustes la pasa tal cual. `normalizeCurrency` recorta y pasa a mayúsculas el código, fuerza `decimals` a 0..8 y descarta un `symbol` vacío, así que una fila a medio rellenar se renderiza en lugar de lanzar una excepción.

## Importes y precisión

`amount` está en las unidades mayores de `currency` y se formatea con los dígitos de la unidad menor de la moneda salvo que `precision` los anule (fijada a 0..8). La agrupación es `,` cada tres dígitos enteros y el separador decimal es `.` en todos los idiomas, así que el texto mostrado puede volver a analizarse con un analizador y nunca puede leerse como otro número. `unit` es un sufijo simple renderizado después del importe.

El símbolo es decorativo (`aria-hidden`): el nombre hablado es el código de la moneda, porque un `$` pelado es ambiguo entre USD, CAD y AUD.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const kwd: HkCurrency = { code: "KWD", symbol: "KD", decimals: 3 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={1234.5} currency={usd} />
    <HkPrice amount={1234.5} currency={jpy} />
    <HkPrice amount={1234.5} currency={kwd} />
    <HkPrice amount={0.00042} currency={usd} unit="/1M" precision={6} />
  </div>
);
```

## Un importe sin definir

`null`, `undefined` y los importes no finitos nunca fueron un precio de cero: renderizan una raya con el nombre accesible «Not set», en tinta discreta. Un importe cero es un importe real y renderiza `0.00`.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={null} currency={usd} />
    <HkPrice amount={0} currency={usd} />
  </div>
);
```

## Conversión de referencia

`reference` es `{ currency, rate, asOf? }`, donde `rate` es cuántas unidades de referencia compra una unidad principal y `asOf` es una marca de tiempo opaca formateada por el host que el componente nunca analiza. La conversión se renderiza como una cifra secundaria «≈» solo cuando la tasa es un número finito mayor que cero; una tasa ausente, cero, negativa o `NaN` renderiza el importe principal solo, porque un importe nunca se convierte con una tasa adivinada. La línea de auditoría —«Approximate · 1 USD = 0.92 EUR · As of <date>»— es a la vez la información sobre herramientas y el `title` nativo, así que la cifra sigue siendo auditable sin pasar por encima.

El span de referencia es enfocable (`tabindex=0`) para que la información sobre herramientas se abra también desde el teclado y no solo desde el puntero.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency, HkPriceReference } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const eur: HkCurrency = { code: "EUR", symbol: "€", decimals: 2 };
const reference: HkPriceReference = { currency: eur, rate: 0.92, asOf: "2026-12-03" };
const withoutRate: HkPriceReference = { currency: eur, rate: 0 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={42} currency={usd} reference={reference} />
    <HkPrice amount={42} currency={usd} reference={withoutRate} />
  </div>
);
```

## Forma y tamaño

`variant` elige el esqueleto: `text` (el predeterminado) para prosa y filas de detalle, `chip` para una píldora en una tabla densa; `size` es `md` (el predeterminado) o `sm`. Ambos mantienen las cifras tabulares y solo escala la tipografía circundante.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkPrice amount={12.5} currency={usd} variant="text" size="md" />
    <HkPrice amount={12.5} currency={usd} variant="chip" size="sm" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## Accesibilidad

- El símbolo es decorativo (`aria-hidden="true"`); el código de la moneda se renderiza como texto visualmente oculto dentro del span principal, así que la lectura hablada es «USD 1,234.50» en lugar de un ambiguo «$1,234.50».
- Un importe sin definir anuncia «Not set» desde un span visualmente oculto; la raya misma es `aria-hidden`.
- La cifra de referencia va precedida de un «Approximate» visualmente oculto y seguida del código de referencia; la evidencia de la conversión (tasa y sello de fecha) es el `title` y el texto de la información sobre herramientas, así que es alcanzable al pasar por encima, al enfocar y al copiar.
- El span de referencia es una parada `tabindex="0"` con un contorno `focus-visible`; un importe estático no añade ninguna parada propia.
- Los dígitos son `tabular-nums`, así que una columna no se desplaza cuando cambian los valores.

## Componentes relacionados

- [HkRollingNumber](./rolling-number.md) — una cifra que rueda cuando cambia, para lecturas en vivo.
- [HkShareBar](./share-bar.md) — la barra de proporción para un desglose «X de Y».
- [HkCopyBadge](./copy-badge.md) — la etiqueta interactiva, cuando la cifra es un identificador que debería copiarse.
- [Comment](./comment.md) — el bloque de comentario, cuando un precio forma parte de una nota en hilo.
- [HkTag](./tag.md) — la píldora de etiqueta estática, cuando el texto es una categoría en lugar de una cifra.
