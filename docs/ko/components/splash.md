---
title: 스플래시
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash 스플래시

`HkSplash`는 전체 뷰포트 브랜딩 스플래시입니다. 로고, 제목, 선택 사항인 부제목과 설명, 상태 배지, 동작 행, 그리고 바닥 밴드로 구성됩니다. 앱 자체가 곧 메시지일 때 제품이 보여 주는 표면입니다. 점검 공지, "출시 예정" 페이지, 오프라인 화면, 릴리스 공지가 여기에 해당합니다.

- 이 컴포넌트는 **정적 구성**입니다. 스타일시트에는 `@keyframes`도 `transition`도 전혀 없으므로 아무것도 애니메이션되지 않고 JS 타임라인 뒤에 가려지는 것도 없습니다. 렌더링한 결과가 곧 스냅샷이 보여 주는 결과입니다.
- 상태 배지가 유일한 상태 요소입니다. `status`는 `online` / `offline` / `loading` / `coming-soon` 중 하나이고(기본값은 `coming-soon`) 고정된 배지 변형에 매핑됩니다.
- 재시도 경로가 있는 오류 페이지는 `HkErrorLanding`이고, 장식용 테마 위젯은 [ThemeDecor](./theme-decor.md)입니다.

## 임포트

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

Rust의 `Splash`는 **`theme::`**에 있으므로 크레이트 글롭에는 맨 이름이 없습니다. 이를 확인하기 위해 트리를 네 가지 방식으로 컴파일했습니다.

| 표기 | 결과 |
| --- | --- |
| 크레이트/prelude glob만 있을 때 `rsx! { Splash { … } }` | **실패** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **실패** — `error: unexpected token` |
| `use hikari_components::theme::Splash;` 다음 `rsx! { Splash { … } }` | **컴파일됨** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` 다음 맨 태그 | **컴파일됨** |

`SplashProps`는 프렐류드에 **있습니다**(테마 props 구조체들이 그곳에서 다시 내보내집니다). 그래서 함수와 상태 열거형만 이름을 붙여 임포트하면 됩니다.

## 로고, 제목, 부제목과 설명 슬롯

`logo`는 이미지 URL이고 `title`은 제목이며 로고의 `alt`이기도 합니다. 제목은 **항상** 렌더링되는 유일한 요소입니다. `title`이 설정되지 않으면 `title` 슬롯으로 대체되고, 둘 다 없으면 빈 `h1`이 됩니다. 그래서 제목 없는 스플래시도 올바른 제목 구조를 갖습니다(동시에 채워야 할 빈 제목도 갖습니다).

`subtitle`은 제목 아래 한 줄입니다. 더 긴 내용은 `description` 슬롯에 넣습니다. 이 슬롯은 부제목 아래에 자유 콘텐츠로 렌더링됩니다. `logo`, `subtitle`, `title`은 **양쪽 모두에서** 진릿값 검사를 합니다. 빈 문자열은 아무것도 렌더링하지 않으므로, 데이터 기반 스플래시는 호스트에서 분기하지 않고도 "로고 없음"을 `""`로 넘길 수 있습니다.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## 상태 배지와 두 개의 레이블 채널

`status`는 고정된 표를 통해 배지 변형을 선택합니다. `online` → success, `offline` → error, `loading` → warning, `coming-soon` → primary입니다. 인식되지 않는 값도 primary로 떨어집니다. 표를 조회할 때 `|| "primary"` 가드가 붙기 때문입니다. Vue의 `status` 문자열에 오타가 있으면 예외를 던지는 대신 primary 배지가 표시됩니다. Rust의 `SplashStatus` 열거형에는 실제 토큰 네 개만 있으므로, 이 가드는 prop이 아니라 `splash_badge_variant(raw)`를 통해 검증됩니다.

**보이는 텍스트**는 `statusLabel`이 설정되어 있으면 그 값이고, 아니면 원시 토큰입니다(`online`, `offline`, `loading`, `coming-soon`). 이 부분에서 API가 양쪽 모두 사용자에게 직접 노출됩니다. 하이픈이 들어간 "coming-soon"을 "Coming soon" 대신 표시하는 제품은 실수가 아니라 토큰을 그대로 보여 주는 것입니다.

`statusLabel`은 양쪽에 있습니다. `status`는 Rust 쪽에서 열거형(`SplashStatus::Offline`)이고 Vue 쪽에서는 문자열 유니온입니다.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

이 네 개의 스플래시는 각각 뷰포트 전체를 차지합니다. 루트가 박스가 아니라 전체 높이 페이지 구성이기 때문입니다. 따라서 한 예제에 두 개를 쌓는 것은 문서용 형태일 뿐이고, 실제 페이지에는 스플래시가 정확히 하나만 있습니다.

## 바닥 밴드와 제목 대체 규칙

`footer`는 구성의 아래쪽, 가운데 정렬된 `<main>` 바깥에 `<footer>` 밴드를 렌더링하는 슬롯입니다. 빌드 번호, 법적 고지 문구, 링크 행처럼 메시지가 아니라 페이지 부속물에 속하는 내용이 들어갑니다. `actions`는 `<main>` 안, 상태 배지 아래의 행이며 어떤 노드든 받습니다. 버튼, 링크, 작은 폼 모두 가능합니다.

`title`(prop)이 `title` 슬롯보다 우선합니다. 이 슬롯은 호스트가 로고의 `alt` 동작을 포기하지 않고 스타일이 적용된 워드마크를 렌더링할 수 있도록 존재합니다. prop이 설정되면 양쪽 모두에서 슬롯은 완전히 무시됩니다.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**속성** — `Splash`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## 접근성

- 제목은 실제 `h1`이고 항상 존재하는 유일한 요소이므로, 페이지에는 항상 최상위 제목이 있습니다. `title`도 슬롯도 채워지지 않으면 빈 제목이 됩니다. 실제 페이지에서는 절대 비워 두지 마십시오.
- 로고의 `alt`은 제목이며, 제목이 없으면 지역화된 "Logo"(`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`)로 대체됩니다. 인접한 `h1` 텍스트를 그대로 반복하는 로고 이미지는 두 번 낭독됩니다. 제목을 넘겨 alt가 이를 반복하게 하거나, 중복을 감수하십시오. 컴포넌트는 이 이미지를 장식용으로 표시하지 않습니다.
- 상태 배지는 시각적 요소입니다. 색은 배지 변형이 담고, 텍스트는 `statusLabel` 또는 원시 토큰입니다. `role="status"`도 라이브 영역도 없으므로 상태 변경이 낭독되지 않습니다. "loading"에서 "online"으로 바뀌는 스플래시는 호스트가 포커스를 옮기거나 직접 알려야 합니다.
- 바닥 영역은 `<footer>` 요소로 렌더링되며, 스플래시가 페이지의 최상위일 때만 `contentinfo`가 됩니다. 다른 article이나 section 안에 중첩되면 범위가 한정된 footer가 됩니다.
- 이 구성에서 마운트 시 포커스를 받는 요소는 없고, 동작 행은 평범한 콘텐츠입니다. 스플래시 자체가 키보드 탐색 가능하다고 기대하지 말고 실제 컨트롤을 넣으십시오.

## 관련 컴포넌트

- [ThemeDecor](./theme-decor.md) — 페이지를 메시지로 대체하는 대신 페이지 위에 장식 위젯을 배치하려는 테마를 위한 컴포넌트입니다.
