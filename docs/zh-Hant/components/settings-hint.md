---
title: 設定提示
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint 設定提示

`HkSettingsHint` 是設定窗格裡控制項下方的小低調解釋行：一個 `p` 元素，那句話宿主否則會塞進標籤的提示或佔位。它是設定詞彙裡最小的成員——卡片用 `SettingsGroup`、具名區塊用 `SettingsSub`——它存在是為了讓「這個控制項為何存在」與「改了會怎樣」在窗格裡讀成普通散文，而不是藏在圖示後面。

- 用它放不屬於控制項標籤、又長到塞不進提示屬性的後果或警告：「Applies to every outgoing request」、「Requires a workspace restart」。
- 不要拿它當錯誤通道：提示是靜態文字，沒有即時區域也沒有狀態角色，所以驗證訊息屬於欄位自己的錯誤表面，不是這裡。
- 它刻意不是提示也不是彈出層——什麼都不開、什麼都不懸停、什麼都不可聚焦。

## 匯入

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` 從 Vue barrel 以它自己與 `HSettingsHint` 匯出。Rust 一側 `SettingsHint` 是 **`theme::` 成員**，只有 `SettingsHintProps` 在 prelude，所以直接拼法編譯失敗：

- `use hikari_components::theme::SettingsHint;` 加 `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope`——`rsx!` 對著 prelude 的 props 集解析元件區塊，那裡只有 props 型別。
- `rsx! { theme::SettingsHint { … } }`，以及別名形式 `use hikari_components::theme as th;` 加 `th::SettingsHint` → 在 `::` 的 `error: unexpected token`；元件區塊取裸識別字，不是路徑。

本頁可編譯的拼法是呼叫：在回傳 `VNode` 的輔助函式裡 `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })`，以 `{expr}` 子節點嵌進真元素。每個範例開頭的萬用 `use hikari_components::*;` 正是遮蔽任何後續重新匯入的東西，所以沒有別名能修好那兩個失敗形式。

## 控制項下方的一句話

元件只取一個 prop：`children`。它渲染 `<p class="hk-settings-hint">` 並在裡面放那個內容，別的沒有——沒有包裝 `div`、沒有圖示、沒有隱藏的即時區域節點。那就是整個 API 表面，而且刻意如此：提示是文字，而關於*哪段*文字的所有決定歸宿主。

那個類別把行放進樣式表的低調、較小字體。比一句話更豐富的東西——一個連結、一段範例程式碼、一對值——仍可當子節點用（段落是普通流內容），但發現自己把區塊放進提示的宿主，通常該改用 `SettingsSub`。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

兩張卡片是同樣的單一段落。在 Vue 文字是預設插槽；在鏡像是 `children`，那就是為什麼 Rust 卡片把它寫成具名欄位。

## 位置：欄位下方或區塊下方

提示屬於它所解釋的控制項之後、同一個區塊內，所以閱讀順序是控制項 → 後果。當好幾個提示累積在一串欄位下方時，那一串通常需要 `SettingsSub` 標題，好讓那組解釋有個名字；五句無標籤低調行的窗格，比兩串具名的窗格更難掃。

把提示放在控制項*之前*是另一種陳述——它變成區塊的前導句而不是欄位的註腳。兩者都有效；沒有效的是讓提示成為必要行為的唯一陳述位置，因為低調文字很容易被跳過。

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

那一對坐在同一個具名串裡，每個提示直接在自己的標籤下方——閱讀順序才是重點。Rust 卡片把標籤交給 `Input` 的 `label` prop——與 TSX 形態用的是同一個欄位元件。

## 文字、語氣與鏡像差異

提示刻意是單色的。沒有語氣 prop、沒有嚴重度、沒有圖示：樣式表的低調顏色是唯一訊號，而那句話必須承載意義。需要在窗格裡放警告的宿主，請用文字說出來（「Changing this restarts the workspace」），而不是期待元件上色——而若那個警告可付諸行動，它屬於那個動作旁邊，不是低調文字裡。

**[D]** 與 Vue 一側兩個已記載的差異。鏡像在元件旁附純渲染器 `settings_hint_node(children)`，好讓宿主在樹外建出完全相同的行，而它把子 vnode 原樣透傳而不是重新包裝文字。與詞彙其餘部分一樣，`.hk-settings-hint` 樣式隨對話框或內容體所註冊的設定樣式表到達——在兩者都沒掛載的頁面上渲染的提示是普通段落。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

兩張卡片展示兩種現實長度：一個子句，與一對句子。比那更長的東西在窗格裡讀起來像散文，大概該放在窗格所連結的文件裡。

<!-- api:start -->
## API

### Vue

### Rust

**屬性** — `SettingsHint`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 提示是沒有角色、沒有 `aria-live`、不可聚焦的 `<p>`。它在它所跟隨的控制項之後依文件順序被讀，那正是位置要緊的原因：在控制項之前被讀的提示解釋了錯的東西。
- 它沒有接成控制項的描述——沒有 `aria-describedby` 關係，也沒有 id 慣例。想讓螢幕閱讀器連欄位一起播報解釋的宿主，必須自己設 `aria-describedby`，並藉由包裝給提示包裝一個 id，因為元件不渲染 id。
- 因為文字只是靠樣式變低調，那句話在無障礙樹裡仍以全強度存在；低調是視覺處理，不是暴露決定。
- 不要拿它當錯誤或狀態通道：它沒有即時區域，所以換進去的訊息不被播報。驗證回饋屬於欄位自己的錯誤表面。
- 單一內容契約意味著宿主無法不小心放 `<button>` 進去並期待它被播報為動作——那會是段落裡的按鈕。區塊需要控制項時請改用 `SettingsSub`。

## 相關元件

- [SettingsDialog](./settings-dialog.md) —— 這些行所註解的設定視窗，也是註冊那個把低調字體給提示的設定樣式表的元件。
