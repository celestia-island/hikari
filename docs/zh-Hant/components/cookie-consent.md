---
title: Cookie 同意
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent Cookie 同意

`HkCookieConsent` 是最小化的 GDPR Cookie 通知：一行小字加一個接受動詞，只顯示一次直到訪客接受，之後只剩一個小小的餅乾字形作為已確認標記。它就是整個橫幅——沒有偏好對話框、沒有類別清單、沒有政策編輯器。

`CookieConsent` 是那個通知的 Rust 鏡像，但它是**受控**的：Vue 讀 `localStorage` 並猜時區，而 Rust 形態把 `visible` / `accepted` 當成 props 接收，並經由回呼回報每一次選擇。

- 當部署只需要一行同意、別無其他時用它。真正的同意管理表面——類別、開關、已保存的政策文件——是宿主自己的對話框；Rust 形態甚至為它保留了一個 `customize` 動詞。
- 這個通知不是輕提示、不是對話框，也不是頁面版面裡的橫幅區：它是行內的 `span`，放在哪裡由宿主決定。
- 在 Vue 一側通知的可見性真的與時間有關——它在掛載時依儲存與時區決定——所以在把它接進頁腳之前，請先讀下面的「歐洲閘門」。

## 匯入

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent`**完全沒有 props**，從自己的狀態渲染。Rust 形態把同樣的狀態當成 props 接收——`visible`、`accepted`、`text` 與三個標籤覆寫——外加三個回呼：`on_accept`、`on_reject` 與 `on_customize`。

## 歐洲閘門與儲存 key

Vue 在掛載時決定一切：

1. 它讀 `localStorage["hikari-cookies-accepted"]`，把確切的字串 `"1"` 當成已經接受；
2. 若未接受，它讀 `Intl.DateTimeFormat().resolvedOptions().timeZone`，只在時區名稱以 `"Europe/"` 開頭時顯示通知；
3. 接受時，它把 `"1"` 寫回同一個 key、翻轉本地接受旗標並隱藏通知。

`Europe/*` 之外完全什麼都不渲染，也什麼都不寫。這個 key 是 hikari 自己的命名空間（`hikari-cookies-accepted`）；上游的 plana-legacy 原始版用 `plana-cookies-accepted`，所以從舊層遷移過來的宿主會從「未接受」開始一次。

`[D]` Rust 形態完全不做這些：`visible` 與 `accepted` 以 props 到達，而儲存、歐洲測試與政策決定歸宿主。這正是通知能在沒有瀏覽器的情況下渲染的原因。渲染閘門有一條值得內化的順序規則——**accepted 優先於 visible**：接受之後仍留著 `visible: true` 的宿主，仍會收合成那個標記。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

TSX 卡片對閘門是誠實的：在時區不是 `Europe/*` 區、且儲存 key 未設定的機器上，掛載後的元件什麼都不畫。Rust 卡片則永遠會畫——先通知、再確認字形——因為兩個狀態都是傳進來的。

## 三種渲染模式

元件正好有三種輸出，由兩個旗標選出：

| 模式 | 旗標 | 輸出 |
| --- | --- | --- |
| 隱藏 | `visible: false`、`accepted: false` | 什麼都沒有 |
| 通知 | `visible: true`、`accepted: false` | `span.s-cookie-consent`，帶文字與動詞 |
| 已接受 | `accepted: true` | 只有餅乾字形，12px，低調 |

Vue 裡的通知模式是一個文字子節點加一顆按鈕：bundle 文案「This site uses cookies」與標籤為「OK」的接受按鈕。兩者都在同一個 `<span>` 裡，所以通知可以坐在頁腳一行或狀態列上而不破壞流——它不是定位橫幅。

已接受標記是 `svg.s-cookie-consent-icon`，以成功色、`opacity: 0.5` 繪出，`cursor: default`。它標示已確認，點擊時什麼都不做。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## 接受、拒絕與自訂

Vue 只出貨**一個動詞**：接受。Rust 形態出貨三個，因為沒有拒絕路徑的同意橫幅，說到底算不上同意橫幅：

- `accept` 永遠渲染；
- `reject` 永遠渲染；
- `customize` **只在** `on_customize` 有接線時渲染——一顆沒接線的按鈕會是死的。

三者共用同一個類別 `.s-cookie-consent-ok`（樣式表正好定義了一種文字動作聲音：透明背景、主色墨、半粗），並以 `data-action` token（`accept` / `reject` / `customize`）區分。不為多出來的動詞發明新類別——一顆沒樣式的拒絕按鈕會是看不見的控制項。渲染順序是 reject、accept、然後 customize。

每個標籤與通知文字都預設為 crate 的 bundle，並可逐 prop 覆寫。想要*偏好*流程的 Rust 宿主接上 `on_customize`、開自己的對話框，並且——因為鏡像不保持狀態——自己把結果寫進 `accepted` / `visible`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

前兩個通知只差在自訂動詞；第三個是同一張卡片在已接受模式，那正是「崩潰後返回」路徑的樣子（accepted 勝過過期的 `visible: true`）。

<!-- api:start -->
## API

### Vue

### Rust

**屬性** — `CookieConsent`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## 無障礙

- 通知模式是文字後面接真正的 `<button type="button">` 元素：動詞依閱讀順序可用鍵盤到達，並以可見標籤作為無障礙名稱。Rust 的按鈕明確設 `type="button"`，所以掛在 `<form>` 裡的通知永遠不會變成意外的送出者。
- **沒有即時區域，也沒有橫幅角色**。通知在宿主掛載它時出現，而螢幕閱讀器只有導覽到它才搆得到。必須播報它的宿主，應該把它掛在自己的禮貌即時區域裡。
- 已接受標記是帶 `aria-hidden="true"` 的 SVG 字形，所以接受之後螢幕閱讀器使用者完全失去這個通知——任何地方都沒有「cookies accepted」文字。
- 通知顏色是 `rgb(var(--color-muted))`，字級 `--text-2xs`（0.625rem）：字級刻度最小的一階，低調墨色。它是法律腳註，不是訪客該一眼讀到的東西。
- 接受按鈕的焦點環是明確的（`outline: 2px solid`，2px 偏移）；拒絕與自訂動詞共用該類別，因此也共用焦點環。
- 沒有東西鎖住焦點，也沒有建立任何模態，所以通知從不阻擋頁面——訪客可以忽略它並繼續工作。

## 相關元件

- [AuthScreen](./auth-screen.md) —— 認證頁外殼，其頁腳以同樣方式承載部署的合規行。
- [Alert](./alert.md) —— 行內訊息元件，當通知需要圖示與語氣時。
