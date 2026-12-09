---
title: 錯誤邊界
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary 錯誤邊界

`HkErrorBoundary` 是行內崩潰防護：它包住一棵子樹，捕捉後代在渲染或生命週期鉤子裡拋出的任何東西、阻止錯誤繼續傳播，並把子樹換成共用的錯誤落地頁——與滿頁接管所用的同一張卡片，以它的 `inline` 變體——帶語氣圖示、以錯誤名作為晶片、訊息、固定高度的細節窗格裡的原始名稱／訊息／堆疊，以及一顆重試按鈕。

`ErrorBoundary` 是 Rust 鏡像。它**不是**捕捉器：Rust 形態是受控的錯誤插槽，因為這個框架沒有錯誤捕捉鉤子。

- 把它包在任何可能獨立失敗的子樹周圍——設定面板、資料面板、第三方小工具——好讓一次崩潰只花掉一個區域而不是整頁。
- 整頁的話，頁面層級的手足是 `page` 變體的 [ErrorLanding](./error-landing.md)；對於完全沒有東西捕捉到的錯誤，請掛載 `createErrorReporting` 並讓 [ErrorReportingOverlay](./error-reporting-overlay.md) 接管。
- 邊界渲染落地頁，不渲染訂製回落：家族外觀是一套設計，想要別張卡片的宿主傳 `fallback`。

## 匯入

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

Rust 的匯入刻意很長。`ErrorBoundary` 宣告在 `theme/error_boundary.rs`，而 crate 根自己的 `pub use theme::{ … }` 再匯出列的是主題 **API**（`ThemeProvider`、調色板、註冊表）而不是這個元件，所以 `use hikari_components::*` 與裸 `ErrorBoundary { … }` 都帶不進它。對著閘門試過兩種寫法，都失敗：

- 在範例包裝的 glob 之上寫裸 `ErrorBoundary { … }` —— `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`；
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` —— 在元件名稱下報 `error: unexpected token`（`rsx!` 元件區塊接受識別字，不接受路徑）。

在 `rsx!` 之前寫一條區塊層級 `use hikari_components::theme::ErrorBoundary;` 才可行，本頁每個圍欄都是這樣做。函式取它的 props 結構，所以圍欄也會指名 `ErrorBoundaryProps`——它在 prelude 裡，而範例把它連同函式一起匯入，好讓圍欄不論包裝 glob 什麼都讀起來一樣。

與元件標籤不同，鏡像把 props 結構當成參數取，所以本頁每個 Rust 圍欄都把它渲染成子表達式——`{ErrorBoundary(ErrorBoundaryProps { … })}`——而不是 `ErrorBoundary { … }` 區塊。大括號表達式形式能編譯並畫出卡片（已對閘門驗證；與倉內 `status_bar.rs` 及 `admin_table_page.rs` 所用的形狀相同）。

## 捕捉模型：Vue 捕捉，Rust 接收

在 Vue 裡捕捉歸邊界。`onErrorCaptured` 攔截後代的渲染錯誤，在 `[ErrorBoundary:<name>]` 下記錄它，保存在本機 ref 並回傳 `false` 阻止傳播。ref 非 null 期間元件渲染回落（或內建落地頁）而不是插槽；`retry()` 清掉 ref，插槽就再次渲染。

`[D]` Rust 形態把邊界變成**受控錯誤插槽**：宿主捕捉、字串化並經由 `error` 注入錯誤，而 `error: None` 原樣渲染子節點——與 Vue「沒有捕捉到錯誤」那一支完全等價。`on_retry` 是重試動詞：Vue 的 `retry()` 清掉本機 ref，這裡是宿主在回呼觸發時把 `error` 清回 `None`。`console.error` 麵包屑也在宿主側；鏡像只渲染，不記錄。

`BoundaryError { name, message, stack }` 是捕捉到的形狀，而 `error_boundary_capture(name, message, stack)` 是 Vue 的正規化：空的 `name` 變成 `"Error"`，那正是非 `Error` 拋出物到達時的樣子。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

TSX 卡片在渲染期間拋出、被邊界捕捉，並顯示行內落地頁；Rust 卡片從宿主提供的錯誤顯示同一張卡片。那一張圖就是兩側的全部差別。

## 回落內容包含什麼

沒有 `fallback` prop 時，內建落地頁是 `inline` 模式的 [ErrorLanding](./error-landing.md)，輸入如下：

- `title` —— `errorTitle`，或翻譯後的預設「Something went wrong」；
- `description` —— 錯誤的 `message`；
- `code` —— 錯誤的 `name`，渲染成語氣相符的晶片；
- `copyText` —— 格式化後的錯誤，`Name: message` 加上空白行與（有時）堆疊，交給落地頁內建的複製動作（其標籤 `copyErrorLabel` 可覆寫）；
- 細節插槽 —— `{ name, message, stack?, boundary? }` 的 [JsonTree](./json-tree.md)，其中 `boundary` 只在邊界有名稱且不是 `"unknown"` 時出現；
- 動作列 —— 單一 `Retry` 按鈕，其標籤 `retryLabel` 可覆寫。

`[D]` 重試按鈕的字形是 `MdiIcon::Loading`，也就是打包的 lucide `loader-circle` 標記——所固定的發布版裡沒有 `RefreshCw`。而落地頁的複製動作在這個執行環境裡沒有剪貼板：它觸發 `on_copy`，由 Rust 宿主執行寫入並擁有回饋。

`fallback` 取代整張卡片。在 Vue 裡它是 `(formattedError, retry)` 的函式——重試閉包被傳進來，所以宿主的卡片可以重試而不必碰邊界。`[D]` 在 Rust 裡它只取格式化後的錯誤：`Option<Rc<dyn Fn(&str) -> Element>>`，而重試動詞像捕捉本身一樣歸宿主。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

兩個回落刻意是不同形狀：Vue 的收到格式化文字與重試閉包，Rust 的收到文字並自己建卡片。兩者都不是鏡像缺陷——閉包型別不同是刻意的。

## 健康、復原與細節記錄

邊界健康時它原樣渲染預設插槽——沒有包裝、沒有佔位、沒有額外的 `div`。那對 CSS 有關係：掉在 flex 父節點與它的子節點之間的邊界，在它失敗之前不改變版面的任何東西。

復原在兩種語言裡都歸呼叫方，但機制不同。在 Vue 裡 `retry()` 是內部的，內建按鈕直接呼叫它；宿主的 `fallback` 以第二個參數收到它。在 Rust 裡元件內沒有任何東西知道那個錯誤，所以內建的 Retry 按鈕只呼叫 `on_retry`，而宿主必須重設自己的 signal。響應性歸宿主：一直渲染 `error: Some(…)` 的邊界會一直渲染那張卡片。

細節記錄是純粹且可測的——`name` 與 `message` 永遠有，`stack` 只在存在時，`boundary` 只在名稱不是 `"unknown"` 時。最後那條規則，就是為什麼預設名稱會整個略過該 key，而不是寫 `"boundary": "unknown"`。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

Rust 卡片渲染健康分支（快照以 `healthy` 為 false 產生），那與 Vue 在 `retry()` 清掉 ref 之後所走的「插槽原樣」是同一支。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**屬性** — `ErrorBoundary`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## 無障礙

- 回落是內容，不是對話框：落地頁的 `inline` 變體沒有覆蓋層、沒有焦點陷阱、沒有 `role="alert"`。沒有任何東西宣告崩潰——螢幕閱讀器使用者是重新讀那個區域才發現它。必須宣告的宿主，應該把邊界包在禮貌的即時區域裡。
- 語氣圖示是裝飾（`aria-hidden`），而錯誤名晶片以文字渲染，所以技術名只被讀一次。
- 細節窗格的標籤（「Raw error details」）本身是 `aria-hidden`；裡面的樹供給結構。窗格是固定高度並可捲動，所以很長的堆疊可達，但需要在卡片內捲動而不是在頁面裡。
- Retry 按鈕是帶真標籤的普通按鈕，在訊息之後的閱讀順序中可達。失敗時沒有任何東西被聚焦——崩潰不在任何地方移動焦點，所以鍵盤使用者留在原處，那可能是一個已不存在的控制項。
- 在 Rust 裡 `error` 為 `Some` 時整棵子樹就是缺席：子節點不被渲染也不被隱藏，所以崩潰的樹沒有任何東西留在無障礙樹裡。
- 細節記錄裡的 `boundary` key 是報告唯一能說明崩潰發生在哪裡的方式；留在預設名稱的邊界產生的記錄完全沒有位置。

## 相關元件

- [ErrorLanding](./error-landing.md) —— 邊界所渲染的卡片，以其行內變體。
- [ErrorReportingOverlay](./error-reporting-overlay.md) —— 同一張落地頁作為滿視窗區接管，用於沒有東西捕捉到的錯誤。
- [JsonTree](./json-tree.md) —— 原始細節窗格裡的檢視器。
