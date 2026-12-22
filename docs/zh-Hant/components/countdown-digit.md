---
title: 倒數位
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit 倒數位

`HkCountdownDigit` 是單一滾動的倒數格——`5s`、`4s`、`3s`——把要離開的數字向上翻走，同時進來的數字從下方滑入。每次變更都重建翻轉配對，讓兩個 keyframe 都從零重啟，所以滾動讀起來是一下滴答，而不是一次重新渲染。它是自足的：兩個 keyframe 搭在元件自己的行內 `<style>` 元素上，所以數字在任何地方都能運作，不必匯入樣式表。

- 它是一個*格子*，不是時鐘：完整的 `HH:MM:SS` 倒數是這些格子排成一列，每個數字一格，各由自己的值驅動。除最後一格外都傳入 `unit={null}`，整列就會讀作一個時長，而不是重複單位。
- 尾端的 `s` 單位以 0.75em、60% 不透明度繪出，所以格子讀起來像一段時長，而不會與數字搶戲。
- 當剩餘時間必須被精確讀出而不是感覺出來時，請在旁邊放一個純文字讀數——滾動是疊在宿主已知數字上的裝飾。

## 匯入

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## 靜態級距

這個格子渲染 `String(value)`——一個整數、一個普通小數、`0`。下面的 Vue 範例是活的：它每秒從 5 倒數，並在每次變更時滾動。Rust 圍欄把同樣的值渲染成靜止的列，因為快照只擷取一幀，帶不了 0.3 秒的翻轉；裡面每個格子顯示它靜止時的數字。

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## 一次滾動的一幀

一幀是一對：離開的那一片（`hk-flip-out`，向上並向外動畫）與進來的那一片（`hk-flip-in`，絕對定位在 `1ch` 視窗內，從下方動畫）。第一次渲染把值與自己配對，所以什麼都不動；一次變更把前一個標籤帶出去並把插槽世代加一；重複的值是空操作。Rust 鏡像以那個世代作為插槽的 key，那是 Vue 的 `:key` 加一，以帶 key 的子節點 diff 表達。

在 Rust 裡翻轉記憶住在以 `instance_key` 為 key 的逐執行緒註冊表，因為鏡像沒有逐實例的元件狀態——同一畫面上的兩個數字需要兩個不同的 key。下面的 Vue 範例是活的（按壓會改變值來重啟滾動）；Rust 圍欄以不同的 key 渲染該值，而由於閘門只渲染它一次，顯示的是靜止幀。

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**屬性** — `CountdownDigit`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## 無障礙

- 這個格子是文字的 `span`：數字與 `s` 單位都會被讀到，順序如此。沒有任何東西從輔助技術中被隱藏，也沒有任何東西被禮貌地播報——這個格子不宣告即時區域。
- 每秒滴答的倒數，若你把它包進即時區域，會淹沒螢幕閱讀器。請改為播報*截止時刻*（格子外面的一句話）或一個粗略的里程碑，並讓滾動格子維持為無聲的視覺回饋。
- 翻轉只是動畫；停止動畫的讀者（`prefers-reduced-motion`）仍看得到靜止的數字，那與動畫結束時的值相同。
- 鏡像把它的翻轉記憶保留到執行緒結束，沒有卸載鉤子，所以重新掛載的實例會重用它的插槽，而不是從新的開始。那對讀者不可見，但這正是同一畫面上的兩個格子不能共用 `instance_key` 的原因。

## 相關元件

- [HkDateTag](./date-tag.md) —— 固定時刻，依當前語言格式化，而不是會移動的時長。
- [HkStatusPill](./status-pill.md) —— 倒數旁的緊湊讀數，當服務狀態比秒數更要緊時。
- [HkSpinner](./spinner.md) —— 不定長等待指示，用於沒有數字可倒數時。
