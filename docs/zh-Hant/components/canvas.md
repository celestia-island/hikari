---
title: 畫布
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas`（Vue）與 `Canvas`（Rust）是跨 crate 邊界的同一個元件：crate 裡最薄的一層表面——一個 canvas 元素，帶 `width` 與 `height` 屬性，以及可選的 class 與 style。它什麼都不畫、不擁有上下文、不跑循環；它是宿主可以在其上呼叫 `getContext("2d")` 的一個盒子。它是一面舊件對齊的鏡子：存在是為了讓 Rust 頁面與 Vue 頁面能畫出同一個空盒子，而不是為了讓新表面選它。

- 新表面若需要在內容之上有一臺相機，應當用 [NodeCanvas](./node-canvas.md)，它的 `canvas.hk-node-canvas-canvas` 層就是同一個想法，只是相機、連線層與浮層都已經接好。
- 文件名承諾的比它交付的多：`basic/canvas.rs` 的標題寫著「Canvas component with requestAnimationFrame integration」，但 prop 與渲染都從不提 `requestAnimationFrame`——兩半都是如此。沒有幀回調、沒有模式開關、沒有 resize 觀察者——只有那個元素。
- Rust 文件*確實*定義、卻從未使用的是 `CanvasMode` 枚舉（`Once` / `Loop`，預設 `Once`）。沒有 prop 攜帶它，也沒有任何程式碼路徑讀它，所以它是一個對渲染樹毫無影響的匯出類型；Vue 半邊根本不帶這個死枚舉。
- 如果目標是渲染器可以測量、宿主可以乾淨釋放的滿幅掛載點，那是 [BlankCanvas](./blank-canvas.md)；如果目標是內容之上的相機，那是 [NodeCanvas](./node-canvas.md)。

## 導入

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

兩半接收同樣四個字段。Rust 形態在 crate 的元件裡頗為特殊：它**內聯**聲明參數，而不是通過屬性結構體，所以沒有 `CanvasProps` 可導入，而是 `#[props(default)]` 標記賦予 `class` 與 `style` 空字符串預設值。Vue 形態把同樣幾個字段拼作 `width`、`height`、`class` 與 `style`，其中 `width` 與 `height` 同樣必填。

## 元素與兩個必填尺寸

`width` 與 `height` 寫成 canvas 的 `width` / `height` **屬性**——設備像素裡的繪圖緩衝區尺寸，不是 CSS 盒子。沒有 CSS 尺寸的 prop，所以在 640px 寬容器裡以 320×180 屬性渲染的 canvas 按屬性尺寸顯示（樣式表只設 `display: block`、一個小圓角和透明背景）。想讓兩個尺寸不一致的宿主把 CSS 尺寸寫進 `style`，把屬性設成它真正要繪製的緩衝區分辨率。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`、`style` 與類合併規則

`class` 不是簡單追加：為空時元素得到字面量 `hk-canvas`，不為空時兩者以空格連接（`hk-canvas host-canvas`）。這對 CSS 次序有影響——你的類永遠排在庫的類**之後**，等特異性下你的規則勝出，不需要任何 `!important`。兩半應用同一條規則（Vue 裡是 `props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"`，Rust 裡是同一個 `format!`）。

`style` 非空時逐字寫到元素上，為空時省略——宿主就是這樣加背景、邊框或顯式 CSS 尺寸的。樣式表自己的規則——兩半都從同一份 vendored `HkCanvas.scss` 鏡像編譯——只貢獻 `display: block`、`border-radius: var(--radius-sm, 4px)` 與 `background-color: transparent`。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## 定尺寸容器裡，以及打印時

元素只從 `style` 拿盒子，所以宿主最常想要的兩件事——填滿卡片的 canvas，和固定繪圖面的 canvas——是兩種不同的樣式。前者設 `width:100%` 加一個 `height`（繪圖緩衝區不跟隨 CSS 盒子，緩衝區保持在屬性尺寸，瀏覽器做縮放）；後者兩者都設，屬性即緩衝區分辨率。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

第一塊 canvas 拉伸到容器寬度而緩衝區保持 320×160，所以按 320×160 繪製的宿主得到的是輕微發虛的放大而不是清晰重繪。第二塊是一個樸素的 64×64 色塊。兩種情況都不會觸發元件內部的任何程式碼——兩半皆然：沒有 resize 監聽者，尺寸變化時的重繪歸宿主管。

## 它為什麼還在這裡，以及該用什麼替代

- **沒有上下文，沒有生命周期。** 兩半都不呼叫 `getContext`、不處理 `devicePixelRatio`、不對 resize 做反應。往裡畫的宿主自己擁有這一切——包括元素 CSS 尺寸變化時清空緩衝區，因為繪圖緩衝區不跟隨 CSS 盒子。
- **沒有無障礙設施。** 裸 canvas 被播報為沒有名字、沒有後備內容的圖片；沒有 `aria-label` prop，也沒有可以放後備文本的 children。
- **`CanvasMode` 是死的。** `Once` / `Loop` 的區分暗示了一個這個元件並不存在的幀循環；不要在它上面構建。

超出「一個空 canvas 元素」的需求，請選 [NodeCanvas](./node-canvas.md)（相機、連線、浮層、小地圖與有據可查的 LOD 模型，canvas 層已就位）或 [BlankCanvas](./blank-canvas.md)（帶就緒閘門的測量式滿幅掛載點，渲染器不會對著 0 × 0 的盒子初始化）。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**屬性** — `Canvas`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 元素是一塊裸 canvas：沒有 role、沒有可訪問名稱、沒有後備內容，螢幕閱讀器用戶只被告知這裡有一個 canvas，別無其他。元件不提供加名字的途徑——宿主必須包一層並在包裝上標註。
- 內部沒有任何可聚焦的東西，也沒有鍵盤路徑，因為根本不存在交互模型。
- 畫進緩衝區的任何信息圖形對輔助技術都不可見：文本替代由宿主負責，放在包裝內部或旁邊。
- 位圖 canvas 依賴分辨率：屬性定義固有尺寸，容器拉伸它會在高 DPI 屏上產生模糊的圖像，除非宿主自己按設備像素尺寸渲染緩衝區。

## 相關元件

- [NodeCanvas](./node-canvas.md) — 內容之上的相機式表面，帶 canvas 層，用於超出空元素的一切。
- [BlankCanvas](./blank-canvas.md) — 帶就緒閘門的測量式滿幅掛載點。
