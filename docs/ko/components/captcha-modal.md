---
title: 캡차 모달
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal 캡차 모달

`HkCaptchaModal`은 [CaptchaWidget](./captcha-widget.md)의 모달 호스트입니다. 필요할 때 — 보통 제출 시점에 — 열리는 [Modal](./modal.md) 프레임이 안내 문구와 함께 제공자 위젯을 렌더링하고, 검증 토큰을 전달하며, 제공자가 오류를 보고하면 스스로 닫혀서 호출자가 자기 메시지를 드러낼 수 있게 합니다.

`CaptchaModal`은 Rust 미러입니다. 같은 프레임과 같은 안내 문구이며, 챌린지는 호스트가 공급합니다.

- 검사가 폼 공간을 차지하는 대신 흐름을 한 순간에 가로막아야 할 때(제출, 이미 채운 폼의 "계속") 모달을 쓰십시오.
- 캡차가 폼 자체의 레이아웃 일부이고 방문자가 일찍 봐야 할 때는 인라인 위젯을 쓰십시오.
- 기본 폭은 `30rem`입니다. `32rem`인 프레임 기본값보다 한 단계 좁아서 챌린지가 더 좁은 카드에 앉습니다.

## 임포트

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal`은 평범한 함수 `CaptchaModal(CaptchaModalProps { … })`이고, `rsx!` 안에서는 요소 형태가 `CaptchaModal { … }`입니다. 그리는 프레임은 이미 미러링된 `feedback::Modal`이므로, 그 마크업과 Vue 프레임의 마크업이 `hk-modal*` 클래스를 공유합니다.

## 열기, 닫기와 안내 문구

`modelValue`(Vue) / `open`(Rust)이 유일한 상태이고 제어됩니다. 모달은 스스로 열리지 않습니다. Vue는 `modelValue`가 true인 동안에만 안쪽 위젯을 렌더링하고, Rust 프레임은 `open`이 false이면 빈 vnode를 전부 반환합니다. 닫기는 한 가지 길 — ✕, 오버레이 누름, Escape — 로 요청되고, 컴포넌트는 거기서 멈춥니다.

Vue는 그 요청을 `update:modelValue(false)`로 다시 발생시키고, 위젯이 오류를 보고하면 **스스로** 닫으므로, 실패한 챌린지가 죽은 위젯을 가진 모달을 화면에 남기지 않습니다. `[D]` Rust 형태는 모든 닫기 요청을 `on_open_change(false)`로 보고하고 결코 스스로 닫지 않습니다. 위젯 안에 제공자가 없으니 반응할 오류 채널이 없어서, 시도가 실패했는지 판단하고 프레임을 닫는 것은 호스트입니다.

안내 문구 줄은 고정 문구 — "Complete the verification below to continue" — 이고 prop이 아닙니다. 제목은 prop이지만, 설정되지 않은 제목은 빈 문자열이 아닙니다. "Security check"로 대체되고, Vue의 조회는 nullish라서 명시적으로 빈 제목은 비어 있는 채로 남습니다.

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

사이트 키가 비어 있으면 두 카드 모두 프레임 안에 위젯의 플레이스홀더 안내를 그립니다. 모달은 프레임이고 위젯은 프레임이 호스팅하는 것이라, 위젯 자체의 미구성 모드가 그대로 비칩니다. Rust 카드의 짧고 잘못돼 보이는 스냅샷은 **계약이 아니라 미러 결함입니다**. `Modal` 블록 안의 `connect(props, (…).map(…))`이 props에서 전달 함수를 떨어뜨리고 그 반환값으로 대체해서, 자식 슬롯이 `Option<Void>`로 도착하고 프레임의 내용이 있어야 할 자리에 `undefined` 텍스트로 렌더링됩니다.

## 프레임이 전달하는 것

Vue는 위젯으로 네 가지 prop — `siteKey`, `provider`, `scriptUrl`, `attempt` — 를 전달하고, 위젯의 `verify` 이벤트를 그대로 다시 발생시킵니다. `disabled` 전달은 없습니다. 모달이 위젯을 비활성화할 방법이 없어서, 키 없는 배포는 대신 플레이스홀더 모드로 갑니다.

Rust 형태는 대신 호스트 쪽 챌린지 어휘를 전달합니다. `challenges`, `attempt`, `state`, `challenge_content`가 모두 위젯에 도달하고, `site_key` / `provider`는 데이터로 함께 갑니다. `[D]` `scriptUrl`은 Rust 표면의 일부가 아니고, `verify` / `error`는 여기서 이벤트가 아닙니다. 답변 경로는 호스트의 것입니다.

`[D]` Rust 형태는 Vue에 없는 **children 슬롯**을 더합니다. 안내 문구와 위젯 뒤에 `.s-captcha-modal` 안쪽에서 렌더링되는 콘텐츠입니다. 답변 필드와 제출 버튼이 들어갈 자리인데, Vue의 답변 UI는 제공자의 iframe 안에 살아서 채널이 필요 없기 때문입니다. 프레임은 위젯의 시각 상태를 `.s-captcha-modal`의 `data-state`로도 공개하며, Vue는 그러지 않습니다.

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

## 폭, 제목과 그 밑의 프레임

`width`는 프레임 자체의 프리셋(`xs` 20rem, `sm` 32rem, `md` 40rem, `lg` 56rem, `xl` 72rem)이나 어떤 CSS `max-width` 값이든 받습니다. 기본값이 `30rem`이라서 캡차 카드가 일반 모달보다 조금 좁습니다. 값은 프레임에 의해 `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`로 제한되고, 휴대폰에서는 프레임이 바텀 시트로 도킹합니다.

`[D]` Rust에서 프레임이 호스트에게 넘기는 것은 모달이 모두 물려받습니다. `<Teleport>`가 없어서 표면은 `position: fixed`로 제자리에 렌더링되며 변환이나 `contain`이 적용된 조상 안에 있으면 안 됩니다. 호스트의 스태킹 컨텍스트를 넘는 z 밴드가 없습니다. 포커스 트랩이 없습니다. 이탈 전환이 없어서 `afterLeave`도 없습니다.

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

두 번째 Rust 인스턴스는 닫혀 있어서 마찬가지로 아무것도 그리지 않습니다. 그것은 스타일이 적용된 구멍이 아니라 프레임 자체의 빈 vnode 갈래입니다. 위 카드에서 스냅샷으로 닫을 수 있는 것은 없습니다. 스냅샷은 핸들러를 실행하지 않으므로, ✕와 오버레이는 실행 중인 호스트가 응답할 요청 경로를 그려 둘 뿐입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**속성** — `CaptchaModal`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- 프레임은 `aria-modal="true"`를 가진 `role="dialog"`이고 접근 가능한 이름을 제목에서 가져옵니다. 제목이 비었고 대체값도 없는 캡차 모달은 이름이 없을 것입니다. "Security check"로의 nullish 대체가 그것이 실수로 일어나지 않게 막습니다.
- Vue는 모달의 포커스 트랩을 돌립니다. Tab은 프레임 안에 머물고, 포커스는 열 때 들어가고 닫을 때 여는 요소로 돌아갑니다. Rust 프레임은 ARIA 속성과 `tabindex="-1"`을 제공하지만 트랩도 포커스 관리도 없으므로, Rust 호스트가 포커스를 직접 두고 복원합니다.
- Escape는 `closable`(기본값)이 true인 동안에만 프레임에 닿습니다. Vue에서는 키를 루트에서 읽고 이미 `preventDefault`를 호출한 중첩 컨트롤에 양보하며, Rust에서는 트랩이 없어서 포커스가 대화 상자 안에 있을 때만 보입니다.
- 제공자들이 자기 iframe 안에서 렌더링하므로, 챌린지의 내부 키보드 경로는 Cloudflare나 Google의 것입니다. 모달도 위젯도 그 주위에 랜드마크나 레이블을 더하지 않습니다.
- 오류 시 자동 닫기는 조용합니다. 모달이 사라졌다고 낭독하는 것이 없습니다. 실패 메시지를 들을 수 있게 해야 하는 호스트는 닫은 뒤에 자체 라이브 영역을 렌더링합니다.
- Rust children 슬롯은 답변 필드가 사는 곳이고, 그 필드는 Rust 형태에서 키보드로 닿을 수 있는 유일한 캡차 입력입니다. 플레이스홀더가 아니라 진짜 `<label>`을 주십시오.

## 관련 컴포넌트

- [CaptchaWidget](./captcha-widget.md) — 이 모달이 호스팅하는 위젯이며, 인라인 대안입니다.
- [Modal](./modal.md) — 밑의 프레임으로, 자체 폭, 패딩, 닫기 계약을 갖습니다.
- [AuthSubmitButton](./auth-submit-button.md) — 제출 시점에 이 모달을 여는 제출 컨트롤입니다.
