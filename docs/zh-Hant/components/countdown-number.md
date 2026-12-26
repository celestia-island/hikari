---
title: 倒數數字
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber 倒數數字

`HkCountdownNumber` 把任意「已格式化的數字字串」——`147`、`1.2k`、`9.8s`、`15`、`12,345`——渲染成一排翻牌格：每個數字一個 `1ch` 的里程表格，其餘字元（`k`、`.`、`s`、`,`、`:`、`%`、空白）保持為靜態文字。數值屬性按原樣轉成字串；元件本身不做事先格式化。

- 值變化時只有字元發生變化的數字格翻牌，沿用 [HkCountdownDigit](./countdown-digit.md) 的 `hk-flip-out` / `hk-flip-in` 關鍵影格（舊位向上翻出、新位從下方翻入，300 ms）。同一格再次翻牌時會重新產生 key，讓關鍵影格從 0% 重新開始。
- 字串長度變化時整體重建整排——數字不按位置強行對位，所以 `99` 到 `100` 是一排全新的格，而不是舊數字錯位拼接。
- 字重與字級繼承上下文：元件不帶加粗覆寫，也沒有固定 em 字級。數字格使用等寬數字、`1ch` 格寬、`1em` 行高與裁剪溢出。
- `[D]` 僅 Vue：此元件沒有 Rust 鏡像。

## 匯入

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## 靜態級距

首次渲染就是每個數字一格、每個分隔符一個靜態 span，沒有任何翻牌。下面的範例每 800 ms 跳動一次——一個已格式化的十進位值——只有發生變化的數字會滾動。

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

## 一次滾動的一幀

一次翻牌由變化數字格內的一對數字組成：翻出的舊數字（`hk-flip-out`，向上翻出）與翻入的新數字（`hk-flip-in`，絕對定位在 `1ch` 視窗裡、從下方翻入）。未變化的數字格保留自己的 DOM 節點、不播放動畫；值不變是空操作。字串長度變化時，所有格都在靜止狀態重建。

下面的範例依次走過任務日誌統計列攜帶的幾種格式形態。按下 `Next` 會替換整個字串，因此變化的數字翻牌，而分隔符與單位字母保持不動。

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["147", "1.2k", "9.8s", "12,345"];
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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## 無障礙

- 根元素是帶 `role="img"` 的 `span`，並帶有無障礙名稱：傳入 `label` 時使用它，否則取目前值自身的原文（`12,345`）。
- 每個數字格都是 `aria-hidden="true"`：翻牌過程中同一格同時包含舊數字與新數字，輔助技術應只讀根元素上的一個名稱，而不是兩個數字。
- 當原始格式化字串需要語境時請傳入 `label`——例如用 `147 rows processed` 代替 `147`——因為螢幕閱讀器只播報這個標籤。
- 每 200 ms 到 1 s 變化一次的讀數不應包進即時區域。請播報里程碑或旁邊那句話，讓滾動數字保持為靜默的視覺回饋。
- 翻牌只是動畫。動畫被暫停時（`prefers-reduced-motion` 或 `html[data-css-animations="0"]`），逐格的 cronBus 備援會在值變化 350 ms 後把翻牌落定到新數字上，舊數字無法滯留。

## 相關元件

- [HkCountdownDigit](./countdown-digit.md) —— 帶尾隨單位的單一滾動倒數格。
- [HkRollingNumber](./rolling-number.md) —— 逐字元讀數，帶 100 ms 的滑動滾動。
- [HkStatusPill](./status-pill.md) —— 服務狀態比數字更重要時，放在數字旁的緊湊讀數。
