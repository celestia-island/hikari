---
title: FloatingLayer 浮動層
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer 浮動層

`HkFloatingLayer` 是活得比視窗堆疊久的視窗區固定外觀：螢幕的一個角落（快捷動作盤、分離的日期錶盤），在對話框或抽屜開在頁面上時仍可到達。它不擁有自己的互動——它是已定位、對指標透明的帶——而它裡面的一切都是宿主的插槽。

- 用它放**屬於頁面而不是屬於視窗的外觀**：外殼的快捷動作盤、對話框分離的錶盤、任何必須活過「有人開了對話框」的東西。對話框自己的頁腳動作屬於對話框；工具列裡的圖示按鈕是 [IconButton](./icon-button.md)。
- 它是這個波次堆疊的底層：[Popover](./popover.md) 與 [Tooltip](./tooltip.md) 是需要觸發器的錨定表面，而這一層除了角落什麼都不需要。兩者都沒有建在它之上——共用的詞彙是*帶*的想法（見下一節），不是繼承。
- 在 Vue 一側 [Fab](./fab.md) 直接消費它：`layer="top"` 把按鈕包進 `HkFloatingLayer` 並把角落／偏移 props 交過去。Rust 的 `Fab` 還沒有這種變體。

## 匯入

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

Rust 形態是 `FloatingLayer(FloatingLayerProps { … })`。它的內容是 `children: Element` 欄位——預設插槽的鏡像。在 `rsx!` 裡每個 prop 都可以省略：`open` 預設 **`true`**（這個表面是外觀，除非宿主藏起來否則顯示）、`corner` 預設右下、兩個偏移與 `z_index` 預設「不寫」、`aria_label` 預設 `""`。

## 幾何：樣式表擁有角落數學

角落是 `div.hk-floating-layer` 上的一個 `data-corner` 屬性，加上選填的 `--hk-float-offset-x` / `--hk-float-offset-y` 自訂屬性。內縮本身（`max(var(--space-14), env(safe-area-inset-*))` 加上宿主偏移）住在樣式表裡——兩個執行環境編譯**同一份** vendored `HkFloatingLayer.scss`，所以角落解析得完全一致。Rust 輔助項 `floating_layer_geometry(corner)` 陳述那份契約而不重新推導它：每個軸釘在視窗區的哪條邊，以及它的內縮對哪個安全區變數取最大值。

這一層本身對手勢透明（樣式表上的 `pointer-events: none`）；裡面的小工具各自接住自己的指標。樣式表的 `> .hk-fab { position: static }` 規則意味著浮動的 fab 把它的視窗區錨定交給這一層，那正是 `HkFab layer="top"` 所依賴的。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

兩張卡片宣告同一層；它*落在哪裡*依構造而不同。TSX 卡片把它 teleport 到 `<body>` 並釘在即時視窗區，所以它整個逃出虛線舞台。Rust 卡片保留確切的 DOM 契約——`div.hk-floating-layer[data-corner="bottom-right"]` 帶 `role="group"` 與 `aria-label="Page tools"`，行內 `--hk-float-offset-x:12px;--hk-float-offset-y:12px`——但**就地**渲染，所以在快照裡是虛線舞台自己的盒子裁掉它。

> **Rust 缺口——沒有 Teleport。** Vue teleport 到 `document.body`，所以沒有任何帶 transform 或 `contain` 的祖先能重新錨定或裁切這個固定層。Rust 形態沒有 Teleport 接縫：它渲染在它被寫的地方，讓樣式表的 `position: fixed` 做抬起。請讓它遠離帶 transform 的祖先（與 `Modal` 及 `Drawer` 鏡像所記載的是同一個差異）。

## 帶：z、讓位與四個角落

在 Vue 裡該層的 `z-index` 來自即時 popup manager：它註冊為 kind `"tooltip"`——非阻擋、無標題、無滾動鎖、無外部關閉通道——所以帶是從註冊表推導的，而不是魔法常數，而同一個角落的兩層依開啟順序堆疊。在那條帶內，之後註冊的提示畫在這層外觀之上；函式庫不會用魔法 z「修正」它，而程式碼也這麼說。

Rust 形態沒有管理器。三個後果，各是刻意的差異：

- `z_index` 是帶覆寫。未設定就保留樣式表回落 `var(--hk-overlay-z-popup, 200)`；設了就寫成 `--hk-float-z`。
- `yield_to_windows` 讀一個**宿主擁有**的旗標：Vue 問管理器 `hasLiveWindow`，鏡像從宿主取 `windows_open` 並經由純函式 `floating_layer_visible(open, yield_to_windows, windows_open)` 閘控——`open && !(yield && windows_open)`。
- 隱藏或讓位的層**完全不渲染任何東西**（`empty_vnode()`），與 Vue 的 `return null` 完全相同。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

兩張卡片是同樣兩個角落。Rust 卡片傳 `z_index: Some(1200)`，因為沒有 popup manager 的宿主才是決定帶的那個；TSX 卡片留給註冊表。只有 Vue 執行環境知道有沒有視窗開著，所以 `yieldToWindows` 在兩張靜態卡片裡都展示不出來：TSX 卡片起始可見，並在對話框開啟的那一刻讓位；Rust 卡片若要畫出*什麼都沒有*，會傳 `yield_to_windows: true, windows_open: true`——一個快照無法使之有意義的狀態，那就是它沒有成為範例之一的原因。

`[D]` Vue 把該層以 **kind `"tooltip"`** 註冊給 popup manager，也就是與懸停氣泡相同的帶。它還把該層放進 `readHkRuntime("popupManager")`。Rust 鏡像哪裡都不註冊——帶（`z_index`）歸宿主，任何除錯清單都必須自己列舉該層。

> **原始碼備註（Rust）。** `FloatingLayerProps::children` 是沒有預設值的必填欄位，所以每個 Rust 呼叫點都必須寫出 `children:`（上面兩個範例都這麼做）。那沒有藏住任何東西——`Popover` 與 `Tooltip` 也以同樣方式宣告它們的。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**屬性** — `FloatingLayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- `ariaLabel` 是這一層全部的無障礙身分：非空值在包裝 div 上發出 `role="group"`**與** `aria-label`；空值（預設）兩者都不發。持有超過一個控制項的層務必命名；純裝飾的層則應維持無名。
- 包裝是 `pointer-events: none`，所以它永遠不攔截瞄準它背後頁面的點擊。那也意味著裡面的小工具只能經由它自己的命中區到達——不要依賴它周圍的通道。
- **對話框開著時，這層外觀保持指標可達，但不可鍵盤可達**（Vue）：對話框的焦點陷阱擁有 Tab。那是浮動外觀的既定取捨，而焦點接力在 Vue 原始碼裡明確不在範圍內。若頁面需要錶盤在對話框底下可操作，是對話框——不是這一層——必須把它露出。Rust 層完全沒有焦點管理，所以它的宿主無論如何都擁有 Tab 順序。
- `yieldToWindows` 開著時，在視窗開啟期間消失的層會連同它的控制項一起離開 Tab 順序。任何因此變得達不到的操作，也必須能從視窗內到達——請在視窗自己的介面裡說，不要在這一層。
- `[D]` Vue 把該層以*提示帶*條目註冊給 popup manager，那也把它放進 `readHkRuntime("popupManager")`。Rust 鏡像哪裡都不註冊；為除錯列出開啟表面的宿主，必須自己列出這一個。
- `[D]` Vue 層在讓位期間**保留**它的帶槽，只在 `open: false` 時釋放；`hasLiveWindow` 在渲染時被查詢。Rust 鏡像沒有槽可保留——`floating_layer_visible(open, yield_to_windows, windows_open)` 是宿主可以在任何地方呼叫的純述詞，包括元件之外，來問同一個問題。

## 相關元件

- [Fab](./fab.md) —— 在 Vue 一側經由 `layer="top"` 消費這一層的按鈕。
- [Modal](./modal.md) —— 這一層被設計成活過它的視窗。
- [Drawer](./drawer.md) —— 邊緣上的同樣問題；它不浮在堆疊之上。
- [Popover](./popover.md) —— 錨定表面，用於屬於觸發器而不是屬於頁面的內容。
