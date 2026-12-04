---
title: MoneyInput 金額輸入框
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput 金額輸入框

`HkMoneyInput` 是感知貨幣的金額欄位，其模型是規範的十進位文字——`""`、`"12"`、`"1.5"`、`"-0.25"`：ASCII 數字、至多一個點、沒有分組、沒有符號。宿主擁有那個字串；元件只在它與盒中的人類文字之間轉換。分組與固定精度在失焦時出現，規範文字在聚焦時回來，而元素永不在打字中途於插入點底下被改寫。

這個元件沒有 Rust 鏡像；它僅限 Vue。

- 單純、非金錢的值是 `HkInput`——它沒有精度預算、沒有符號，也沒有範圍訊息。
- 帶單位選擇器的 token 預算（「128K」、「1.5M」）是 [HkTokenInput](./token-input.md)；它作用在絕對數字上，不是十進位文字。
- 混合字面文字與 `{{ token }}` 佔位的欄位是 [HkTemplateField](./template-field.md)。

## 匯入

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

整合點是 `modelValue` + `@update:modelValue`：宿主儲存規範字串並寫回。`min` / `max` 是建議性的——超出範圍的金額經由本地化範圍訊息回報，永不背著使用者被夾限。

## 貨幣與精度

`currency` 提供欄位的符號（貨幣沒有符號時用代碼）、預設精度（`currency.decimals`）與範圍訊息的格式；省略它，欄位就是單純的兩位小數。`maxDecimals` 把分數預算提高到貨幣自身之上——每百萬費率的情形——而它既是失焦精度也是捨入預算。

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

打 `1234.5` 並離開欄位：它變成 `$1,234.50`，而模型仍是 `"1234.5"`。再聚焦它，盒子顯示可編輯的規範文字。

## 範圍與錯誤

有 `min` / `max` 時，超出範圍的金額在欄位下方得到本地化範圍訊息，而 `required` 標記說明。`error` 以宿主自己的訊息取代任何內部訊息——盒子取錯誤面容，input 發布 `aria-invalid="true"`，而說明列經由 `aria-describedby` 連結。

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

## 尺寸與停用

三個高度——`sm`、`md`（預設）、`lg`——經由 `size` prop；`disabled` 把盒子變灰並把 input 移出 Tab 順序。空字串是一等值（「未設定」）：它永不被強轉成 `0`。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 無障礙

- 可見的 `label` 以 `for` / `id` 接好（宿主沒傳時生成 id），所以點說明會聚焦欄位，而螢幕閱讀器以名稱播報它。
- `aria-invalid="true"` 跟隨錯誤狀態，而渲染出的錯誤行經由 `aria-describedby` 連結；那一行也帶 `role="alert"`，所以失焦之後出現的訊息會被播報。
- 元素是帶 `inputmode="decimal"` 的純文字欄位——觸控上是十進位鍵盤——而 `required` 與 `disabled` 維持原生屬性。
- 前綴符號是 `aria-hidden`，所以無障礙值是數字，不是貨幣字形。

## 相關元件

- [HkTokenInput](./token-input.md) —— 帶單位選擇器的 token 預算，作用在絕對數字上。
- [HkTagInput](./tag-input.md) —— 值是排序 key 陣列的標籤欄位。
- [HkTemplateField](./template-field.md) —— `{{ token }}` 填充模板的編輯器。
- [HkTemplateText](./template-text.md) —— 填充模板的唯讀渲染。
