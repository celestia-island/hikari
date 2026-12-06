---
title: 驗證碼小工具
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget 驗證碼小工具

`HkCaptchaWidget` 是與提供者無關的靜默驗證碼盒：`provider` 選擇協定（Cloudflare Turnstile 或 Google reCAPTCHA），`siteKey` 是站點金鑰，而元件惰性載入提供者的 CDN 腳本——每個 URL 一次——把挑戰渲染進自己的宿主元素，並在挑戰成功時發出驗證 token。

`CaptchaWidget` 是同一個盒子的 Rust 鏡像，但它是**純渲染器**：沒有腳本、沒有 iframe、沒有提供者。挑戰由宿主提供。

- 只要表單必須由驗證碼把關就用它，而當檢查應該在送出時出現、而不是行內在表單裡時，請偏好對話框宿主 [CaptchaModal](./captcha-modal.md)。
- 空 `siteKey`（或 `disabled`）模式是真的部署形狀，不是退化情形：沒有金鑰時，小工具渲染一塊寫著驗證尚未設定的虛線佔位，什麼都不發出。所以部署可以不帶驗證碼提供者出貨，之後再開。
- 當檢查必須在沒有提供者 CDN 的情況下執行時——嵌入式宿主、離線主控台，或沒有 DOM 的 waku——Rust 形態才是該選的形狀。

## 匯入

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` 是普通函式 `CaptchaWidget(CaptchaWidgetProps { … })`；在 `rsx!` 裡元素形式是 `CaptchaWidget { … }`，每個 prop 都可以省略。Rust 的 `site_key` 預設為 `""`，也就是 Vue 的佔位模式——所以空的 `CaptchaWidget {  }` 渲染出通知，與 `<HkCaptchaWidget siteKey="" />` 完全相同。

## 佔位模式，以及兩種提供者協定

在 Vue 裡，`siteKey: ""`**或** `disabled: true` 會把小工具放進無作用的佔位模式：`div.s-captcha-widget.s-captcha-widget-placeholder`，裝著盾牌警告字形與通知「Verification is not configured for this deployment (no site key provided)」。什麼都不載入，什麼都不發出。

在提供者模式下，元件會：

1. 解析腳本 URL——給了 `scriptUrl` 就用它，否則用提供者的官方 CDN URL（`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`，`recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`）；
2. 為它附加 `<script async defer>`，並在頁面上的每個實例之間，對同一個 URL 共用一個 promise；
3. 把 widget 渲染進 `div.s-captcha-widget-host`，並把提供者的 token 回呼路由到 `verify`；
4. 卸載時，移除它渲染的提供者 widget。

未知的 `provider` 值——設定打錯字——會在碰到腳本之前拋出，訊息到達 `error`（「no script URL for captcha provider "…"」）。這是刻意的：指派 `undefined` 的 URL 會讓瀏覽器去抓 `<origin>/undefined`，並回報一個假的載入失敗。

Rust 形態把 `provider` 當成**純資料**：它落在 `data-provider`，從不選擇任何東西，因為根本不載入腳本。

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

兩張卡片畫出同一份虛線通知——第一個 Vue 實例因為沒有站點金鑰，第二個因為被停用——而 Rust 那一對因為 `disabled: true` 在那裡也覆寫了金鑰。

## Rust 形態：宿主提供的挑戰

Vue 掛載提供者的 iframe，Rust 鏡像則畫出宿主提供的挑戰：

- `challenges` 是 `CaptchaChallenge { glyphs, seed, width, height }` 的清單。由 `attempt` 選中的條目（索引 `attempt % len`）渲染成**自足的 SVG**：一層底色、四筆種子噪音筆畫、二十四個種子微粒，以及每個字形一個帶種子位置、大小與旋轉的 `<text>`。同一個種子永遠畫出同一幀，所以這個小工具不需要 DOM 就能測試。
- `challenge_content` 是插槽，當宿主想在宿主盒裡放自己的標記時，它優先於 `challenges`。
- `attempt` **輪換**挑戰，而不是呼叫提供者的重設。把它加一就前進索引——同樣的「送出失敗後強制換一個新挑戰」意圖，以資料表達。
- `state` 是受控的視覺狀態——`idle` / `loading` / `verified` / `error`——以 `data-state` 發布在根上。`loading` 另外畫出 `p.s-captcha-widget-loading`。

盒子每邊夾限在 32 到 4096 CSS 像素之間，所以一個誤寫的 `0` 不會把什麼都塌掉，而巨大的值也不會炸掉版面。預設是 200×60。

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

第二個實例顯示另一個輪換與載入行；它的 `attempt: 1` 選中第二個挑戰。

## Token、重設，以及兩側留給宿主的事

Vue 的 token 是一次性的：送出失敗後，宿主把 `attempt` 加一，這會用它所渲染的 widget id 呼叫提供者的 `reset()`。在沒有 widget 存在時改 `attempt` 什麼都不做——沒有東西可重設。

表單仍從佔位模式開始，因為空 `site_key` 在兩側都是佔位測試——Rust 宿主只在同時有非空金鑰時才注入挑戰（任何穩定字串；鏡像從不把它送到任何地方）。

Rust 形態完全沒有 token。`[D]` `verify` 與 `error` 事件在 Rust 裡沒有 widget 內的來源，因為 widget 裡沒有任何東西能跑挑戰；它們是宿主自己的送出路径。實務上 Rust 宿主在自己的欄位裡向操作者要答案、拿它對 `challenges[attempt % len]` 檢查，並把結果經由 `state`（與自己的訊息）發布回去，同時為重試把 `attempt` 加一。`scriptUrl` 不是 Rust 表面的一部分，而 Rust 一側的 `disabled` 只表示「渲染佔位」——Vue 的 `disabled` 在有金鑰時還會阻止提供者渲染。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

最後一個實例顯示宿主的 class 落在佔位盒本身，在修飾類之後。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**屬性** — `CaptchaWidget`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## 無障礙

- 佔位盒是裝飾字形旁邊的純文字：通知說明了為什麼沒有驗證，所以螢幕閱讀器使用者不會被留在「表單是不是填完了」的疑惑裡。
- Rust 的挑戰 SVG 是 `role="img"`，帶通用的無障礙名稱（「Verification challenge」）。答案從不被寫進屬性——畫出來的字形就是挑戰——所以輔助技術無法從標記裡讀出解答。
- 載入行是 widget 內的靜態文字，不是即時區域：緩慢的腳本載入什麼都不播報，除非宿主渲染自己的狀態。
- 提供者的 widget 在自己的 iframe 裡渲染，所以它的內部鍵盤路徑與無障礙名稱屬於提供者。函式庫既不在其中鎖焦點，也不為它命名。
- Rust 小工具不增加自己的可聚焦元素：答案輸入是宿主的，送出控制項與它們的焦點順序也是。
- `state` 只驅動 `data-state`——視覺語氣——不加任何 ARIA 狀態。必須播報「verified」/「failed」的宿主，在自己的即時區域裡做。

## 相關元件

- [CaptchaModal](./captcha-modal.md) —— 這個小工具的對話框宿主，在送出時開啟。
- [AuthSubmitButton](./auth-submit-button.md) —— 作為認證挑戰生命週期一部分取得驗證碼 token 的送出控制項。
