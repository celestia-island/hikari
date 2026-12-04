---
title: Price 價格
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price 價格

`HkPrice` 是金額顯示原子：貨幣代碼的次要單位位數（或明確的 `precision`）、選填的單位後綴如 `/1M`、選填的參考換算，以及 `tabular-nums`，好讓一欄數字逐位對齊。它從不猜：未填的金額是平静的長破折號配「Not set」無障礙名稱，而參考換算只在它的匯率是大於零的有限數時才渲染。

- 使用者看著它變動的值，請用 [HkRollingNumber](./rolling-number.md)；價格是靜止的數字。
- 可編輯的金額是 HkMoneyInput 的工作，不是這個元件的：`HkPrice` 沒有輸入、沒有焦點目標，也沒有模型。
- 總量的佔比（「8,231 of 20,000」）是 [HkShareBar](./share-bar.md) 的工作；價格是一個金額，不是比例。

## 匯入

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` 是普通物件——`{ code, symbol?, name?, decimals }`——不是代碼字串：次要單位位數才是決定預設精度的東西，所以已經持有設定列的宿主可以原樣傳它。`normalizeCurrency` 修剪並轉大寫代碼、把 `decimals` 強制進 0..8、丟掉空的 `symbol`，所以半填的列會渲染而不是拋出。

## 金額與精度

`amount` 以 `currency` 的主要單位計，並以貨幣的次要單位位數格式化，除非 `precision` 覆寫（夾限 0..8）。分組是每三個整數位一個 `,`，而小數分隔符在每個語言都是 `.`，所以顯示的文字經解析器往返後永不會被讀成不同的數字。`unit` 是渲染在金額之後的純後綴。

符號是裝飾（`aria-hidden`）：唸出的名稱是貨幣代碼，因為裸 `$` 在 USD、CAD 與 AUD 之間含糊。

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

## 未設定金額

`null`、`undefined` 與非有限金額從不是零的價格：它們以低調墨色渲染帶無障礙名稱「Not set」的長破折號。零金額是真的金額，渲染 `0.00`。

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

## 參考換算

`reference` 是 `{ currency, rate, asOf? }`，`rate` 是一個主要單位能買多少參考單位，而 `asOf` 是元件永不解析的不透明宿主格式化時間戳。只有當匯率是大於零的有限數時，換算才渲染為次要的「≈」數字；缺少、零、負或 `NaN` 匯率只渲染主要金額，因為金額永不靠猜測的匯率換算。稽核行——「Approximate · 1 USD = 0.92 EUR · As of <date>」——既是提示也是原生 `title`，所以數字不必懸停就可稽核。

參考 span 可聚焦（`tabindex=0`），所以提示從鍵盤與指標都能開啟。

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

## 形狀與尺寸

`variant` 選骨架：散文與詳情列用 `text`（預設），密集表格裡的藥丸用 `chip`；`size` 是 `md`（預設）或 `sm`。兩者都讓數字保持等寬表格化，而只有周圍的字級縮放。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 無障礙

- 符號是裝飾（`aria-hidden="true"`）；貨幣代碼以視覺隱藏文字渲染在主要 span 裡，所以唸出的讀法是「USD 1,234.50」而不是含糊的「$1,234.50」。
- 未設定金額從視覺隱藏的 span 播報「Not set」；長破折號本身是 `aria-hidden`。
- 參考數字前面是視覺隱藏的「Approximate」，後面是參考代碼；換算的證據（匯率與 as-of 戳記）是 `title` 與提示文字，所以它可由懸停、由聚焦、由複製到達。
- 參考 span 是 `tabindex="0"` 的停靠點，帶 `focus-visible` 外框；靜態金額不加自己的停靠點。
- 數字是 `tabular-nums`，所以數值變更時那一欄不會位移。

## 相關元件

- [HkRollingNumber](./rolling-number.md) —— 變更時滾動的數字，用於即時讀數。
- [HkShareBar](./share-bar.md) —— 「X of Y」拆解所用的佔比條。
- [HkCopyBadge](./copy-badge.md) —— 互動標籤，當數字是應該被複製的識別碼時。
- [Comment](./comment.md) —— 評論區塊，當價格是討論串註記的一部分時。
- [HkTag](./tag.md) —— 靜態標籤藥丸，當文字是類別而不是數字時。
