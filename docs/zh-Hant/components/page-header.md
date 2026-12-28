---
title: 頁頭
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader 頁頭

`HkPageHeader` 是管理與後台頁面共用的頁內外殼頁頭：左邊是大 `h1` 標題，帶選填副標題、前導與標題附加項，右邊是 `actions` 插槽裡靠右對齊的工具列。**動作歸頁面**——頂部應用列只帶身分與導覽，而這條帶帶頁面自己的工具。頁頭不帶前導圖示：圖示屬於 `SectionCard` 與分節標題，不屬於頁標題。

- 在每個管理子頁面頂端用它，好讓解剖在主控台各處一致：一個標題、一個選填副標題、一簇工具。
- `dense` 變體是給內容上方已有大量外觀的頁面用的緊湊形態。
- 已經組合頁頭的名冊頁是 [AdminTablePage](./admin-table-page.md)；對話框的標題列是對話框自己的。

## 匯入

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

Rust 形態是普通函式 `PageHeader(PageHeaderProps { … })`。`title` 在 Vue 是必填 prop，在 Rust 是普通 `String`（預設 `""`），因為 props 巨集讓每個欄位全定義；在 `rsx!` 裡其他每個 prop 都可以省略。

## 標題、副標題與 `dense` 變體

標題是真正的 `h1.hk-page-header-title`，在 `span.hk-page-header-title-text` 裡持有標題文字，而 `lead` 插槽騎在標題文字**之前**（通常是返回可負擔性），同時留在標題內，好讓標題語意存活。一個頁面的開頭只有標題與選填副標題：圖示屬於分節標題，永不屬於頁標題。

`subtitle` 是標題下方的 `p`，只在非空時渲染。`dense` 附加 `hk-page-header-dense`——較小的標題與更緊的間距——也是唯一的變體。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### 唯一的 DOM 差異

**[D]** Rust 的標題 span 帶 `title="{title}"`，所以被樣式表裁掉（`text-overflow: ellipsis; white-space: nowrap`）的標題在懸停時仍可達。Vue 附同樣的省略號而**沒有**提示。那個提示是元件唯一的 DOM 差異，而且是刻意的——鏡像的檔頭把它記為 `[D]`。

## 動作列、前導與標題附加項

`actions` 是靠右對齊的工具簇：按鈕、溢出觸發器、頁面自己的計數讀數。只在插槽帶內容時渲染，所以被 `v-if` 掉的簇不留空帶。在 Vue 裡檢查是 `slots.actions`（提供但為空的插槽仍出現包裝）；在 Rust 裡空節點——`Element` 預設、空片段或空白文字——算作**缺席**，因為 vnode 分不出「插槽提供但為空」與「沒有插槽」。

`titleExtra` 坐在 `h1` 內的標題文字之後：行內晶片、狀態徽標、等寬 id。`lead` 是上面所述的前導控制項。兩者在 Rust 一側都是 `Option<Element>`，理由與 `actions` 相同。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## 穿透類

Rust 一側的 `class` 接在**最後**，在基礎類別與 dense 修飾類之後——Vue 自己合併穿透類別。那是把某個頁頭的間距改得不同而不必分叉樣式表的逃生口。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            dense: false,
            class: "members-header".to_string(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**屬性** — `PageHeader`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding at the start of the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## 無障礙

- 標題是真正的 `h1`，所以每個掛載這個頁頭的頁面正好有一個頂層標題——那是元件主要的無障礙貢獻，也是 Vue 裡 `title` 必填的原因。
- `lead` 與 `titleExtra` 坐在 `h1` **裡面**，所以放在 `lead` 的返回按鈕會成為標題文字內容的一部分。請給那個控制項 `aria-label`（如範例所做），並讓它的可見文字遠離標題流。
- `actions` 包裝只在插槽有內容時渲染，所以空工具列永不產生無標籤區域或散落的 Tab 停靠點。
- `subtitle` 是 `p`，不是第二個標題——需要在標題下方加 `h2` 的頁面，請在內容體裡寫它。

## 相關元件

- [AdminTablePage](./admin-table-page.md) —— 把這個頁頭、它的計數讀數與三種內容體狀態組成一體的頁面。
