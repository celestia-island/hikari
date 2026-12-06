---
title: 多因素驗證卡片
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard 多因素驗證卡片

- 當表面擁有自己的框架時單獨掛載它，或在宿主框架已存在時傳 `bare`；[LoginFlow](./login-flow.md) 用裸形態，好讓它周圍的卡片永不溶解。
- 卡片驅動後端宣告的第二因素；第一個因素是 [SignInCard](./sign-in-card.md) 的事，而替代登入目的地的清單是 [AuthChannelList](./auth-channel-list.md)。
- 與帳號卡片不同：它證明一個因素，永不證明名稱與密碼，而它自己不攜帶任何後端知識。

## 匯入

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

Rust 形態是普通函式 `MfaVerifyCard(MfaVerifyCardProps { … })`。`factors` 是已宣告種類的清單；`HkMfaFactor` 是聯合 `"passkey" | "totp" | "sms" | "password"`，而在 Rust 一側同樣的插槽是 `MfaStep::{Otp, Recovery}`。

## 因素選擇器與證明欄位

`factors` 是已宣告的階梯。未知種類被濾掉，而卡片依階梯順序挑起始因素——通行金鑰、然後 TOTP、然後簡訊、然後密碼——所以抗釣魚因素存在時永遠領先。空清單渲染沒有選擇器的卡片，而不是死卡片，而 `showFactorPicker={false}` 在部署正好宣告一個因素時是正確的做法：欄位上方的一選項選擇器是裝飾。

`passkey` 以空字串證明（WebAuthn 儀式歸宿主，且留在消費者一側）；`totp` 與 `sms` 是六格代碼列，而 `sms` 另外得到分開的 3+3 形狀與重送動作；`password` 是文字欄位，刻意排最後——回落選擇，存在更強方式時永不是被強調的預設。提交在修剪後的證明達到六個字元之前被阻擋，而那個守衛在 `loading` 或 `disabled` 期間也阻擋。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

鏡像的選擇器以它們自己的本地化標籤提供兩個步驟（`Verification code` / `Recovery code`），以 `ClockOutline` 與 `FileEdit` 字形代替 Vue 的 `KeyRound` 與 `FilePenLine`；Rust 卡片上的 `sms` 與 Vue 的 `sms` 那一支一樣帶分隔符與重送列。下面的骨架展示 Vue 卡片如何推導自己的頁首文案——以及為什麼因素選擇器的措辭是契約的一部分：

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

`title` / `subtitle` 覆寫原樣勝過推導的文案，而在 Rust 一側存在的覆寫即使只是空字串也照原樣使用。鏡像的頁首列是 `AuthCard` 的，也就是 [SignInCard](./sign-in-card.md) 所渲染的同一個。

## 錯誤、重送與雙證明流程

卡片**沒有自己的錯誤 prop**：在 Vue 一側唯一的提示表面是 `passkeyRetryHint`，通行金鑰動作下方的警告（一次失敗的範圍內儀式，催促使用者改用選擇器的其他條目）。被拒絕的代碼歸宿主渲染——把訊息寫在卡片上方或寫進宿主自己的橫幅，然後呼叫卡片暴露的 `clearProof()`，好讓下一次嘗試從空欄位開始。`resending` 把重送標籤（僅簡訊支）換成忙碌動詞。

雙證明帳號傳 `proven`：已證明的種類戴成功標記、無法被重選，而卡片的推導標題與副標題切換成「再一次驗證」的措辭。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` 兩種形態在拒絕渲染在哪裡不同。鏡像擁有錯誤帶：宿主文字經由 `error`（優先）或伺服器代碼經由 `error_code`，以寬容方式對映——`invalid_code`、`invalid-code` 與 `INVALID_CODE` 都指同一個失敗——對到無效代碼、已過期、頻率受限、已鎖定、網路與一個兜底，所以拒絕永不沉默。Vue 沒有這種帶；它唯一的警告是上方的通行金鑰提示。

`[D]` 它們也在第二張卡片能說什麼上不同。Vue 以 `proven` 釘住已證明的因素；鏡像把同樣的想法建模成兩步狀態機——恢復碼*就是*回落證明——所以它沒有 `proven` prop、沒有第二步措辭、也沒有成功標記。重送冷卻在 Rust 一側歸宿主：無狀態元件裡沒有計時器，所以卡片把 `resend_remaining` 當受控數字接收並只格式化它（`Resend in 30s`），由宿主遞減。

卡片在 Rust 一側**不保持**任何內部狀態，那是這筆交易的另一半。Vue 擁有選取的因素與兩個證明欄位，並經由元件 ref 暴露 `clearProof()` / `focusPassword()` / `selectedFactor()`；鏡像把 `step`、`code` 與 `recovery_code` 當 props 接收並回報每次變更（`on_step_change`、`on_code_change`、`on_recovery_change`），所以清除被拒絕的證明是寫 prop 而不是呼叫 ref，而 `autofocus` 因缺少焦點操作而被丟掉。

## 宿主框架裡的裸內容體

`bare` 只渲染升級驗證內容體——選擇器、錯誤帶、證明欄位、提交與返回——沒有卡片框架也沒有頁首。[LoginFlow](./login-flow.md) 是需要它的消費者：它的帳號 → 驗證移動是一次卡片內的交換，所以頁首文案來自宿主而框架留著。內容體以片段渲染，好讓宿主的 `.s-auth-form` 區塊繼續擁有直欄節奏，而 `bare` 在 setup 時只讀一次——要翻轉就重新掛載。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` 鏡像裡沒有 `bare` 開關：它永遠組合 `AuthCard`，所以在這一對裡 Rust 卡片在宿主的盒子裡帶自己的頁首，而 Vue 內容體沒有。上面的 Rust 回呼接上來是展示接線形狀——`on_back` 收到 unit 事件——而它產生的快照永不執行它。

`autofocus` 在卡片掛載時、以及每次選取變更時，把焦點放到**在台上**的因素：代碼與密碼支的證明欄位、完全沒有欄位的支的通行金鑰動作。那存在，是因為只聚焦文字欄位的卡片，對純通行金鑰帳號會把插入點留在 `<body>`，而把它換成另一個內容體的宿主就無處交焦點。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**屬性** — `MfaVerifyCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## 無障礙

- 選擇器是滑桿模式的圖示群組：`role="radiogroup"`，`aria-label` 取卡片標題，而每個條目是 `role="radio"` 按鈕，帶 `aria-checked`、`data-key` 與它的本地化 `aria-label`——字形是 `aria-hidden` 裝飾，所以標籤就是全部的名稱。
- 代碼列是名為「Verification code」的 `role="group"`，它的格子各自標為「Digit 1」…「Digit 6」，而列下方的提示經由 `aria-describedby` 接上——螢幕閱讀器依序聽到這一列、位置與指示。
- 錯誤帶是 `role="alert"`，所以被拒絕的證明在不移動焦點的情況下被播報；裡面的字形是裝飾。
- `disabled` 與進行中狀態到達證明欄位與提交；載入期間選擇器仍活著，兩種形態皆然，所以選錯因素的使用者仍能切換。
- `autofocus` 是為鍵盤路徑而存在：步驟交換之後，進來的內容體佔下插入點（欄位，或通行金鑰動作），而不是把它留在 `<body>`。
- 通行金鑰支渲染沒有文字欄位的動作；它的無障礙名稱來自本地化的因素標籤，不是來自字形。

## 相關元件

- [LoginFlow](./login-flow.md) —— 這張卡片是其升級驗證內容體的面板；它推導頁首文案並把階梯傳下去。
