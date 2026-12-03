---
title: Price 价格
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price 价格

`HkPrice` 是金额展示的原子组件：按币种小数位（或显式 `precision`）格式化数字，可带单位后缀（例如 `/1M`），可带参考汇率换算，并使用 `tabular-nums`，让一列数字逐位对齐。它从不猜：未填金额渲染为平静的破折号，无障碍名是「Not set」；参考换算只在汇率是大于零的有限数时才渲染。

- 要在用户注视下滚动变化的值，用 [HkRollingNumber](./rolling-number.md)；价格是静止数字。
- 可编辑金额属于 HkMoneyInput 的职责，不是本组件的：`HkPrice` 没有输入框、没有焦点目标、没有 model。
- 「8,231 / 20,000」这类占比归 [HkShareBar](./share-bar.md)；价格是一个金额，不是比例。

## 导入

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` 是普通对象——`{ code, symbol?, name?, decimals }`——不是币种字符串：默认精度由小数位（`decimals`）决定，所以宿主手里已有的设置行可以原样传入。`normalizeCurrency` 会去空白、统一大写、把 `decimals` 夹到 0..8 并丢弃空的 `symbol`，所以半填的设置行也能渲染而不是抛错。

## 金额与精度

`amount` 以 `currency` 的主单位计，默认按币种小数位格式化，`precision` 可覆盖（夹在 0..8）。分组符在任何语言下都是每三位一个 `,`、小数点是 `.`，所以显示文本能被解析器原样还原，绝不会被读成另一个数。`unit` 是渲染在金额之后的纯后缀。

符号是装饰性的（`aria-hidden`）：播报名是币种代码，因为单独的 `$` 在 USD、CAD、AUD 之间有歧义。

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

## 未填金额

`null`、`undefined` 与非有限数从来就不等于「价格是 0」：它们渲染为破折号，无障碍名为「Not set」，使用低调的墨色。金额 0 是真实金额，渲染为 `0.00`。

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

## 参考换算

`reference` 是 `{ currency, rate, asOf? }`：`rate` 表示一单位主币能换多少参考币，`asOf` 是宿主自行格式化的、不透明的时间戳，组件从不解析它。只有当汇率是大于零的有限数时，换算才作为次级「≈」数字出现；缺失、为零、为负或 `NaN` 的汇率只渲染主金额，因为金额绝不会按猜测的汇率换算。审计行——「Approximate · 1 USD = 0.92 EUR · As of <date>」——同时是 tooltip 和原生 `title`，所以不悬停也能核对。

参考数字可聚焦（`tabindex=0`），因此键盘和指针都能打开 tooltip。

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

## 形态与尺寸

`variant` 选择骨架：`text`（默认）用于正文与详情行，`chip` 用于密集表格里的胶囊；`size` 是 `md`（默认）或 `sm`。两者都保持数字等宽，只有周围字号按档变化。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 无障碍

- 符号是装饰性的（`aria-hidden="true"`）；币种代码以视觉隐藏文本渲染在主金额里，所以播报名是「USD 1,234.50」，而不是有歧义的「$1,234.50」。
- 未填金额由视觉隐藏的 span 播报「Not set」；破折号本身是 `aria-hidden`。
- 参考金额前面有视觉隐藏的「Approximate」，后面跟着参考币种代码；换算依据（汇率与时间戳）既是 `title` 也是 tooltip 文本，悬停、聚焦与复制都能取到。
- 参考数字是 `tabindex="0"` 的一个 Tab 停靠点，带 `focus-visible` 描边；静止金额本身不增加停靠点。
- 数字使用 `tabular-nums`，所以数值变化时整列不会抖动。

## 相关组件

- [HkRollingNumber](./rolling-number.md) —— 变化时会滚动数字的读数，用于实时数据。
- [HkShareBar](./share-bar.md) —— 「X / Y」占比的横向比例条。
- [HkCopyBadge](./copy-badge.md) —— 当数字其实是需要复制的标识符时的可交互标签。
- [Comment](./comment.md) —— 价格出现在串式留言里时的评论块。
- [HkTag](./tag.md) —— 文本是分类而非数字时的静态标签胶囊。
