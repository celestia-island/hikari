---
title: 登入卡片
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard 登入卡片

`HkSignInCard` 屬於 [LoginFlow](./login-flow.md)：它是憑證內容體——使用者名稱欄位、選填密碼欄位與整塊提交——流程在它自己的卡片框架裡為每個 `credentials` 通道掛載它。它本身也是完整卡片，所以設定對話框或邀請表單可以要求名稱與密碼而不必帶上通道機器。

- 表面擁有自己的框架時單獨掛載它；宿主框架已存在、只有內容體該交換時傳 `bare`——那正是 [LoginFlow](./login-flow.md) 使用它的方式。
- 卡片收集值並發出意圖；它永不與後端對話，所以每個應用維持自己的 auth 客戶端，而視覺語言保持相同。
- 第二因素是 [MfaVerifyCard](./mfa-verify-card.md)；逐提供者一列的清單是 [AuthChannelList](./auth-channel-list.md)。

## 匯入

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

Rust 形態是普通函式 `SignInCard(SignInCardProps { … })`。兩個欄位在 props 結構裡都無條件存在（`title` 與 `username_type` 帶預設值），所以省略的欄位是預設值而不是錯誤。唯一結構差異在第二節說清楚：Vue 把兩個字串放在 refs 裡，鏡像完全受控。

## 兩欄卡片與帳號優先卡片

`passwordField`（預設 `true`）決定密碼欄位到底存不存在。帳號優先流程傳 `false`：欄位被**省略**，不是隱藏，所以沒有憑證管理員會提供儲存卡片永不收集的密碼。`submit` 於是以空密碼觸發，而真正的證明發生在宿主的下一步。

卡片在忙碌（`loading` 或 `disabled`）、使用者名稱空白，或——只在 `passwordField` 開著時——密碼為空時拒絕提交。使用者名稱在發出前被修剪；密碼原樣旅行。提交按鈕帶與它 `disabled` 運算式相同的守衛，另加經由自己 `loading` prop 的進行中狀態。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` 兩種形態在字串住哪裡上不同。Vue 把 `username` 與 `password` 放在本機 refs，以 `initialUsername` 種下第一個，並發出 `submit(username, password)`。鏡像**完全受控**：宿主擁有兩個字串，經由 `on_username_change` / `on_password_change` 收到每次按鍵，而意圖以 `SignInSubmit { username, password }` 在 `on_submit` 到達。所以 `initialUsername` 沒有 Rust 對應物——傳值*就是*種子。因此從未被打過字的卡片在兩種形態都渲染空的密碼盒，那就是上面那一對所展示的。

## 自動完成、佔位與頁首

`usernameAutocomplete` 與 `passwordAutocomplete` 以 nullish 方式解析：明確 token 勝，未設的走 hikari 的執行期憑證政策——瀏覽器裡是標準瀏覽器 token（`username` / `current-password`），原生外殼裡是抑制 token。知道得更清楚的宿主自己傳 token。

`usernamePlaceholder`、`submitLabel` 與密碼佔位回落到 `hikari::signIn.*` 語言條目，所以沒有文案的卡片仍以當前語言可讀。`usernameType` 為識別字登入把欄位切成 `"email"`。`title`、`subtitle` 與 `logoSrc` 建外殼頁首；`logo` 是勝過 `logoSrc` 的插槽。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` 是宿主的進行中旗標：它停用**兩個**欄位（不只是按鈕）並驅動提交按鈕的忙碌外觀。上面第二張卡片就是那個狀態。`[D]` Vue 的密碼欄位是 `HkInput variant="password"`——hikari 的點陣表面配按住顯示的眼睛——而鏡像渲染普通 `Input` 配原生 `type="password"`，因為那個表面沒有 Rust 鏡像；`name` / `autocomplete` / `placeholder` 契約相同。

## 宿主框架裡的裸內容體

`bare` 只渲染憑證片段——`<form>` 加頁腳區塊，帶同樣的包裝類別——沒有卡片外殼、沒有頁首，也沒有 `top` 插槽。那是 [LoginFlow](./login-flow.md) 掛在它穩定框架裡的形狀：切換通道必須交叉淡出內容體，永不是溶解周圍的外殼。`bare` 在 setup 時讀一次，像靜態形狀：要翻它請重新掛載，不是翻 ref。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` 鏡像沒有 `bare` 開關，因為它永遠組合完整卡片：擁有自己框架的 Rust 宿主自己掛載頁首，讓 `SignInCard` 在裡面畫卡片，或直接畫表單。上面那一對展示誠實的比較——Vue 內容體坐在宿主頁首裡，Rust 卡片帶自己的——而不是假裝兩個 DOM 形狀相符。

`top` 插槽渲染在卡片頁首與表單之間、**`<form>` 之外**，所以裡面按標籤或 SSO 永不可能送出；`usernameIcon` 覆寫使用者名稱欄位裡的使用者字形，而 `footer` 渲染在提交按鈕下方。兩者只在宿主傳時才轉發給外殼，所以空的有內距帶永不出現。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

兩個插槽在 Rust 一側都是 `Option<Element>`，因此是 `Some(rsx! { … })` 包裝；鏡像只在宿主傳了才轉發每一個，所以永不會渲染出空的有內距帶。

**原始碼怪癖。** Vue prop 把 `title` 記載為必填（「Card title (shell mode). Unused in `bare` mode」）卻宣告成 `default: ""`，而獨立卡片永遠把它傳給 `HkAuthCard`——所以沒有標題的卡片渲染空的 `<h1 class="s-auth-title"></h1>` 而不是失敗。那是缺陷，不是支援的行為：外殼模式請永遠傳 `title`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `submit` | `string, string` |

### Rust

**屬性** — `SignInCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## 無障礙

- 憑證欄位住在真 `<form class="s-auth-credentials">` 裡，其提交處理器取消預設並呼叫卡片自己的守衛——在任一欄位按 Enter 與按按鈕跑同一個檢查，所以兩條路徑無法不一致。
- 兩個欄位都帶 `name` 屬性（`signin-username` / `signin-password`）與明確 `autocomplete` token，那才是讓密碼管理員正確填入的東西；帳號優先模式裡密碼 input 根本不存在，所以管理員永不會被提供卡片不會送出的欄位。
- 提交按鈕是原生 `<button>`，其無障礙名稱是它的可見標籤；沒有可能與文字漂移的另外 `aria-label`。`disabled` 是原生屬性，所以忙碌狀態把它移出 Tab 順序——進行中狀態也經由按鈕自己的載入呈現到達。
- 頁首是 `h1`（卡片標題）後接選填段落；欄位有佔位，但外殼頁首沒有到它們的 `aria-labelledby` 連結，所以在同一頁渲染好幾張 auth 卡片的宿主應該給每張可分辨的 `title`。
- `bare` 模式裡片段完全沒有頁首渲染；表單的無障礙名稱於是完全依賴宿主自己的標記，那就是為什麼 [LoginFlow](./login-flow.md) 把頁首渲染在裸內容體上方。

## 相關元件

- [LoginFlow](./login-flow.md) —— 這張卡片是其憑證內容體的面板；它以 `bare` 模式掛載這張卡片，並擁有它周圍的通道切換與升級驗證交換。
