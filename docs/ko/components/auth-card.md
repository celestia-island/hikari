---
title: 인증 카드
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard 인증 카드

`HkAuthCard`는 모든 Celestia 로그인 표면이 그려지는 셸입니다. 중앙 정렬 헤더(선택적 로고, 제목, 선택적 부제목) 위에 세로 열의 폼 본문이 놓이고, 폼 아래에 앉는 행들 — 로그인 유지, 약관 동의, "계정 만들기" 링크 — 을 위한 선택적 푸터 스트립이 있습니다. 카드 프레임과 부드러운 높이 전환을 소유하며, 필드는 결코 소유하지 않습니다.

`AuthCard`는 그 셸의 Rust 미러로, `hikari_components::auth`에 있습니다(`theme::` 미러들과 달리 크레이트 루트에서 닿을 수 있습니다).

- 표면이 *폼*일 때 쓰십시오. 로그인, 가입, 첫 실행 설정입니다. 폼이 없는 화면 — 릴레이 스플래시, 콜백 교환, 터미널 성공 페이지 — 은 [AuthHandoff](./auth-handoff.md)이며, [AuthScreen](./auth-screen.md) 안에서 같은 `.s-auth-card` 문법을 그립니다.
- 카드는 프레임이지 폼 시스템이 아닙니다. 필드, 검증 배너, 제출 버튼은 호스트의 마크업이고, 카드의 슬롯 배치(아래에 설명하는 header / body / footer)가 계약 전체입니다.
- 카드는 **자체 스타일시트를 배포하지 않습니다**. 그 기하 구조는 `packages/vue/src/styles/admin-tokens.scss`의 `s-*` auth 어휘입니다. Rust 폼을 렌더링하는 호스트는 카드가 그려지도록 `vue-admin-tokens` 크롬 레이어를 로드해야 합니다.

## 임포트

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `AuthCard(AuthCardProps { … })`이고, `rsx!` 안에서는 요소 형태가 `AuthCard { … }`입니다. 네 슬롯은 일대일로 대응합니다. Vue의 `logo` 슬롯은 `logo`이고, 기본 슬롯은 `children`이며(기본값이 있어 맨 `Element`이므로 `Some(…)`이 아니라 `children: rsx! { … }`로 씁니다), `footer`는 `Option<Element>`인 `footer`이므로 그것만 `Some(rsx! { … })`를 받습니다.

## 프레임, 그리고 각 슬롯이 받는 것

루트는 `div.s-auth-card`를 감싸는 `div.s-auth-card-height` 래퍼입니다. 이 래퍼는 다음 절에서 설명하는 높이 계약 때문에 존재하며 그 밖에는 아무 이유도 없습니다. 카드 안의 행은 고정되어 있습니다. `div.s-auth-header`(로고, `h1.s-auth-title`, 부제목이 비어 있지 않을 때만 `p.s-auth-subtitle`), 본문을 위한 `div.s-auth-form`, 그리고 footer 슬롯이 주어졌을 때 `div.s-auth-footer`입니다.

`footer`는 가장 넓은 행에 맞춰 크기가 정해지고 카드 안에서 가운데 정렬된 플렉스 **열**입니다. 슬롯의 자식마다 행 하나이고 행들은 왼쪽 모서리 하나를 공유합니다. 한 줄처럼 읽혀야 하는 행은 자식 요소 하나여야 합니다. 최상위 자식 둘은 결코 한 줄을 공유하지 않습니다. 폼과 푸터 사이에 있던 `methods` 블록은 은퇴했으며, 방식 선택은 폼 아래에 쌓인 행이 아니라 플로의 세그먼트 그룹에 삽니다.

폭 상한은 사용자 정의 속성 하나, `--hk-auth-card-max-width`(대체값 `28rem`)입니다. 어떤 조상에든 설정하면 모든 인증 표면의 상한을 한 번에 정할 수 있습니다.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## 부드러운 높이 계약

카드의 콘텐츠는 사용자가 이끕니다. 채널 탭이 본문을 바꾸고, 검증 배너가 나타나며, 로케일 전환이 레이블의 배치를 바꿉니다. 그렇지 않으면 높이가 두 레이아웃 사이에서 툭 튈 것입니다. 래퍼는 명시적 `height`를 소유하고 카드의 자연 높이를 향해 애니메이션합니다:

- **마운트**: 애니메이션 상태가 불가능한 동안 래퍼가 `offsetHeight`에서 높이를 심으므로 첫 페인트는 결코 애니메이션하지 않습니다.
- 카드(래퍼가 아닌)의 `ResizeObserver`가 콘텐츠 기인 변화에 반응합니다. 1px 미만의 변화는 무시되어 반올림 잡음이 순환을 시작할 수 없습니다.
- 실제 변화는 `s-auth-card--measuring`을 더하고 — `overflow: hidden`이 적용되는 유일한 지점입니다 — 높이를 다시 쓴 뒤, CSS 전환이 래퍼를 애니메이션합니다.
- 클립은 래퍼 자체의 `transitionend`(`propertyName === "height"`)로 풀리고, 그것이 끝내 오지 않으면 450ms 백스톱 타이머로 풀립니다. 애니메이션 사이에 카드는 클립을 지니지 않으므로 그림자, 포커스 링, 팝오버가 정지 상태에서 잘리지 않습니다.
- `prefers-reduced-motion: reduce`는 전환을 끄므로, 옵저버는 측정 창을 **열지 않고** 높이를 직접 씁니다(백스톱 동안 유지된 클립은 가려 줄 애니메이션이 없이 그림자를 자를 것입니다).

`smoothHeight: false`는 완전히 빠져나갈 수 있게 합니다. 래퍼는 여전히 렌더링되지만(DOM 형태가 안정적으로 유지됩니다) 높이 스타일도, 옵저버도, 리스너도 설치되지 않습니다. 이 prop은 **마운트 시 한 번** 읽히므로 런타임 토글은 무시됩니다. 변경된 `:key`로 다시 마운트해야 새 값이 적용됩니다. `ResizeObserver`가 없어도 컴포넌트는 같은 방식으로 격하됩니다.

`[D]` Rust `AuthCard`는 `smooth_height`를 받지만 그것은 **무효합니다**. 미러에는 요소별 ref와 옵저버를 짝짓는 장치가 없어서 높이가 심어지지 않고 높이 변화가 툭 튑니다. `.s-auth-card-height` 래퍼는 여전히 렌더링되므로 `.s-auth-card`를 직접 자식으로 이름 붙인 호스트 선택자는 계속 동작하고, 시트의 전환과 reduced-motion 탈출구는 그것 없이도 무해하게 남습니다.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## 폭 상한: 속성 하나, 프리셋 셋

Vue는 상한을 **오직** 사용자 정의 속성으로만 공개합니다. Rust 형태는 `max_width`를 더하며, `sm`(22rem), `md`(표준 `28rem`), `lg`(36rem) 중 하나를 받거나, 어떤 CSS `max-width` 값이든 그대로 통과시킵니다. 미러는 프리셋을 해석해 똑같은 `--hk-auth-card-max-width`를 래퍼의 인라인에 공개하므로, 래퍼와 카드는 구조상 하나의 숫자를 유지합니다. 빈 문자열이나 공백뿐인 `max_width`는 설정되지 않은 것으로 계산되며, `style` 속성이 전혀 출력되지 않고 시트의 `28rem` 대체값이 지배합니다. Vue가 속성을 아무 값도 아닌 것으로 설정하는 것과 같은 형태입니다.

`class`는 래퍼에 덧붙는 명시적 Rust prop입니다(Vue는 `attrs.class`를 같은 자리로 통과시킵니다). 은퇴한 원시 `style` 통과는 `max_width`로 대체되었습니다.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**속성** — `AuthCard`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## 접근성

- 헤더가 카드의 제목입니다. `title`이 `h1`이 되므로 인증 카드가 하나인 페이지는 최상위 제목이 정확히 하나입니다. 이미 `h1`을 소유한 표면(자체 페이지 제목이 있는 셸)은 두 번째 `h1`을 얻습니다. 카드에는 제목 수준을 조정하는 장치가 없습니다.
- `subtitle`은 제목이 아니라 `<p>`이고 비어 있으면 전부 생략되므로, 빈 문자열이 접근성 트리에 빈 문단을 남기는 일이 없습니다.
- 카드는 자체 랜드마크도 ARIA role도 더하지 않습니다. 이름 붙이기와 묶기는 호스트가 안에 넣는 것에서 옵니다. 폼 의미론을 얻으려면 본문을 실제 `<form>`으로 감싸십시오. 푸터는 호스트가 쓴 그대로의 행을 담은 평범한 `div`입니다.
- logo 슬롯은 같은 헤더 안에서 `h1` **앞에** 렌더링되므로 텍스트 로고는 제목보다 먼저 읽힙니다. `<img>` 로고는 자체 `alt`가 필요하고, 장식용 마크는 건너뛰어지도록 `alt=""`를 가져야 합니다.
- `--hk-auth-card-max-width`는 그려지는 폭만 바꿉니다. 재배치 계약을 더하지 않고, 카드는 내부적으로 스크롤하지 않습니다. 긴 푸터는 카드를 스크롤 가능하게가 아니라 더 높게 만듭니다.
- 부드러운 높이 래퍼는 전환을 가진 평범한 `div`입니다. 측정 클립은 최대 전환 한 번(또는 450ms) 동안만 지속되고 정지 상태에서는 결코 적용되지 않으므로, 포커스된 요소를 애니메이션보다 오래 접근성 트리나 포인터로부터 숨길 수 없습니다.

## 관련 컴포넌트

- [AuthScreen](./auth-screen.md) — 헤더 스트립과 컴플라이언스 푸터 사이에 이 카드를 가운데 두는 전체 페이지 셸입니다.
- [AuthHandoff](./auth-handoff.md) — 폼이 없는 로그인 화면(리디렉트, 완료 중, 성공, 실패, 만료)입니다.
- [AuthSubmitButton](./auth-submit-button.md) — 카드 본문에 속하는 제출 컨트롤입니다.
