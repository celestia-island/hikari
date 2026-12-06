---
title: 캡차 위젯
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget 캡차 위젯

`HkCaptchaWidget`은 제공자에 구애받지 않는 조용한 캡차 상자입니다. `provider`가 프로토콜(Cloudflare Turnstile 또는 Google reCAPTCHA)을 고르고, `siteKey`가 사이트 키이며, 컴포넌트가 제공자의 CDN 스크립트를 URL마다 한 번씩 지연 로드하고, 챌린지를 자체 호스트 요소에 렌더링하며, 챌린지가 성공하면 검증 토큰을 발생시킵니다.

`CaptchaWidget`은 같은 상자의 Rust 미러이지만 **순수 렌더러**입니다. 스크립트도, iframe도, 제공자도 없습니다. 챌린지는 호스트가 공급합니다.

- 폼을 캡차로 가려야 할 때마다 쓰되, 검사가 폼 인라인이 아니라 제출 시점에 나타나야 하면 모달 호스트 [CaptchaModal](./captcha-modal.md)을 선호하십시오.
- 빈 `siteKey`(또는 `disabled`) 모드는 퇴화한 사례가 아니라 실제 배포 형태입니다. 키가 없으면 위젯이 검증이 구성되지 않았다는 점선 플레이스홀더를 렌더링하고 아무것도 발생시키지 않습니다. 따라서 배포는 캡차 제공자 없이 나가서 나중에 켤 수 있습니다.
- 제공자 CDN 없이 검사를 돌려야 할 때 — 임베디드 호스트, 오프라인 콘솔, DOM이 없는 waku — Rust 형태를 고르십시오.

## 임포트

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget`은 평범한 함수 `CaptchaWidget(CaptchaWidgetProps { … })`이고, `rsx!` 안에서는 요소 형태가 `CaptchaWidget { … }`이며 모든 prop을 생략할 수 있습니다. Rust의 기본 `site_key`는 `""`로, Vue의 플레이스홀더 모드입니다. 따라서 빈 `CaptchaWidget {  }`는 `<HkCaptchaWidget siteKey="" />`와 똑같이 안내를 렌더링합니다.

## 플레이스홀더 모드와 두 제공자 프로토콜

Vue에서 `siteKey: ""` **또는** `disabled: true`는 위젯을 무동작 플레이스홀더 모드로 둡니다. 방패 경고 글리프와 "Verification is not configured for this deployment (no site key provided)" 안내를 담은 `div.s-captcha-widget.s-captcha-widget-placeholder`입니다. 아무것도 로드되지 않고 아무것도 발생하지 않습니다.

제공자 모드에서 컴포넌트는:

1. 스크립트 URL을 해석합니다. `scriptUrl`이 있으면 그것을, 없으면 제공자의 공식 CDN URL(`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`)을 씁니다.
2. 그것을 위한 `<script async defer>`를 덧붙이고, 페이지의 모든 인스턴스가 URL마다 하나의 프라미스를 공유합니다.
3. 위젯을 `div.s-captcha-widget-host`에 렌더링하고 제공자의 토큰 콜백을 `verify`로 전달합니다.
4. 언마운트 시 렌더링했던 제공자 위젯을 제거합니다.

알 수 없는 `provider` 값 — 설정의 오타 — 은 스크립트를 건드리기 전에 예외를 던지고, 그 메시지가 `error`에 도달합니다("no script URL for captcha provider "…""). 이는 일부러입니다. `undefined` URL을 할당하면 브라우저가 `<origin>/undefined`를 가져오고 엉뚱한 로드 실패를 보고할 것이기 때문입니다.

Rust 형태는 `provider`를 **데이터로만** 지닙니다. `data-provider`에 실릴 뿐 아무것도 고르지 않는데, 스크립트를 아예 로드하지 않기 때문입니다.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

두 카드 모두 같은 점선 안내를 그립니다. 첫 번째 Vue 인스턴스는 사이트 키가 없어서, 두 번째는 비활성화되어 있어서이고, Rust 쌍도 마찬가지인데 `disabled: true`가 거기서도 키를 덮어쓰기 때문입니다.

## Rust 형태: 호스트가 공급하는 챌린지

Vue가 제공자의 iframe을 마운트하는 자리에서, Rust 미러는 호스트가 공급한 챌린지를 그립니다:

- `challenges`는 `CaptchaChallenge { glyphs, seed, width, height }`의 목록입니다. `attempt`로 고른 항목(인덱스 `attempt % len`)이 **자족형 SVG**로 렌더링됩니다. 옅게 물든 바탕, 시드 기반 잡음 획 네 개, 시드 기반 점 스물네 개, 그리고 글리프마다 시드 기반 위치, 크기, 회전을 가진 `<text>` 하나입니다. 같은 시드는 언제나 같은 프레임을 그리므로, 위젯은 테스트에 DOM이 필요 없습니다.
- `challenge_content`는 호스트가 그 호스트 상자에 자체 마크업을 원할 때 `challenges`를 이기는 슬롯입니다.
- `attempt`는 제공자를 리셋하는 대신 챌린지를 **회전**합니다. 올리면 인덱스가 나아가며, "실패한 제출 뒤에 새 챌린지를 강제한다"는 같은 의도를 데이터로 표현한 것입니다.
- `state`는 제어된 시각 상태로 `idle` / `loading` / `verified` / `error`이며, 루트의 `data-state`로 공개됩니다. `loading`은 `p.s-captcha-widget-loading`도 그립니다.

상자는 각 변이 32에서 4096 CSS 픽셀 사이로 클램프되므로, 엉뚱한 `0`이 아무것도 붕괴시키지 않고 거대한 값이 레이아웃을 터뜨리지 않습니다. 기본값은 200×60입니다.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

두 번째 인스턴스는 다른 회전과 로딩 줄을 보여 줍니다. `attempt: 1`이 두 번째 챌린지를 고릅니다.

## 토큰, 리셋, 그리고 양쪽이 호스트에게 남기는 것

Vue의 토큰은 일회용입니다. 실패한 제출 뒤에 호스트가 `attempt`를 올리면, 렌더링한 위젯 id로 제공자의 `reset()`을 호출합니다. 위젯이 없을 때 `attempt`를 바꾸면 아무 일도 일어나지 않습니다. 리셋할 것이 없습니다.

그 형태도 여전히 플레이스홀더 모드로 시작합니다. 빈 `site_key`가 양쪽 모두에서 플레이스홀더 판정이기 때문입니다. Rust 호스트는 비어 있지 않은 키와 함께일 때만 챌린지를 주입합니다(아무 안정적인 문자열이나 되고, 미러는 그것을 어디로도 보내지 않습니다).

Rust 형태에는 토큰이 전혀 없습니다. `[D]` `verify`와 `error` 이벤트는 Rust에서 위젯 내부의 근원이 없습니다. 위젯 안에서 챌린지를 실행할 수 있는 것이 없기 때문입니다. 그것들은 호스트 자체의 제출 경로입니다. 실제로 Rust 호스트는 운영자에게 자체 필드로 답을 묻고, `challenges[attempt % len]`과 대조한 뒤, 결과를 `state`(와 자체 메시징)로 다시 공개하며 재시도를 위해 `attempt`를 올립니다. `scriptUrl`은 Rust 표면의 일부가 아니고, Rust 쪽 `disabled`는 "플레이스홀더를 렌더링"한다는 뜻뿐입니다. Vue의 `disabled`는 키가 있을 때 제공자가 렌더링되는 것도 멈춥니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

끝의 인스턴스는 호스트 클래스가 수정자 뒤에서 플레이스홀더 상자 자체에 실리는 모습을 보여 줍니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**속성** — `CaptchaWidget`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## 접근성

- 플레이스홀더 상자는 장식 글리프 옆의 일반 텍스트입니다. 안내가 검증이 없는 이유를 밝히므로, 스크린 리더 사용자가 폼이 완성되었는지 의아해하지 않습니다.
- Rust 챌린지 SVG는 일반적인 접근 가능한 이름("Verification challenge")을 가진 `role="img"`입니다. 답은 결코 속성으로 기록되지 않습니다. 그려진 글리프가 챌린지이므로, 보조 기술이 마크업에서 해를 읽어 낼 수 없습니다.
- 로딩 줄은 위젯 안의 정적 텍스트이고 라이브 영역이 아닙니다. 느린 스크립트 로드는 호스트가 자체 상태를 렌더링하지 않는 한 아무것도 낭독하지 않습니다.
- 제공자 위젯은 자체 iframe 안에서 렌더링되므로, 내부 키보드 경로와 접근 가능한 이름은 제공자의 것입니다. 라이브러리는 그 안에서 포커스를 가두지도, 레이블을 붙이지도 않습니다.
- Rust 위젯은 자체 포커스 가능한 요소를 더하지 않습니다. 답변 입력도, 제출 컨트롤도, 그 포커스 순서도 호스트의 것입니다.
- `state`는 `data-state`, 즉 시각적 톤만 구동하고 ARIA 상태는 더하지 않습니다. "검증됨" / "실패"를 낭독해야 하는 호스트는 자체 라이브 영역에서 그렇게 합니다.

## 관련 컴포넌트

- [CaptchaModal](./captcha-modal.md) — 제출 시점에 열리는, 이 위젯의 모달 호스트입니다.
- [AuthSubmitButton](./auth-submit-button.md) — 인증 챌린지 생명주기의 일부로 캡차 토큰을 획득하는 제출 컨트롤입니다.
