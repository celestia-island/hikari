---
title: Price Цена
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price Цена

`HkPrice` — атом отображения денег: цифры минорных единиц кода валюты (или явный `precision`), необязательный суффикс единицы вроде `/1M`, необязательная справочная конверсия и `tabular-nums`, чтобы столбец цифр выравнивался цифра в цифру. Он никогда не гадает: незаполненная сумма — это спокойное длинное тире с доступным именем «Not set», а справочная конверсия рендерится только когда её курс — конечное число больше нуля.

- Для значения, которое анимируется, пока пользователь смотрит, используй [HkRollingNumber](./rolling-number.md); цена — это неподвижная цифра.
- Для редактируемой суммы поле — дело HkMoneyInput, а не этого компонента: у `HkPrice` нет ввода, цели фокуса и модели.
- Доля от целого («8,231 of 20,000») — дело [HkShareBar](./share-bar.md); цена — одна сумма, а не отношение.

## Импорт

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` — обычный объект — `{ code, symbol?, name?, decimals }`, — а не строка кода: именно число цифр минорных единиц решает точность по умолчанию, поэтому хост, у которого уже есть строка настроек, передаёт её как есть. `normalizeCurrency` обрезает пробелы и приводит код к верхнему регистру, загоняет `decimals` в 0..8 и отбрасывает пустой `symbol`, поэтому наполовину заполненная строка рендерится, а не бросает исключение.

## Суммы и точность

`amount` задан в основных единицах `currency` и форматируется с числом цифр минорных единиц валюты, если `precision` их не переопределяет (зажатый в 0..8). Группировка — `,` каждые три целые цифры, а десятичный разделитель — `.` в любой локали, поэтому отображаемый текст совершает обратный проход через парсер и никогда не может быть прочитан как другое число. `unit` — простой суффикс, рендеримый после суммы.

Символ декоративен (`aria-hidden`): произносимое имя — код валюты, потому что голый `$` неоднозначен между USD, CAD и AUD.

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

## Незаполненная сумма

`null`, `undefined` и неконечные суммы никогда не были ценой ноль: они рендерят длинное тире с доступным именем «Not set», тихими «чернилами». Нулевая сумма — настоящая сумма и рендерит `0.00`.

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

## Справочная конверсия

`reference` — это `{ currency, rate, asOf? }`, где `rate` — сколько единиц справочной валюты покупает одна основная единица, а `asOf` — непрозрачная отформатированная хостом метка времени, которую компонент никогда не разбирает. Конверсия рендерится как вторичная цифра со знаком «≈» только когда курс — конечное число больше нуля; отсутствующий, нулевой, отрицательный или `NaN` курс рендерит только основную сумму, потому что сумма никогда не конвертируется по угаданному курсу. Строка аудита — «Approximate · 1 USD = 0.92 EUR · As of <date>» — одновременно подсказка и нативный `title`, поэтому цифра остаётся проверяемой без наведения.

Справочный span фокусируем (`tabindex=0`), поэтому подсказка открывается и с клавиатуры, и указателем.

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

## Форма и размер

`variant` выбирает скелет: `text` (по умолчанию) для прозы и строк деталей, `chip` для пилюли в плотной таблице; `size` — `md` (по умолчанию) или `sm`. Оба сохраняют цифры табличными, и масштабируется только окружающая типографика.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## Доступность

- Символ декоративен (`aria-hidden="true"`); код валюты рендерится как визуально скрытый текст внутри основного span, поэтому произносимое чтение — «USD 1,234.50», а не неоднозначное «$1,234.50».
- Незаполненная сумма объявляет «Not set» из визуально скрытого span; само длинное тире — `aria-hidden`.
- Справочная цифра предварена визуально скрытым «Approximate» и завершается кодом справочной валюты; доказательство конверсии (курс и метка времени) — это `title` и текст подсказки, поэтому оно достижимо наведением, фокусом и копированием.
- Справочный span — точка `tabindex="0"` с контуром `focus-visible`; статичная сумма не добавляет собственной точки.
- Цифры — `tabular-nums`, поэтому столбец не смещается при смене значений.

## Связанные компоненты

- [HkRollingNumber](./rolling-number.md) — цифра, которая прокручивается при изменении, для живых показаний.
- [HkShareBar](./share-bar.md) — полоса доли для разбивки «X из Y».
- [HkCopyBadge](./copy-badge.md) — интерактивный тег, когда цифра — идентификатор, который стоит скопировать.
- [Comment](./comment.md) — блок комментария, когда цена часть ветки заметок.
- [HkTag](./tag.md) — статичная пилюля-подпись, когда текст — категория, а не цифра.
