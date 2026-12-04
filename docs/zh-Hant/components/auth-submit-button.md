---
title: AuthSubmitButton 認證提交按鈕
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton 認證提交按鈕

`HkAuthSubmitButton` 是登入或註冊表單的送出控制項：一個區塊層級的 [Button](./button.md)，為宿主執行認證挑戰的生命週期，並顯示進到哪裡。一次按壓會向後端要一個工作量證明挑戰、解開它、在流程需要時取得驗證碼 token，最後把組好的 context 交給 `doSubmit`。這段期間按鈕顯示它的載入外觀——說明文字旁一個轉圈——而失敗會在按鈕下方顯示成錯誤行。

- 完全不需要這些的單純表單送出，是帶 `type="submit"` 的 [Button](./button.md)。
- 單一提供者的轉向有自己的控制項，[HkAuthSsoButton](./auth-sso-button.md)。

## 匯入

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## 狀態

`label` 是必填的。`loading` 是宿主自己的進行中旗標；`disabled` 在內建忙碌鎖之上再鎖住按鈕；`error` 渲染按鈕下方的行。Rust 鏡像取同樣的三個 prop；它不取的是生命週期——見下方備註。

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## 尺寸與變體

沒有 `block` 時，按鈕維持自然寬度。`size` 與 `variant` 就是底層按鈕的；Rust 形態接受完整的按鈕變體集。

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## 互動

`doSubmit` 是必填的，也是生命週期的終點。`onGetChallenge` 回傳工作量證明挑戰，或 `null` 以跳過；`solver` 取代內建解題器；`onCaptcha` 回傳 token 或 `null`。`solvingLabel` 在解挑戰期間取代說明文字——預設是說明文字不變，旁邊出現一個轉圈。任何拋出的東西都經由 `error` 事件報告。範例用一個很小的挑戰跑完整個循環；Rust 快照無法參與，因為快照從不執行處理器。

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**事件**

| 事件 | 負載 |
| --- | --- |
| `error` | `string` |

### Rust

**屬性** — `AuthSubmitButton`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## 備註

- Rust 鏡像不保持狀態（帳本的狀態契約）：`solving` 是宿主在自己挑戰工作進行期間翻轉的 prop，而四個回呼收合成一個點擊意圖 `on_submit`。忙碌外觀完全相同——`loading || solving`。
- 在 Rust 形態裡 `label` 是選填的，回落到語言字串；在 Vue 裡它是必填的。
- 按鈕忙碌時的第二下按壓會被丟掉；它不會排進另一輪。

## 無障礙

- 按鈕繼承按鈕的行為：真正的 `<button>`，忙碌期間帶 `aria-busy` 與原生 `disabled` 屬性。
- 錯誤行是按鈕下方的普通段落。當流程需要時，請在周圍的表單裡用即時區域把它讀出，或明確地與它關聯（`aria-describedby`）。

## 相關元件

- [Button](./button.md) —— 底下那顆按鈕。
- [HkAuthSsoButton](./auth-sso-button.md) —— 單一提供者轉向的觸發器。
