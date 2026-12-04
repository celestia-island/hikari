---
title: Avatar 頭像
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar 頭像

`HkAvatar` 是身分晶片：一個圓形、固定尺寸的表面，要嘛顯示圖片，要嘛回落到名稱的首字。它是這個函式庫唯一的頭像文法——圓形佔位、字母晶片與失敗圖片鎖存都住在這裡，所以每個名冊、清單列與帳號表面都以同樣方式渲染一個人。任何要表示一個人或組織、且不帶動作的地方，就用它。

- 當頭像本身就是開啟選單的觸發器時，用 [HkAvatarButton](./avatar-button.md)：它組合同一個頭像並加上按鈕語意。
- 釘在頭像角落的計數或色點是 [HkCornerBadge](./corner-badge.md)，不是這個元件的變體。
- 為某一列標註的短中繼資料——類型、狀態——是 [Badge](./badge.md) 或 [Tag](./tag.md) 晶片，而不是頭像。

## 匯入

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Avatar(AvatarProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，省略的 prop 取預設值，而元件的子節點完全不會被渲染——頭像的內容只由 `src` 與 `name` 推導。

## 尺寸

三個級距——`sm`、`md`（預設）與 `lg`——由 `hk-avatar-{size}` 承載：32px、40px、48px 見方，字母晶片搭配相符的字級。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## 圖片與字母回落

有 `src` 時，元件渲染 `alt` 為 `name` 的 `<img>`；沒有它——或該圖片載入失敗之後——它渲染名稱首字（轉大寫），放在 `span.hk-avatar-fallback` 晶片裡。回落的字母是 `name` 按 JavaScript 字元計數的首字，而缺少 `name` 時回落到本地化的 `?` 佔位。

失敗圖片鎖存是按 URL 的：404 會把壞掉的圖片換成缺 src 分支所畫的同一個字母晶片，而把 `src` 指向新的 URL 會給圖片一次新的嘗試。這正是讓名冊不會顯示瀏覽器破圖符號的原因。Rust 鏡像渲染它被給的任何 `src`——它不帶載入狀態，所以快照顯示的就是那張圖片。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**屬性** — `Avatar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## 無障礙

- 有圖片時，頭像對無障礙是中性的：`<img alt>` 是 `name`，所以人名被播報一次，晶片不需要額外的標籤。
- 沒有圖片時，回落晶片是純文字——無障礙名稱變成那個單一縮寫字母。當縮寫字母是一列裡區分兩個人的唯一東西時，請把全名放進該列自己的文字裡，好讓播報的不只有那個字母。
- 頭像不可聚焦，也沒有互動語意；把它變成觸發器是 [HkAvatarButton](./avatar-button.md) 的事，那頁記載鍵盤的故事。

## 相關元件

- [HkAvatarButton](./avatar-button.md) —— 同一個圓形頭像，作為選單觸發器。
- [HkCornerBadge](./corner-badge.md) —— 釘在頭像角落的點、計數或標籤。
- [HkBadge](./badge.md) —— 小的語氣編碼標籤，用於中繼資料而不是身分。
