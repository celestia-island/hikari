---
title: Badge 徽標
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge 徽標

`HkBadge` 是小的語氣編碼標籤：一顆藥丸（或方形，或裸圓點），用狀態標記一段內容——計數、版本、「beta」、即時指示——而不接受點擊。它的顏色模型由變數驅動：`variant` 一致地設定文字、背景與邊框三個通道，而 `color` / `bgColor` / `borderColor` 各自覆寫單一通道。

- 帶 × 執行移除的可移除晶片——token、篩選條件、選取項——是 [Tag](./tag.md)。
- 釘在另一個元素角落的計數或圓點是 [HkCornerBadge](./corner-badge.md)。
- 帶某人照片或縮寫的身分晶片是 [HkAvatar](./avatar.md)。

## 匯入

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Badge(BadgeProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而元件的子節點就是徽標文字——`Badge { "Beta" }` 渲染的標記與 `<HkBadge>Beta</HkBadge>` 相同。

## 變體

七種語氣：`default`（素樸的中性藥丸）、`primary`、`success`、`error`、`warning`、`info` 與 `muted`。每個都一次設定全部三個顏色通道，且各自搭在主題調色板上，所以主題化的宿主會把它們一起重新上色。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## 尺寸、形狀與排版

`size` 有兩個級距，`sm` 與 `md`（預設），由 `data-size` 承載。`pill` 預設為 true；`pill={false}` 給出方角晶片。`mono` 把標籤切到等寬字族，`uppercase` 把它轉大寫並加一點額外字距——對版本標籤或代碼很有用。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## 圓點與顏色覆寫

`dot` 在文字前放一個小圓標記，而在完全沒有內容時，徽標收合成只有那個圓點——徽標丟掉內距、邊框與背景，好讓留下來的是指示器，而不是空藥丸裡的一個點。在 Vue 形態裡 `pulse` 讓那個圓點動起來（即時／進行中狀態）；它只有與 `dot` 一起才生效，而 `prefers-reduced-motion` 的宿主得到靜止的圓點。

三個顏色 props 寫入 `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border` 自訂屬性，所以它們只覆寫變體的其中一個通道，另外兩個不動。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**屬性** — `Badge`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 徽標是 `<span>`：不帶角色、不可聚焦、不接受點擊，所以它從不進入 Tab 順序。
- 文字才是無障礙內容——變體顏色永遠不是。只靠綠色填充說「Success」的徽標，播報出來就是「Success」這個字，別無其他，所以請把意義留在文字裡。
- 沒有文字的圓點渲染成空標記，那是裝飾；它什麼都不播報，這是刻意的。若圓點是狀態的唯一載體，請把狀態放進周圍的文字。
- `uppercase` 只是視覺轉換：文字節點對輔助技術與複製貼上都保留原本的大小寫。

## 相關元件

- [Tag](./tag.md) —— 可移除晶片，帶選填的關閉按鈕。
- [HkCornerBadge](./corner-badge.md) —— 錨在另一個元素角落的點或計數。
- [HkAvatar](./avatar.md) —— 圓形身分晶片。
