---
title: AuthSubmitButton 인증 제출 버튼
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton 인증 제출 버튼

`HkAuthSubmitButton`은 로그인이나 가입 폼의 제출 컨트롤입니다: 호스트를 위해 인증 챌린지 수명 주기를 실행하고 어디까지 진행되었는지 보여 주는 블록 수준 [Button](./button.md)입니다. 한 번 누르면 백엔드에 작업 증명 챌린지를 요청하고, 이를 풀고, 흐름이 필요로 할 때 캡차 토큰을 획득한 다음, 마지막으로 조립된 컨텍스트를 `doSubmit`에 넘깁니다. 그동안 버튼은 로딩 모습 — 캡션 옆의 스피너 — 을 보며, 실패는 버튼 아래의 오류 줄로 표시됩니다.

- 이 가운데 어느 것도 필요 없는 평범한 폼 제출은 `type="submit"`이 붙은 [Button](./button.md)입니다.
- 단일 제공자 리다이렉트에는 자체 컨트롤인 [HkAuthSsoButton](./auth-sso-button.md)이 있습니다.

## 임포트

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## 상태

`label`은 필수입니다. `loading`은 호스트 자체의 진행 중 플래그이고, `disabled`는 기본 제공되는 처리 중 잠금 위에 버튼을 잠그며, `error`는 버튼 아래의 줄을 렌더링합니다. Rust 미러도 같은 세 프로퍼티를 받지만, 받지 않는 것은 수명 주기입니다 — 아래 노트를 보세요.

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

## 크기와 변형

`block`이 없으면 버튼은 자연 너비를 유지합니다. `size`와 `variant`는 기반 버튼의 것을 그대로 따르며, Rust 폼은 버튼 변형 전체 집합을 받습니다.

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

## 상호작용

`doSubmit`은 필수이며 수명 주기의 끝입니다. `onGetChallenge`는 작업 증명 챌린지를 반환하거나 건너뛰려면 `null`을 반환하고, `solver`는 내장 솔버를 대체하며, `onCaptcha`는 토큰이나 `null`을 반환합니다. `solvingLabel`은 챌린지를 푸는 동안 캡션을 대체합니다 — 기본적으로는 캡션이 그대로 남고 옆에 스피너가 나타납니다. 무엇이든 예외를 던지면 `error` 이벤트로 보고됩니다. 예제는 작은 챌린지로 전체 주기를 실행하며, Rust 스냅샷은 핸들러를 절대 실행하지 않으므로 참여할 수 없습니다.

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

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `error` | `string` |

### Rust

**속성** — `AuthSubmitButton`

| 속성 | 타입 | 기본값 | 설명 |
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

## 노트

- Rust 미러는 상태를 보관하지 않습니다(원장의 상태 계약): `solving`은 호스트가 자신의 챌린지 작업이 도는 동안 뒤집는 프로퍼티이고, 네 개의 콜백은 하나의 클릭 의도인 `on_submit`으로 접힙니다. 처리 중 모습은 `loading || solving`으로 동일합니다.
- Rust 폼에서 `label`은 선택 사항이며 로케일 문자열로 폴백하고, Vue에서는 필수입니다.
- 버튼이 처리 중일 때 두 번째 누름은 버려지며, 새 라운드를 대기열에 넣지 않습니다.

## 접근성

- 버튼은 버튼의 동작을 그대로 물려받습니다: 실제 `<button>`이며, 처리 중에는 `aria-busy`와 네이티브 `disabled` 속성을 가집니다.
- 오류 줄은 버튼 아래의 평범한 단락입니다. 흐름이 요구한다면 라이브 영역으로 읽어 주거나, 주변 폼에서 명시적으로 연관 지으세요(`aria-describedby`).

## 관련 컴포넌트

- [Button](./button.md) — 바탕이 되는 버튼입니다.
- [HkAuthSsoButton](./auth-sso-button.md) — 단일 제공자 리다이렉트 트리거입니다.
