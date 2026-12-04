---
title: MoneyInput Campo de importe monetario
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput Campo de importe monetario

`HkMoneyInput` es un campo de importe consciente de la moneda cuyo modelo es texto decimal canónico —`""`, `"12"`, `"1.5"`, `"-0.25"`: dígitos ASCII, como mucho un punto, sin agrupación, sin símbolo—. El host posee esa cadena; el componente solo convierte entre ella y el texto humano de la caja. La agrupación y la precisión fija aparecen al perder el foco, el texto canónico vuelve al enfocar, y el elemento nunca se reescribe bajo el caret mientras se escribe.

No hay espejo de este componente en Rust; es solo de Vue.

- Un valor corriente no monetario es un `HkInput`: no tiene presupuesto de precisión, ni símbolo, ni mensaje de rango.
- Un presupuesto de tokens («128K», «1.5M») con un selector de unidad es [HkTokenInput](./token-input.md); trabaja sobre un número absoluto, no sobre texto decimal.
- Un campo que mezcla texto literal con marcadores `{{ token }}` es [HkTemplateField](./template-field.md).

## Importación

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

El punto de integración es `modelValue` + `@update:modelValue`: el host guarda la cadena canónica y la vuelve a escribir. `min` / `max` son orientativos: un importe fuera de rango se informa con el mensaje de rango localizado y nunca se fija a espaldas del usuario.

## Moneda y precisión

`currency` aporta el símbolo del campo (el código cuando la moneda no tiene símbolo), la precisión predeterminada (`currency.decimals`) y el formato del mensaje de rango; omítala y el campo es un número desnudo de dos decimales. `maxDecimals` eleva el presupuesto de fracción por encima del propio de la moneda —el caso de la tarifa por millón— y es a la vez la precisión del desenfoque y el presupuesto de redondeo.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

Escriba `1234.5` y salga del campo: se convierte en `$1,234.50`, mientras el modelo sigue siendo `"1234.5"`. Enfóquelo otra vez y la caja muestra el texto canónico editable.

## Rango y error

Con `min` / `max` un importe fuera de rango recibe el mensaje de rango localizado bajo el campo, y `required` marca la leyenda. `error` sustituye cualquier mensaje interno por el del host: la caja toma su cara de error, el input publica `aria-invalid="true"` y la línea de leyenda se vincula mediante `aria-describedby`.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## Tamaños y deshabilitado

Tres alturas —`sm`, `md` (la predeterminada), `lg`— mediante la prop `size`; `disabled` atenúa la caja y saca el input del orden de tabulación. Una cadena vacía es un valor de primera clase («sin definir»): nunca se convierte en `0`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accesibilidad

- La `label` visible está cableada con `for` / `id` (se genera un id cuando el host no pasa ninguno), así que un clic en la leyenda enfoca el campo y los lectores de pantalla lo anuncian por su nombre.
- `aria-invalid="true"` sigue al estado de error, y la línea de error renderizada se vincula mediante `aria-describedby`; la línea también lleva `role="alert"`, así que un mensaje que aparece tras un desenfoque se anuncia.
- El elemento es un campo de texto simple con `inputmode="decimal"`: un teclado decimal en táctil, mientras `required` y `disabled` siguen siendo atributos nativos.
- El símbolo del prefijo es `aria-hidden`, así que el valor accesible es el número, no el glifo de la moneda.

## Componentes relacionados

- [HkTokenInput](./token-input.md) — un presupuesto de tokens con un selector de unidad, sobre un número absoluto.
- [HkTagInput](./tag-input.md) — un campo de etiquetas cuyo valor es un array de claves ordenado.
- [HkTemplateField](./template-field.md) — el editor para plantillas de relleno `{{ token }}`.
- [HkTemplateText](./template-text.md) — el renderizado de solo lectura de una plantilla de relleno.
