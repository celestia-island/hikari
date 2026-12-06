---
title: 設定子區塊
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub 設定子區塊

`HkSettingsSub` 是設定卡裡具名的子區塊：一個帶選填 `h4` 標題的 `div`，後面是屬於那個子主題的任何控制項。它坐在 `HkSettingsGroup` 下一級——卡片承載區段的主題，子區塊承載它的一個面向（network 下的 proxy、notifications 下的 sound cues）——而它與 `SettingsHint` 屬於同一套詞彙，後者用於控制項下方的低調行。

- 當一張卡真的持有兩組標籤不同的控制項時用它。若兩串之間沒東西可區分，卡裡的普通段落就夠，而多一個標題只會拉長大綱。
- 它不是卡片：它在設定樣式表裡不畫自己的框，所以嵌在卡裡的子區塊讀起來像那張卡的一個區塊，而不是第二個盒子。
- 補齊的部分是卡片的 `SettingsGroup` 與解釋行的 `SettingsHint`。

## 匯入

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` 在 Vue barrel 以它自己與 `HSettingsSub` 匯出。Rust 一側 `SettingsSub` 是 **`theme::` 成員**：只有 `SettingsSubProps` 在 prelude。對著這棵樹編譯，自然的拼法失敗：

- `use hikari_components::theme::SettingsSub;` 加 `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`；元件區塊對著 prelude 的 props 集解析。
- `rsx! { theme::SettingsSub { … } }`，或模組別名加 `th::SettingsSub` → 在 `::` 的 `error: unexpected token`；區塊只接受裸識別字。

可用的形式是帶完整路徑的呼叫：在回傳 `VNode` 的輔助函式裡 `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })`，以 `{expr}` 子節點嵌進元素。而且因為每個範例都以萬用 `use hikari_components::*;` 開頭，後來對該名字的 `use` 被遮蔽，所以兩個失敗形式都無法靠重新匯入修好。

## 具名子區塊

`title` 是選填的，而區塊永遠渲染。非空標題時元件發出 `h4.hk-settings-sub-title` 然後是子節點；未設或空時沒有標題而區塊從第一個子節點開始。Vue 的測試是真值，鏡像是非空檢查——對宿主能實際傳的每個輸入結果相同。

標題級別就是這個元件的重點。組成 `SettingsGroup`（`h3`）→ `SettingsSub`（`h4`）的設定窗格，給輔助技術在對話框自身標題之下的兩級大綱，那才是讓長窗格可按標題而不是按 Tab 導覽的東西。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

Rust 卡片把兩個段落疊在 `VNode::Fragment` 裡，因為 `children` 是單一 `Element`，不是清單。Vue 卡片把它們當普通子節點傳。

## 嵌在卡片裡

正常用途是群組裡的子區塊，而那個組合正是真實設定卡的樣貌：前導句、一般控制項，然後每個面向一個具名串，各有自己的提示行。沒有東西強制那個嵌套——子區塊是純 `div`——但待在卡裡才是讓窗格間距規律的原因，因為樣式表規則是為那個嵌套寫的。

子區塊也能單獨用在非設定表面，因為它只是 `div` 加選填 `h4`。那就是嵌在別頁的偏好面板仍能取得具名細分而不必拉進整個對話框的方式。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

一個主題下兩個面向，其中一個帶提示——大綱裡的 h3/h4 對就是讀者跳躍其間的東西。Rust 一側為可讀性由下往上建；渲染出的樹是同樣的嵌套。

## 裸區塊與鏡像差異

沒有標題時子區塊仍發出它的 `div.hk-settings-sub` 包裝，那是宿主想要樣式表的子區塊間距而沒有可見標籤時該用的——一串屬於彼此但不值得印出名字的欄位。那種情況 Vue 只跳過 `h4`，永不是包裝，鏡像也一樣，所以盒模型在有標題與無標題的宿主之間穩定。

**[D]** 鏡像把 `settings_sub_node(title, children)` 作為純渲染器暴露在元件旁，好讓宿主在樹外建出完全相同的區塊。它也不附樣式表：`.hk-settings-sub*` 規則隨對話框與內容體所註冊的設定樣式表到達，所以在兩者都沒掛載的頁面上渲染的子區塊，看起來像帶 `h4` 的未上樣式 `div`。那是家族的打包事實，不是這個元件的缺陷，但它是唯一會讓單獨嵌入詞彙片段的宿主意外的事。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

兩張卡片都表明「未設」與「空字串」收合成同樣渲染，那對從變數內插標題的宿主要緊：它永不必特例處理 `""`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**屬性** — `SettingsSub`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 有標題時區塊渲染真 `h4`，在卡片 `h3` 之下一級，所以窗格有真正的兩級大綱。沒有標題時完全沒有標題——區塊於是對大綱毫無貢獻、只能作為內容到達，那是無名串的預期用法。
- 標題文字是原樣的 `title` 字串；沒有東西本地化它，所以翻譯過的介面必須在宿主翻譯。
- 元件不加角色、地標或 Tab 停靠點。它裡面可聚焦的一切來自子節點，而區塊本身永不取焦點、不播報忙碌狀態，也不干擾周圍的表單語意。
- 因為包裝是 `div`，子區塊不是地標：螢幕閱讀器無法把它當區域跳過去。標題是唯一的導覽手柄，那正是那一串有名字時該設標題的理由。
- `.hk-settings-sub*` 樣式隨設定樣式表出貨而不是隨這個元件，所以在設定表面之外的子區塊渲染成普通標記——結構優先，衣裝只給設定窗格。

## 相關元件

- [SettingsDialog](./settings-dialog.md) —— 這些區塊所填的窗格所在的視窗，也是帶來區塊類別所依賴之設定樣式表的元件。
