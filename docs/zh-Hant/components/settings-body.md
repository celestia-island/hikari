---
title: 設定內容體
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody 設定內容體

`HkSettingsBody` 是沒有視窗的分區設定外殼：左邊一列區段條目、右邊一個顯示作用中區段的窗格，宿主可以把它掛在自己的頁面、路由或抽屜裡。它就是 `HkSettingsDialog` 包進 [Modal](./modal.md) 的那一塊，所以頁內嵌入的表面與對話框共用一個實作——宿主團隊以前每個應用手搓的形狀（「經典設定視窗」解剖）現在是一個元件。

- 當設定值得自己的頁面或路由時用它——手機設定畫面、工作區偏好頁——而對話框會是錯誤容器。要視窗就掛對話框；不要自己把這個內容體包進模態。
- 手機解剖是另一回事：家族斷點以下軌道移到頂端變成可水平捲動的條帶，而窗格跟著它，所以嵌在頁面裡的內容體得到與對話框相同的響應式外殼。
- 它對內容是呈現性的——一個窗格，沒有逐區段儲存。窗格裡放什麼的詞彙是 `SettingsGroup` / `SettingsSub` / `SettingsHint`。

## 匯入

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` 從 Vue barrel 以那個名字以及 `HSettingsBody` 出貨，連同 `HkSettingsSection` 形狀。Rust 鏡像是 **`theme::` 成員**：`SettingsBodyProps` 與 `SettingsSection` 由 prelude 發布，`SettingsBody` 不是。失敗的拼法，對著這棵樹編譯：

- `use hikari_components::theme::SettingsBody;` 加 `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`，因為元件區塊對著 prelude 的 props 集解析。
- `rsx! { theme::SettingsBody { … } }`，以及別名的模組（`use hikari_components::theme as th;` 加 `th::SettingsBody`）→ 在 `::` 的 `error: unexpected token`；區塊要裸識別字。

編譯得過的形式——本頁每個圍欄所用的那個——是函式呼叫：在回傳 `VNode` 的輔助函式裡 `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })`，並以 `{expr}` 子節點嵌進手建的元素。每個範例開頭的萬用 `use hikari_components::*;` 無法被後來的 `use` 超越，所以任何別名都修不好那兩個失敗形式。

## 軌道、區段與選取

`sections` 必填且有序：每個條目是 `{ key, label, icon?, disabled? }`。Vue 的 `icon` 是元件並在軌道裡以 16px 渲染；鏡像的 `icon` 是 `Option<Element>`——宿主所建的 vnode——因為 tairitsu 的插槽是元素，不是渲染函式。停用的條目會渲染但不能被啟動。

選取是受控通道。在 Vue 裡 `section` 是 `v-model:section`：綁它，宿主每次按壓都聽到 `update:section`；不綁，元件在內部保持狀態。落點預設是**第一個可用**區段——永不是停用的——而 Vue 的 watcher 是立即的，所以已經深連到 `section="network"` 開啟的宿主勝過那個預設。停用或未知的 key 永不被啟動：深連到它們會落在第一個可用區段，而不是鎖住的窗格。

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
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
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

兩張卡片走同一扇門：綁定的 key 命名窗格。Vue 為每個區段 key 提供一個渲染器，而內容體挑 `slots[active]`；鏡像取單一 `children` 元素，所以 Rust 宿主自己切換窗格內容——它本來就擁有 key，因為那裡 key 是受控 prop。

## 窗格與捲動契約

窗格是內容體唯一的捲動器，而桌機軌道獨立捲動。Vue 把兩者都實作成 `HkScrollContainer`：覆蓋捲動條外觀取代原生條，軌道選擇啟用選擇提示（被捲出軌道帶的作用中條目點亮羽化主色邊緣），而切換區段把窗格重設到頂端——抵達半捲的窗格讀起來像壞掉的頁面。對話框裡模態內容體自己的捲動器被宿主傳的高度規則數學地弄閒置，所以正好一條捲動條。

手機分支由家族斷點驅動：斷點以下軌道變成頂端一條可水平捲動、帶邊緣淡出的標籤條，讓作用中標籤留在視野裡，並渲染同樣的停用狀態，而窗格坐在它下方留小間隙。根只在該分支帶 `data-phone`，而樣式表的直欄版面鍵在那個屬性是否存在。

**[D]** 在鏡像裡，軌道與窗格以行內樣式帶樣式表的視窗區節奏而不是經由 `HkScrollContainer`（這一波沒有那個鏡像）並用原生條捲動；窗格交換硬切而不是形變，而窗格在切換時不重設自己的捲動；手機分支由宿主經由 `phone` prop 決定（`settings_phone_layout(viewport_width)` 是純規則）而不是即時量測；而手機條帶是普通的置中按鈕帶，因為 `HTabs` 沒有鏡像。那些是 Rust 宿主必須據以行動的四個差異；其他一切——作用中區段的解析、軌道類別、`aria-current` / `aria-disabled` 屬性——都一對一鏡像。

```hikari rust
fn settings_body_phone() -> VNode {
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
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

卡片問純輔助項 390px 視窗區是不是手機，所以宿主在開啟或 resize 時會做的同一個決定在範例裡看得見；未綁定的 `section` 接著解析到 `general`，第一個可用 key。

## 獨立嵌入與對話框

內容體刻意可不用視窗。在頁面上它不擁有自身之外的任何東西——沒有覆蓋層、沒有高度契約——所以宿主自己的版面決定它可以長多高；在鏡像裡 `style` 是根上的自由格式字串（在 Vue 是屬性穿透，那是對話框傳 `--hk-settings-height` 的方式）。對話框的貢獻正好是那個高度：一個穩定的框架，其預設 `calc(70vh - 6.5rem)` 為標題列與內距留空間，所以模態內容體永不捲動而窗格總是捲動。

嵌入之前還有一個 Vue 側機制值得知道：內容體把已安定的窗格交換轉發成家族的樣式表協定事件（`hk-stepflow-swap`），`HkModal` 把它變成一次框架重新量測。在頁面上，沒有模態祖先在聽，而那事件哪裡都不冒泡——無害，但它解釋了為什麼短區段開啟高區段時對話框的樣式表正確地長大，以及為什麼在內容體周圍自建框架的宿主必須自己重新量測。

`nav_label` 是桌機軌道的無障礙名稱——請傳它，既為地標也為手機上的平行條帶，那取同一個字串。

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

嵌入的卡片以 `style:` 釘住自己的高度而不是對話框的 `--hk-settings-height`，那是頁內嵌入內容體所取的形狀：宿主擁有盒子，內容體擁有軌道與窗格。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:section` | `string` |

### Rust

**屬性** — `SettingsBody`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## 無障礙

- 桌機軌道是由 `nav_label` 命名的 `<nav>`；沒有那個 prop 時它仍是導覽地標但無名，所以頁面上有好幾個導覽的設定表面會含糊。手機上條帶取同一個名稱。
- 條目是真 `<button type="button">` 元素：作用中那個帶 `aria-current="true"`，停用那個帶 `disabled` 加 `aria-disabled="true"`，而它的處理器在發出前返回。軌道圖示坐在 `aria-hidden` span 裡，所以標籤就是名稱。
- 作用中區段被解析到第一個*可用*條目，所以鍵盤或螢幕閱讀器使用者落進的窗格永不是鎖住的，而深連到停用或未知 key 會解析到同一個可用條目，而不是呈現死窗格。
- 窗格本身不帶角色也不帶名稱；宿主在裡面渲染的任何東西應該以標題開頭（`SettingsGroup` 的 `h3` 是預期的那個），好讓內容有自己的結構。
- Vue 在區段切換時重設窗格捲動，並讓作用中手機標籤保持捲進視野；鏡像兩者都不做，所以在 Rust 表面切換窗格的宿主應該重設自己的捲動位置。
- 內容體裡除了按鈕上 `aria-current` 的移動之外，什麼都不播報區段變更；想讓變更被說出的宿主應該把焦點移進新窗格的標題。

## 相關元件

- [SettingsDialog](./settings-dialog.md) —— 包住這個內容體的視窗，以及穩定框架高度與模態關閉契約所在之處。
