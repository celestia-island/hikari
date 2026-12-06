---
title: 標題列
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar 標題列

`HkTitleBar` 是混合式外殼視窗的字幕列——Tauri 自訂標題列或 Electron 無框框架。它在左邊渲染應用圖示、標題與副標題，一個間隔物，以及右邊一簇標題按鈕（選填自訂動作，然後最小化、最大化／還原與關閉），而它**發出**這三個意圖而不是碰外殼 API。Hikari 保持無相依：宿主把 `minimize` / `toggle-maximize` / `close` 接到自己的視窗。

拖曳是純 CSS——條上的 `app-region: drag`——加上 Tauri 注入處理器所鍵的 `data-tauri-drag-region` 屬性。條以 hikari 的深拖曳區域標自己，所以整個表面都能拖曳、雙擊最大化，而互動子節點保有自己的指標語意。

- 沒有標題的裸三顆按鈕簇是 [WindowControls](./window-controls.md)——兩者是手足，不是複合元件：這個元件自己畫按鈕，不掛載那一個。
- 頁面裡的應用內頁首是 `AdminHeader` / `PageHeader`；標題列是視窗外觀，只在宿主擁有框架時適用。
- Rust 形態 `TitleBar` 鏡像同樣的 DOM 與同樣的三個字幕；它記載的差異是最後一節的主題。

## 匯入

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` 是 barrel 的預設匯出（舊版別名 `HTitleBar` 指向同一個模組）；字幕字串經由函式庫 i18n context 解析，不是經由 props。`TitleBar` 是 crate 根的普通函式——`TitleBar(TitleBarProps { … })`——而 `TitleBarAction`（自訂動作記錄）也在 crate 根，**不在** prelude，而 `TitleBarProps` 在。

## 標題、副標題、圖示與插槽

`title` 與 `subtitle` 是左區塊裡的兩個文字 span；`subtitle` 只在真值時渲染。`icon` 是**`<img src>` URL**，不是節點：它渲染 `alt=""` 的 `.hk-titlebar-icon`——圖示是裝飾，名稱來自它旁邊的文字。空的 `icon` 完全不渲染 `<img>`。

`left` 插槽**取代**整個預設標題區塊而不是增補它——那是想要字幕裡有麵包屑或狀態燈的宿主的逃生口。`actions` 插槽渲染在 `.hk-titlebar-actions` 裡、自訂動作按鈕與字幕**之前**，所以宿主提供的控制項坐在三顆視窗按鈕左邊。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

兩張卡片是同樣三條條，而快照正好展示標記契約所承諾的：第二條帶 `data-maximized="true"`，它的第二顆按鈕讀 `aria-label="Restore"` 並帶堆疊矩形字形；第三條只帶最小化與關閉。注意**最大化按鈕的標籤跟隨 `maximized`** 在兩種形態皆是——狀態兩側都是受控 prop，所以外殼回報 resize 時由宿主翻它。

## 標題按鈕與自訂動作

`showMinimize` / `showMaximize` / `showClose` 是三個獨立布林，都預設 `true`；渲染順序是自訂動作、最小化、最大化／還原、關閉，而它永不重排——樣式表的 `:last-child` 圓角取決於關閉在最後。只有關閉按鈕帶額外的 `hk-titlebar-btn-close` 類別（方正的視窗角）。

`customActions` 是 `{ id, label, icon? }` 陣列：每個在**最小化左邊**渲染 `button.hk-titlebar-btn`，`label` 同時用作 `title` 與 `aria-label`，而按壓以該 `id` 發出 `action`。圖示渲染成節點，所以宿主傳它想要的任何字形。每顆按鈕在發出前都呼叫 `stopPropagation`，所以字幕按壓永不到達條自己的手勢。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

自訂動作是兩種形態看得出來不同的地方：Vue 把 `a.icon` 渲染成按鈕裡的節點，鏡像取 `Option<Element>` 而這裡傳 `None`，所以 Rust 按鈕除 `aria-label` 之外是空的。兩個實作都不附自訂動作的預設字形——請提供一個，否則按鈕是看起來無標籤的矩形加提示。

**[D] 兩個刻意的差異。** 第一，字幕提示：Vue 讀預設 bundle 的 `hikari::titleBar.*` key；鏡像經由 `hikari_i18n::t` 讀 `components.hk.titleBar.{minimize,maximize,restore,close}`，以 Vue 的英文字作回落。在語言 bundle 帶那四個 key 之前每個語言都渲染英文字幕，那正是 Vue 所顯示的字——所以英文 DOM 相同，而加入 key 的 bundle 會本地化鏡像。第二，宿主 `class` 由鏡像接在 `hk-titlebar` 之後，而 Vue 自己合併穿透類別；渲染出的類別清單最後相同。

還有一個差異值得直說，因為它在快照裡看起來像缺陷：**回呼缺席的字幕在兩種形態都渲染成啟用且什麼都不做**。那是 Vue 沒有監聽器的 `emit`，而鏡像刻意複製它——隱藏是 `show_*` props 的工作。（它的手足 [WindowControls](./window-controls.md) 取相反的決定，停用接不上線的東西。）

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**屬性** — `TitleBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## 無障礙

- 每個字幕都是真 `<button type="button">`，同時帶 `title` 與同樣字串的 `aria-label`，所以提示與無障礙名稱永不歧異：「Minimize」、「Maximize」或「Restore」、「Close」。標籤跟隨受控的 `maximized` prop，所以最大化視窗中間那顆按鈕播報「Restore」。
- 字形是裝飾：它們作為受信任靜態標記注入 `style="display:contents"` 宿主，`<svg>` 上是 `aria-hidden="true"`，所以它們不給名稱加東西，也不在版面裡佔盒子。
- 應用圖示是 `<img alt="">`——明確裝飾。唯一身分是圖示的視窗需要 `title` prop，或帶真文字的 `left` 插槽。
- 自訂動作的名稱是它的 `label`，`title` 與 `aria-label` 都用它。空的 `label` 讓按鈕無名，而鏡像的 `icon: None` 情形也讓它沒有可見內容。
- 條根是沒有角色的 `<div>`：它不是工具列，也不管理焦點。Tab 順序依渲染順序走過按鈕（自訂動作、最小化、最大化、關閉），而關閉按鈕是頁面下一個區域之前的最後停靠點——那正是使用者在右上角所預期的。
- 條自己的原始碼註解說整個表面停用文字選取（字幕是外觀不是內容），所以不要依賴選取字幕文字；鏡像經由共用樣式表複製同一條規則。
- 拖曳是沒有鍵盤等價物的指標手勢；宿主自己的外殼快捷鍵（與三顆按鈕）是鍵盤路徑。鏡像渲染同樣的 `data-drag-region` 標記但不加 JS 拖曳邏輯——平台的 CSS 拖曳區域兩側就是全部機制。

## 相關元件

- [WindowControls](./window-controls.md) —— 已擁有自己字幕列的宿主所用的獨立最小化／最大化／關閉簇。
