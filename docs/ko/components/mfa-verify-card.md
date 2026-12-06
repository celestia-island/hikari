---
title: 2단계 인증 확인 카드
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard 2단계 인증 확인 카드

- 표면이 자체 프레임을 소유할 때는 단독으로 마운트하고, 호스트 프레임이 이미 있으면 `bare`를 넘기십시오. [LoginFlow](./login-flow.md)는 카드 주변의 프레임이 사라지지 않도록 bare 형태를 사용합니다.
- 이 카드는 백엔드가 알려 준 2차 인증 수단을 다루고, 첫 번째 요소는 [SignInCard](./sign-in-card.md)의 몫이며, 대체 로그인 목적지 목록은 [AuthChannelList](./auth-channel-list.md)입니다.
- 계정 카드와 다릅니다: 이 카드는 인증 수단을 증명할 뿐 이름과 비밀번호를 증명하지 않으며, 백엔드에 대한 지식을 자체적으로 보유하지 않습니다.

## 임포트

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `MfaVerifyCard(MfaVerifyCardProps { … })`입니다. `factors`는 알려진 종류의 목록이고, `HkMfaFactor`는 `"passkey" | "totp" | "sms" | "password"` 유니온이며, Rust 쪽에서는 같은 슬롯이 `MfaStep::{Otp, Recovery}`입니다.

## 인증 수단 선택기와 증명 필드

`factors`는 알려진 래더입니다. 알 수 없는 종류는 걸러지고, 카드는 래더 순서 — passkey, TOTP, SMS, password — 로 시작 수단을 고르므로 피싱에 강한 수단이 존재하면 항상 앞에 옵니다. 빈 목록은 죽은 카드가 아니라 선택기가 없는 카드를 렌더링하고, 배포 환경이 정확히 하나의 수단만 알려 주는 경우에는 `showFactorPicker={false}`가 올바른 선택입니다. 필드 위의 한 개짜리 선택기는 장식일 뿐입니다.

`passkey`는 빈 문자열로 증명합니다(WebAuthn 의식은 호스트의 몫이며 사용자 측에 남습니다). `totp`와 `sms`는 6칸 코드 행이고, `sms`는 분리된 3+3 형태와 재전송 동작을 추가로 얻습니다. `password`는 텍스트 필드이며 의도적으로 맨 끝에 둡니다 — 폴백 선택지이며, 더 강한 수단이 있을 때 강조된 기본값이 되는 일은 없습니다. 제출은 공백을 제거한 증명이 6자에 도달할 때까지 차단되고, 가드는 `loading`이나 `disabled` 상태에서도 차단합니다.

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

미러의 선택기는 각자 현지화된 레이블(`Verification code` / `Recovery code`)로 두 단계를 제공하며, Vue의 `KeyRound`와 `FilePenLine` 대신 `ClockOutline`과 `FileEdit` 글리프가 들어갑니다. Rust 카드의 `sms`는 Vue의 `sms` 분기와 똑같이 구분자와 재전송 행을 가집니다. 아래 스켈레톤은 Vue 카드가 자체 헤더 문구를 어떻게 도출하는지 — 그리고 인증 수단 선택기 문구가 왜 계약의 일부인지 — 를 보여 줍니다:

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

`title` / `subtitle` 오버라이드는 도출된 문구보다 우선하며 그대로 적용되고, Rust 쪽에서는 빈 문자열일지라도 존재하는 오버라이드는 설정된 그대로 사용됩니다. 미러의 헤더 행은 [SignInCard](./sign-in-card.md)가 렌더링하는 것과 같은 `AuthCard`의 행입니다.

## 오류, 재전송, 2단계 증명 흐름

이 카드에는 **자체 오류 prop이 없습니다**: Vue 쪽에서 조언을 제공하는 유일한 표면은 `passkeyRetryHint`이며, passkey 동작 아래의 경고 알림입니다(범위가 한정된 의식이 실패했을 때 선택기의 다른 항목으로 유도합니다). 거부된 코드는 호스트가 렌더링해야 합니다 — 메시지를 카드 위에 두거나 호스트 자체 배너에 쓰고, 그다음 카드가 노출하는 `clearProof()`를 호출해 다음 시도가 빈 필드에서 시작하게 하십시오. `resending`은 재전송 레이블(SMS 분기 전용)을 진행 중 동사로 바꿉니다.

2단계 증명 계정은 `proven`을 넘깁니다: 증명된 수단은 성공 표식을 달고, 다시 선택할 수 없으며, 카드가 도출한 제목과 부제는 “한 번 더 확인” 문구로 바뀝니다.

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

`[D]` 두 형태는 거부가 렌더링되는 위치가 다릅니다. 미러는 오류 밴드를 소유합니다: `error`를 통한 호스트 텍스트(이것이 우선) 또는 `error_code`를 통한 서버 코드가 관대하게 매핑되어 — `invalid_code`, `invalid-code`, `INVALID_CODE`가 모두 같은 실패를 가리킵니다 — 유효하지 않은 코드, 만료, 요청 한도 초과, 잠김, 네트워크, 그리고 포괄 항목으로 이어지므로 거부가 조용히 지나가는 일은 없습니다. Vue에는 그런 밴드가 없으며, 유일한 알림은 위의 passkey 안내뿐입니다.

`[D]` 또한 두 번째 카드가 말할 수 있는 내용도 다릅니다. Vue는 이미 증명된 수단을 `proven`으로 고정하는 반면, 미러는 같은 아이디어를 2단계 기계로 모델링합니다 — 복구 코드가 바로 폴백 증명입니다 — 따라서 `proven` prop도, 2단계 문구도, 성공 표식도 없습니다. 재전송 쿨다운은 Rust 쪽에서 호스트 주도입니다: 상태 없는 컴포넌트에는 타이머가 없으므로 카드는 `resend_remaining`을 제어된 숫자로 받아 형식만 맞추고(`Resend in 30s`), 호스트가 이를 감소시킵니다.

Rust 쪽에서 이 카드는 내부 상태를 **전혀** 유지하지 않으며, 이것이 트레이드오프의 나머지 절반입니다. Vue는 선택된 수단과 두 증명 필드를 소유하고 컴포넌트 ref를 통해 `clearProof()` / `focusPassword()` / `selectedFactor()`를 노출하는 반면, 미러는 `step`, `code`, `recovery_code`를 prop으로 받고 모든 변경(`on_step_change`, `on_code_change`, `on_recovery_change`)을 보고하므로, 거부된 증명을 지우는 일은 ref 호출이 아니라 prop 쓰기이고, `autofocus`는 포커스 조작이 없어 빠져 있습니다.

## 호스트 프레임 안의 bare 본문

`bare`는 카드 프레임도 헤더도 없이 스텝업 본문만 — 선택기, 오류 밴드, 증명 필드, 제출, 뒤로 — 렌더링합니다. [LoginFlow](./login-flow.md)가 그것이 필요한 사용자입니다: 계정 → 확인 이동이 하나의 카드 안에서의 교체이므로 헤더 문구는 호스트에서 나오고 프레임은 그대로 남습니다. 본문은 프래그먼트로 렌더링되어 호스트의 `.s-auth-form` 블록이 열 리듬을 계속 소유하고, `bare`는 setup 시점에 한 번 읽힙니다 — 토글하려면 다시 마운트하십시오.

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

`[D]` 미러에는 `bare` 스위치가 없습니다: 항상 `AuthCard`를 조합하므로, 이 페어의 Rust 카드는 호스트 박스 안에 자체 헤더를 함께 가져오는 반면 Vue 본문은 그렇지 않습니다. 위의 Rust 콜백은 배선 형태를 보여 주기 위해 연결된 것이며 — `on_back`은 unit 이벤트를 받습니다 — 그것이 만들어 내는 스냅샷은 절대 이를 실행하지 않습니다.

`autofocus`는 카드가 마운트될 때와 선택이 바뀔 때마다 수단에 **무대에서** 포커스를 줍니다: 코드와 비밀번호 분기에서는 증명 필드에, 필드가 전혀 없는 분기에서는 passkey 동작에 포커스를 줍니다. 그것이 존재하는 이유는, 텍스트 필드에만 포커스를 주는 카드는 passkey 전용 계정에서 캐럿을 `<body>`에 남겨 두었고, 이 카드를 다른 본문 자리에 갈아 끼우는 호스트는 포커스를 넘겨 줄 곳이 없었기 때문입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**속성** — `MfaVerifyCard`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 선택기는 슬라이더 모드 아이콘 그룹입니다: `role="radiogroup"`에 `aria-label`은 카드 제목에서 가져오고, 각 항목은 `aria-checked`, `data-key`, 현지화된 `aria-label`을 가진 `role="radio"` 버튼입니다 — 글리프는 `aria-hidden` 장식이므로 레이블이 이름 전체입니다.
- 코드 행은 “Verification code”로 명명된 `role="group"`이며 칸마다 “Digit 1” … “Digit 6” 레이블이 붙고, 행 아래의 힌트는 `aria-describedby`로 연결됩니다 — 스크린 리더는 행, 위치, 지시를 순서대로 듣습니다.
- 오류 밴드는 `role="alert"`이므로 거부된 증명이 포커스를 옮기지 않고도 안내됩니다. 그 안의 글리프는 장식입니다.
- `disabled`와 진행 중 상태는 증명 필드와 제출 버튼에 이릅니다. 선택기는 두 형태 모두 로딩 중에도 살아 있으므로, 잘못된 수단을 고른 사용자도 여전히 전환할 수 있습니다.
- `autofocus`는 키보드 경로를 위해 존재합니다: 단계 교체 후 들어오는 본문이 캐럿을 차지하며(필드 또는 passkey 동작), `<body>`에 남겨 두지 않습니다.
- passkey 분기는 텍스트 필드 없이 동작을 렌더링하며, 접근 가능한 이름은 글리프가 아니라 현지화된 수단 레이블에서 나옵니다.

## 관련 컴포넌트

- [LoginFlow](./login-flow.md) — 이 카드가 스텝업 본문을 맡는 패널이며, 헤더 문구를 도출하고 래더를 넘겨 줍니다.
