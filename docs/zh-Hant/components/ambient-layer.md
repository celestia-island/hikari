---
title: AmbientLayer 環境標註層
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer 環境標註層

`HkAmbientLayer` 是永遠可見的**標註**的共用宿主，這些標註必須畫在每個彈出層之上——包含對話框遮罩。它是這個群組裡最小的元件，也是對自己的職責最嚴格的一個：一個跨滿視窗區的包裝、一條固定的文件 z 帶、指標事件預設關閉，而所有看得見的東西都是宿主的插槽。

- 當某樣東西必須在視窗開著時*仍然讀得到*時用它：畫板上方的螢幕識別編號、錄影標記、kiosk 讀數。那是標註，不是互動。
- 不要用它承載預設就能點的東西，也不要承載視窗擁有的東西。必須活過對話框的互動式外觀是 [FloatingLayer](./floating-layer.md)；選單或錨定面板是 [Popover](./popover.md) 或 [SelectPanel](./select-panel.md)。
- 這個元件的存在源自一個具體缺陷（Vue，2026-11-05）：螢幕識別卡片被 teleport 到 `<body>` 並手寫 `z-index: 5000`，於是對話框樹把它埋住，卡片便透過遮幕顯示成變暗的背景。圖層選擇是**函式庫**的決定——一個 HUD 根、一條帶——不是每個消費者的數字。

## 匯入

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

Rust 形態是 `AmbientLayer(AmbientLayerProps { … })`。它的內容是 `children: Element`——預設插槽——而且與這個群組的其他層不同，指標事件是*有型別的*：`pointer_events: AmbientLayerPointerEvents`（`None` / `Auto`），對應樣式表的 `data-pointer-events` token。

## 這條帶，以數字說明

兩個執行環境提供同一條文件 z 帶，Vue 模組還把它記成表格（值來自 `overlay/hudRoot.ts`）：

| z-index | 表面 |
| --- | --- |
| 90000 | `#hk-overlay-root` —— 每個彈出層，含對話框遮罩 |
| 90050 | `#hk-hud-root` —— 環境 HUD（就是這個層） |
| 95000 | 錯誤落地頁 |
| 96000 | 緊急警告接管 |
| 100001 | 外殼的視窗標題列 |
| 100002 | `#hk-top-root` —— 字幕帶附件 |

這條帶是自訂屬性（`--hk-z-hud`，回落 `90050`），所以主題化的尺度樣式表可以在不碰元件程式碼的情況下移動它。`AMBIENT_LAYER_DOCUMENT_Z` 是攜帶同樣回落值的 Rust 常數。

Vue 把這一層 teleport 進 `#hk-hud-root`，只給包裝*區域*順序——`style={{ zIndex: String(props.zIndex) }}`，預設 `1`——因為根已經坐在文件 z 帶上。HUD 根之所以存在也是這個原因：`#hk-overlay-root` 是每個*互動式*浮動層的圍欄住處，而 HUD 本來就不該插手 popup manager 的 z 計算。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

兩張卡片建出同樣兩個元素：`div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]`，標註放在裡面。不同的是*帶從哪裡來*。TSX 卡片寫下單純的局部順序，並依賴 `#hk-hud-root` 提供 90050 的座位。Rust 卡片沒有 HUD 根可以 teleport，所以包裝本身承擔計算：預設座位用 `z-index:calc(var(--hk-z-hud, 90050) + 0)`——也就是 `band + z_index - 1`，所以 `z_index: 1` 是這條帶的地板，數字越大越靠近使用者。

> **Rust 缺口——沒有 HUD 根。** 沒有 `<Teleport>`，也沒有 `#hk-hud-root`：這一層就地渲染，樣式表的 `position: fixed` 加上行內 `z-index` 計算，把它放到與 Vue HUD 根相同的文件 z 帶上。宿主必須讓它遠離帶 transform 或 `contain` 的祖先——這與 [FloatingLayer](./floating-layer.md) 及 `Modal` / `Drawer` 鏡像所記載的是同一個差異。

## 指標事件：選擇啟用只作用在子節點

包裝跨滿整個視窗區。因此它是一個影子：預設 `pointer-events: none`，而 `pointerEvents="auto"` 只在**插槽子節點**上恢復指標事件。在包裝本身重新啟用，會把「互動式」HUD 背後的所有點擊都吞掉——那是 Vue 函式庫裡的 R2 S2 修正。請讓互動式 HUD 的佔位保持很小，好讓它永遠不蓋住它所標註的東西。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

TSX 卡片是帶真實動詞的標註晶片——正是選擇啟用所為的那一種情形。Rust 卡片用有型別的列舉說同一件事：包裝上是 `data-pointer-events="auto"`，它自己的命中區仍保持透明，按壓由裡面的按鈕接住。`z_index: 2` 讓它比第一個範例的座位高一階，而這是這個元件唯一懂的排序——它從不與視窗比大小。

`[D]` **空標籤與其他層的 `aria_label` 並不對稱。** Vue 無條件綁定 `aria-label={props.label}`，只在標籤非空時加上 `role="region"`，所以 `label: ""` 與「沒有標籤」並不相同：空字串仍會發出 `aria-label=""`。Rust 鏡像完全重現這一點——`Option<String>` 的 `None` 兩個屬性都丟掉，`Some("")` 則發出 `aria-label=""` 且不帶角色——而 `ambient_layer_landmark(label)` 是決定該角色的匯出判斷函式。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**屬性** — `AmbientLayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- `label` 是這一層的地標名稱：非空值同時給出 `role="region"` **與** `aria-label`。請為帶資訊的標註命名（「Screen 12」、「Recording」）；純裝飾的宿主完全不該帶標籤。
- **不要**重複播報。裡面的卡片通常自帶狀態角色（螢幕識別卡片在兩側都是 `role="status"`），而這個包裝只在它周圍加一個地標；在這裡再加第二個即時區域會造成雙重播報。
- 使用 `pointerEvents="auto"` 時，互動內容可聚焦，但它所在的包裝仍是一個視窗大小的影子：HUD 內的 Tab 停靠點請維持在一到兩個，也永遠不要巢狀一個自認擁有鍵盤的容器。
- 永遠可見的標註也永遠在無障礙樹裡。任何長到需要按需閱讀的東西，屬於彈出層，不屬於這裡。
- `[D]` Vue 的根是 `#hk-hud-root`（`pointer-events: none`、`isolation: isolate`）；Rust 鏡像沒有根，把 z 帶放在包裝上。兩個根都刻意不是 `aria-hidden`：2026-11-10 的 Vue 審查（#1206）移除了一個整批隱藏的覆蓋根，因為它把每個彈出層都從輔助技術中埋掉。取代它的規則在兩側都成立——裝飾性的*層*自己標記 `aria-hidden`，共用的*根*永遠不標。

## 相關元件

- [FloatingLayer](./floating-layer.md) —— 另一條常駐 z 帶：外觀、依構造對指標透明，給頁面工具而不是標註。
- [Modal](./modal.md) —— 這一層必須畫在其遮罩之上的視窗。
- `HkScreenIdentifyCard` / `ScreenIdentify` —— 2026-11-05 缺陷正是這個層要用來防止的那張狀態卡；它帶的 `role="status"` 播報，這個包裝刻意不再加。
- [Popover](./popover.md) —— 屬於觸發器、且可被關閉的內容。
