---
title: 管理外殼
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell 管理外殼

`HkAdminShell` 是這個函式庫通用外殼的管理端樣貌：一個滿高的框架，帶頁首帶、選填的桌機側欄（或行動端抽屜）、自帶內距的滾動內容區，以及給狀態條用的固定頁腳帶。它是 **document** 模式下 `HkFaceShell` 的一層薄包裝——所有結構性的東西都在內層外殼裡，而這個元件只多加一樣東西：它的頁首插槽所讀取的動作列通道。

- 當主控台頁面需要整套已記載的框架時用它：上方外觀、側邊導覽、一個滾動內容區、底部一條狀態帶。
- 自帶動作列的面，或自行管理內容生命週期的畫布／3D 舞台，則直接消費 `FaceShell`——這就是 stage 模式在這裡不是 prop 的原因。
- 框架內的各條帶都是普通元件：`header` 插槽通常放 `AdminHeader`，`footer` 插槽通常放 `StatusBar`，側欄則放主控台所用的任何導覽。

## 匯入

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` 與 `HkFaceShell` 都在 Vue barrel 中，並附上宿主包裝器可以據以標註型別的插槽負載型別（`HkFaceShellSlots`、`HkFaceShellHeaderSlot`、…）。在 Rust 一側，`AdminShell` 是 **crate 根**元件且 props 在 prelude 裡，所以 `rsx!` 區塊寫法可用。它的模組同時重新匯出內層外殼（`FaceShell`、`FaceShellProps`、`FaceShellContentMode`、`FaceShellRailStyle`）與內距掃描輔助函式，與 Vue 模組從同一處匯出的東西相對應。

## 框架、插槽，以及包裝器唯一增加的東西

框架是內層外殼的：一條頁首帶、一個放著側欄與滾動主區的內容列，以及一條由宿主填充的固定頁腳帶。它的插槽是 `header`、`sidebar`、`user_panel`（抽屜頁腳）、`content`、`footer` 與 `overlays`。在 Vue 裡每個插槽都是帶作用域的函式——`header` 收到 `isDesktop`、`showHamburger`、`compact`、`onHamburger`、`onOpenDrawer`，並（經由這個包裝器）收到 `actions`；`sidebar` 收到 `collapsed` / `onNavigate`，在抽屜副本上另收 `inDrawer`。在鏡像裡插槽是 `Element`，所以宿主從自己的 props 讀密度，並透過 `on_mobile_open_change(false)` 而不是注入的 `onNavigate` 來關閉抽屜。

Vue 包裝器增加的是動作列：它呼叫 `provideActionBar()`，並把已註冊的動作以扁平 vnode 清單、按插槽順序交給頁首插槽。**[D]** 這條通道無法鏡像——在這個 tairitsu 版本裡，provide/inject store 是渲染作用域的鉤子——所以鏡像的 `header` 插槽收不到 `actions` 參數，而 Rust 宿主必須直接把自己的動作簇傳進它自己的頁首元素。中央區是同一件事的另一面：Vue 的外殼讀取上方提供的動作列並轉發 `center`，鏡像則只是在 `AdminHeader` 上取 `center`。

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

兩張卡片描述同一個框架。Vue 卡片把頁首交給 `HkAdminHeader`、頁腳交給 `HkStatusBar`，因為這兩條帶就是給它們用的；Rust 卡片用單純的標記保持同樣的插槽邊界，因為鏡像裡每個插槽都只是一個元素。

## 受控狀態契約

Vue 外殼把行動端抽屜旗標與它的軌道機制（窺視停留、寬限、釘住）留在元件內部。鏡像做不到——在這個 tairitsu 版本裡，逐實例的 signal 會隨每次渲染重新配置——所以內層外殼原本存的東西在這裡全是**受控 prop**：`mobile_open` 配 `on_mobile_open_change`、`sidebar_rail_style` 配 `on_sidebar_rail_style_change`、`peeking`、`pinning`，以及由宿主餵入的 `viewport_width`。軌道的指標與按鍵邊緣以 `on_rail_pointer_enter` / `_leave` / `_move` 與 `on_rail_keydown` 露面，所以想要懸停窺視行為的宿主是實作這台狀態機，而不是分叉整個框架。

有兩個尺寸 prop 對每個宿主都有關係：`viewport_width`（預設 `0.0`，意思是「還沒量」，讀作桌機，所以首次繪製永遠不會閃出抽屜）與 `mobile_breakpoint`（預設 `1024`）。內層外殼由這一對決定桌機或抽屜，而 Vue 一側則改為量測即時視窗、並把首次繪製鎖在桌機，好讓 SSR 與 hydration 一致。

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

宿主寫回去的就是軌道樣式與抽屜旗標；框架裡沒有任何東西會保存它們，所以要在重新載入後記住收合狀態的主控台，得自己儲存這個值。Vue 卡片把 `sidebarRailStyle` 綁成單向 prop。這條通道由內層外殼宣告與發出，而不是由這個包裝器，所以在 `HkAdminShell` 上寫的監聽器不會通過型別檢查（vue-tsc 會以「does not exist on type …」拒絕那裡的 `onUpdate:sidebarRailStyle`）。需要聽到這次切換的宿主，要嘛去找內層外殼與它的通道，要嘛保留包裝器並把 prop 當成自己設定的狀態；鏡像把同樣的分割寫成一個 prop 加上 `on_sidebar_rail_style_change`。

## 內容模式、內距與面本身的差異

包裝器宣告了 `contentMode` prop，儘管管理端樣貌按定義就是 document 模式：這個宣告存在的目的，是讓一個寫錯的 `content-mode="stage"` 屬性無法穿透到內層外殼（在那裡它*是* prop）並悄悄翻掉框架。在鏡像裡根本沒有這個 prop——投影把 `content_mode` 釘在 document——這是以更強的路徑得到同樣的保證。

`contentPadding` 套用在內層包裝器上，而不是滾動容器上，所以卡片的陰影永遠不會在視窗區邊緣被裁掉。`contentBleedOnMobile` 是畫布頁的逐頁選擇啟用：在斷點以下，內距的水平一半被拿掉，而垂直淨空保留；掃描器無法安全改寫的內距字串（單獨的 CSS 全域關鍵字、註解、反斜線轉義、`!important`、不平衡的函式或引號）則回落到原值，而不是冒險寫出一條瀏覽器會整條丟掉的宣告。`contentKey` 讓內容走過家族交叉淡入，所以換頁是溶解而不是硬切。

**[D]** 已記載的差異，簡述：`sidebarPeekDelay` 與 `sidebarPeekGrace` 隨著窺視狀態機一起退役（轉發的毫秒值什麼都配置不了，因為停留計時器住在未被鏡像的 `useSidebarRail` 裡）；動作列通道如上所述消失；`onSidebarRailStyleChange` 經由包裝器保留其意義；而 `contentMode` 不是 prop，因為這個樣貌*就是* document 模式。框架也帶有外殼自己的 `data-*` 鉤子——`data-shell-booting` 在 Vue 裡是為掛載前的斷點閘門而存在，在鏡像裡則沒有意義，因為寬度從第一次繪製起就是 prop。

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

這張卡片讓一個偏畫布的頁面選擇啟用手機溢出，並明確保留頁腳帶的高度，那正是「宿主在框架外釘自己的固定條」這個 prop 存在的場合。沒有頁腳插槽也沒有這個 prop 時，什麼都不會保留。

不傳 `contentPadding` 時，幾何交給內層殼的響應式內容邊距——左右邊距跟隨視口、每條內容邊緣各帶一根拖拽軌；見 [FaceShell](./face-shell.md)。顯式 `contentPadding` 仍是宿主的字面裁決、不帶任何 chrome；上文各段描述的是顯式形態。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**屬性** — `AdminShell`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 無障礙

- 框架在它所組出的各區之外渲染真正的 `header`、`main` 與 `footer` 元素，所以當外殼就是頁面的頂層版面時，這些帶會成為 `banner` / `main` / `contentinfo` 地標；把它嵌在 article 裡則會限定它們的作用域。
- 側欄是 `<aside>`（或是包著其中一個的軌道宿主包裝）——只有在具名時才是 `complementary` 地標，所以裡面的導覽應該用標題開場，或 nav 本身該帶標籤。
- 行動端抽屜是真正的 `Drawer`，帶自己的焦點與關閉行為；框架只決定何時掛載它。`mobile_open` 由宿主控制，所以忘記把旗標寫回去的宿主會讓抽屜留在遮幕後面開著。
- 頁首插槽所渲染的漢堡選單來自插槽自己的控制項（`showHamburger`）——框架不畫它，所以這個開關的無障礙名稱是頁首的責任（`AdminHeader` 為它自己的按鈕提供一個）。
- 頁腳帶是 `position: fixed`，z-index 與工具列相同，所以滾到它底下的內容在視覺上會被蓋住；保留這條帶的高度（填滿 `footer` 插槽，或明確給 `footer_height`）才是讓最後幾列仍可到達的辦法。

## 相關元件

- [AdminHeader](./admin-header.md) —— 放進這個外殼 `header` 插槽的三區頂列，帶行動端漢堡選單與使用者下拉層。
