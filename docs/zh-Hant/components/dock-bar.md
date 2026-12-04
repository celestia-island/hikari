---
title: DockBar 停靠欄
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar 停靠欄

`HkDockBar` 是唯一的停靠容器：每個貼著頁面邊或角的浮動表面——底部置中的巡航停靠、角落的步驟翻頁器、浮動聊天條、名牌藥丸——都把內容掛在這容器裡，而頁面只提供插槽。一套外觀（表面、模糊、框線、圓角）意味著沒有停靠需要重新宣告自己的背景、陰影或邊緣間距。

- 住在捲動區**裡面**的停靠屬於捲動容器的停靠插槽——[HkScrollContainer](./scroll-container.md) 的 `dockTop` / `dockBottom`——不屬於這個元件；這一個承載浮在頁面或畫布之上的停靠。
- 邊緣間距是一個 CSS 自訂屬性家族，所以想要更大間距的宿主傳 `gap`（Vue），或在祖先上設 `--hk-dock-gap` / `--hk-dock-gap-<edge>`（兩種形態都行）；JS 從不讀取任何 CSS 長度。
- 停靠裡的內容是普通標記——一排 [HkButton](./button.md)、一簇 [HkIconButton](./icon-button.md)，或動作該浮著而不是停靠時的 [HkFab](./fab.md)。

## 匯入

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `DockBar(DockBarProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；省略的 `anchor` 是 `Page`，省略的 `surface` 是 `Glass`，與 Vue 預設完全相同。Rust 鏡像有一處已記載的差異：它不接受 `gap` prop，所以需要非預設間距的宿主改在祖先包裝上設定自訂屬性（見下）。

## 錨點

`anchor` 選承載停靠的平面。兩側的指南針相同：`page`（預設，南邊）與 `bottom` 幾何相同，`top` 是北邊，`left` / `right` 是垂直邊的中點，四個角附在兩個邊上，而 `plane` 是唯一的例外——它是**在流裡的**，給已經自己擁有定位（一條固定頁腳帶）、只要表面置中並被底部間距抬起的宿主。

錨定形態是相對最近定位祖先的 `position: absolute`，而錨定盒本身對指標事件透明（`pointer-events: none`），好讓底下的畫布保住自己的手勢；內層 `.hk-dock-bar-surface` 才接住它們。請給舞台一個有定位、有尺寸的盒子——否則絕對定位的停靠會逃到頁面上，落在視窗區邊緣。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## 表面

`surface` 是面板的飾面：`glass`（預設）是帶背景模糊的半透明表面，`solid` 是不透明、無模糊，它是為會動的畫布而存在的——停靠底下的 WebGL 場景否則每一幀都會重新取樣背景。token 以 `data-surface` 落在根上，而樣式表是兩種飾面的唯一真相來源。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## 尺寸與邊緣間距

`width`、`maxWidth`、`maxHeight` 與 `padding` 是寫到表面上的 CSS 值字串，作為 `--dock-width`、`--dock-max-width`、`--dock-max-height` 與 `--dock-padding` 自訂屬性；一個都沒設時，表面會收縮包住內容。`gap` 是停靠所貼那條邊的靜止內縮，行內寫成 `--hk-dock-gap`；它逐邊解析為 `--hk-dock-gap-<edge>` → `--hk-dock-inset` → 16px 的基礎預設，所以不設定就只是繼承宿主的節奏。

`plane` 錨點是看尺寸屬性最自然的地方，因為表面是容器唯一定位的東西。Rust 鏡像帶同樣四個尺寸 props 而沒有 `gap`，所以下面的樣本把間距交給包裝元素。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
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
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**屬性** — `DockBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 停靠在兩側都是裸 `<section>`：它沒有自己的地標角色、沒有 `role`、沒有 `aria-*`。`<section>` 只有在宿主為它命名時才成為 `region` 地標，所以若它應該能從地標清單到達，請給停靠一個 `aria-label`（Vue：直接在元件根上放屬性；Rust：在宿主圍繞它的元素上放 `aria-label`）——發明一個標題會把一個另一種形態沒有的名稱放進樹裡。
- 可互動的部分是內容，不是停靠：插槽裡的按鈕保留自己的名稱與焦點順序，而只放一行狀態的停靠不增加焦點停靠點。
- 錨定盒是 `pointer-events: none`，而表面是 auto，所以指標使用者無法「點穿」停靠；鍵盤使用者依文件順序直接到達內容。
- 兩種形態都把安全區內縮加到靜止距離上，所以帶凹口的裝置上的停靠會保住間距，而不是滑到系統列底下。

## 相關元件

- [HkScrollContainer](./scroll-container.md) —— 經由它的 `dockTop` / `dockBottom` 插槽，擁有住在捲動區內的停靠。
- [Fab](./fab.md) —— 單一錨定動作，當表面是按下按鈕而不是一條欄時。
- [Button](./button.md) —— 停靠插槽的常見內容。
- [IconButton](./icon-button.md) —— 停靠尾端簇所由組成的緊湊列。
