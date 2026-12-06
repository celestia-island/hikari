---
title: 驗證碼對話框
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal 驗證碼對話框

`HkCaptchaModal` 是 [CaptchaWidget](./captcha-widget.md) 的對話框宿主：一個按需開啟的 [Modal](./modal.md) 框架——通常在送出時——以一行提示渲染提供者的小工具、轉發驗證 token，並在提供者回報錯誤時自行關閉，好讓呼叫方能呈現自己的訊息。

`CaptchaModal` 是 Rust 鏡像：同一個框架、同一段提示，挑戰由宿主提供。

- 當檢查應該在某個時刻打斷流程（送出、已填好表單上的「繼續」），而不是佔用表單裡的空間時，用對話框。
- 當驗證碼是表單自己版面的一部分、訪客應該早早看到它時，用行內小工具。
- 預設寬度是 `30rem`——比 `32rem` 的框架預設窄一級，好讓挑戰坐在更緊湊的卡片裡。

## 匯入

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` 是普通函式 `CaptchaModal(CaptchaModalProps { … })`；在 `rsx!` 裡元素形式是 `CaptchaModal { … }`。它畫的框架是已鏡像的 `feedback::Modal`，所以它的標記與 Vue 框架的標記共用 `hk-modal*` 類別。

## 開啟、關閉與提示行

`modelValue`（Vue）／`open`（Rust）是唯一的狀態，而且是受控的：對話框從不自己開啟。Vue 只在 `modelValue` 為真時渲染內層小工具；Rust 框架在 `open` 為假時整個回傳空 vnode。關閉以一種方式請求——✕、遮罩按壓或 Escape——而元件就停在那裡。

Vue 把該請求再發出為 `update:modelValue(false)`，並在小工具回報錯誤時**自行**關閉，所以失敗的挑戰不會在畫面上留下一個小工具已死的對話框。`[D]` Rust 形態把所有關閉請求經由 `on_open_change(false)` 回報，從不自行關閉：小工具裡沒有提供者就沒有錯誤通道可反應，所以由宿主決定一次嘗試何時失敗，並自己關閉框架。

提示行是固定文案——「Complete the verification below to continue」——不是 prop。標題是 prop，但未設定的標題不是空字串：它回落到「Security check」，而 Vue 的查找是 nullish 的，所以明確的空標題會保持空。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

站點金鑰為空時，兩張卡片都在框架內畫出小工具的佔位通知：對話框是框架，小工具是框架所承載的東西，而小工具自己的無設定模式原樣照透。Rust 卡片裡那個短短的、看起來不對的快照是**鏡像缺陷，不是契約**：`Modal` 區塊內的 `connect(props, (…).map(…))` 把轉發函式從 props 中丟掉，並用它的回傳值取代，所以子插槽以 `Option<Void>` 送達，並在框架內容該出現的地方渲染成文字 `undefined`。

## 框架轉發什麼

Vue 向小工具轉發四個 props——`siteKey`、`provider`、`scriptUrl` 與 `attempt`——並原樣再發出它的 `verify` 事件。沒有 `disabled` 轉發：對話框沒有辦法停用小工具，所以沒有金鑰的部署走佔位模式。

Rust 形態改為轉發宿主側的挑戰詞彙：`challenges`、`attempt`、`state` 與 `challenge_content` 都到達小工具，而 `site_key` / `provider` 以資料形式隨行。`[D]` `scriptUrl` 不是 Rust 表面的一部分，而 `verify` / `error` 在這裡不是事件——回答路徑是宿主的。

`[D]` Rust 形態增加了一個 Vue 沒有的**子節點插槽**：在提示與小工具之後、於 `.s-captcha-modal` 內渲染的內容。答案欄與送出按鈕就放在那裡，因為 Vue 的答案介面住在提供者的 iframe 裡，不需要通道。這個框架也在 `.s-captcha-modal` 上以小工具的視覺狀態作為 `data-state` 發布，Vue 沒有。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## 寬度、標題與底下的框架

`width` 取框架自己的預設（`xs` 20rem、`sm` 32rem、`md` 40rem、`lg` 56rem、`xl` 72rem）或任何 CSS `max-width` 值；預設是 `30rem`，這就是驗證碼卡片比普通對話框略窄的原因。框架把值封頂在 `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`，而在手機上框架會停靠成底部底板。

`[D]` 在 Rust 裡框架留給宿主的一切，這個對話框都繼承：沒有 `<Teleport>`，所以表面以 `position: fixed` 就地渲染，且不得待在帶 transform 或 `contain` 的祖先裡；除宿主層疊上下文之外沒有 z 帶；沒有焦點陷阱；沒有離開過渡，所以也沒有 `afterLeave`。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

第二個 Rust 實例是關閉的，所以什麼都不畫——那是框架自己的空 vnode 分支，不是有樣式的洞。上面卡片裡的東西在快照中都關不掉：快照從不執行處理器，所以 ✕ 與遮罩畫出的是活的宿主會回答的請求路徑。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**屬性** — `CaptchaModal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## 無障礙

- 框架是 `role="dialog"` 且 `aria-modal="true"`，並從標題取無障礙名稱。標題為空且沒有回落的驗證碼對話框會是無名的——正是回落到「Security check」的 nullish 機制讓這件事不會意外發生。
- Vue 跑對話框的焦點陷阱：Tab 留在框架內，開啟時焦點移入、關閉時回到開啟者。Rust 框架提供 ARIA 屬性與 `tabindex="-1"`，但沒有陷阱也沒有焦點管理，所以 Rust 宿主自己放置與回復焦點。
- Escape 只在 `closable`（預設）為真時到達框架。在 Vue 裡這個鍵在根上讀取，並讓位給已呼叫 `preventDefault` 的巢狀控制項；在 Rust 裡，沒有陷阱，只有在焦點位於對話框內時才看得到。
- 因為提供者在自己的 iframe 裡渲染，挑戰的內部鍵盤路徑屬於 Cloudflare 或 Google。對話框與小工具都沒有在它周圍加地標或標籤。
- 錯誤時的自動關閉是無聲的：沒有任何東西播報對話框消失了。需要可聽失敗訊息的宿主，在關閉之後渲染自己的即時區域。
- Rust 的子節點插槽就是答案欄所在的地方，而那個欄位是 Rust 形態裡唯一可用鍵盤到達的驗證碼輸入——請給它真正的 `<label>`，不要用 placeholder。

## 相關元件

- [CaptchaWidget](./captcha-widget.md) —— 這個對話框所承載的小工具，以及行內替代品。
- [Modal](./modal.md) —— 底下的框架，帶它自己的寬度、內距與關閉契約。
- [AuthSubmitButton](./auth-submit-button.md) —— 在送出時開啟這個對話框的送出控制項。
