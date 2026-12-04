---
title: CopyBadge 可複製徽標
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge 可複製徽標

`HkCopyBadge` 是互動標籤的屋標準：一個從不選取文字、點擊即複製的徽標，帶「Click to copy」提示。每個徽標都關掉文字選取；這一個加上契約的另外兩半——懸停提示與複製本身，走共用的剪貼板配輕提示路徑，好讓每個宿主都以同一個本地化輕提示確認。

- 渲染出來的標籤就是預設負載；當值得複製的字串與顯示的不同時（一個短的顯示 id 背後是較長的），請傳 `value`。
- 只是標籤的標籤是 [HkTag](./tag.md)；狀態讀數是 [HkStatusPill](./status-pill.md)。可複製徽標是那個作為*按鈕*的。
- `action` 直接換掉點擊行為（開面板、跳到某筆記錄）。只有在提示不再宣稱複製時才誠實——請一併傳 `tooltip`。

## 匯入

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

Rust 的匯入刻意用長形式：`CopyBadge` 宣告在 `theme/copy_badge.rs`，而 crate 根不再匯出它——`theme/mod.rs` 再匯出該模組的項目，但根自己的 `pub use theme::{ … }` 只列出主題 API，所以 `use hikari_components::*` 與 `use hikari_components::theme::CopyBadge` 都帶不進這個元件。Rust 形態是無狀態的，也不擁有剪貼板：`on_copy` 收到解析後的負載，由宿主做寫入與確認輕提示。

## 複製面容

點擊會先停止傳播——可選取列裡的標籤複製而不選取那一列——然後才複製。鍵盤路徑是 Enter 或 Space，會被阻止滾動、被阻止到達該列，然後是同一個啟動。`value` 逐字保留它的空白；空的 `value` 什麼都不複製，而沒有 `value` 時，修剪過的標籤就是負載。

只有 TSX 圍欄能即時展示互動；點下面的徽標，負載就會經由共用剪貼板配輕提示路徑被複製。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

Rust 圍欄渲染靜態的徽標面容：快照無法執行點擊，所以那裡的複製路徑是 `on_copy` 匯點——宿主接上它，並擁有剪貼板寫入與輕提示。

## 徽標解剖

`variant` 與 `size` 就是 `HkBadge` 自己的 token（`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`，以及 `sm` / `md`），所以藥丸與它旁邊的徽標相配。`mono` 把標籤切到等寬字面，`uppercase` 轉大寫，`pill`（預設開）把它整個圓掉，`dot` 加上前置狀態圓點——沒有標籤時，它收合成只有圓點的徽標。`color`、`bgColor` 與 `borderColor` 經由徽標的 CSS 變數覆寫語氣。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## 停用與動作面容

`disabled` 整個去掉互動性：沒有提示、沒有指標游標、沒有按鈕語意——渲染純無作用的徽標面容，並移除純複製類別，好讓樣式表的游標與焦點規則也不套用。`action` 用回呼取代複製，且必須帶自己的 `tooltip`，否則懸停提示會繼續宣稱複製。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**屬性** — `CopyBadge`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## 無障礙

- 標籤是真的按鈕：`role="button"`、`tabindex="0"`，而 Enter / Space 都在啟動之前 preventDefault 與 stopPropagation，所以可選取列裡的標籤永遠不會選取或滾動該列。
- 點擊在複製之前停止傳播；所以把標籤包在可點擊卡片裡是安全的。
- 可見期間，提示的彈出層在 Vue 裡經由 `aria-describedby` 與徽標連結，所以提示在聚焦時被播報；Rust 鏡像的 `Tooltip` 則在包裝層級擁有那個連結。
- 停用面容不保留按鈕語意，也不保留提示，所以它不會被播報為可執行的——狀態必須由措辭承載。
- `.hk-badge` 在基礎層禁用文字選取，所以可複製徽標永遠不會被從周圍散文開始的拖曳選到一半。

## 相關元件

- [HkTag](./tag.md) —— 同樣的藥丸，但沒有複製契約，用於使用者可關閉的篩選與選取。
- [HkStatusPill](./status-pill.md) —— 帶圓點與文字的緊湊健康讀數。
- [HkShareBar](./share-bar.md) —— 佔比列；它的 Rust 鏡像取同樣的 `on_copy` 接縫。
- [Comment](./comment.md) —— 評論區塊，可複製的代號通常就坐在作者旁邊。
