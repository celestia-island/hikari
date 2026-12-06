---
title: 開場屏
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash 開場屏

`HkSplash` 是滿視窗區的品牌開場屏：一個標誌、一個標題、選填的副標題與描述、一個狀態徽章、一列動作與一個頁腳帶。它是產品在應用本身就是訊息時所顯示的表面——維護通知、「即將推出」頁、離線畫面、發布公告。

- 元件是**靜態組合**：樣式表完全沒有 `@keyframes`、沒有 `transition`，所以什麼都不動畫，也沒有東西藏在 JS 時間軸後面。你渲染什麼，快照就顯示什麼。
- 狀態徽章是唯一的狀態：`status` 是 `online` / `offline` / `loading` / `coming-soon` 之一（預設 `coming-soon`），對映到固定的徽章變體。
- 帶重試路徑的錯誤頁是 `HkErrorLanding`；裝飾性主題小工具是 [ThemeDecor](./theme-decor.md)。

## 匯入

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

Rust 的 `Splash` 住在 **`theme::`**，所以裸名不在 crate glob 裡。這棵樹被編譯四次以釘住這一點：

| 拼法 | 結果 |
| --- | --- |
| 只帶 crate／prelude globs 的 `rsx! { Splash { … } }` | **失敗**——`E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **失敗**——`error: unexpected token` |
| 先 `use hikari_components::theme::Splash;` 再 `rsx! { Splash { … } }` | **編譯得過** |
| 先 `use hikari_components::theme::splash::{Splash, SplashStatus};` 再用裸標籤 | **編譯得過** |

`SplashProps`**確實**在 prelude 裡（主題 props 結構在那裡再匯出），所以只有函式與狀態列舉需要具名匯入。

## 標誌、標題、副標題與描述插槽

`logo` 是圖片 URL；`title` 是標題，也是標誌的 `alt`。標題是**永遠**渲染的那一個元素——`title` 未設時回落到 `title` 插槽，兩者都沒有時是空 `h1`，那就是為什麼沒有標題的開場屏仍有正確的標題結構（以及一個待填的空標題）。

`subtitle` 是標題下方的一行。更長的東西屬於 `description` 插槽，那在副標題下方渲染成自由內容。`logo`、`subtitle` 與 `title` 在**兩側**都做真值檢查：空字串什麼都不渲染，所以資料驅動的開場屏可以為「沒有標誌」傳 `""` 而不必在宿主裡分支。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## 狀態徽章與兩條標籤通道

`status` 經由固定表選徽章變體：`online` → success、`offline` → error、`loading` → warning、`coming-soon` → primary。無法辨識的東西也落在 primary，因為表格以 `|| "primary"` 守衛查詢——Vue 的 `status` 字串打錯字會顯示 primary 徽章而不是拋出。Rust 的 `SplashStatus` 列舉只有四個真 token，所以那個守衛是經由 `splash_badge_variant(raw)` 而不是經由 prop 來行使。

**可見文字**在設了 `statusLabel` 時是它，否則為原始 token（`online`、`offline`、`loading`、`coming-soon`）。那是 API 兩側都面向使用者的唯一地方：把「coming-soon」連字號顯示出來而不是「Coming soon」的產品，是顯示了 token，不是弄錯。

`statusLabel` 在兩側；`status` 在 Rust 一側是列舉（`SplashStatus::Offline`），在 Vue 一側是字串聯合。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

這四個開場屏各自佔滿整個視窗區，因為根是滿高頁面組合而不是盒子。因此在同一個範例裡疊兩個只是文件專用形狀——真實頁面上正好一個開場屏。

## 頁腳帶與標題回落

`footer` 是渲染在組合底部、置中 `<main>` 之外的 `<footer>` 帶的插槽。它是版本號、法務行或連結列的位置——屬於頁面家具而不是訊息本身的內容。`actions` 是 `<main>` 裡、狀態徽章下方的一列，取任何節點：按鈕、連結、小表單。

`title`（prop）勝過 `title` 插槽。插槽存在是為了讓宿主能在不放棄 prop 對標誌的 `alt` 行為下渲染有樣式的字標；設了 prop 時插槽被完全忽略，兩側皆然。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**屬性** — `Splash`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## 無障礙

- 標題是真 `h1`，而它是永遠存在的那一個元素，所以頁面永遠有頂層標題——`title` 與插槽都沒填時是空的。真實頁面上永不讓它空著。
- 標誌的 `alt` 是標題，沒有標題時回落到本地化的「Logo」（`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`）。重複相鄰 `h1` 文字的標誌圖片會被播報兩次；請傳標題並讓 alt 重複它，或接受重複——元件不把圖片標為裝飾。
- 狀態徽章是視覺的：徽章變體攜帶顏色，而文字是 `statusLabel` 或原始 token。沒有 `role="status"` 也沒有即時區域，所以狀態變更不被播報——從「loading」翻到「online」的開場屏需要宿主移動焦點或播報它。
- 頁腳渲染成 `<footer>` 元素，只在開場屏是頁面頂層時才是 `contentinfo`。嵌在別的文章或區段裡時它變成作用域頁腳。
- 組合裡沒有東西在掛載時取焦點，而動作列是普通內容：請在裡面放真控制項，而不是依賴開場屏自己可鍵盤導覽。

## 相關元件

- [ThemeDecor](./theme-decor.md) —— 想在頁面上放裝飾小工具而不是用訊息取代整頁的主題。
