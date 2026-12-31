---
title: 面部外殼
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell 面部外殼

`HkFaceShell` 是每個應用面掛載外觀的唯一框架：一條頁首帶、一列帶選填側欄（或行動端抽屜）的內容列、一個內容區——它要嘛在有內距的視窗區內捲動（**document** 模式），要嘛把整塊區域交出去自己管理（**stage** 模式）——一條固定頁腳帶，以及最後渲染的覆蓋插槽。`HkAdminShell` 是釘在 document 模式的這個外殼；自己擁有動作列的主控台，或自己擁有內容生命週期的畫布，直接消費這個元件。

- 當面是舞台——2D 畫板、3D 場景——或者當面自帶動作列、不該繼承管理包裝器通道時，直接消費它。
- 當頁面是普通的已記載主控台時，消費 [AdminShell](./admin-shell.md)：同一個框架，外加上動作列接線，以及刻意沒有 stage 模式。
- 這個框架在兩種語言裡都**不附自己的樣式表**：它渲染宿主的管理工具類別與幾個 `hk-` 版面鉤子，所以不帶那套外觀樣式表的宿主，得到的是結構而沒有門面。

## 匯入

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` 與它的插槽負載型別（`HkFaceShellSlots`、`HkFaceShellHeaderSlot`、`HkFaceShellSidebarSlot`、`HkFaceShellUserPanelSlot`、`HkFaceShellFooterSlot`）都在 Vue barrel 裡，所以宿主包裝器可以對照它們標註自己的 `slots` 物件，得到逐插槽的參數檢查。在 Rust 一側，`FaceShell` 是 **crate 根**元件且 props 在 prelude 裡；模式列舉是 `FaceShellContentMode`，軌道樣式列舉是 `FaceShellRailStyle`，兩者也都在 crate 根。

## 文件模式與舞台模式

`content_mode` 選的是內容*周圍*的宿主，不是內容本身：document 模式下內容舞台被包在內距包裝裡的捲動視窗區（`overflow: auto`），所以面替你捲動頁面；stage 模式下舞台裸渲染，由面擁有捲動、畫布與浮動層。舞台本身在兩種模式裡相同——有 `content_key` 時它走家族交叉淡入，所以換頁會溶解；沒有時插槽直接渲染。

`content_padding` 只在 document 模式，套在視窗區裡，所以卡片陰影永遠不會在邊緣被裁掉。`content_bleed_on_mobile` 是逐頁的畫布選擇啟用：在斷點以下，內距的水平一半被拿掉而垂直淨空保留；掃描器無法安全改寫的內距值回落到原值。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

document 卡片是普通主控台頁面：帶內距、可捲動，並帶 key 好讓路由變更交叉淡入。Vue 裡的插槽是收到密度負載的函式；在鏡像裡插槽是元素，所以宿主從自己的 props 讀密度。

## 覆蓋插槽，以及舞台模式為何存在

舞台模式正是這個元件存在的差別。畫板、畫布或 3D 場景必須填滿外觀下方的區域，沒有內距包裝，也沒有框架自己的捲動視窗區——場景兩者都自己管，因為在繪圖表面上的滾輪應該縮放，而不是捲動頁面。傳 `contentMode: FaceShellContentMode::Stage`（Vue：`contentMode="stage"`）會丟掉兩個包裝，直接把內容舞台渲染在 main 元素裡。

`overlays` 在頁腳帶之後、於外殼根內渲染，所以面擁有的浮動層——工具盤、小地圖、輕提示堆疊——坐在框架自己的各條帶之上，不必 teleport 到任何地方。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

那個圍欄裡有兩個名字要注意：`content_mode` 是鏡像對 Vue 的 `contentMode` 的拼法，而列舉變體是 `FaceShellContentMode::Stage`。覆蓋插槽是 `Option<Element>`，所以需要 `Some(…)`。

## 側欄、抽屜與軌道

側欄是選填的，有兩種生命。桌機上它以 `sidebar_width`（預設 `224px`）渲染成 `<aside>`，設了 `sidebar_collapsed` 時整個隱藏；行動端（低於 `mobile_breakpoint`，預設 `1024`）它移進 `Drawer`，由宿主經由 `mobile_open` 開啟、並經由 `on_mobile_open_change` 聽回。`nav_title` 為抽屜命名，`drawer_panel_class` 為它的面板加上作用域鉤子，而 `user_panel` 是抽屜的頁腳。

`sidebar_collapsible` 選擇啟用圖示軌道能力：一個 `aside.hk-sidebar-rail-host`，帶軌道面板、交叉淡入世代與切換器，並以 `sidebar_collapsed_width`（預設 `56px`）作為軌道寬度。Vue 用 `useSidebarRail`（懸停停留、寬限、Escape、釘住）驅動那個幾何；鏡像鏡像幾何，並把這台機器的輸入作為 props 與回呼攤開——`rail_style`、`peeking`、`pinning`，以及指標／按鍵邊緣。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

Vue 卡片從插槽負載讀它的密度（`collapsed`、`peeking`、`inDrawer`）；Rust 卡片在自己那一側有同樣的值（`rail_style`、`peeking`，以及它餵入的寬度），因為鏡像的插槽是元素，帶不了參數。

## 狀態、視窗區與已記載的差異

`viewport_width` 是鏡像對 Vue 即時量測的答案：`0.0` 表示「還沒量」，讀作桌機，所以首次繪製永遠不會閃出行動端抽屜，之後由宿主餵入量到的寬度。Vue 則改為量測即時視窗，把首次繪製鎖在桌機好讓 SSR 與用戶端一致，並以 `data-shell-booting` 標記掛載前的視窗，好讓 CSS 把被擠壓的側欄擋在手機畫面之外。

**[D]** 其餘差異，如鏡像自己的檔頭所陳述：軌道機器歸宿主（停留、寬限、Escape、釘住是受控 props 加回呼）；軌道交換與切換由它們的手足鏡像組成，而交換把世代當成普通 `Element` 取，所以作用域的 `{ rail }` 參數沒有了；作用域插槽變成受控狀態（`sidebar` / `user_panel` 是元素，密度來自 props）；`contentKey` 在 Vue 接受數字，這裡接受 `String`（宿主自己格式化，值只是身分）；行動端抽屜沒有 teleport（面板在它的樣式表裡是 `position: fixed`）；而 `transitions` 的 `onTransitionend` 鉤子沒有可移植的對應物，所以釘住面板的宿主是自己結束釘住視窗。

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

設了 `mobile_open` 的 390px 視窗區就是手機形狀：桌機側欄不見了，而抽屜（標題「Navigation」）承載導覽。旗標是受控的，所以在抽屜裡想要關閉它的按壓，會以 `on_mobile_open_change(false)` 回來。

## 響應式內容邊距

不傳 `contentPadding` 的殼渲染自己的響應式幾何：上下留白 `1.5rem`，左右內容邊距跟隨視口——`clamp(16px, 4vw, 128px)`，從手機的 16px 下限增長到大螢幕的 128px。每條內容邊緣還帶一根拖拽軌：拖動任一根即為這台裝置設定同一個手動寬度——左右兩條內容邊距一起變動並保持相等——即時鉗制在 `[16px, min(128px, 10vw)]`（寬螢幕上儲存的值隨視口變窄而收縮），以這個單一值持久化進主題儲存，雙擊任一軌道、或在軌道聚焦時按 Delete/Backspace 即恢復公式預設。軌道是真正的 separator：方向鍵移動它（Shift 步進更大），共用的目前寬度就是 separator 的值。軌道按側命名以便輔助技術讀取，separator 的值帶 px 單位，聚焦軌道按 Delete/Backspace 即復位這條共用邊距。

懸停、鍵盤聚焦（focus-visible）或拖動任一側軌道，會同時點亮鏡像成對的兩側：兩條軌道的把手與兩側共用的 [EdgeGlow](./edge-glow.md) 畫師一起亮起，在兩側內容邊緣內側暈出淡淡的內發光（不會只亮單側），拖動時兩條內容邊緣同步移動。軌道與發光只存在於桌面文件版面：手機保留公式的 16px 下限、不帶任何 chrome；舞台（stage）面完全自有幾何；傳了顯式 `contentPadding` 的殼按字面採納、永不渲染軌道——顯式 padding 是宿主的裁決。`contentPaddingAdjustable`（預設開）供想要響應式 padding 但不要拖拽 chrome 的宿主關閉。Delta [D]：Rust 鏡像渲染同一響應式 padding 公式，但拖拽軌、手動寬度與內發光是 Vue 執行期 chrome，鏡像不再現。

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
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**屬性** — `FaceShell`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## 無障礙

- 框架渲染真正的 `header`、`main` 與 `footer` 元素，所以當框架是頁面的頂層版面時，這些帶成為 `banner` / `main` / `contentinfo` 地標；把它嵌在 article 或 section 裡則限定它們的作用域。
- 側欄是 `<aside>`——只有具名時才是 `complementary` 地標——所以裡面的導覽應該帶標題，或 nav 本身該有標籤。軌道宿主保留同樣的 `aside` 元素。
- 行動端抽屜是鏡像的 `Drawer`：它擁有面板的模態行為，而這個框架只擁有何時掛載它。因為 `mobile_open` 是受控的，忘記把旗標寫回去會讓抽屜開在內容之上。
- 漢堡選單不由框架畫；`header` 插槽收到 `showHamburger` / `onHamburger`，而宿主在那裡渲染的控制項擁有自己的無障礙名稱（Vue：`Header` 的切換器有自己的標籤）。
- 頁腳帶以工具列的 z-index 固定。保留它的高度——填滿 `footer` 插槽，或明確給 `footer_height`——才是讓最後幾列內容能在它上方到達的辦法。
- 框架不帶自己的焦點管理：焦點順序跟隨 DOM（頁首、側欄／抽屜、內容、頁腳），而抽屜自己的陷阱是唯一存在的模態行為。

## 相關元件

- [AdminShell](./admin-shell.md) —— 釘在 document 模式的這個框架，帶管理動作列通道，且沒有 stage 模式。
