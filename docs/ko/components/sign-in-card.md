---
title: 로그인 카드
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard 로그인 카드

`HkSignInCard`는 [LoginFlow](./login-flow.md)에 속합니다: 자격 증명 본문 — 사용자 이름 필드, 선택적 비밀번호 필드, 블록 제출 — 으로, 흐름이 모든 `credentials` 채널에 대해 자체 카드 프레임 안에 마운트합니다. 단독으로도 완전한 카드이므로, 설정 대화 상자나 초대 폼이 채널 기계를 끌고 오지 않고도 이름과 비밀번호를 물을 수 있습니다.

- 표면이 자체 프레임을 소유할 때는 단독으로 마운트하고, 호스트 프레임이 이미 있고 본문만 교체되어야 할 때는 `bare`를 넘기십시오 — [LoginFlow](./login-flow.md)가 쓰는 방식이 정확히 그것입니다.
- 카드는 값을 모으고 의도를 발생시킵니다; 백엔드와 절대 대화하지 않으므로 앱마다 자체 인증 클라이언트를 유지하면서도 시각 언어는 동일하게 유지됩니다.
- 2차 요소는 [MfaVerifyCard](./mfa-verify-card.md)이고, 제공자마다 한 행인 목록은 [AuthChannelList](./auth-channel-list.md)입니다.

## 임포트

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

Rust 형태는 평범한 함수 `SignInCard(SignInCardProps { … })`입니다. prop 구조체에 두 필드가 무조건 존재하므로(`title`과 `username_type`은 기본값을 가집니다) 생략한 필드는 오류가 아니라 기본값입니다. 구조상의 유일한 차이는 두 번째 섹션에서 설명합니다: Vue는 두 문자열을 ref에 담고, 미러는 완전히 제어식입니다.

## 두 필드 카드와 계정 우선 카드

`passwordField`(기본값 `true`)는 비밀번호 필드가 아예 존재할지 결정합니다. 계정 우선 흐름은 `false`를 넘깁니다: 필드는 숨겨지는 것이 아니라 **생략**되므로, 카드가 결코 수집하지 않을 비밀번호를 저장하겠다고 비밀번호 관리자가 제안하지 않습니다. 그러면 `submit`은 빈 비밀번호로 발생하고, 실제 증명은 호스트의 다음 단계에서 이루어집니다.

카드는 바쁨(`loading` 또는 `disabled`) 상태이거나, 사용자 이름이 비어 있거나, — `passwordField`가 켜져 있을 때만 — 비밀번호가 비어 있으면 제출을 거부합니다. 사용자 이름은 발생시키기 전에 공백을 제거하고, 비밀번호는 원본 그대로 전달합니다. 제출 버튼은 `disabled` 식과 같은 가드를 지니며, 자체 `loading` prop을 통해 진행 중 상태도 갖습니다.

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

`[D]` 두 형태는 문자열이 사는 위치가 다릅니다. Vue는 `username`과 `password`를 로컬 ref에 두고, 첫 번째를 `initialUsername`으로 시드하며, `submit(username, password)`를 발생시킵니다. 미러는 **완전히 제어식**입니다: 호스트가 두 문자열을 소유하고 모든 키 입력을 `on_username_change` / `on_password_change`로 받으며, 의도는 `on_submit`에 `SignInSubmit { username, password }`로 도착합니다. 따라서 `initialUsername`에는 Rust 대응물이 없습니다 — 값을 넘기는 것이 곧 시드입니다. 한 번도 입력하지 않은 카드는 두 형태 모두에서 빈 비밀번호 상자를 렌더링하며, 위의 페어가 그것을 보여 줍니다.

## 자동 완성, 플레이스홀더, 헤더

`usernameAutocomplete`와 `passwordAutocomplete`는 nullish하게 해석됩니다: 명시적 토큰이 이기고, 설정되지 않은 토큰은 hikari의 런타임 자격 증명 정책을 거칩니다 — 브라우저에서는 표준 브라우저 토큰(`username` / `current-password`), 네이티브 셸에서는 억제 토큰입니다. 더 잘 아는 호스트는 토큰을 직접 넘깁니다.

`usernamePlaceholder`, `submitLabel`, 비밀번호 플레이스홀더는 `hikari::signIn.*` 로케일로 폴백하므로, 문구가 없는 카드도 현재 언어로 읽힙니다. `usernameType`은 식별자 로그인을 위해 필드를 `"email"`로 바꿉니다. `title`, `subtitle`, `logoSrc`가 셸 헤더를 만들고, `logo`는 `logoSrc`를 이기는 슬롯입니다.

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

`loading`은 호스트의 진행 중 플래그입니다: **두 필드 모두**를 비활성화하고(버튼만이 아니라) 제출 버튼의 바쁨 모습을 구동합니다. 위의 두 번째 카드가 그 상태입니다. `[D]` Vue의 비밀번호 필드는 `HkInput variant="password"` — 누르고 있으면 드러나는 눈이 달린 hikari의 점 행렬 표면 — 인 반면, 미러는 네이티브 `type="password"`를 가진 평범한 `Input`을 렌더링합니다. 그 표면에는 Rust 미러가 없기 때문이며, `name` / `autocomplete` / `placeholder` 계약은 동일합니다.

## 호스트 프레임 안의 bare 본문

`bare`는 자격 증명 조각 — 동일한 래퍼 클래스를 가진 `<form>`과 푸터 블록 — 만 렌더링하고 카드 셸도, 헤더도, `top` 슬롯도 없습니다. [LoginFlow](./login-flow.md)가 안정된 프레임 안에 마운트하는 형태가 바로 이것입니다: 채널 전환은 본문을 크로스페이드해야지, 그 주변의 셸을 결코 흐려지게 해서는 안 됩니다. `bare`는 정적 형태처럼 setup에서 한 번 읽힙니다: ref를 뒤집는 것이 아니라 다시 마운트해서 토글하십시오.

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

`[D]` 미러에는 `bare` 스위치가 없습니다. 항상 전체 카드를 조합하기 때문입니다: 자체 프레임을 소유한 Rust 호스트는 헤더를 직접 마운트하고 그 안에서 `SignInCard`가 카드를 그리게 하거나, 폼을 직접 그립니다. 위의 페어는 두 DOM 형태가 일치하는 척하지 않고 정직한 비교를 보여 줍니다 — Vue 본문은 호스트 헤더 안에 앉고, Rust 카드는 자체 헤더를 데려옵니다.

`top` 슬롯은 카드 헤더와 폼 사이, `<form>` **바깥**에 렌더링되므로 그 안의 탭이나 SSO 누름이 제출로 이어질 수 없습니다. `usernameIcon`은 사용자 이름 필드의 사용자 글리프를 오버라이드하고, `footer`는 제출 버튼 아래에 렌더링됩니다. 둘 다 호스트가 넘길 때만 셸로 전달되므로 빈 패딩 띠가 나타나는 일은 없습니다.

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

두 슬롯은 Rust 쪽에서 `Option<Element>`이며, 그래서 `Some(rsx! { … })` 래퍼가 씌워집니다. 미러는 호스트가 넘긴 경우에만 각각을 전달하므로 빈 패딩 띠가 렌더링되는 일은 결코 없습니다.

**소스 특이점.** Vue prop은 `title`을 필수로 문서화하지만(“Card title (shell mode). Unused in `bare` mode”) `default: ""`로 선언하며, 단독 카드는 이를 항상 `HkAuthCard`로 넘깁니다 — 따라서 제목 없는 카드는 실패하는 대신 빈 `<h1 class="s-auth-title"></h1>`을 렌더링합니다. 그것은 지원되는 동작이 아니라 결함입니다: 셸 모드에서는 항상 `title`을 넘기십시오.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `submit` | `string, string` |

### Rust

**속성** — `SignInCard`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 자격 증명 필드는 실제 `<form class="s-auth-credentials">` 안에 있으며, 그 제출 핸들러가 기본 동작을 취소하고 카드 자체 가드를 호출합니다 — 어느 필드에서 Enter를 눌러도, 버튼을 눌러도 같은 검사를 실행하므로 두 경로가 어긋날 수 없습니다.
- 두 필드는 `name` 속성(`signin-username` / `signin-password`)과 명시적 `autocomplete` 토큰을 가지며, 이것이 비밀번호 관리자가 올바르게 채울 수 있게 합니다. 계정 우선 모드에서는 비밀번호 입력이 아예 존재하지 않으므로, 관리자가 카드가 보내지 않을 필드를 제안받는 일은 없습니다.
- 제출 버튼은 접근 가능한 이름이 가시 레이블인 네이티브 `<button>`입니다; 텍스트와 어긋날 수 있는 별도 `aria-label`은 없습니다. `disabled`는 네이티브 속성이라 바쁨 상태가 버튼을 Tab 순서에서 빼며, 진행 중 상태는 버튼 자체의 로딩 표현으로도 전달됩니다.
- 헤더는 `h1`(카드의 제목)과 그 뒤의 선택적 문단이며, 필드에는 플레이스홀더가 있지만 셸 헤더에는 그것들로 이어지는 `aria-labelledby` 링크가 없으므로, 한 페이지에 인증 카드를 여러 개 렌더링하는 호스트는 각각에 구별 가능한 `title`을 주어야 합니다.
- `bare` 모드에서 조각은 헤더 없이 렌더링되므로, 폼의 접근 가능한 이름은 전적으로 호스트 자체 마크업에 달려 있습니다. [LoginFlow](./login-flow.md)가 bare 본문 위에 헤더를 렌더링하는 이유입니다.

## 관련 컴포넌트

- [LoginFlow](./login-flow.md) — 이 카드가 자격 증명 본문을 맡는 패널이며, 이 카드를 `bare` 모드로 마운트하고 주변의 채널 전환과 스텝업 교체를 소유합니다.
