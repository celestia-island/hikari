---
title: 對話框
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal 對話框

`HkModal` 是函式庫的視窗框架：置中的對話框在變暗、模糊的背景之上，帶標題列、捲動內容體、選填頁腳帶，以及其後整個視窗層堆疊——焦點陷阱、Escape 與覆蓋層關閉、系統返回手勢會消費的歷史記錄、對其他表面的 z 分帶，以及內容驅動的高度形變。函式庫裡每個不是輕提示的對話框都建在這個框架上。

- 當某個任務必須完成、頁面才恢復意義時用它：一個表單、一個設定面板、一個破壞性選擇。任何能在頁面仍可使用時被讀的東西屬於彈出層，不是這裡。
- 手機上同一個框架停靠成底部底板（768px 以下），所以一個元件涵蓋兩種形態因子；[Drawer](./drawer.md) 是刻意的側面板，而 [AdaptiveDialog](./adaptive-dialog.md) 是按視窗區寬度在這個框架與抽屜之間挑選的包裝。
- Rust 的 `Modal` 是兩層契約——遮罩加框架——**就地**渲染而不是 teleport，而且沒有堆疊、焦點或動態機制。第三節明確列出它留給宿主什麼。

## 匯入

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 形態是普通函式 `Modal(ModalProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而關閉的預設完全不渲染。`HkPad` 是唯一住在 crate glob 之外的 prop 型別——它在 `hikari_components::utils` 而不是 prelude，所以設 `padding: Some(HkPad::Lg)` 的宿主需要第三行匯入。

## 受控開啟，以及關閉意味著什麼

`modelValue` 是唯一的狀態。元件永不自己關閉：✕（`closable` 為假時隱藏）、按覆蓋層與 Escape 鍵都以 `false` 發出 `update:modelValue`，而對話框留在畫面上直到呼叫方寫回 prop。不論是哪個表面要求的，唯一的通道是 `update:modelValue`——沒有另外的 `close` 事件。

框架內的按壓永不到達覆蓋層（框架停止傳播），所以點表單欄位不是關閉。Escape 在根上讀取，而已經消費該鍵的巢狀控制項（`event.defaultPrevented`）保有它：對話框裡的挑選器能擁有 Escape 而不讓底下視窗關閉。

`surfaceTitle` 是對話框的無障礙名稱（`aria-label`）並勝過 `title`；無頁首的視窗——燈箱、圖表——傳它好讓表面仍有名稱。`title` 也填可見的 `h2`。`[D]` 兩個名稱的效果不完全相同：在 Vue 裡 `surfaceTitle` 也為模態堆疊麵包屑所列的 popup-manager 層命名；Rust 形態沒有堆疊，所以那裡它只到達 `aria-label`。

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

兩張卡片靜態展示開啟的框架——快照永不跑關閉路徑，所以 ✕ 只在那裡畫出。TSX 卡片裡快照渲染期間沒有東西回應按壓；把 `onUpdate:modelValue` 接到 `ref`（見下方互動範例），✕、遮罩與 Escape 就都會關閉它。

## 寬度、內距與頁腳帶

`width` 接受具名預設——`xs` 20rem、`sm` 32rem（預設）、`md` 40rem、`lg` 56rem、`xl` 72rem——或任何 CSS `max-width` 值（`"560px"`、`"50%"`）。兩種形態先解析預設然後把結果封頂在 `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`，所以框架永不貼到邊；≤767px 的樣式表規則把上限覆寫成滿寬，那是刻意的手机版面。既不是預設也不是長度的值（一個游離的 `"wide"`）原樣透傳——瀏覽器丟掉它而框架橫跨視窗區；Vue 在開發建置裡警告一次，Rust 形態保持沉默。

`padding` 只重調**內容體**：它寫共享的 `--hk-pad` token（`none` / `xs` / `sm` / `md` / `lg`），那勝過樣式表的 1.5rem 內容體內距。Rust 一側 prop 是 `Some(HkPad::Sm)` 而型別需單獨匯入（見上）；下面範例省略它，好讓圍欄留在 prelude 內。標題列與頁腳保有自己的主題 token，所以宿主無法藉收緊內容體而不小心壓扁頁首。

`bodyFill` 改變內容體高度的意義。關閉（預設）時，內容體依內容定尺寸，超過 `max-height: 70vh` 就捲動。開啟後，內容體的高度成了一份**由內容分攤的預算**：捲動容器與內層變成 flex 欄，於是帶 `flex: 1 1 auto; min-height: <floor>` 的子節點取走內容體擁有的全部空間，並在視窗變矮時把它還回去——只有當每個子節點都落到自己的下限時，內容體才會捲動。它面向的是內容為一塊視窗區大小的表面（圖片檢視器、編輯器）、且表面還能縮小時不該捲動的視窗；其他所有視窗保留依內容定尺寸的內容體。 `windowed` 可與之組合——列包裝層保留各自的高度，由內容體捲動。填充型內容體是一個 flex 欄，外距在其中從不摺疊：裸堆疊的節奏（`> * + *` 外距規則）仍然適用，而自行設定兄弟間外距的消費者會看到它們疊加在其上（通常填充型內容體只有單一表面）。

頁腳是四者之一，依優先順序：`footer` 插槽原樣渲染；否則 `footerActions` 依給定順序渲染成小按鈕；`footerLead` 插槽坐在同一列的起點側，動作釘在尾端側；全都沒有時完全沒有頁腳帶（不是空的帶框條）。頁腳動作的 `variant` 預設 `secondary` 並接受 `primary` / `danger` / `ghost` / `outline`，加上自己的 `loading` 與 `disabled`。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## 頁首：會收縮的標題、它的中繼資料與動作

標題從不把任何東西擠出頁首：它是一個帶 `min-width: 0` 的 flex 項，所以長名稱會收縮並以省略號收尾，而動作與 ✕ 仍釘在尾端側。`headerMeta` 把限定標題的晶片——檔案的類型與大小——停在標題緊後方，作為標題簇的尾端側邊緣，於是整簇讀起來是一個整體（`title [image/png] [4.7 MiB] …… [actions] [✕]`）。`headerActions`（圖示按鈕、狀態藥丸）留在尾端側、緊鄰關閉按鈕之前，`headerLead` 則坐在標題之前。頁首只在有東西填充時才渲染：`title`、`closable`，或除 `headerActions` 之外的任何頁首插槽（`headerActions` 只裝飾一個已經顯示的頁首）。

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## 框架所攜帶的執行期，以及 Rust 子集

除標記之外，Vue 框架跑視窗層機制：一個 popup-manager z 分帶（覆蓋層在下、框架在上，隨表面堆疊重新編號）、Tab 上的焦點陷阱（開啟時聚焦第一個可聚焦元素，關閉時把焦點還給開啟者）、一筆 `backGuard` 歷史記錄（好讓瀏覽器返回手勢關閉視窗而不是離開頁面）、離開過渡期間的內容保持、隨內容長大縮小的尺寸形變而不是跳變，以及離開動畫結束後的 `afterLeave`。`backGuard` 預設真且只在與 `closable` 一起時有意義：拒絕 Escape 的視窗也拒絕吞返回手勢。

兩個內容選項僅限 Vue。`draggable` 把頁首變成拖移動桌機框架的抓取手柄（手機底板永不拖）；`windowed` + `overscanScreens` 只渲染捲動內容體裡視窗區附近的子節點，而 `autoFollow` 讓串流內容體釘在底部——跟隨時顯示本地化「Auto」標籤，使用者捲開後顯示回到頂部 FAB。

**[D]** Rust 的 `Modal` 鏡像框架契約（同樣的 `.hk-modal-*` 類別、同樣由 `HkModal.scss` 編譯的樣式表）而沒有那套執行期。它以 `position: fixed` 就地渲染且沒有 `<Teleport>`，所以宿主必須讓它遠離經過 transform 或 `contain` 的祖先；它不帶 z 分帶，所以 DOM 順序與宿主的層疊 context 決定什麼畫在上面。Escape 正好如 Vue 綁在 `.hk-modal-root` 上——但沒有焦點陷阱，對話框只在裡面有東西持有焦點時才收到該鍵，所以 Rust 宿主要嘛聚焦框架（`tabindex="-1"`）要嘛自己接 Escape。沒有 `afterLeave`（沒有離開驅動器）、沒有 back guard、沒有拖曳、沒有視窗化，也沒有自動跟隨。

Rust 一側的 `footerActions` 是帶選填 `on_click` 的資料：處理器接到鏡像 `Button`，但快照不執行它。`on_close` 由 ✕、覆蓋層按壓與 Escape 共用。

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

按壓把 signal 設 `false`；重新開啟的框架渲染空 vnode 直到宿主寫回 `true`，與 Vue prop 相同呼叫方擁有的契約。靜態快照裡什麼都不跑，所以卡片畫出它「Reopen」按鈕周圍的開啟框架。

## 互動

互動範例把 `modelValue` 放在 `ref` 裡：✕、遮罩與 Escape 都發出 `false`，宿主寫回，而框架在離開後卸載。這張卡片的 Rust 一側是上面的宣告式形狀；快照沒有處理器可執行。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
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
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**屬性** — `Modal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## 無障礙

- 框架是 `role="dialog"` 配 `aria-modal="true"`，`aria-label` 先取 `surfaceTitle` 再取 `title`。兩者都沒有的對話框**沒有無障礙名稱**——請傳其中一個，即使是純外觀視窗。
- Vue 把 Tab 鎖在框架內、開啟時把焦點移進去、關閉時把焦點還給先前聚焦的東西；那個還原發生在 finalize 邊緣，即離開動畫之後。Rust 框架附 `role` / `aria-modal` / `aria-label` 屬性與 `tabindex="-1"` 但沒有陷阱也沒有焦點管理：宿主必須放置並還原焦點。
- Escape 只在 `closable` 時關閉。Vue 在根上讀該鍵、處理時吞掉它（好讓頁面層級 Escape 監聽器看不到第二個動作）並讓給已呼叫 `preventDefault` 的巢狀控制項；Rust 框架在根上鏡像按壓處理，但沒有陷阱時它只在焦點位於對話框內時才看到 Escape。
- ✕ 是以 i18n key `hikari::modal.close`（「Close」）命名的真按鈕；Vue 另外接受 `closeLabel` 作更特定的措辭（「Dismiss message」）。Rust 形態永遠用本地化預設。
- 覆蓋層是純 `div` 而不是可聚焦元素：它只是指標關閉，而到同樣結果的鍵盤路徑是 Escape。覆蓋層按壓由 `closable` 閘控，所以不可關閉的視窗無法被游離輕觸關掉。
- 開著時 Vue 推一筆歷史記錄（`backGuard`），好讓系統返回手勢關閉最上層視窗；它在關閉時釋放，而不可關閉視窗跳過它，因為不得吞掉它無法履行的手勢。

## 相關元件

- [AdaptiveDialog](./adaptive-dialog.md) —— 同樣契約，但手機上渲染抽屜而不是這個框架。
- [ConfirmDialog](./confirm-dialog.md) —— 建在這個框架上的 24rem 確認框，關閉路徑接成取消。
- [Drawer](./drawer.md) —— 邊緣停靠的視窗，當表面應該從一側而不是中央出來時。
- [ProgressDialog](./progress-dialog.md) —— 由單例服務驅動的不可關閉進度視窗。
- [MessageBox](./message-box.md) —— 給不渲染元件的呼叫點的命令式確認 API。
- [Popover](./popover.md) —— 頁面在後面仍可使用的表面所用的錨定層。
