---
title: MoneyInput Поле ввода денежной суммы
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput Поле ввода денежной суммы

`HkMoneyInput` — поле суммы с учётом валюты, чья модель — канонический десятичный текст: `""`, `"12"`, `"1.5"`, `"-0.25"`: ASCII-цифры, не более одной точки, без разделителей разрядов, без символа валюты. Эта строка принадлежит хосту; компонент лишь конвертирует между ней и человеческим текстом в коробке. Группировка и фиксированная точность появляются при потере фокуса, канонический текст возвращается при фокусе, и элемент никогда не переписывается под кареткой во время набора.

У этого компонента нет зеркала Rust; он только для Vue.

- Простое, не денежное значение — это `HkInput` — у него нет бюджета точности, ни символа, ни сообщения о диапазоне.
- Бюджет токенов ("128K", "1.5M") с выбором единицы — это [HkTokenInput](./token-input.md); он работает с абсолютным числом, а не с десятичным текстом.
- Поле, смешивающее буквальный текст с подстановками `{{ token }}`, — это [HkTemplateField](./template-field.md).

## Импорт

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

Точка интеграции — `modelValue` + `@update:modelValue`: хост хранит каноническую строку и записывает её обратно. `min` / `max` носят рекомендательный характер — сумма вне диапазона сообщается через локализованное сообщение о диапазоне и никогда не ограничивается за спиной пользователя.

## Валюта и точность

`currency` предоставляет символ поля (код, когда у валюты нет символа), точность по умолчанию (`currency.decimals`) и форматирование сообщения о диапазоне; опусти его, и поле становится числом с двумя десятичными знаками. `maxDecimals` поднимает бюджет дробной части выше собственного у валюты — случай ставки за миллион — и является одновременно точностью при потере фокуса и бюджетом округления.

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

Набери `1234.5` и уйди из поля: оно станет `$1,234.50`, а модель останется `"1234.5"`. Сфокусируйся снова, и коробка покажет редактируемый канонический текст.

## Диапазон и ошибка

С `min` / `max` сумма вне диапазона получает локализованное сообщение о диапазоне под полем, а `required` помечает подпись. `error` заменяет любое внутреннее сообщение собственным сообщением хоста — коробка принимает своё лицо ошибки, поле ввода публикует `aria-invalid="true"`, а строка подписи связывается через `aria-describedby`.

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

## Размеры и отключённое состояние

Три высоты — `sm`, `md` (по умолчанию), `lg` — через свойство `size`; `disabled` делает коробку серой и выводит поле ввода из порядка Tab. Пустая строка — полноправное значение ("не задано"): она никогда не приводится к `0`.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Доступность

- Видимая `label` связана через `for` / `id` (id генерируется, когда хост не передал ни одного), поэтому щелчок по подписи фокусирует поле, а скринридеры объявляют его по имени.
- `aria-invalid="true"` следует за состоянием ошибки, а отрисованная строка ошибки связывается через `aria-describedby`; строка ещё и несёт `role="alert"`, поэтому сообщение, появившееся после потери фокуса, объявляется.
- Элемент — простое текстовое поле с `inputmode="decimal"` — десятичная клавиатура на сенсорных экранах, тогда как `required` и `disabled` остаются нативными атрибутами.
- Символ-префикс — `aria-hidden`, поэтому доступное значение — это число, а не глиф валюты.

## Связанные компоненты

- [HkTokenInput](./token-input.md) — бюджет токенов с выбором единицы, поверх абсолютного числа.
- [HkTagInput](./tag-input.md) — поле тегов, чьё значение — упорядоченный массив ключей.
- [HkTemplateField](./template-field.md) — редактор шаблонов заполнения `{{ token }}`.
- [HkTemplateText](./template-text.md) — отрисовка шаблона заполнения только для чтения.
