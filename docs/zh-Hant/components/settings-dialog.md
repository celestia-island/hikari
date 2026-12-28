---
title: 設定對話框
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog 設定對話框

`HkSettingsDialog` 是經典設定視窗：一個 [Modal](./modal.md)，內容體是左邊一列區段條目、右邊一個顯示作用中區段內容的窗格，帶穩定框架高度，好讓模態自己的捲動條永不與窗格的相爭。它是 `SettingsBody` 之上的薄包裝——內容體可在頁面裡掛載，對話框是同一個內容體在視窗裡——而放進窗格的兩個內容原語是 `SettingsGroup` 與 `SettingsSub`，配 `SettingsHint` 作為控制項下方的低調解釋行。

- 當設定不只一個區段、而使用者需要在它們之間移動又不失去底下頁面時用它。單一表單是普通模態；設定*表面*是這個。
- 768px 以下同樣的外殼翻成窗格上方一列區段標籤；想在手機上有設定**頁面**的宿主，在自己的路由裡渲染 `SettingsBody`，永不把這個對話框掛在那裡。
- Rust 鏡像是 `theme::` 元件：`SettingsDialog`、`SettingsBody`、`SettingsGroup`、`SettingsSub` 與 `SettingsHint` 全是 `hikari_components::theme` 的成員，而匯入一節說清楚那在圍欄裡要付什麼代價。

## 匯入

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Vue barrel 匯出整個家族與 `HkSettingsSection` 形狀。Rust 一側才是拼法要緊的地方：prelude 的名字是 **props** 型別（`SettingsDialogProps`、`SettingsBodyProps`、`SettingsGroupProps`、…），而元件本身住在 `theme::`，只能以完整限定路徑到達。對著這棵樹編譯替代方案：

- `use hikari_components::theme::SettingsDialog;` 之後 `rsx! { SettingsDialog { … } }` → `error: could not find SettingsDialog in this scope`；巨集經由 prelude 解析元件區塊，而 prelude 發布 `SettingsDialogProps`，沒有叫 `SettingsDialog` 的東西。
- `rsx! { theme::SettingsDialog { … } }` 與 `use hikari_components::theme as th;` 加 `th::SettingsDialog` → 在 `::` 的 `error: unexpected token`；區塊取裸識別字。
- 後來的 `use` 無法勝過每個範例開頭的萬用 `use hikari_components::*;`，所以沒有別名或重新匯入能修好它。

可編譯的形式是呼叫：`hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`，在回傳 `VNode` 的輔助函式裡呼叫，並把輔助函式以 `{expr}` 子節點嵌進元素。`SettingsSection` 是 crate 根再匯出處的普通資料結構，不需要路徑。

## 視窗、軌道與框架高度

`open` 受控、預設 `false`，關閉時渲染空 vnode；✕ 與覆蓋層按壓經由 `on_open_change(false)` 回來。`width` 預設設定標準的 `58rem`，而 `height` 描述窗格在其中捲動的**穩定外殼**——它的預設 `calc(70vh - 6.5rem)` 計入標題列加內距，而對話框把它寫成內容體根上的 `--hk-settings-height` 自訂屬性。因為框架高度穩定，模態內容體的捲動器保持閒置，而窗格是唯一的捲動條。

`sections` 是軌道，有序：每個條目有 `key`（也是作用中區段所追蹤的身分）、`label`、選填 `icon` 與 `disabled` 旗標。落點預設是**第一個可用**區段，永不是停用的，而停用或未知的 key 永不啟動——深連到鎖住的窗格會落在第一個可用區段，而不是開一個死的。窗格內容是一個插槽：Vue 渲染 `slots[activeKey]`，所以宿主每個區段 key 提供一個渲染器；Rust 鏡像取單一 `children` 元素而宿主切換它，因為那裡的作用中 key 是受控 prop。

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

沒有綁 `section` 時，鏡像每次渲染都解析作用中 key：這裡是 `appearance`，因為 `tokens` 停用而 `network` 只是第二。停用條目仍在軌道裡渲染，帶 `disabled` 與 `aria-disabled`，而它的按壓是空操作。

## 區段狀態、手機條帶與差異

選取在鏡像經由 `section` + `on_section_change` 受控，在 Vue 經由 `v-model:section`。軌道按壓發出 key 而宿主寫回；守衛兩側都套用，所以停用條目即使按壓溜過按鈕也無法被選。解綁 key 在 Vue 是「內部狀態」模式；在鏡像裡未綁定的 `section` 每次渲染只是重新解析到第一個可用 key。

`phone` 是外殼的版面分支。Vue 從 `useBreakpoint`（`window.innerWidth < 768`）推導並在 resize 時即時翻轉；鏡像沒有斷點鉤子，從宿主取答案——`settings_phone_layout(viewport_width)` 是要呼叫的純規則。手機上桌機軌道變成頂端條帶，而根得到 `data-phone` 屬性，那是樣式表直欄版面所鍵的；桌機上那個屬性完全缺席。

**[D]** 鏡像的差異，全都在這一波「沒有逐實例狀態、沒有計時器」的下游：沒有 `HkScrollContainer` 鏡像，所以軌道與窗格以行內樣式帶樣式表的視窗區節奏並用原生條捲動；窗格交換硬切而不是形變（沒有 `HkTransitionContainer`），而窗格在切換時不重設自己的捲動；手機條帶是普通的置中按鈕帶，因為 `HTabs` 沒有鏡像；而一個 `children` 元素取代 Vue 的逐區段插槽通道。對話框本身保持同樣的委派：標題、`width` 與 `contentClass="hk-settings-host"` 都交給鏡像 `Modal`。

```hikari rust
fn settings_window_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

手機卡片把區段釘在 `network`（已綁定且可用的 key，所以它勝過第一個可用預設），為輔助技術命名導覽，並要求更高的外殼。對話框其他一切不變——分支是宿主決定，不是媒體查詢。

## 內容原語：Group、Sub 與 Hint

三個詞彙元件刻意很笨：`SettingsGroup` 是帶選填 `h3` 標題的 `section`，也是控制項所在的那張卡；`SettingsSub` 是帶選填 `h4` 標題的 `div`，用於卡內具名區塊；`SettingsHint` 是控制項下方那一句低調文字的 `p`。它們的標題對文字都是選填的：Vue 在標題為假時跳過標題節點，鏡像在字串為空時跳過——空字串在兩者都渲染*沒有*標題。

它們都不存任何東西也不讀 context，所以可用在任何窗格、普通頁面，或依文案需要以任何順序互相嵌套。對話框不要求它們——它渲染窗格插槽產生的任何東西——但使用它們才是讓設定表面看起來像設定表面而不是表單堆的原因。

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

卡片正是 `children` prop 會帶進上面視窗的內容：標題為「Network」的群組、標題為「Proxy」的子區塊，以及它下方的提示。嵌套用 `VNode::Fragment`，因為三者都取 `children: Element`，而鏡像沒有給兄弟堆疊的插槽語法。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**屬性** — `SettingsDialog`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## 無障礙

- 視窗是鏡像 `Modal`：`role="dialog"`、`aria-modal="true"` 與取標題的 `aria-label`。這裡 `title` 預設空字串，所以請傳一個——沒有標題的設定視窗沒有無障礙名稱。
- 桌機軌道是 `<nav>`，從 `nav_label` 取無障礙名稱（是 prop，不是硬寫字串），所以螢幕閱讀器把它播報為「Settings sections」而不是匿名導覽區。沒有標籤時它仍是地標但無名。
- 軌道條目是真 `<button type="button">` 元素。作用中那個帶 `aria-current="true"`；停用那個帶 `disabled`、`aria-disabled="true"` 與提早返回的按壓處理器，所以它被播報、存在，且無法啟動。標籤是按鈕文字，圖示坐在 `aria-hidden` span 裡。
- 落點預設是第一個*可用*區段，所以鍵盤使用者抵達的窗格永不是死的；深連到停用或未知 key 會解析到同一個第一個可用區段，而不是顯示鎖住的窗格。
- 手機上導覽變成窗格上方同樣按鈕的條帶；分支由位置與接續它的面板宣告，而 `data-phone` 屬性只是呈現性的。
- 三個內容原語渲染 `section > h3`、`div > h4` 與 `p`。它們給窗格標題大綱，那才是讓長設定窗格可導覽的東西——請保留標題，不要把它們壓平成型式化文字。

## 相關元件

- [Modal](./modal.md) —— 這個對話框把寬度、✕、覆蓋層按壓、Escape 與焦點機制委派過去的視窗框架。
