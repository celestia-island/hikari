---
title: 設定組
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup 設定群組

`HkSettingsGroup` 是設定窗格裡一組控制項所在的卡片：一個 `section` 元素，帶選填的 `h3` 標題，然後是呼叫方放進去的一切。它是設定表面的三個內容原語之一——其餘兩個是卡內具名區塊的 `SettingsSub` 與控制項下方低調行的 `SettingsHint`——而它被 [SettingsDialog](./settings-dialog.md) 以及任何直接掛載設定內容體的頁面使用。

- 設定窗格、偏好面板或逐區段頁面內容體裡的具名卡片。每個主題一張卡（「Network」、「Appearance」、「Notifications」），控制項在它下方。
- 卡內帶標籤的子區塊——「Network」下的「Proxy」——請用 `SettingsSub`；解釋某個控制項的那句話用 `SettingsHint`。
- 群組是呈現性的：它不存東西、不讀 context、不註冊自己的樣式，並可嵌在能接受 `div` 級區塊的任何東西裡。

## 匯入

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` 從 Vue barrel 以其全名與 `HSettingsGroup` 別名匯出。Rust 一側 `SettingsGroup` 是 **`theme::` 成員**：prelude 發布 `SettingsGroupProps`，永不發布元件。對著這棵樹編譯，看起來最顯而易見的拼法正是失敗的那個：

- `use hikari_components::theme::SettingsGroup;` 加 `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope`——區塊經由 prelude 解析，而那裡只有 props 型別。
- `rsx! { theme::SettingsGroup { … } }`（或 `theme as th` 別名後的 `th::SettingsGroup`）→ 在 `::` 的 `error: unexpected token`；區塊取裸識別字，不是路徑。

編譯得過的形式是呼叫路徑：在回傳 `VNode` 的輔助函式裡 `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`，並把該輔助函式以 `{expr}` 子節點嵌進真元素。注意每個範例頂端的萬用 `use hikari_components::*;` 無法被後來的 `use` 超越，所以沒有其他東西能修好那兩個失敗拼法。

## 具名卡片

`title` 是選填的。設成**非空**字串時卡片渲染 `h3.hk-settings-group-title` 然後是子節點；未設或空時完全沒有標題節點——盒子仍渲染，它只是從第一個子節點開始。那就是整個 prop 表面，而且刻意如此：元件給你卡片與標題級別，不是裡面東西的版面。

因為標題是 `h3`，由群組組成的設定窗格在第三級有真正的標題大綱，那才是讓螢幕閱讀器使用者能在主題之間跳躍而不是逐個控制項 Tab 的東西。`SettingsSub` 以 `h4` 延續那個大綱。

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

兩張卡片是同樣的 `section`、同樣的 `h3` 與一段文字。Rust 一側把子節點寫成 `children:`，因為 tairitsu 插槽是 `Element`，不是子節點清單。

## 無標題卡片

不設 `title`（或傳空字串）丟掉標題並保留框架。那是周圍窗格已帶區段標題時該用的形狀——作用中區段是「Network」的對話框不需要它底下每張卡都重複那個詞——或卡片是一串列的分組裝置而不是具名主題時。

空字串與未設在兩個實作都是同樣結果：Vue 在決定是否渲染 `h3` 時對標題做真值測試，而鏡像以 `!text.is_empty()` 過濾。所以從變數傳 `Some("")` 的宿主得到沒有標題而不是空標題，那是兩種可能契約裡較可預測的一種。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

嵌套展示預期的階層：一張無標題卡片持有內文加上具名子區塊。fragment 包裝是鏡像堆疊兩個兄弟的方式，因為 `children` 是單一 `Element`。

## 窗格中的組合與鏡像差異

群組是設定窗格所由組成的東西。實務上一個窗格讀起來像：每個主題一張卡，各有簡短前導句、控制項，以及需要解釋的控制項下方的 `SettingsHint` 行；一個主題有兩種受眾時（例如代理設定與憑證設定）卡內用子區塊。對話框不強制任何這些——它的窗格插槽渲染宿主產生的任何東西——但這套詞彙才是讓宿主不再用行內樣式重新發明同樣盒子的東西。

**[D]** 鏡像在三個小而記載的地方與 Vue 不同。有一個純渲染器 `settings_group_node(title, children)` 匯出在元件旁邊，好讓宿主在樹外建出完全相同的卡片（例如為視窗化清單），而不只經由掛載。標題閘門是明確的空字串檢查而不是真值測試，所以把空字串內插進 prop 的宿主在兩種語言都得不到標題。而元件在兩種語言都不附自己的樣式表；`.hk-settings-group*` 規則來自與對話框一起打包的設定樣式表，那意味著掛載群組卻**從不**掛載 `SettingsBody` 或 `SettingsDialog` 的頁面，得到標記但得不到衣裝。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

兩張卡片依軌道會呈現的順序，第一張帶子區塊與提示。拿掉 `SettingsSub` 與 `SettingsHint` 呼叫，你仍有兩張有效卡片——這套詞彙可組合，不是強制。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**屬性** — `SettingsGroup`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 卡片是真的 `<section>` 配 `<h3>` 標題，所以由群組組成的設定窗格有可導覽的結構，而不是一牆的列。無標題卡片沒有標題，那也意味著它對大綱毫無貢獻——那只在周圍標題已命名主題時才是預期用法。
- 標題文字原樣來自 `title`，而 section 上沒有其他無障礙名稱，所以標題就是螢幕閱讀器為該區域播報的東西。翻譯它是宿主的事；元件裡沒有任何東西本地化字串。
- 元件不加自己的角色、地標或 Tab 停靠點：它是普通區塊，而它裡面可達的一切來自子節點（`SettingsSub` 以 `h4` 延續大綱，提示是 `p`）。
- 因為卡片不帶互動表面，沒有東西可聚焦，也沒有東西會被播報為忙碌、展開或停用——需要那些狀態的宿主放控制項，不是放卡片。
- `.hk-settings-group*` 樣式隨設定樣式表到達，所以掛在設定表面之外的群組看起來像未上樣式的 `section`——在評判範例的外觀而不是標記之前值得知道。

## 相關元件

- [SettingsDialog](./settings-dialog.md) —— 託管這些卡片的視窗與軌道，也是出貨卡片類別所依賴的設定樣式表的元件。
