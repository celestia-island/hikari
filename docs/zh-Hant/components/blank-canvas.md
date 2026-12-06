---
title: 空白畫布
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas 空白畫布

`HkBlankCanvas` 是滿版掛載的基礎視圖：一個 100% × 100% 的宿主盒、一道尺寸就緒閘門、resize 與拆卸訊號，以及畫在掛載之上的覆蓋層。元件自己**什麼都不畫**——沒有背景、沒有格線、沒有空狀態、沒有行動呼籲——這正是它成為畫布基礎而不是面板的原因。

- 當一個視圖*就是*一片畫布、別無其他時用它：3D 對偶把整個表面交給 three.js 渲染器，嵌入式編輯器把它交給宿主所嵌入的東西。那些視圖的形狀不是這個函式庫該建模的版面。
- 尺寸閘門是為一個具體缺陷而存在的：對著 0 × 0 的元素初始化 WebGL context（或編輯器），正是「第一幀不對、然後才安定」那種閃爍的成因。等一幀版面比重建表面便宜。
- 節點內容上的攝影機是 [NodeCanvas](./node-canvas.md)；連線的方塊圖是 [Board](./board.md)。兩者都是豐富的表面——這一個是它們底下那個空盒子。

## 匯入

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` 是以整數 CSS 像素計的 `{ width, height }`，兩側都有匯出。在 Rust 裡鏡像是普通函式 `BlankCanvas(BlankCanvasProps { … })`。

## 三個層

渲染正好是三個元素：

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

掛載區是 `position: relative` 根裡的 `position: absolute; inset: 0`，所以宿主的渲染器可以從元素的盒子定自己的尺寸，而元件不貢獻任何版面。覆蓋層是 `inset: 0`，層上 `pointer-events: none`，並在每個直接子節點上重新啟用 `pointer-events: auto`——裝置卡、引線與 HUD 面板坐在畫布之上，而畫布在它們之間仍收得到手勢。

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

`children` 的形狀是這個元件的 rsx 插槽規則：`BlankCanvasProps::children` 是唯一沒有預設值的欄位，所以在介面上是 `Option<Element>`，並取裸的 `rsx!` 區塊。`overlay` 取 `Some(…)`，因為它宣告為 `Option<Element>`。兩張卡片**不是**同一張圖：Vue 的顯示掛載區裡由插槽渲染的佔位，以及一個覆蓋層徽標；而 Rust 鏡像要到下一節才再出現，因為那裡的插槽內容是宿主標記而不是元件特性。

## 就緒閘門與尺寸簿記

Vue 保持一個 `ready` ref，並在第一次量到非零值時翻轉它。它的 `publish()` 判斷表很短，而鏡像把它匯出成純函式，好讓執行自己觀察器的宿主得到位元完全相同的判斷：

| 情況 | 發生什麼 |
| --- | --- |
| 未就緒，任一軸量到 0 | 什麼都不做；下次讀數再試 |
| 未就緒，量到非零 | 設 `ready`，呼叫 `onMount(el, size)` **一次** |
| 就緒，尺寸未變 | 什麼都不做 |
| 就緒，尺寸改變 | 存下它，呼叫 `onResize(size)` |

`blank_canvas_measure(width, height)` 以 `Math.round` 語意取整（一半進到 +∞），所以 10.5px 的盒子兩側都讀作 11，而不是 Rust 預設的「一半遠離零」得到 10。`blank_canvas_publish(ready, previous, next)` 是上表去掉副作用，`blank_canvas_size_after` 是「只存改變過的盒子」那一半，而 `blank_canvas_has_size` 是非零測試。

閘門以 `data-ready` 發布：Vue 在就緒後寫 `data-ready=""`，之前則省略該屬性，鏡像經由 `blank_canvas_data_ready` 做同樣的事。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

兩個盒子除了 `data-ready` 之外完全相同，而那正是宿主 CSS 用來在表面有真實尺寸之前隱藏它的依據。Vue 從不讓你設定 `ready`——它是推導的；鏡像把它暴露成 prop，正是因為它自己沒有觀察器。

## 哪些被鏡像，哪些是宿主的

Vue 元件擁有生命週期：`onMounted` 排一個 `requestAnimationFrame` 與一個 `ResizeObserver`，`publish()` 觸發 `onMount` / `onResize` 回呼，而 `onBeforeUnmount` 斷開觀察器並**只在**閘門曾開啟時觸發 `onUnmount`（一個從未初始化的表面沒有東西可丟棄）。

鏡像無法持有那個狀態，也搆不到觀察器，所以分割是：

- **沒有 `onMount` / `onResize` / `onUnmount` props。** 觀察器歸宿主，也只會由它觸發；一個永遠發不動的 prop 是死通道。鏡像*確實*提供的是上面那張判斷表，好讓宿主的觀察器與 Vue 的一致。
- **`expose({ size, ready, measure })` 沒有 Rust 的等價物。** 在 Vue 裡你經由 template ref 讀盒子；在 Rust 裡你持有自己量出來的那個 `BlankCanvasSize`，並從它把 `ready` 傳下去。
- **props 是 `aria_label` / `children` / `overlay` / `ready`** —— 對應 Vue 的 `ariaLabel`、預設插槽、`overlay` 插槽與內部的 `ready` ref。

Vue 的 `BlankCanvasSize` 值在到達回呼之前就已取整，所以儲存原始 `getBoundingClientRect()` 寬度的宿主，一側拿到小數、另一側拿到整數。請先取整；`blank_canvas_measure` 就是做這件事的函式。

兩個宿主經由匯出的表得到同樣的判斷：在尚未就緒的表面上量 640×360 的盒子，得到 `blank_canvas_publish(false, size(0,0), size(640,360))` → 掛載事件，之後量到 640×361 則得到 resize 事件；任一軸為 0 則什麼都沒有。執行自己觀察器的宿主因此重現 Vue 的行為，而不必複製它的閉包。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**屬性** — `BlankCanvas`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## 無障礙

- 根是普通 div。`ariaLabel` 會變成它的 `aria-label`，但沒有角色的 div **不是**具名區域——輔助技術大多會忽略那個標籤。若表面必須是地標，請把它包進 `<main>` / `<section>` 地標，或給包裝一個角色；光有標籤做不到。
- 元件不貢獻任何可聚焦元素，也沒有 Tab 停靠點。任何鍵盤可及性都是宿主的。
- 覆蓋層是 `pointer-events: none` 搭配逐子節點重新啟用，那是命中測試規則而不是無障礙規則：覆蓋層的子節點仍留在 Tab 順序裡，所以在這裡建的 HUD 必須自己管理焦點，也絕不能吞掉畫布的鍵盤手勢。
- 掛載區沒有 `role="application"`，所以螢幕閱讀器在它上面仍處於瀏覽模式。實作自己鍵盤模型的渲染器，應該由宿主宣告為那種角色，而不是由這個盒子。
- 沒有任何東西宣告就緒的轉換。以 `onMount` 反應並開始載入的宿主，應該自己宣告結果；`data-ready` 是樣式鉤子，不是即時區域。

## 相關元件

- [NodeCanvas](./node-canvas.md) —— 內容之上帶攝影機的表面；從空掛載往上走的下一步。
