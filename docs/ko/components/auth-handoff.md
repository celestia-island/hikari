---
title: 인증 핸드오프
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff 인증 핸드오프

`HkAuthHandoff`는 폼이 **아닌** 로그인 화면입니다. 브라우저가 중앙 로그인으로 떠나기 전의 릴레이 스플래시, 콜백을 교환하는 동안의 "완료 중" 상태, 그리고 네 가지 종료 상태(성공, 실패, 만료, 금지)입니다. [AuthScreen](./auth-screen.md) 위에 마운트된 auth 카드의 문법(로고, 제목, 설명)이고, `status` prop 하나로 전적으로 구동됩니다.

- 로그인 단계에 필드가 전혀 없을 때마다 쓰십시오. SSO 리디렉트, OAuth 콜백 핸들러, 토큰 교환이 이미 끝난 뒤 사용자가 도착하는 페이지입니다.
- **제어** 컴포넌트입니다. URL을 만들지 않고 토큰을 읽지도 않습니다. 호스트가 `href`를 넘기거나 `redirect` 이벤트에서 스스로 이동하고, `retry`와 `back`이 무엇을 뜻하는지 결정합니다.
- 필드가 있는 표면은 [AuthCard](./auth-card.md)입니다. 이 컴포넌트는 오직 상태만 그립니다.

이 컴포넌트는 **Vue 전용**입니다. Rust 크레이트에는 `AuthHandoff` 미러가 없습니다.

## 임포트

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status`가 유일한 필수 prop이고 나머지는 모두 기본값이 있으며, 그 기본값이 컴포넌트를 자족적으로 만듭니다. `title`은 `hikari::authHandoff.*` 번들의 상태 문구로 대체되고, `delayMs`는 `0`, `actions`는 `failed` / `expired` / `forbidden`에서 `["back"]`으로, 나머지 세 상태에서는 버튼 없음으로 대체됩니다.

## 여섯 가지 상태

`status`는 `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`이며, 세 가지를 독립적으로 결정합니다:

- **문구**: 기본 제목은 번들에서 옵니다("Redirecting to sign-in…", "Completing sign-in…", "Signed in", "Sign-in could not be completed", "Your session expired. Sign in to continue.", "You do not have access to this page"). `title`을 넘기면 그것을 전적으로 덮어쓰고, `description`을 넘기면 그 아래에 한 줄을 더합니다.
- **라이브 영역**: `redirecting`과 `completing`은 일시적입니다. 루트가 `aria-live="polite"`를 가진 `role="status"`이고 `is-transient` 클래스를 지니며, 본문에 가운데 정렬된 스피너가 그려집니다. `success`, `failed`, `expired`, `forbidden`은 종료 상태입니다. 스피너가 없고, 세 가지 거부 상태는 루트를 `role="alert"`로 바꿉니다.
- **본문**: 일시적 상태에는 스피너, `success`에는 성공 배지(같은 번들 문구로 레이블이 붙고, `title`도 함께 넘겼을 때만), 그 밖에는 액션 행입니다.

루트는 `hk-auth-handoff--<status>`도 지니므로 호스트 스타일시트가 단일 상태를 겨냥할 수 있습니다. 거부된 description(실패, 만료, 금지)은 부제목으로 렌더링되지 않고 라이브 영역을 끈 오류 [Alert](./alert.md)로 렌더링됩니다. 루트가 이미 낭독을 소유하기 때문입니다.

### `forbidden` — 로그인은 했지만, 이곳에 들어올 수 없음

`forbidden`은 **로그인은 했지만** 여전히 이 표면을 열 수 없는 호출자를 위한 상태입니다. 관리자 전용 페이지, 다른 테넌트, 요금제에 포함되지 않은 기능 같은 경우입니다. 일부러 `failed`와 같은 셸과 같은 카드 문법을 쓰며(컴포넌트 하나, 두 번째 접근 거부 표면은 없음), 패밀리의 오류 문법을 따릅니다. 제목, 읽을 수 있는 한 줄, 회복 액션입니다. 기본 액션 집합은 `["back"]`입니다. 재시도는 권한을 부여할 수 없으므로, 두 번째 시도로 실제로 해소될 수 있는 거부라면 재시도는 호스트가 명시적으로 고르는 선택입니다(`actions={["retry", "back"]}`).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

제공자 코드로 돌아온 거부는 공유 표와 함께 읽으면 더 낫습니다: `description={oauthErrorLine(code, t)}`([로그인 모드](./layer3/login-modes.md#sign-in-error-codes) 참조).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

셸이 `min-height: 100dvh`를 주장하므로 그 열의 각 카드는 페이지 크기의 블록입니다. 호스트는 한 번에 정확히 하나만 마운트하며, 이 문서처럼 쌓기만 합니다.

## 리디렉트 계약

`redirecting`은 스스로 행동하는 유일한 상태입니다. 마운트 시 — 그리고 `status`, `href`, `delayMs`가 바뀔 때마다 — 컴포넌트는 `delayMs` 밀리초의 타이머를 걸고 나서:

1. 대상(`href`, 주어지지 않았으면 빈 문자열)과 함께 `redirect`를 발생시킵니다.
2. 핸들러가 반환한 값을 읽습니다. `emit()`은 반환값을 돌려줄 수 없으므로 원본 리스너가 컴포넌트의 vnode에서 직접 호출되며 **`false`는 거부**입니다 — 취소하려면 핸들러가 `return false`해야 합니다.
3. 아무것도 거부하지 않았고 `href`가 설정되었다면 `window.location`을 할당합니다.

`href`가 없으면 컴포넌트는 아무 곳으로도 이동하지 않고 호스트가 자기의 `redirect` 핸들러에서 이동을 수행합니다. 타이머는 언마운트 시 해제되므로 다른 곳으로 이동해 버린 스플래시가 나중에 발동하지 않습니다.

`[D]` `redirect`의 거부는 직접 반환된 `false`에서만 작동합니다: 블록 본문을 가진 화살표 함수로 쓴 핸들러가 아무것도 반환하지 않으면 거부하지 않으며, 반환값을 삼키는 래퍼로 등록한 핸들러도 거부 권한을 잃습니다.
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

예제는 읽는 도중에 미리보기가 이동하지 않도록 긴 `delayMs`를 씁니다. 타이머가 발화한 뒤에도 화면을 지키는 것은 거부권입니다.

## 액션, 슬롯, retry/back 동사

`actions`는 렌더 순서대로의 내장 버튼 목록이며 `"retry" | "back"`에서 가져옵니다. 각각 번들 문구("Try again" / "Back to sign in")로 레이블이 붙은 [Button](./button.md)이 되고, 첫 번째 것은 실패/만료/금지 기본 형태에서만 `primary`로 읽히며 나머지는 모두 `secondary`입니다.

`actions` 슬롯이 완전히 이깁니다. 호스트가 제공하면 내장 목록은 아예 렌더링되지 않습니다. `header`와 `footer`는 셸로 전달되며, 브랜드 스트립이나 링크 모음이 핸드오프 페이지에 합류하는 길입니다.

`retry`와 `back`은 평범한 이벤트입니다. 무엇을 뜻하는지는 전적으로 호스트의 판단입니다. 보통 재시도는 교환을 다시 실행하고, 돌아가기는 로그인 페이지로 라우팅합니다.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## 접근성

- 라이브 영역은 카드의 루트에 있고, 그 정중도는 상태를 따릅니다. 일시적일 때는 `polite`, 성공에는 추가가 없고, 실패, 만료, 금지에는 `role="alert"`(암묵적으로 assertive)입니다. 실패의 description은 일부러 두 번째 라이브 영역을 열지 않는데, 그 안의 오류 알림이 `ownsLiveRegion={false}`이기 때문입니다. 그래서 상태 전환은 한 번만 낭독됩니다.
- `role="status"`와 `role="alert"` 모두 상태에 걸쳐 같은 요소에서 나오므로, 상태 변화는 요소의 role과 텍스트가 동시에 바뀌는 일입니다. 마운트된 인스턴스에서 `status`를 바꾸는 호스트는 변화마다 한 번의 낭독을 얻고, 상태마다 다시 마운트하는 호스트는 매번 새 영역을 얻습니다.
- 로고는 구조상 장식입니다. `alt=""`와 `aria-hidden="true"`를 가진 `<img>`이므로 카드의 접근 가능한 이름을 두고 제목과 다투는 일이 결코 없습니다.
- 성공 배지는 라이브 영역이 아니라 카드 안의 일반 텍스트이므로, 포커스나 읽기 순서가 거기에 닿을 때 카드 본문의 일부로만 낭독됩니다.
- 액션 버튼은 본문 뒤 읽기 순서에 있는 평범한 버튼입니다. 포커스 관리가 없습니다. 마운트 시 아무것도 포커스되지 않고 언마운트 시 아무것도 복원되지 않으므로, 명령형으로 이동하는 호스트는 이동할 페이지에서 포커스가 어디에 놓일지 고려해야 합니다.
- 일시적 상태가 그리는 스피너는 role도 텍스트도 없는 `<div>`입니다. 장식이며, 낭독은 카드 자체의 라이브 영역에서 옵니다. 리디렉트가 대기 중인 동안 카드에는 "busy" 상태가 없습니다.
- 리디렉트 타이머는 보조 기술에 보이지 않습니다. "N초 뒤 이동합니다"를 낭독하는 것은 없습니다. 그것을 원하는 호스트는 자체 카운트다운을 `description`으로 렌더링하고 `delayMs`를 그것에 맞춰 두어야 합니다.

## 관련 컴포넌트

- [AuthScreen](./auth-screen.md) — 이 화면이 올라가 있는 셸입니다.
- [AuthCard](./auth-card.md) — 필드가 있는 표면을 위한 같은 카드 문법입니다.
- [Alert](./alert.md) — 실패, 만료 또는 금지 핸드오프가 그 설명을 위해 렌더링하는 오류 줄입니다.
- [로그인 모드](./layer3/login-modes.md#sign-in-error-codes) — RFC 6749 / OIDC 오류 코드 표와 `oauthErrorText`.
- [Button](./button.md) — 내장 `retry` / `back` 액션이 되는 버튼입니다.
