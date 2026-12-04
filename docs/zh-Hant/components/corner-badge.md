---
title: CornerBadge 角標
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge 角標

`HkCornerBadge` 是錨定標記：一個圓點、帶 `N+` 上限的通知計數，或放在預設插槽裡的任何東西的角落（或旁邊）的短自訂標籤。它是每個手造「觸發器上的徽標」都匯聚到的元件，而且依預設是裝飾性的：它把錨點已經揭露的狀態視覺化，只有它的 `label` prop 才會讓它播報任何東西。

- 插槽是**錨點**，永遠不是標籤文字。把兩者混用，會讓每個被錨定的子節點自己的文字漏進徽標——那正是這個元件要退役的缺陷。
- 屬於內容流一部分的獨立狀態藥丸，用 [Badge](./badge.md)；可關閉的實體晶片，用 [Tag](./tag.md)。

## 匯入

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Rust 鏡像住在 `hikari_components::theme` 下——本頁的元件坐在 crate 的主題模組裡，不在 crate 根，所以 `use hikari_components::*;` 不會把 `CornerBadge` 帶進作用域，名字必須從它的模組匯入。`CornerBadgeVariant` 與 `CornerBadgePlacement` 列舉跟它一起來自同一個模組，而下面每個範例都重複那條匯入，因為範例是獨立編譯的。

`rsx!` 元件區塊只接受識別字，不接受路徑：`theme::CornerBadge { … }` 解析不了。匯入必須是 `rsx!` 之前的區塊層級 `use`——範例用的就是這個形狀。

Rust 形態是普通函式 `CornerBadge(CornerBadgeProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而元件的子節點就是錨點。

## 計數、上限與自訂文字

`count` 渲染那個數字。`0` 隱藏標記，除非 `showZero`——通知語意——而超過 `max` 的計數渲染成 `{max}+`；等於 `max` 的計數渲染成普通數字。沒有計數時，`text` 就是標籤；空字串隱藏標記。計數形態優先於 `text`。

標記本身除非給了 `label`，否則 `aria-hidden`，這就是為什麼計數在這裡只是視覺主張：在宿主命名它之前，它什麼都不播報。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## 圓點

`dot` 渲染裸圓點形——交通燈標記——完全沒有文字。只要設了 `dot` 它就顯示，即使文字解析已經隱藏了計數，而標記接著保留圓點自己的幾何。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## 定位與偏移

六種定位分成兩族。`top-right`、`top-left`、`bottom-right`（預設）與 `bottom-left`**覆蓋**錨點：標記置中在角落，一半跨在邊上。`right` 與 `left` 把標記放在包裝的流裡、錨點旁邊並垂直置中，所以錨點自己的盒子與文字永遠不會被蓋住——按鈕群組與標籤觸發器的預設。

`offset` 是額外淨空的像素數。在角落上它把標記推離角落；在側邊上它加到共用間距裡。`0`——預設——表示「貼在角落上」，而且它完全不寫任何自訂屬性。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**屬性** — `CornerBadge`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 沒有 `label` 時標記是 `aria-hidden="true"` 的裝飾：它整個被略過，那在錨點已經說了同一件事時是對的。當計數在別處都不會被播報時，請傳 `label`——標記接著變成帶該 `aria-label` 的 `role="img"`，那是計數通往螢幕閱讀器的唯一路徑。
- 標記設 `pointer-events: none` 且不可聚焦，所以它永遠不會從錨點偷走點擊或 Tab 停靠點。
- 側邊定位（`right` / `left`）在文件順序裡讀在錨點之後；樣式表在 `left` 時把它移到錨點之前而不改 DOM，所以請讓標籤本身就有意義。
- 標籤應該讀成完整的片語——「128 unread messages」而不是「128」，後者會被播報成一個沒有主詞的裸數字。

## 相關元件

- [Badge](./badge.md) —— 獨立語氣編碼標籤，用於內容流而不是錨點的角落。
- [Tag](./tag.md) —— 可關閉的實體晶片。
- [HkAvatar](./avatar.md) —— 通常攜帶這個標記的圓形身分晶片。
