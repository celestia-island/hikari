---
title: Kbd 鍵盤按鍵
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd 鍵盤按鍵

`HkKbd` 渲染一個鍵盤快捷鍵：字串 `Ctrl+K` 變成一個 `<kbd>`，每個鍵一個 `<span>`，中間有 `+` 分隔符，所以宿主可以分別為每個鍵帽與分隔符設定樣式。它是函式庫裡**不附樣式表**的唯一元件——`.hk-kbd`、`.hk-kbd-{size}`、`.hk-kbd-sep` 與 `.hk-kbd-key` 是語意鉤子，而外觀（框線、圓角、背景、鍵帽陰影）是宿主的。

- 命令列尾端的快捷鍵提示就是這個元件；那一列本身是導覽外觀，不是排版元件。
- 代替某個鍵的單一字形是帶 `aria-hidden` 的 [HkIcon](./icon.md)，與這個元件所用的可見性模型相同。
- 命名 token 而不是鍵的標籤式晶片是 [Tag](./tag.md)。

## 匯入

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Kbd(KbdProps { … })`，而且它渲染同樣的樹：`kbd.hk-kbd.hk-kbd-{size}` 帶 `aria-hidden="true"`、每個鍵一個 span、除了第一個之外每個鍵前面一個 `span.hk-kbd-sep`，以及每個鍵一個 `span.hk-kbd-key`。像 Vue 形態一樣它附空樣式表，所以兩者都需要宿主的 CSS 才有鍵帽外觀。

兩種形態都在 crate 根與 prelude 裡，所以範例用函式庫自己的 glob 匯入就能編譯，不需要額外匯入行。

## 尺寸

兩個級距：`sm` 與 `md`（預設）。它們只是類別，別的沒有——`HkKbd` 沒有樣式表可掛尺寸，所以 `hk-kbd-sm` 與 `hk-kbd-md` 是宿主據以設定自己尺寸規則的兩個鉤子。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## 切分與分隔符

`keys` 以 `+` 切分，每個片段都修剪，所以 `"Ctrl+K"` 與 `"Ctrl + K"` 渲染完全相同（兩個鍵），而 `"Ctrl+Shift+K"` 渲染三個。空片段會被保留：`"A++B"` 在 `A` 與 `B` 之間渲染一個空鍵帽——快捷鍵字串裡多打的 `+` 看得見，而不是默默被吞掉。分隔符由元件畫出（`span.hk-kbd-sep` 裡的 `+`），永不寫進 `keys`。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

前兩個區塊逐位元不同卻渲染同樣的樹——修剪正是讓來自設定檔或翻譯目錄的快捷鍵字串原樣傳進來也安全的原因。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**屬性** — `Kbd`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## 無障礙

- 整個 `<kbd>` 是 `aria-hidden="true"`。快捷鍵被當成**視覺**可負擔性，重複周圍介面已經說過的東西：無障礙名稱是命令的選單列、文字命名手勢的提示。不要依賴 `HkKbd` 去播報任何東西。
- 因為它從輔助技術中隱藏，元件是把必要按鍵的*唯一*副本放進去的錯誤地方。若某個純鍵盤路徑是做某件事的唯一方式，請在文字裡（或控制項的無障礙描述裡）說明，不要只在鍵帽裡。
- 裡面沒有可聚焦的東西：鍵是 span，而元件不取任何處理器。必須可操作的「按這個鍵」可負擔性是一顆按鈕，而它的標籤可以提到快捷鍵。
- 修剪是渲染便利，不是正規化器：請讓 `keys` 維持一個標準順序（`Ctrl+Shift+K`，修飾鍵在前），好讓同一個手勢的兩種拼法不會在兩個畫面上看起來不同。

## 相關元件

- [HkIcon](./icon.md) —— 單一字形，也對 `aria-hidden` 友善，也預設沒有樣式。
- [Label](./label.md) —— 快捷鍵所坐在其尾端的那一列所用的共用文字外殼。
- [Tag](./tag.md) —— token、篩選條件或主題關鍵字的晶片，而不是按鍵。
