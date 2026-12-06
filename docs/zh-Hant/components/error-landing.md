---
title: 錯誤落地頁
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding 錯誤落地頁

`HkErrorLanding` 是這個家族唯一的錯誤卡片。它畫出語氣圖示、線路錯誤代碼與／或 HTTP 狀態作為晶片、一個大標題、說明、一個永遠開啟的原始細節窗格，以及一列動作——可以是滿視窗區的頁面（`variant="page"`，預設），也可以是填滿捕捉它的區域的流內卡片（`variant="inline"`）。

- 獨立錯誤頁或路由層級接管請用 `page`；卡片住在面板內時請用 `inline`——[ErrorBoundary](./error-boundary.md) 是內建的常客。
- 卡片只是呈現，且與路由無關：它從不碰路由器，所以 SPA 覆蓋層、對話框與伺服器渲染的錯誤頁都能掛載它。
- 宿主會翻譯的一切都以已翻譯的形式到達（`title`、`description`），而內建動作的措辭也來自宿主；元件只翻譯自己的標籤。

`ErrorLanding` 是 Rust 鏡像，位於 crate 的 `theme` 模組。

## 匯入

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

Rust 的匯入必須指名：crate 根的 `pub use theme::{ … }` 列的是主題 API，不是這張卡片，所以只靠 `use hikari_components::*` 會留下未解析的 `ErrorLanding`，而 `rsx! { theme::ErrorLanding { … } }` 解析不了（`rsx!` 元件區塊接受識別字，不接受路徑）。兩者都對閘門檢查過。像它的手足一樣，鏡像取 props 結構，所以圍欄把它渲染成 `{ErrorLanding(ErrorLandingProps { … })}`。

## 頁面與行內，以及常駐細節框架

`variant` 是 `"page"`（滿視窗區背景——給獨立錯誤頁與覆蓋層）或 `"inline"`（沒有背景；卡片填滿宿主區域的高度而不是視窗區，所以同一張卡片在捕捉它的任何面板裡置中）。

`fill` 只在 `inline` 上有意義，而元件強制這一點：`is-fill` 類別只在 `fill` 為真**且**變體是 inline 時加上，與 Vue 的複合測試一致。Fill 把卡片重新安置為定高 flex 面板的收縮區：它長進剩餘空間，並把細節框架壓縮到地板，所以比面板更高的卡片永遠不會把頁面推成捲動。宿主必須把自己那一半做到——把卡片排成有定高的 flex 子節點。

細節窗格從不隨內容呼吸：它是**固定的常駐框架**（9rem 與約 20vh 中較大者），折疊或展開 JSON 節點只改變它裡面渲染的東西。很長的堆疊在框架內捲動，而不是把卡片拉長。這是一次刻意的回退——貼合內容的框架會讓整張錯誤卡片在行動端於折疊狀態之間跳動。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

`page` 變體在這裡刻意裝框：它擁有整個視窗區，而文件舞台裡不裝框的實例會畫滿整頁。

## 語氣、晶片與複製動作

`tone` 是 `"error"`（預設）、`"warning"` 或 `"info"`。它驅動圖示（錯誤與警告用 `TriangleAlert`，資訊用 `Info`）、`is-{tone}` 根類別，以及——容易漏看的部分——**代碼晶片的徽標變體**，所以晶片、圖示與卡片底色永遠說同一種嚴重度。

`code` 渲染成帶落地頁自己 `__code` 類別的等寬 `sm` 徽標；`status` 渲染成讀作 `HTTP {status}` 的等寬低調徽標。兩者都可以缺席；兩者都缺席時完全沒有 meta 列。空的 `code` 字串算缺席——晶片被省略，永不渲染成空。

內建的複製動作是設計的標準做法：傳 `copyText`（宿主想放進剪貼板的完整錯誤資訊），卡片就把一顆「Copy error details」按鈕放在**第一個**動作，在 `actions` 插槽所渲染的任何東西左邊。空的 `copyText` 會停用它。Vue 跑共用的剪貼板配輕提示路徑，而按鈕文字永不翻成「Copied」——輕提示是唯一的回饋。`copyLabel` 覆寫措辭。

`[D]` Rust 鏡像沒有剪貼板：按鈕觸發 `on_copy`，宿主執行寫入並擁有所有回饋，而標籤與字形保持不變，因為沒有可鏡像的已複製狀態。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## 細節、動作與命名契約

預設插槽**就是**原始細節窗格：宿主提供它時，卡片在插槽內容上方以「Raw error details」標籤渲染常駐框架。沒有插槽時完全沒有細節區塊。宿主通常在那裡渲染 [JsonTree](./json-tree.md)。

`actions` 插槽在內建複製按鈕之後渲染，位於 `aria-live="polite"` 的列裡。這一列在插槽存在**或** `copyText` 非空時出現，所以只有複製的卡片仍有它的一列。`brand` 插槽渲染在卡片最頂端、圖示之上，沒有自己的包裝。

三個標籤屬於元件自己，並從 bundle 翻譯：預設大標題（`title` 為空時是「Something went wrong」——真值測試，所以 `title: ""` 會回落）、細節標籤，與複製按鈕的標籤。其餘一切——包括 `description`——照寫入的取用。

`[D]` 設定樣式之前有兩處鏡像差異值得知道：打包的圖示集沒有 lucide 的 `Braces` 或 `Copy` 字形，所以細節標籤搭 `MdiIcon::Code`，複製按鈕搭 `MdiIcon::ContentCopy`；而 Vue 卡片在兩個軸上都接到細節窗格的覆蓋捲動條沒有 Rust 對應物——窗格仍會捲動（來自樣式表的 `overflow: auto`），只是缺少繪出的滑桿。

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**屬性** — `ErrorLanding`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## 無障礙

- 大標題是 `h1`。`inline` 變體通常會落在已經有 `h1` 的頁面裡，在那裡它加上第二個頂層標題——卡片坐在面板裡時請檢查大綱。
- 語氣圖示在帶 `aria-hidden="true"` 的 `div` 裡，所以嚴重度由 `is-{tone}` 類別與晶片顏色承載，不是由標籤——螢幕閱讀器使用者聽到的是代碼文字，不是「error」。
- 代碼與狀態晶片是徽標，也就是文字；等寬的 `data-mono` 屬性只是呈現。它們身上沒有 `aria-live`，所以已掛載卡片上的狀態變更不會被播報。
- 動作列是 `aria-live="polite"`，那正是讓複製確認或新加入的動作被播報的原因。注意複製按鈕自己的標籤從不改變；播報（如果有）是宿主的輕提示。
- 用換行寫的 `description` 由樣式表以 `white-space: pre-line` 渲染，所以多行診斷在畫面上保留換行；輔助技術仍把它讀成一個文字區塊。
- 細節窗格是沒有 `tabindex` 的定高捲動區：鍵盤使用者只能經由內容自己的可聚焦元素到達它的內容，而無滑鼠的使用者無法捲動一個沒有可聚焦元素的堆疊。它上方的標籤是 `aria-hidden`，所以窗格本身沒有被播報的名稱。
- Vue 在兩個軸上都為窗格接上家族的覆蓋捲動條。Rust 卡片捲動時沒有畫出的滑桿：窗格的鍵盤與螢幕閱讀器行為相同，只缺可見的可負擔性。

## 相關元件

- [ErrorBoundary](./error-boundary.md) —— 以行內變體渲染這張卡片的行內崩潰防護。
- [ErrorReportingOverlay](./error-reporting-overlay.md) —— 建在這張卡片上的滿視窗區接管。
- [JsonTree](./json-tree.md) —— 原始細節窗格的常見內容。
- [Badge](./badge.md) —— 代碼與狀態所渲染成的晶片。
