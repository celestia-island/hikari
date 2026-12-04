---
title: MenuIdentityItem 選單身份項
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem 選單身份項

`HkMenuIdentityItem` 是使用者選單頂端的身分列：一個圓形頭像在名稱與選填副標題旁邊，下方加上選填的一串徽章。有給 URL 時頭像是圖片，沒給時是字母晶片，而載入失敗的 URL 回落到同樣的晶片，而不是瀏覽器的破圖字形。

- 它是*呈現*列，不是控制項：它沒有點擊處理器、沒有焦點目標、兩側也沒有懸停狀態，所以它旁邊的帳號動作由獨立的列組成，例如 [MenuActionItem](./menu-action-item.md)。
- 它的內距就是選單面板自己的列內距加上保留的透明框線，所以它與同一份清單中上方的動作列、導覽列對齊。
- 說明下方的一組列是 [MenuSection](./menu-section.md)；帶自己狀態的導覽列是 [NavItem](./nav-item.md)。

## 匯入

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

Rust 形態是普通函式 `MenuIdentityItem(MenuIdentityItemProps { … })`，而結構在 prelude 裡。在 `rsx!` 裡每個 prop 都可以省略——五個欄位都有預設值——所以空區塊渲染「?」晶片與空的文字欄。Vue 的 `#badges` 插槽是 `badges` 欄位，它是 `Option<Element>`：寫成 `badges: Some(rsx! { … })`。

鏡像是 Vue 渲染的逐行移植：兩者從同一份樣式表（以 `no_hash` vendored 進 crate，所以 `.hk-menu-identity-item*` 在兩側都是字面值）產生同樣的類別名。兩處行為差異記載於下，而不是留給人發現。

## 頭像、字母回落與 alt 文字

頭像格寬 36px，帶 `aria-hidden="true"`——頭像是裝飾，旁邊的名稱才是身分。格子裡填什麼取決於 `avatarUrl`：

- 真值 URL 渲染帶 `object-fit: cover` 的 `<img>`；alt 文字是 `avatarAlt`，`avatarAlt` 為空時是 `name`（Vue 渲染 `avatarAlt || name`；Rust 的 `menu_identity_img_alt` 是同一個函式）；
- 空 URL，或瀏覽器載入失敗的 URL，渲染字母晶片：`name` 的第一個字元轉大寫，沒有名稱時是 `?`。失敗載入鎖存與 `HkAvatar` 及 `HkAvatarButton` 共用（`useAvatarImage`），且是按 URL 的，所以新的 `avatarUrl` 得到新的嘗試，而不是在這一列的餘生維持壞掉。

`name` 與 `subtitle` 各只在非空時渲染，所以空字串表示「沒有那一行」，而不是空的一行。比欄更長的名稱會省略號截斷；兩行都是 `white-space: nowrap` 配 `text-overflow: ellipsis`。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

失敗載入鎖存僅限 Vue，因為它是跨渲染存活的狀態：Rust 鏡像沒有逐實例狀態，只要 `avatar_url` 非空就渲染 `img` 分支，所以 Rust 形態裡的過期 URL 會一直顯示瀏覽器的破圖字形，直到宿主傳入不同的 URL。

## 徽章，以及空插槽帶

`#badges` 插槽渲染在 `div.hk-menu-identity-item__badges` 裡，那是副標題下方 2px 的換行 flex 列。放在那裡的晶片保留自己的尺寸與墨色；這一列只負責對齊與換行。

只要插槽被*提供*，包裝就存在，即使它什麼都沒裝——與提供但為空的 Vue 插槽完全相同，那會留一條帶內距的帶。在 Vue 裡插槽以存在性檢測（`slots.badges && …`），所以傳空函式仍會渲染包裝；在 Rust 裡提供 `badges: Some(…)` 也會渲染它，包括 `Some(empty_vnode())`。要完全沒有包裝，就略過插槽或傳 `None`。

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Vue 範例裡的晶片是 [Tag](./tag.md) 晶片。Rust crate 沒有那個元件的鏡像（它的 `Tag` 是不相關的舊版表面），所以 Rust 範例以 `span.hk-badge` 保留晶片外觀，那是函式庫徽章已在用的類別。

## 回落字母，逐位元

Vue 讀 `(name || "?").charAt(0).toUpperCase()`；Rust 的 `menu_identity_fallback_initial` 讀名稱的第一個 `char` 並轉大寫。對 ASCII 與 BMP 字母兩者一致，包括兩個引擎共有的展開情形（`"ß".toUpperCase()` 兩側都是 `"SS"`）。

它們在星界字元上不一致。JavaScript 的 `charAt(0)` 定址一個 UTF-16 碼元，所以以 emoji 開頭的名稱得到半個代理對，而 `toUpperCase` 讓它不變；Rust 的 `char` 是一個 Unicode 純量，所以鏡像顯示 emoji 本身。以組合標記或變異選擇符開頭的名稱行為相同：Vue 取一個碼元，Rust 取一個純量。回落晶片要緊時，請讓第一個字元是普通字母。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**屬性** — `MenuIdentityItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## 無障礙

- 這一列本身是 `role="presentation"`，也不綁任何處理器，所以它裡面沒有任何東西可聚焦，也沒有任何狀態被播報。需要「開啟帳號設定」的選單，會在旁邊放真控制項，而不是把這一列做成可點擊。
- 頭像格是 `aria-hidden="true"`，那意味著 `<img>` 上的 `alt` 永不被播報：螢幕閱讀器讀的是名稱行。`avatarAlt` 對「圖片在那個隱藏格之外被到達」的情形（複製貼上的 URL、右鍵選單的「開啟圖片」）仍值得設定，而它在空時回落到 `name`。
- 字母晶片是隱藏格裡的 `span`，所以它也不被播報——回落頭像永不會讀成名稱之後一個孤立的字母。
- 名稱與副標題是直欄裡的純 `span`，所以它們依序被讀（「Ada Lovelace, Owner」），除了版面之外沒有分隔符；請讓副標題維持為澄清用語，而不是第二個名稱。
- 徽章渲染在文字欄裡，而且*不*被隱藏，所以它們的文字（範例裡的晶片，或手寫字串）在副標題之後被播報。兩個短晶片讀得好；長字串不好。

## 相關元件

- [MenuActionItem](./menu-action-item.md) —— 這個身分區塊下方的互動列。
- [MenuSection](./menu-section.md) —— 把那些列分組在身分區塊下方的具名串。
- [NavItem](./nav-item.md) —— 導覽列，當所討論的列是目的地而不是身分時。
- [NavSidebar](./nav-sidebar.md) —— 現成的導覽帶，其列共用這一列的起點邊。
