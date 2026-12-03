---
title: MoneyInput
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput

`HkMoneyInput` is a currency-aware amount field whose model is canonical decimal text — `""`, `"12"`, `"1.5"`, `"-0.25"`: ASCII digits, at most one dot, no grouping, no symbol. The host owns that string; the component only converts between it and the human text in the box. Grouping and fixed precision appear on blur, canonical text returns on focus, and the element is never rewritten under the caret mid-typing.

There is no Rust mirror of this component; it is Vue-only.

- A plain, non-monetary value is an `HkInput` — it has no precision budget, no symbol and no range message.
- A token budget ("128K", "1.5M") with a unit picker is [HkTokenInput](./token-input.md); it works on an absolute number, not decimal text.
- A field that mixes literal text with `{{ token }}` placeholders is [HkTemplateField](./template-field.md).

## Import

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

The integration point is `modelValue` + `@update:modelValue`: the host stores the canonical string and writes it back. `min` / `max` are advisory — an out-of-range amount is reported through the localized range message and is never clamped behind the user's back.

## Currency and precision

`currency` supplies the field's symbol (the code when the currency has no symbol), the default precision (`currency.decimals`) and the formatting of the range message; omit it and the field is a bare two-decimal number. `maxDecimals` raises the fraction budget above the currency's own — the per-million rate case — and is both the blur precision and the rounding budget.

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

Type `1234.5` and leave the field: it becomes `$1,234.50`, while the model stays `"1234.5"`. Focus it again and the box shows the editable canonical text.

## Range and error

With `min` / `max` an out-of-range amount gets the localized range message under the field, and `required` marks the caption. `error` replaces any internal message with the host's own — the box takes its error face, the input publishes `aria-invalid="true"` and the caption line is linked through `aria-describedby`.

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

## Sizes and disabled

Three heights — `sm`, `md` (the default), `lg` — through the `size` prop; `disabled` greys the box out and takes the input out of the tab order. An empty string is a first-class value ("unset"): it is never coerced to `0`.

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

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accessibility

- The visible `label` is wired with `for` / `id` (an id is generated when the host passes none), so a click on the caption focuses the field and screen readers announce it by name.
- `aria-invalid="true"` follows the error state, and the rendered error line is linked through `aria-describedby`; the line also carries `role="alert"`, so a message that appears after a blur is announced.
- The element is a plain text field with `inputmode="decimal"` — a decimal keypad on touch, while `required` and `disabled` stay native attributes.
- The prefix symbol is `aria-hidden`, so the accessible value is the number, not the currency glyph.

## Related components

- [HkTokenInput](./token-input.md) — a token budget with a unit picker, over an absolute number.
- [HkTagInput](./tag-input.md) — a tag field whose value is an ordered key array.
- [HkTemplateField](./template-field.md) — the editor for `{{ token }}` fill templates.
- [HkTemplateText](./template-text.md) — the read-only rendering of a fill template.
