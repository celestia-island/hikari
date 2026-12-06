---
title: 쿠키 동의
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent 쿠키 동의

`HkCookieConsent`는 최소한의 GDPR 쿠키 고지입니다: 수락 동사가 붙은 짧은 한 줄의 텍스트로, 방문자가 수락할 때까지 한 번 표시되고, 수락한 뒤에는 아주 작은 쿠키 글리프만 확인 표시로 남습니다. 배너 전체가 이것입니다 — 환경설정 대화 상자도, 범주 목록도, 정책 편집기도 없습니다.

`CookieConsent`는 그 고지의 Rust 미러이지만 **제어 방식**입니다: Vue는 `localStorage`를 읽고 시간대를 추측하는 반면, Rust 형태는 `visible` / `accepted`를 prop으로 받고 모든 선택을 콜백으로 보고합니다.

- 배포에 동의 문구 한 줄이면 충분하고 그 이상은 필요 없을 때 사용하십시오. 범주, 토글, 영속되는 정책 문서를 갖춘 실제 동의 관리 화면은 호스트 자신의 대화 상자입니다. Rust 형태는 이를 위해 `customize` 동사까지 예약해 두었습니다.
- 이 고지는 토스트도, 대화 상자도, 페이지 레이아웃의 배너 영역도 아닙니다: 인라인 `span`이고, 어디에 놓을지는 호스트가 정합니다.
- Vue 쪽에서 고지의 표시 여부는 정말로 시간에 의존합니다 — 마운트 시점에 저장소와 시간대로부터 결정되므로, 페이지 푸터에 연결하기 전에 아래의 "유럽 게이트"를 읽어 두십시오.

## 임포트

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent`는 **prop을 전혀 받지 않고** 자체 상태로 렌더링합니다. Rust 형태는 같은 상태를 prop으로 받습니다 — `visible`, `accepted`, `text`와 세 가지 레이블 재정의 — 그리고 세 개의 콜백(`on_accept`, `on_reject`, `on_customize`)도 받습니다.

## 유럽 게이트와 저장소 키

Vue는 마운트 시점에 모든 것을 결정합니다:

1. `localStorage["hikari-cookies-accepted"]`를 읽고 정확히 문자열 `"1"`인 경우를 이미 수락한 것으로 취급합니다;
2. 수락되지 않았다면 `Intl.DateTimeFormat().resolvedOptions().timeZone`을 읽고, 시간대 이름이 `"Europe/"`로 시작할 때만 고지를 보여 줍니다;
3. 수락하면 같은 키에 `"1"`을 다시 쓰고, 로컬 수락 플래그를 뒤집고, 고지를 숨깁니다.

`Europe/*` 밖에서는 아무것도 렌더링되지 않고 아무것도 쓰이지 않습니다. 키는 hikari 자체의 네임스페이스(`hikari-cookies-accepted`)입니다. 상류의 plana-legacy 원본은 `plana-cookies-accepted`를 사용했으므로, 레거시 레이어에서 이전해 온 호스트는 수락되지 않은 상태에서 한 번 시작합니다.

`[D]` Rust 형태는 이 중 어느 것도 하지 않습니다: `visible`과 `accepted`가 prop으로 들어오고, 저장소, 유럽 판정, 정책 결정은 모두 호스트가 소유합니다. 덕분에 브라우저 없이도 이 고지를 렌더링할 수 있습니다. 렌더 게이트에는 꼭 기억해 둘 순서 규칙이 하나 있습니다 — **수락이 표시보다 우선합니다**: 수락 후에도 `visible: true`를 남겨 두는 호스트라도 마커로 접힙니다.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

TSX 카드는 게이트를 정직하게 보여 줍니다: 시간대가 `Europe/*` 영역이 아니고 저장소 키도 설정되지 않은 머신에서는 마운트된 컴포넌트가 아무것도 그리지 않습니다. Rust 카드는 항상 그립니다 — 먼저 고지를, 그다음 확인 글리프를 — 두 상태 모두 전달되었기 때문입니다.

## 세 가지 렌더 모드

컴포넌트의 출력은 정확히 세 가지이며 두 플래그로 선택됩니다:

| 모드 | 플래그 | 출력 |
| --- | --- | --- |
| 숨김 | `visible: false`, `accepted: false` | 전혀 없음 |
| 공지 | `visible: true`, `accepted: false` | 본문과 동사가 들어간 `span.s-cookie-consent` |
| 동의됨 | `accepted: true` | 12px의 톤다운 쿠키 글리프만 |

Vue의 고지 모드는 텍스트 자식 하나와 버튼 하나입니다: 번들의 문구 "This site uses cookies"와 "OK" 레이블이 붙은 수락 버튼입니다. 둘 다 하나의 `<span>` 안에 있으므로 고지는 흐름을 깨뜨리지 않고 푸터 한 줄이나 상태 표시줄에 놓일 수 있습니다 — 위치 지정된 배너가 아닙니다.

수락 마커는 `svg.s-cookie-consent-icon`이고, 성공 색상에 `opacity: 0.5`, `cursor: default`로 그려집니다. 이는 확인을 표시할 뿐이며 클릭해도 아무 동작을 하지 않습니다.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## 수락, 거부, 사용자 지정

Vue는 **하나의 동사**만 제공합니다: 수락입니다. Rust 형태는 세 개를 제공합니다. 거부 경로가 없는 동의 배너는 동의 배너라고 하기 어렵기 때문입니다:

- `accept`는 항상 렌더링됩니다;
- `reject`는 항상 렌더링됩니다;
- `customize`는 `on_customize`가 연결된 경우에만 렌더링됩니다 — 연결되지 않은 버튼은 죽은 버튼일 뿐입니다.

셋 모두 같은 클래스 `.s-cookie-consent-ok`를 입고(시트는 배경 투명, primary 잉크, 세미볼드라는 텍스트 액션 목소리를 하나만 정의합니다), `data-action` 토큰(`accept` / `reject` / `customize`)으로 구분됩니다. 추가 동사를 위해 새 클래스를 만들지 않았습니다 — 스타일이 없는 거부 버튼은 보이지 않는 컨트롤이 되기 때문입니다. 렌더 순서는 거부, 수락, 사용자 지정입니다.

모든 레이블과 고지 텍스트는 크레이트의 번들을 기본값으로 하며 prop 단위로 재정의할 수 있습니다. *환경설정* 흐름을 원하는 Rust 호스트는 `on_customize`를 연결하고 자체 대화 상자를 열며 — 미러는 상태를 유지하지 않으므로 — 결과를 `accepted` / `visible`에 직접 씁니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

앞의 두 고지는 사용자 지정 동사만 다르고, 세 번째는 Accepted 모드의 같은 카드입니다. 크래시 후 복귀하는 경로가 바로 이 모습입니다(수락이 낡은 `visible: true`를 이깁니다).

<!-- api:start -->
## API

### Vue

### Rust

**속성** — `CookieConsent`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## 접근성

- 고지 모드는 텍스트 뒤에 실제 `<button type="button">` 요소가 이어집니다: 동사들은 읽기 순서대로 키보드로 도달할 수 있고 보이는 레이블을 접근 가능한 이름으로 갖습니다. Rust 버튼은 `type="button"`을 명시하므로 `<form>` 안에 마운트된 고지가 실수로 제출자가 되는 일은 없습니다.
- **라이브 영역도 배너 역할도 없습니다**. 고지는 호스트가 마운트할 때 나타나며, 스크린 리더는 그곳으로 이동해야만 도달합니다. 반드시 알려야 하는 호스트는 자체적인 polite 라이브 영역 안에 이를 마운트해야 합니다.
- 수락 마커는 `aria-hidden="true"`인 SVG 글리프이므로, 수락하고 나면 스크린 리더 사용자는 고지를 완전히 잃습니다 — "cookies accepted"라는 텍스트가 어디에도 없습니다.
- 고지 색상은 `--text-2xs`(0.625rem) 크기의 `rgb(var(--color-muted))`입니다: 타입 스케일에서 가장 작은 단계에 흐린 잉크입니다. 법적 각주에 해당하며, 방문자가 한눈에 읽어야 하는 것은 아닙니다.
- 수락 버튼의 포커스 링은 명시적입니다(`outline: 2px solid`, 2px 오프셋). 거부와 사용자 지정 동사는 같은 클래스를 공유하므로 같은 링을 갖습니다.
- 포커스를 가두는 것도 없고 모달을 만드는 것도 없으므로 고지는 페이지를 막지 않습니다 — 방문자는 이를 무시하고 계속 작업할 수 있습니다.

## 관련 컴포넌트

- [AuthScreen](./auth-screen.md) — 같은 방식으로 배포의 규정 준수 문구를 푸터에 담는 인증 페이지 셸입니다.
- [Alert](./alert.md) — 고지에 아이콘과 톤이 필요할 때 쓰는 인라인 메시지 컴포넌트입니다.
