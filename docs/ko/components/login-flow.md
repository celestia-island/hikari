---
title: 로그인 흐름
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow 로그인 흐름

- 자격 증명 본문은 [HkSignInCard](./sign-in-card.md)이고 `bare` 모드로 마운트되어 본문만 바뀌어도 프레임·헤더·탭이 사라지지 않습니다.
- 단계 상승 본문은 [HkMfaVerifyCard](./mfa-verify-card.md)이고 역시 `bare` 모드로, 공지된 인자 레단을 가지고 들어갑니다.
- 단일 제공자와 다중 제공자 `sso` 채널 모두 [HkAuthChannelList](./auth-channel-list.md)를 렌더링하는데, 목적지마다 전체 너비 행 하나이고 폼 아래에 행을 쌓지 않습니다.

- 배포가 여러 입구(클라우드 계정, 조직 퍼널, OAuth 제공자)를 통해 사용자를 로그인시키고 앱마다의 로그인 화면 대신 가족 전체 카드를 원할 때 쓰십시오.
- 이 컴포넌트는 **시각적인 모든 것을 소유하고 백엔드에 대해서는 아무것도 소유하지 않습니다**: 엔드포인트도, URL 구성도, 인자 정책도 없습니다. 호스트가 자기 인증 클라이언트를 유지하고 prop과 이벤트로 패널을 구동합니다.
- 카드가 혼자 서야 한다면 — 비밀번호를 다시 묻는 설정 대화 상자, 초대 수락 폼 — [HkSignInCard](./sign-in-card.md)를 단독으로 마운트하십시오. 흐름의 추가 기구는 채널이나 순서지어야 할 두 번째 인자가 있을 때만 값을 합니다.

## 임포트

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow`는 Vue 전용입니다: `packages/components/src`에는 `LoginFlow` 미러가 없으므로 Rust 쪽은 이 웨이브에서 대응물이 없습니다(페이지 끝의 주의를 참조). `HkLoginChannel`은 `mode`에 대한 식별 가능 합집합입니다: `"credentials"`는 카드 형태 필드를, `"sso"`는 행 형태 필드와 선택적 `providers` 목록을 받습니다.

## 채널과 세그먼트 그룹

항목이 하나뿐인 채널 목록은 세그먼트 그룹 없는 평범한 카드를 렌더링합니다 — 혼자 둔 세그먼트는 고장 난 스위치처럼 읽히기 때문입니다. 두 개 이상은 본문 위에 필 그룹을 렌더링하고, 그 그룹이 **유일한** 전환장치입니다: 주 입구가 아닌 모든 입구는 자기 채널이고, 폼 아래의 행이 되지 않습니다. 선택은 `modelValue`가 제어하고, 누름은 눌린 키와 함께 `update:modelValue`를 발생시키며 흐름은 스스로 그것을 바꾸지 않습니다. 어느 채널과도 맞지 않는 키는 아무것도 렌더링하지 않고 첫 번째 채널로 되돌아갑니다.

세그먼트 레이블은 항상 패널 자체의 어휘에서 오고 서버가 제공한 표시 이름에서는 오지 않습니다: 명시적 `label`, 그렇지 않으면 관습적 `cloud` / `org` 키에 대한 `hikari::loginFlow.channelCloud` / `channelOrg` 로케일, 그것도 없으면 원본 키입니다.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

`credentials` 채널은 [HkSignInCard](./sign-in-card.md)에 필드마다 매핑됩니다: `usernameType`, `usernamePlaceholder`, `usernameAutocomplete`, `submitLabel`, `passwordField`, `disabled`가 전달되고 `account-submit`이 `(channel, username, password)`를 받습니다. `passwordField`의 기본값은 **false**입니다 — 계정 우선이 가족의 자세이므로 첫 카드는 계정 이름을 모으고 비밀번호는 공지된 인자 중 하나로 단계 상승에서 증명됩니다.

`sso` 채널은 [HkAuthChannelList](./auth-channel-list.md)를 통해 행 하나를 렌더링하고 `sso-click(channel)`을 발생시킵니다. `providers`가 있으면 제공자마다 행 하나를 렌더링하고 `provider-select(channel, provider)`를 발생시킵니다. `href`가 있는 행은 실제 링크입니다: 이벤트가 먼저 발생하고 이동은 차단되지 않습니다.

## 단계와 단계 상승 본문

`step`은 호스트의 레단 상태입니다: `"account"`는 채널 본문을 보여주고, `"verify"`는 카드의 내용을 [HkMfaVerifyCard](./mfa-verify-card.md)로 바꿉니다. 전환은 단계에 키가 잡혀 있으므로 헤더 문구와 본문을 포함한 패널 전체가 다시 마운트되지 않는 프레임 안에서 크로스페이드되고, 헤더 문구는 단계 상승 어휘(`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`)로 바뀝니다. `verifyTitle` / `verifySubtitle`는 계정 단계의 `title` / `subtitle`이 멈춘 로그인 페이지처럼 읽힐 때 그 헤더를 다시 브랜딩합니다.

`credentials` 채널에는 항상 두 번째 단계가 있습니다. `sso` 채널에는 구조상 없습니다 — `step="verify"`는 호스트가 인자 표를 전달하지 않는 한 안전장치로서 계정 본문을 렌더링하는데, SSO 전용 배포가 `mfa_pending` 인계를 처리하는 방법이 바로 그것입니다. 레단이 답하기 전에는 빈 `verifyFactors`를 전달하고, 답한 뒤에는 같은 카드가 어느 채널에서든 실제 단계 상승을 렌더링합니다.

`verifyFactors`는 공지된 레단이고 `verifyProven`은 두 번째 증명이 필요한 계정에서 이미 증명된 인자를 고정하며, `verifyLoading` / `verifyResending`은 진행 중 플래그, `passkeyRetryHint` / `verifyShowFactorPicker`는 그대로 전달됩니다. 이벤트는 한 단계 위로 돌아옵니다: `verify(kind, proof)`, `verify-resend`, `verify-back`. `logoSrc`는 헤더의 로고 박스를 채웁니다.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

위의 두 예제는 흐름의 두 세대입니다. 두 번째는 사용자의 계정 이름이 수용된 뒤 보이는 화면입니다: 같은 프레임, 같은 카드, 다른 헤더("계정 확인")가 있고 자격 증명 폼이 있던 자리에 인자 선택기가 있습니다.

## 진행 중 제출

`loading`은 자격 증명 제출의 진행 중 상태이고 [HkSignInCard](./sign-in-card.md)로 내려가 두 필드를 비활성화하고 제출 버튼의 바쁘 모습을 구동합니다 — 흐름 자체는 추가 스피너를 렌더링하지 않습니다. `initialUsername`은 자격 증명 본문의 시드이고 계정 → 확인 → 뒤로 왕복을 견디는데, 사용자가 뒤로 갈 때 본문이 다시 마운트되므로 입력한 이름은 본문과 함께 죽지 않고 prop을 통해 이동합니다. 채널별 `initialUsername`은 흐름 수준 시드를 덮어쓰므로 조직 퍼널은 빈 채로 시작하고 클라우드 채널은 기억된 이름을 유지할 수 있습니다.

포커스와 레이아웃 이유로 흐름은 교체 전에 나가는 세대를 블러시킵니다: 채널 교체는 교체된 본문만 블러시하고(활성화된 탭은 포커스를 유지)되, 단계 교체는 패널 전체를 블러시하는데, 들어오는 단계 상승 본문이 `autofocus`로 캐릿을 스스로 가져가기 때문입니다.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## 완전한 로그인

상호작용 예제가 계약 전체를 한 곳에 담습니다: 호스트가 채널, 단계, 진행 중 플래그를 유지하고 패널이 의도를 보고합니다. `account-submit`은 호스트가 자기 인증 엔드포인트를 호출하는 곳이고, `verify`는 인자를 증명하고 계속 진행할지 결정하는 곳입니다. 흐름 어디에도 백엔드가 무엇인지 아는 곳은 없습니다.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo`는 슬롯(헤더의 마크)이고, `top`과 `below`는 카드 자체 프레임 밖에서 렌더링되며(위에 공지, 아래에 법적 문구), `usernameIcon` / `footer`는 호스트가 전달할 때만 자격 증명 본문으로 전달되는데, 무조건 전달하면 본문 자체의 폴백을 가리기 때문입니다.

이미 프레임을 가진 바깥 면(이 흐름을 대화상자 본문에 싣는 호스트 등)은 `framed={false}`를 넘깁니다. 카드는 너비 상한·가운데 정렬·안쪽 여백을 유지하고, 배경·테두리·모서리 둥글기·그림자·등장 애니메이션만 걷어냅니다.

**Vue 전용.** `HkLoginFlow`에는 Rust 쌍이 없습니다: `packages/components/src`에 `login_flow.rs`도 `pub fn LoginFlow`도 없으므로 Rust 호스트는 [SignInCard](./sign-in-card.md)와 [MfaVerifyCard](./mfa-verify-card.md) — 실제로 존재하는 두 미러 — 로 같은 화면을 스스로 조합합니다. 따라서 이 페이지의 모든 Rust 예제 쌍은 누락이 아니라 사실상 없으며, 위의 동작은 Vue 구현만 설명합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## 접근성

- 세그먼트 그룹은 HkTabs의 필 스트립입니다: 화살표 키 탐색이 있는 `tablist`이고, 교체가 본문만 블러시하므로 활성화된 탭은 채널 교체를 거쳐도 포커스를 유지합니다.
- 카드는 자체 `role`이 없는 단일 `<div>` 프레임입니다. 스크린 리더는 헤더(`h1.s-auth-title`)와 그 다음의 폼 또는 레단을 만나는데, 패널을 묶는 랜드마크가 없으므로 필요한 호스트는 흐름을 자기 이름이 있는 영역으로 감싵니다.
- 단계 교체는 패널 내부에서 포커스를 가진 것을 블러시하고, 들어오는 단계 상승 본문이 캐릿을 가져갑니다. 패스키 전용 계정은 텍스트 필드가 없으므로 흐름은 `<body>`에 포커스를 남기지 않고 패스키 동작에 포커스를 줍니다.
- 헤더 문구는 도출되며 단계를 거쳐 상속되지 않습니다: 단계 상승 본문 위에 얻어붙은 로그인 제목이 바로 검증 단계 어휘가 막으려고 존재하는 것입니다. 패널을 브랜딩하는 호스트는 `verifyTitle` / `verifySubtitle`도 전달해야 두 세대가 하나의 제품으로 읽힙니다.
- 채널 행은 채널이 `href`를 가질 때 실제 `<a>` 엘리먼트이고 중간 클릭·Ctrl+클릭·크롤러가 작동합니다. 비활성화된 행은 `href`를 잃고 `aria-disabled="true"`를 유지하는데, 앵커는 네이티브로 비활성화할 수 없기 때문입니다.

## 관련 컴포넌트

- [HkSignInCard](./sign-in-card.md) — 흐름이 감싸는 자격 증명 본문이자 자유후 사용자 초대 폼에서 자회 마운트할 수 있는 카드입니다.
