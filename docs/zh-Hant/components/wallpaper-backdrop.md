---
title: 壁紙背景
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop 壁紙背景

`HkWallpaperBackdrop` 是壁紙堆疊的**覆蓋頁面表面**：一個固定、視窗區大小的層，帶 `z-index: -1` 與裡面一個藝術層——`<img>`、`<video>` 或 `<canvas>`——由壁紙狀態選擇。它設計為註冊在 `HkThemeDecor` 的 `backdrop` 插槽上，那是宿主得到主題化壁紙而不必把元件接進每個版面的方式。

- **根是實心底板**：它畫 `rgb(var(--color-background))`，那是「實心」一直以來的意義——頁面背景顯示，不是壁紙顏色。圖片、影片與管線模式把他們的層掛在它上面。
- 一切頁面全域的東西都留在宿主：`body { background-image }`、頁面淡染遮幕與 `html[data-wallpaper-art]` 不由這個元件寫。它改在自己的根上暴露 `data-hk-wallpaper-art="true"`，而宿主據此閘控它的遮幕。
- 不同工作的裝飾主題小工具是 [ThemeDecor](./theme-decor.md)；滿頁品牌狀態是 [Splash](./splash.md)。

## 匯入

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

Rust 的 `WallpaperBackdrop` 住在 **`theme::`**，所以裸名不在 crate glob 裡。四種拼法對著這棵樹編譯過：

| 拼法 | 結果 |
| --- | --- |
| 只帶 crate／prelude globs 的 `rsx! { WallpaperBackdrop { … } }` | **失敗**——`E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope`（而 `WallpaperSourceKind` 是 `E0433`） |
| `rsx! { theme::WallpaperBackdrop { … } }` | **失敗**——`error: unexpected token` |
| 先 `use hikari_components::theme::WallpaperBackdrop;` 再用裸標籤 | **編譯得過** |
| 先 `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` 再用裸標籤 | **編譯得過** |

主題鏡像的 `*Props` 結構在 prelude，所以具名匯入只需涵蓋函式與它取的列舉。

## 模式階梯，以及它如何降級

Vue 形態從 `useWallpaper()` 推導一切；Rust 形態是**受控**的——同樣的決定以 props 到達，所以階梯是純的且沒有 DOM 也可測試。請求模式，依序：

1. `isSolid` → **solid**。
2. pipeline **且**有 preset id → **pipeline**。
3. video **且**非空媒體 url → **video**。
4. 任何非空媒體 url → **image**。
5. 否則 → **solid**。

### 唯一的退位

生效模式接著套用一次退位：**pipeline** 請求在減少動態或附接失敗後降級為 **solid**——永不降級成「空畫布」。Vue 一側減少動態是元件自己的 `useMediaQuery` 訂閱（而讓附接退位才是真正停掉 `onFrame` 迴圈的東西）；Rust 一側兩個閘門都是 props（`reduce_motion`、`pipeline_stood_down`）。

模式一旦安定，根仍畫實心底板，而閘門屬性 `data-hk-wallpaper-art` 對 solid 以外的任何模式都是 `"true"`，那是宿主的頁面遮幕所鍵的。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

上面 TSX 卡片的預覽刻意是空的：Vue 根是 `position: fixed; inset: 0; z-index: -1`，所以在文件範例裡它坐在頁面後面而不是盒子裡面。那是契約，不是渲染缺陷——見下方「掛載」。

## 顯示設定、亮度與管線畫布

`display` 是 `{ position, scale, effect, brightness }`。`position` 是 `left` / `center` / `right`（發出的樣式裡是 `left center` 等），`scale` 是 `cover` / `stretch` / `contain`（`stretch` 變成 `object-fit: fill`），`effect` 是 `none` / `frosted` / `acrylic`，而 `brightness` 是夾限在 `[-50, 50]` 的整數。媒體層與畫布都讀同一個濾鏡建構器，所以外觀跨分支相符。

管線畫布除了濾鏡還有 transform，而兩個字串都是純移植——包括 JS 的 `toFixed` 格式——所以 Vue 與 Rust 方向產生逐位元相同的樣式字串。

**[D]** Rust 管線分支渲染**無作用的畫布**：沒有 `createSurface` 握手，因為附接驅動器需要活的畫布 ref 與 Rust 渲染層不暴露的 WebGL2 context。宿主在頻帶外附接自己的驅動器並經由 `pipeline_stood_down` 回報結果。`power_preference` 隨行給宿主自己的 context 建立。Vue 一側 `createSurface` 是做那個工作的 prop，而缺少工廠本身就是退位。

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## 掛載，以及宿主可能有的兩個實例

Vue 元件把每一層渲染在**自己的根裡**——不寫 `document.body`、沒有固定的全域 id、沒有模組層級拆卸——所以兩個實例是兩個獨立表面。那是對它所取代的消費者實作的刻意修復，那裡兩個版面掛載同一個渲染器並共用一組全域 id 與一個單例管線拆卸。

不附加到 `body` 的代價是宿主必須把它放在**沒有祖先為 `position: fixed` 建立包含塊**的地方：它上方任何 `transform`、`filter` 或 `will-change` 都會默默把層重新錨定。請把它放在應用樹的頂端。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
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
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**屬性** — `WallpaperBackdrop`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## 無障礙

- 根在每個模式、兩側都帶 `aria-hidden="true"`，而 `<img>` 層也附 `alt=""`：背景是裝飾，永不播報。
- 背景裡沒有東西可聚焦或可操作，所以它不加 Tab 停靠點也不加指標目標。影片層是 `muted`、`autoplay`、`playsinline` 與 `disablepictureinpicture`，那才是讓瀏覽器根本能自動播放它的東西。
- 減少動態閘門是真的，而宿主寫 props 時必須尊重它：在 `prefers-reduced-motion` 使用者之下把 `reduce_motion` 留在 `false` 預設的 Rust 宿主，創造了契約說永不該存在的動畫層。
- 因為層在頁面後面，損壞或失敗的媒體來源看不見而不是看起來壞掉：實心底板永遠在那裡回落。

## 相關元件

- [ThemeDecor](./theme-decor.md) —— 這個元件該註冊於其上的插槽解析器，也是主題決定背景是什麼的唯一地方。
