---
title: 光暈
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow 光暈

`Glow` 是 Rust crate 的聚光燈包裝：一個 `div.hk-glow-wrapper`，在子節點後方與周圍畫出徑向聚光燈，跟隨它自己內部的指標，並在懸停、按壓與聚焦時提高強度。在瀏覽器裡它由逐目標的互動狀態機驅動；在瀏覽器之外，它只渲染包裝。

本頁記載的是一個 **Rust crate 原生元件（鏡像之前的原件）**。`Glow` 在元件頁存在之前就落腳在 Rust crate 裡，今天仍被活元件內部組合：活的 `Menu` 用它包住項目與子選單標題，活的 `Sidebar` 用它畫分區與項目的頭部。設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkGlow`，所以 Vue barrel 裡沒有任何東西匯出它，這一櫃其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載它是為了讓這些呼叫方與已經把按鈕與輸入包在它裡面的 Rust 宿主繼續運作；請把它的形狀當成已凍結，新表面也不要把它當成新強調的既定樣式。

- 新工作請用直接擁有狀態與顏色的元件表達強調：一個 `Button` 變體、一個 `Badge`、一個 `Card` 邊框。跟隨指標的光暈，是疊在一個原本就必須看得清的控制項**之上**的裝飾。
- 包裝不是按鈕：它包住一個。鍵盤與指標語意仍完全屬於子節點，而這個元件在懸停時所加上的視覺回饋，除了下方的焦點狀態之外，沒有自己的鍵盤等價物。
- 自己會跑的光暈（「live」或「注意」標記）才是 `preset` 的用途；從不動畫的靜態強調完全不需要這個元件。

## 匯入

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` 是普通函式 `Glow(GlowProps { … })`；在 `rsx!` 裡每個 prop 都可以省略——`blur` 預設 `GlowBlur::Medium`、`color` 預設 `GlowColor::Ghost`、`intensity` 預設 `GlowIntensity::Soft`、`preset` 預設 `GlowPreset::None`、`transition_duration` 預設 `"100"`、`class` 預設 `""`。`GlowProps` 在 prelude 裡；四個列舉不在，但寫在 `rsx!` 裡的列舉值完全不需要匯入。

crate 還以三個別名為舊程式碼再匯出這個元件：`Acrylic`（元件）、`AcrylicBlur`（`GlowBlur`）與 `AcrylicMode`（`GlowColor`）。它們是同樣的項目，所以頁面可能看到任一種拼法。

## 模糊、顏色與強度

三個類別軸與一個行內顏色：

- `blur` —— `None` / `Light` / `Medium` / `Heavy`，寫成 `hk-glow-blur-none` … `hk-glow-blur-heavy`。`glow.scss` 裡沒有任何規則命中這四個類，所以它們目前不畫任何東西；那種擴散感來自 intensity 類。
- `intensity` —— `Dim` / `Soft` / `Bright`，寫成 `hk-glow-dim` / `-soft` / `-bright`；這些設定基礎不透明度與聚光燈的散佈（`0.15` / `0.30` / `0.50`，散佈 `2.4` / `1.6` / `1.3`）。
- `color` —— 聚光燈的墨色，解析成自訂屬性，作為 CSS var 引用（`--hi-glow-button-primary`、…；`Ghost` 回落到 `--hi-ghost-glow`）。該值由樣式表作為 `--hi-glow-color` 消費，而且**只存在於瀏覽器建置**。

`block` 把包裝從 inline-flex 形狀切到 `hk-glow-wrapper-block`（滿寬直欄，給卡片與面板用），`class` 原樣接在調色板類別之後，而 `transition_duration` 是照原樣渲染的字串。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

那三個快照只在類別清單上不同；聚光燈本身在它們全部裡都看不見。包裝經由一個 `::before` 偽元素畫它的光暈，其不透明度是 `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`，而**樣式表裡沒有任何規則給 `--glow-intensity-scale` 非零的預設**——包裝宣告 `0`，只有互動程式碼（或帶自己 keyframe 的預設類別）會提高它。顏色、模糊與強度類別都在靜止圖裡，但在有東西動起來之前什麼都不亮：在沒有互動的無頭 Chrome 裡渲染，上面三個包裝各只顯示一顆裸的按鈕（`Save`、`Publish`、`Delete`），完全沒有聚光燈。

## 僅限瀏覽器的那一半：指標追蹤與預設

包裝依建置不同而渲染不同。在瀏覽器（`wasm32`）裡它寫一個初始行內樣式——`--glow-x: 50%`、`--glow-y: 50%`、顏色、`--glow-intensity-scale: 0`、`--glow-spread-scale: 1.0`——並接上五個滑鼠處理器，把聚光燈移到指標位置並驅動強度：進入時 `0.5`、按壓時 `1.0`、離開時 `0`，而釋放時從互動狀態還原。在其他任何目標上（伺服器渲染、原生外殼、文件快照），它渲染沒有行內樣式、沒有處理器的裸 `div.hk-glow-wrapper`。

`active_intensity` 在 props 結構上宣告，但**從不被元件讀**——狀態機的逐狀態目標在瀏覽器建置裡是硬寫的。需要不同作用中強度的宿主，今天沒有對應的 prop。

`preset` 以包裝上的一個類別加上連續動畫：

- `Pulse` —— 2 秒心跳，強度在 `0.5` 與 `1.0` 之間；
- `Breathe` —— 4 秒緩慢變化，在 `0.3` 與 `1.0` 之間；
- `Shimmer` —— 3 秒的光點繞行元素。

三者都會在**指標位於元素上方時暫停**（包裝上的 `:has(:hover)` / `:has(:active)`），所以預設永不與指標驅動的強度相爭。`GlowPreset::None` 是預設，完全不寫類別。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

預設類別在類別清單裡（`pulse` / `shimmer`，由元件原樣寫出），而 keyframe 在樣式表裡，所以靜止幀是凍結在第一幀的動畫——`0%` 那個 keyframe，`pulse` 停在一半強度、`breathe` 停在不到三分之一。那就是快照的誠實圖像：類別與 keyframe 都在，而 keyframe 之間的掃掠不在。

## 為什麼它保持 crate 原生，以及該用什麼取代

保持 crate 原生意味著什麼，一覽：

- **視覺被拆在一條僅 wasm 的程式路徑上。** 聚光燈的顏色（行內 `--hi-glow-color`）、它的指標位置與它的強度，全由 `wasm32` 建置寫入。其他每個目標只渲染包裝的類別清單，別的沒有，所以伺服器渲染的頁面、原生嵌入或文件快照只得到效果的殼而不是效果。任何替代品都必須把強調留在 CSS 裡。
- **狀態是子節點的，不是包裝的。** 強度由包裝上的滑鼠事件驅動。樣式表曾在光暈包裝裡繞開子節點——移除按鈕的懸停 `translateY` 與它的 `focus-visible` / `active` 盒陰影——但那些規則指向 `.hk-button`，這個前綴按鈕早已不再發射（活著的是 `hk-btn`），因此從未命中，已被刪除。靠中和子節點自己回饋來實作的強調，應該放進子節點的變體裡。
- **`transition_duration` 沒有 CSS 對應物。** 它掛在 props 結構上，卻沒有任何東西在樣式表裡消費它，樣式表的過渡固定在 `100ms`；傳更長值的宿主仍得到 `100ms`。
- **要永久的強調**，用 `Button` 變體或卡片自己的表面。**要活的標記**（進行中的同步、已連線的 socket），用狀態元件自己的脈動圓點，而不是控制項周圍的光暈，這樣狀態也在 DOM 裡供輔助技術讀取。

<!-- api:start -->
## API

### Rust

**屬性** — `Glow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## 無障礙

- 光暈**純粹是裝飾**：帶 `pointer-events: none` 的 `::before`，沒有文字、沒有角色、沒有狀態屬性、沒有 `aria-*`。什麼都不播報，也沒有任何東西依賴它——看不見聚光燈的讀者不會失去任何資訊。
- 焦點由**子節點**處理，不是包裝：樣式表從未壓下子按鈕的 `focus-visible` 盒陰影——那條規則指向已退役的 `.hk-button` 前綴，從未命中——所以按鈕保留自己的焦點環。請在你包住的任何控制項上驗證焦點可見性；一個被光暈自己 `overflow: visible` 剛好蓋住的 `focus-visible` 外框，是真正的回歸。
- 懸停與按壓會提高強度，而兩者都沒有鍵盤等價物——互動依構造就是純指標的。永遠不要讓「懸停光暈」成為揭露資訊的唯一方式。
- 預設會連續動畫，只在懸停／按壓時暫停：**樣式表裡沒有為預設寫的 `prefers-reduced-motion` 規則**。在減少動態環境裡出貨 `Pulse` / `Breathe` / `Shimmer` 的宿主，必須自己壓下該類別。
- 三個預設都是控制項周圍包裝上的持續動畫；螢幕閱讀器使用者不受影響，但前庭敏感讀者受影響，那就是上面的退出重要的原因。

## 相關元件

- [Crossfade](./crossfade.md) —— Rust 鏡像的不透明度交換，若光暈般的淡入其實是在換內容。
- [PaneHolder](./pane-holder.md) —— 實例持續的容器上的鏡像顯現動畫。
- [ListTransition](./list-transition.md) —— 鏡像的清單編排，用於列而不是單一強調控制項。
