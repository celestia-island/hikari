---
title: Drawer 抽屜
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer 抽屜

`HkDrawer` 是停靠視窗：一個面板從四邊之一滑入，罩在變暗、模糊的背景之上。它攜帶與 [HkModal](./modal.md) 相同的視窗文法——帶 ✕ 的標題列、可捲動的內容體、選填的頁腳帶、焦點陷阱、Escape 與遮罩關閉、一筆 back 手勢的歷史記錄——但它的幾何來自所停靠的邊，而不是置中框架。

- 當表面是**側軌**（導覽、篩選、清單旁的詳情面板）或一塊刻意不該像對話框的**底板**時用它——設定面板、留言串、一組篩選。
- 當任務應該讀起來像一次中斷時用 [Modal](./modal.md)；當底部底板是置中對話框在*手機*上的答案、而不是每個寬度都想要的形狀時，用 [AdaptiveDialog](./adaptive-dialog.md)。
- `side="bottom"` 是這個家族的手機底板形態：它停靠在共用的底板間隙上，封頂於家族的視窗區公式，並把 home bar 安全區疊進它的頁腳。側邊停靠（`left` / `right`）在手機上仍保留桌機幾何。

## 匯入

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 形態是普通函式 `Drawer(DrawerProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而關閉的抽屜什麼都不渲染。`HkPad` 是 crate glob 之外的唯一 prop 型別——它住在 `hikari_components::utils`，不在 prelude。

## 側邊、尺寸與覆蓋層

`side` 取 `left` / `right`（預設）/ `top` / `bottom`。`size` 是面板**沿停靠軸**的長度：在垂直邊上它變成 `width` 配 `max-width: 85vw`，在水平邊上變成 `height` 配 `max-height: 70vh`。所以 `size="480px"` 在 `right` 上是 480px 寬的側軌、在 `top` 上是 480px 高的帶，夾限在 70vh 上限內。CSS 長度字串就是契約——已退役的舊版抽屜那套具名 `small` / `medium` / `large` 預設已不在。

`overlay` 畫出變暗的背景，也供給 `aria-modal`；關掉它會讓面板獨自留在頁面上，那對常駐側軌是對的形狀，對任何模態的東西則是錯的。遮罩按壓在 `closable`**與** `overlay` 都開時才關閉。Vue 對那個閘門沒有獨立旗標；Rust 形態在其上加了 `mask_closable`（預設 `true`，所以預設行為與 Vue 相符），而一次按壓需要 `closable && overlay && mask_closable`。

`padding` 經由共用的 `--hk-pad` token 重調內容體（`none` / `xs` / `sm` / `md` / `lg`）；未設定則保留樣式表的 1rem 內容體內距。Rust 宿主寫 `Some(HkPad::Sm)` 並從 `hikari_components::utils` 匯入型別；下面的圍欄省略這個 prop，好讓它留在 prelude 之內。`panelClass` 是被 teleport 面板的逃生口——屬性穿透到元件根，而不是覆蓋根裡的面板——而它接在側邊修飾類之後，宿主就是這樣限定內容體與頁腳的內距覆寫。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

兩張卡片都是同一個開啟面板的靜態描繪：`hk-drawer-panel hk-drawer-left`，288px 寬，封頂於 85vw。Rust 一側的 `drawer_panel_style(side, size)` 與 `drawer_panel_classes(side, panel_class)` 是 Vue 的 `panelStyle` 與類別清單的純對應件，供想在不渲染的情況下推演幾何的宿主使用。

## 頁首、內容體與頁腳帶

頁首在 `title`**或** `header` 插槽存在時渲染。插槽**取代**標題 span 而不是與它並列——這就是為什麼 [AdaptiveDialog](./adaptive-dialog.md) 為手機外殼自己組出 `title + slot` 區塊。✕ 在 `closable` 為真時坐在那條帶的行尾；`closable: false` 時那條帶沒有關閉途徑，而 Escape 與遮罩也不再關閉抽屜。

內容體就是捲動器（`.hk-drawer-body-wrap` 定位它，`.hk-drawer-body` 是捲動區），而頁腳帶只在傳了 `footer` 插槽時存在——這裡沒有 `footerActions` prop，所以想要動作列的呼叫方要自己寫進插槽。

**[D]** Rust 形態中可見的差異：

- **沒有動態；過渡類別一直掛著。** Vue 的表面機器為一次過渡套上 `-from` 然後 `-to` 這一對，並讓開啟的面板**不帶**額外類別。鏡像沒有過渡驅動器，所以開啟的面板終生攜帶它的 `-enter-active` 類別，遮罩也攜帶自己的。沒有任何東西淡入（沒有 `-from` 幀就沒有起始狀態可插值），也沒有任何東西淡出（關閉會立即移除面板——完全不發出離開類別）。一個可見的副作用：`-enter-active` 規則（只有 transform）**取代**了宣告在 `.hk-drawer-panel` 上的 `width` / `height` 過渡，所以為 `size` 變更加動畫的宿主，在面板開著時會失去那個形變。那是一次保真度損失，不是特性——鏡像自己從不為尺寸做形變。
- **沒有 z 帶。** Vue 由 popup manager 寫遮罩與面板的 `z-index`（面板 = 遮罩 + 1）。鏡像一個都不寫：由 DOM 順序——先遮罩、後面板——加上宿主的層疊上下文決定。需要 z 帶的宿主經由 `panel_class` 或自己的 token 限定它。
- **沒有 `<Teleport>`。** 與 `Modal` 鏡像一樣，抽屜就地渲染；樣式表已經讓兩層都是 `position: fixed`。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## 四種停靠，以及各自的用途

`bottom` 是唯一**手機**幾何與桌機幾何不同的停靠：在 767px 及以下，它不再是單純的固定帶，而是加入底板家族——停在共用的 `--hk-sheet-bottom-gap` 鉤子上，以 `!important` 封頂於家族公式（`100vh`/`100dvh` 減去頂部內縮），好讓來自 `size` 的行內 `max-height` 失效，取下家族的 12px 圓角，並把 home bar 安全區疊進頁腳內距。側邊停靠在每個寬度都保留自己的幾何，包括它們的頁腳契約。

`top` 是下拉帶（一條工具列、一條通知條），與 `bottom` 共用水平幾何規則，但沒有底板家族的手機處理。`left` / `right` 是側軌：面板只在內側邊有圓角、內側邊有框線，以及同樣的 85vw 上限。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## 互動

互動卡片把 `modelValue` 放在 `ref` 裡：✕、遮罩按壓與 Escape 都發出 `false`，由宿主寫回去。Vue 也在開啟時推一筆 `backGuard` 歷史記錄（預設開，閘控在 `closable`），好讓系統的返回手勢關掉抽屜而不是導覽頁面，並在離開之後把焦點還給開啟者。Rust 形態兩者都沒有——它的 `on_close` 是唯一的關閉通道，而快照從不執行它。 在觸控裝置上，左右停靠的抽屜還會跟隨水平拖曳：拖過面板寬度的 35%，或一次快速輕撥，即關閉；較短的拖曳則彈回。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**屬性** — `Drawer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## 無障礙

- 面板就是對話框：`role="dialog"`、`aria-modal` 綁在 `overlay` 上（所以關掉背景的面板被宣告為非模態）、`aria-label` 取目標題，以及讓它能接收焦點的 `tabindex="-1"`。沒有 `title` 時 Vue 整個丟掉 `aria-label` 屬性，所以沒有標題的抽屜是無名的——而標題來自 `header` 插槽的抽屜，必須用別的方式命名自己（在你自己的內容上用 `aria-labelledby`，或給一個標題）。
- Vue 把 Tab 鎖在面板內，在開啟相位落下時聚焦第一個可聚焦元素，並在離開之後把焦點還給開啟者；✕ 是真正的按鈕，由 i18n key `hikari::drawer.close`（「Close」）命名。Escape 只在 `closable` 時關閉，並讓位給已經消費該鍵的巢狀控制項。
- 遮罩是沒有角色、沒有 Tab 停靠點的指標關閉表面；通往同樣結果的鍵盤路徑是 Escape。遮罩按壓閘控在 `closable`（以及 `overlay`）上，所以不可關閉的側軌無法被誤觸關掉。
- 在手機上，底部停靠是底板而不是滿螢幕頁面：它維持封頂在頂部內縮之下，好讓上方視窗堆疊的外觀仍可見，而它的頁腳讓 home bar 安全區保持淨空。
- **[D]** Rust 面板*無條件*寫 `aria-label`——抽屜沒有標題時是 `aria-label=""`——因為 rsx 屬性無法條件性省略。你無法從宿主到達該屬性去加一個；只有頁首插槽的抽屜，請在它的內容裡命名。輔助技術忽略空標籤，所以實際結果是無名對話框，而不是被錯標的對話框。
- Rust 面板不附 Tab 陷阱，也不附焦點回復，而 Escape 只在焦點位於面板內時才到達它——純 Rust 頁面必須在開啟之後把焦點移進抽屜（面板可經由 `tabindex="-1"` 聚焦）。
- 在觸控裝置上，左右停靠的面板還是一個拖曳關閉面（面板寬度的 35%，或一次快速輕撥）。與遮罩一樣它只回應指標：鍵盤關閉路徑仍是 Escape，且該手勢受 `closable` 約束。

## 相關元件

- [Modal](./modal.md) —— 帶同樣視窗文法的置中框架。
- [AdaptiveDialog](./adaptive-dialog.md) —— 把這個抽屜的底部停靠當成手機外殼的對話框。
- [ConfirmDialog](./confirm-dialog.md) —— 當決定是兩顆按鈕的選擇時的緊湊確認。
- [ProgressDialog](./progress-dialog.md) —— 不可關閉的進度視窗。
- [MenuPanel](./menu-panel.md) —— 通常填滿側軌內容體的列容器。
