---
title: HoverRevealAction 懸停顯現動作簇
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction 懸停顯現動作簇

`HkHoverRevealAction` 把一列的次要動作藏起來直到需要時：宿主內容照常坐在預設插槽裡，而一個擴充插槽——一簇行內圖示按鈕——在這一列被懸停、按壓或聚焦時從旁邊滑出。靜止時擴充的部分完全看不見也點不到。

- 在單一按鈕表面裡把主控制項擠到一旁的第二個控制項是 [HkSupplementInset](./supplement-inset.md)；這個元件把它的擴充覆蓋在宿主之後的任何東西上。
- 總是可見的動作是單純的 [HkIconButton](./icon-button.md)。

## 匯入

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 懸停顯現

預設插槽是宿主；`extension` 插槽是出現的那一簇。根元素是 `span`，除非 `as` 指名另一個標籤。懸停那一列——或 Tab 進去——兩個動作就從右邊滑入；把指標移開，它們在短暫延遲後離開。Rust 形態渲染靜止圖，所以展示擴充的範例用下方的 `forceRevealed`。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## 定位

`placement` 選擴充從哪一側滑出：`right`（預設）、`left`、`top` 或 `bottom`。`forceRevealed` 把擴充釘住：開著期間隱藏計時器永不執行，所以這一簇一旦出現就留著。Rust 快照在渲染時套用它，並展示四個擴充全都開著；在 Vue 預覽裡，懸停某一列就能看到它的方向。在 Vue 形態裡 `extension` 插槽也收到 `{ revealed }`，供這一簇需要知道它是否在畫面上時使用。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## 時序與觸控

`hideDelay` 是指標離開後擴充停留多久（預設 140ms）。觸控裝置上沒有懸停：`touchRevealMode="tap"` 時任何觸控都會顯現它，並停留 `touchHideDelay`；用 `"longpress"` 時手指必須先靜止 `longPressDelay`，所以隨意的輕觸與滑動永遠不會閃出動作。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**屬性** — `HoverRevealAction`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## 備註

- `revealChange` 以新狀態回報每一次轉換，給需要知道這一簇何時在畫面上的宿主。
- 在 Vue 形態裡 `forceRevealed` 在它變更時套用，而不是在元件帶著它掛載時：帶著釘住掛載的一列，會在第一次懸停時顯現，並從此保持開啟。
- Rust 鏡像把它的狀態放在 DOM 節點而不是 props，且只綁滑鼠家族：觸控旋鈕由自己驅動所匯出觸控機器的宿主讀取。
- 擴充在顯現之前是 `pointer-events: none`，所以點擊永遠不會落在看不見的動作上。

## 無障礙

- 鍵盤使用者經由 `:focus-within` 得到擴充：Tab 進宿主會在焦點移入之前顯現它。
- 不要把到達某個動作的唯一方式藏在懸停後面：觸控螢幕上沒有懸停，所以請也在選單裡提供同樣的動作，或保持 `touchRevealMode="tap"`。

## 相關元件

- [HkIconButton](./icon-button.md) —— 擴充插槽的常見內容。
- [HkSupplementInset](./supplement-inset.md) —— 單一按鈕表面裡的補充控制項。
