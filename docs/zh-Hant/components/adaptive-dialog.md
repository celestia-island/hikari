---
title: 自適應對話框
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog 自適應對話框

`HkAdaptiveDialog` 是一份對話框契約配上兩種外殼：768px 以上它渲染 [HkModal](./modal.md)——置中的框架；在此以下則渲染停靠在底邊的 [HkDrawer](./drawer.md)，也就是手機底板。呼叫方只傳一個 `modelValue`、一個標題、一個頁腳與一個內容體，表面自己適應；遮罩、z 分帶、內容體滾動鎖、焦點處理與 Escape 全都來自當下掛載的內層元件，絕不在包裝器裡重新實作。

- 同一份表單或摘要必須在筆電與手機上都能用，而手機的答案確實是一塊底板而不是整頁時，用它。
- 包裝器是**外殼選擇器加上四道接縫**，不是第三種對話框：對話框寬度預設鏈、拖曳把手、自動跟隨內容體與視窗堆疊，全都仍屬內層元件管轄。
- 若設計要的是側面板，直接用 [Drawer](./drawer.md)；若表面永遠是置中框架，就用 [HkModal](./modal.md)——只有當手機版排版確實不同時，多付這道斷點的代價才值得。

## 匯入

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

Rust 形態是普通函式 `AdaptiveDialog(AdaptiveDialogProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，關閉的對話框什麼都不渲染。Vue 沒有的唯一 prop 是 `viewport_width`——它是鏡像對 Vue「即時讀取斷點」的替代（見第三節）。

## 一份契約，兩種外殼

分界是 `useBreakpoint().isMobile`，也就是 `width < 768`：剛好 768px 就已經是桌機對話框。包裝器所統一的有四件事：

- **內容體** —— 預設插槽餵給對話框的內容體或抽屜的內容體；
- **頁首** —— 在對話框上是標題列底下的子頁首帶；在抽屜上則由外殼自己組出 `title + slot`，因為 HkDrawer 的頁首插槽會*取代*它的標題 span；
- **頁腳** —— 在兩種外殼裡 `footer` 插槽都優先於 `footerActions`，與 HkModal 自身的優先序相同；HkDrawer 沒有 `footerActions` prop，所以包裝器在抽屜的頁腳帶裡渲染等價的小按鈕列；
- **關閉** —— `update:modelValue` 與 `afterLeave` 都從當下掛載的外殼轉發。

`mobileSize` 是抽屜在停靠軸上的長度，預設 `70vh`——這也是 HkDrawer 對底部面板的上限，所以更高的底板需要一個帶自己 `max-height` 的 `panelClass`。`panelClass` 只套用在手機面板上；桌機對話框沒有對應的鉤子（屬性也不會到達被 teleport 的面板）。

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

TSX 預覽顯示的是與當前閱讀視窗區相符的外殼，而且是即時選擇的。Rust 圍欄沒有傳 `viewport_width`，於是我採用 prop 的預設值 `1280.0`，上面的卡片便畫出**對話框**外殼——`div.hk-modal-root`，含內層 `Modal` 渲染的頁腳動作列——不管終端機視窗實際多大。這正是下一節的重點；下一個範例則明確要求底板。

`footerActions` 在兩種外殼裡都會渲染。在 Vue 上，它們是當下掛載的頁腳帶裡的 `HButton`。在 Rust 上，它們是 crate 自己的 `Button`，而按壓是無作用的（見下方「小差異」）。

## 斷點在 Rust 一側是 prop

**[D]** Vue 即時讀取視窗區：元件訂閱 `useBreakpoint()`，並在視窗跨過 768px 的當下重新渲染成另一種外殼。Rust 形態則改取 `viewport_width: f64`，並經純函式 `adaptive_dialog_mode` 解析——`>= 768.0` 是對話框，其餘（包括負數與 `NaN`）都是底板。沒有 resize 監聽器：對話框開著時跨過斷點的視窗**不會**被換殼——宿主自己量測、帶著新寬度重新渲染，下一次繪製才換到另一種外殼。預設是 `1280.0`，刻意取桌機寬，所以忘記傳 prop 的宿主得到的是框架，而不是意外的底板。

`adaptive_dialog_shell_class(mode)` 回傳各分支所畫的帶（`hk-modal-content` / `hk-drawer-panel`），`AdaptiveDialogMode::token()` 回傳 `"modal"` / `"sheet"` 的寫法——兩者都是純輔助函式，讓宿主能在不重新推導規則的情況下為自家文案分支。

`[D]` 在底板分支上，Rust 一列把 Vue 的全部五種動作變體直接對映到 `ButtonVariant`，`outline` 也包括在內。內層 `Modal` 鏡像在它自己的頁腳列把 `outline` 併入 `secondary`；包裝器不這麼做，所以同一個 `ModalAction` 可能因為是哪种外殼畫的而看起來不同。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

Rust 卡片把手機寬度開啟的對話框與兩種解析結果並列印出，所以它畫的是底板——`div.hk-drawer-panel.hk-drawer-bottom`——而 TSX 卡片則畫出它的視窗區解析出來的外殼。

## 值得知道的小差異

`closable`、`footerActions` 與內容體都是原封不動穿透。**不會**穿透的東西值得列出來，因為一個悄悄丟掉 prop 的包裝器，正是典型的對話框缺陷：

- `draggable` 會到達桌機對話框，在手機上被忽略（HkDrawer 沒有拖曳）；Rust 形態完全不鏡像它——`Modal` 鏡像沒有拖曳把手。
- Vue 的 `width` 只是對話框的事：抽屜在停靠軸上永遠取 `mobileSize`，側面板帶 `max-width: 85vw`，底部面板帶 `max-height: 70vh`。
- **`afterLeave` 有一個包裝器自己記載的 Vue 注意事項**：若離開過渡進行中時視窗區跨過斷點，內層過渡會在未觸發其 after-leave 鉤子的情況下卸載，所以那一次關閉既不轉發 `afterLeave`，也不做對話框的焦點回復。就資源而言這是乾淨的（popup handle 與滾動鎖在卸載時釋放），但在 shell 切換期間把焦點交接掛在 `afterLeave` 上的呼叫方不能依賴它。Rust 形態完全沒有 `afterLeave`——兩種外殼鏡像都沒有離開邊緣。
- `footerActions` 在 Rust 一側以資料形式傳入（`label` / `variant` / `loading` / `disabled`）；按壓是無作用的。頁腳必須起作用的 Rust 對話框，請傳 `footer` 插槽；它在兩種外殼裡都優先於 `footer_actions`，與 Vue 完全一致。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**屬性** — `AdaptiveDialog`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## 無障礙

- 無障礙契約是所掛載外殼的。桌機分支是對話框的 `role="dialog"` + `aria-modal="true"` + 取目標題的 `aria-label`；手機分支是抽屜的面板，`role="dialog"`，`aria-modal` 跟隨 `overlay`，`aria-label` 取目標題。因為包裝器從不設定 `overlay` prop，抽屜永遠以 `overlay: true` 建立，所以手機對話框永遠被宣告為模態。沒有 `title` 的對話框在兩種外殼裡都是乙個**無名**表面——請傳一個。
- Escape、✕、遮罩與 Tab 循環都取決於內層元件的行為：對話框鎖住 Tab 並在關閉時回復焦點，抽屜把 Tab 鎖在面板內。包裝器不加自己的按鍵處理。
- **[D]** 包裝器不給任何一種外殼傳與 `panelClass` 無關的內容體內距、`padding` 鉤子或 `surfaceTitle`：唯一的命名通道是 `title`，因此對話框的 `aria-label`／堆疊標籤永遠等於可見標題。
- 互動中途換殼會搬動整棵子樹；因為包裝器把焦點工作轉發給外殼，上述「只在離開時」的注意事項就是焦點可能被跳過的唯一地方。當視窗區可能在其下改變時，不要把無障礙流程（焦點交接給某個欄位、播報）建立在 `afterLeave` 上。
- 在 Rust 一側兩種外殼都不附焦點陷阱，所以宿主必須自己放置與回復焦點——包裝器完全繼承了這個缺口。

## 相關元件

- [Modal](./modal.md) —— 桌機外殼，也是表面不需要自適應時該用的元件。
- [Drawer](./drawer.md) —— 手機外殼，也是刻意要讓面板停靠到側邊時該用的元件。
- [ConfirmDialog](./confirm-dialog.md) —— 短確認，在任何寬度都維持緊湊框架。
- [ProgressDialog](./progress-dialog.md) —— 同一個框架上的不可關閉進度視窗。
- [Popover](./popover.md) —— 本身就已經會切換成手機底板的錨定層。
