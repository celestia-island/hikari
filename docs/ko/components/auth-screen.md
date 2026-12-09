---
title: 인증 화면
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen 인증 화면

`HkAuthScreen`은 모든 Celestia 인증 페이지의 페이지 수준 셸입니다. 로그인, 가입, OAuth 인증입니다. 세 개의 세로로 쌓인 플렉스 행으로, 헤더 스트립, auth 카드를 담는 스테이지, 컴플라이언스 문구를 담는 푸터입니다. 스테이지만 유연한 행이므로 세로 가운데 정렬은 구조적입니다. 헤더와 푸터가 얼마나 자라든 카드는 남은 공간의 가운데에 앉습니다.

- 표면이 패널이 아니라 페이지 전체일 때 쓰십시오. `min-height: 100dvh`를 주장하고, 폼 카드가 소유해서는 안 되는 헤더/푸터 기하 구조를 소유합니다.
- 이 셸이 존재하는 이유가 가운데 정렬 계약입니다. 호스트들이 흘러가 있었습니다(한 앱은 `2rem auto 0` 마진으로 카드를 위에 고정했고, 다른 앱은 자체 크롬에서 `calc(100dvh - footer - strip)` 공식을 도출했습니다). 패밀리 전체의 기하 구조가 대신 여기에 삽니다.
- 스테이지는 자식의 폭을 결코 제한하지 않습니다. 카드가 자체 상한(`--hk-auth-card-max-width`, [AuthCard](./auth-card.md) 참고)을 지닙니다. 스테이지가 자식을 좁히는 셸은 그 계약을 포크하게 됩니다.
- 이 컴포넌트는 **Vue 전용**입니다. Rust 크레이트에는 `AuthScreen` 미러가 없으므로, Rust로 렌더링하는 로그인 페이지는 세 행을 직접 만듭니다.

## 임포트

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen`에는 prop 둘과 슬롯 셋이 있고 모두 선택 사항입니다. 빈 `<HkAuthScreen />`은 헤더도 푸터도 없는 유효한 가운데 정렬 스테이지입니다.

## 세 행, 그리고 행이 렌더링되는 조건

행들은 독립적으로 결정됩니다:

- `div.hk-auth-screen-header`는 `header` 슬롯이 주어졌을 때**만** 렌더링됩니다. 전체 폭의 평범한 스트립으로, 브랜드 행, 로케일 선택기, 호스트가 넣는 무엇이든 들어갑니다.
- `main.hk-auth-screen-stage`는 언제나 렌더링됩니다. `align-items: center`, `justify-content: center`, `var(--space-24, 1.5rem)` 패딩을 가진 유연한 가운데 행(`flex: 1 1 auto`)이며, 기본 슬롯을 담습니다.
- `div.hk-auth-screen-footer`는 `footer` 슬롯이 주어졌거나 **또는** `compliance`에 항목이 있을 때 렌더링됩니다. footer 슬롯 내용이 먼저 오고, 그다음 컴플라이언스 블록이 옵니다.

마지막 조건이 알아 둘 가치가 있는 부분입니다. 컴플라이언스 문구만으로도 푸터가 만들어지고, footer 슬롯만으로도 푸터가 만들어집니다. 둘 다 없으면 푸터 요소가 아예 없습니다. 뷰포트 아래에 빈 패딩 스트립이 남는 일은 없습니다.

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

예제는 셸을 상자에 넣습니다. 시트가 루트에 `min-height: 100dvh`를 주장하기 때문에, 문서 스테이지에서 셸은 미리보기 영역 안에 앉지 않고 그것을 전부 차지할 것입니다. 저장소 내 유일한 사용처인 [AuthHandoff](./auth-handoff.md)는 반대로 — 상자에 넣지 않고 페이지 전체로 — 씁니다. 그것이 의도된 용례입니다. 상자에 넣은 인스턴스가 그래도 동작하는 이유가 `min-height`입니다. 루트는 컨테이너를 벗어나지 않고 컨테이너까지 자라므로, 경계가 있는 패널 안에 셸을 마운트한 호스트는 페이지 크기의 오버레이가 아니라 패널과 정확히 같은 높이의 셸을 얻습니다.

## 컴플라이언스 푸터

`compliance`은 `{ title, url? }` 항목의 목록입니다. ICP 등록 번호, 공안 등록, 시스템 이름입니다. 항목마다 가운데 정렬된 `0.75rem` 음소거 텍스트 한 줄로 자체 열 안에 렌더링되므로, 등록 번호가 중간에서 줄바꿈되는 일이 없습니다.

`url`이 있는 항목은 `rel="noopener noreferrer"`와 함께 새 탭에서 열리는 `<a>`로, 없는 항목은 `<span>`으로 렌더링됩니다. 목록 전체는 `nav.hk-auth-screen-compliance`이고, 접근 가능한 이름은 `complianceAriaLabel`에서 옵니다. prop이 설정되지 않으면 랜드마크는 이름 없이 남는데, 이는 의도된 것입니다(등록 링크의 nav는 스스로 설명합니다) 그리고 자체 현지화 문구를 가진 스크린 리더 호스트가 넘겨야 하는 유일한 것입니다.

배포는 값을 자체 구성에서 가져옵니다. hikari는 주어진 것을 렌더링할 뿐 아무것도 검증하지 않습니다.

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## 로그인 페이지 조합하기

완전한 인증 페이지는 셸과 스테이지의 [AuthCard](./auth-card.md), 그리고 호스트가 스트립에 원하는 크롬입니다. footer 슬롯은 "계정이 필요하신가요?" 링크나 로케일 선택기가 등록 문구 위에 들어갈 자리입니다.

플렉스 모델의 두 가지 귀결:

- 스테이지의 높이는 "나머지"이므로, 아주 높은 카드는 카드를 압축하지 않고 페이지를 스크롤하게 만듭니다. 셸 자체의 스크롤 컨테이너는 없습니다.
- `100vh`가 아닌 `100dvh`가 모바일 브라우저 크롬이 푸터를 자르지 않게 하므로, 주소 표시줄이 접히면 셸이 시각 뷰포트를 따라갑니다.

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 접근성

- 스테이지는 실제 `<main>` 요소이므로 셸이 루트인 페이지는 `main` 랜드마크를 공짜로 얻습니다. 한 페이지에 두 셸을 마운트하면 `main` 랜드마크가 둘이 되는데, 어떤 페이지도 그래서는 안 됩니다. 문서당 셸 하나입니다.
- 헤더 스트립은 `<header>`, 푸터는 `<footer>`입니다. 문서의 최상위에서는 이것들이 `banner`와 `contentinfo` 랜드마크로 매핑됩니다. 셸을 article이나 section 안에 중첩하면 범위가 한정되므로, 셸을 다른 랜드마크 영역 밖에 두십시오.
- 컴플라이언스 블록은 `complianceAriaLabel`을 넘기지 않으면 이름이 없는 `nav`입니다. `nav` 랜드마크가 여럿인 페이지(등록 문구와 헤더 메뉴)는 이 하나에 이름을 붙여야 랜드마크 점프로 구별할 수 있습니다.
- 등록 링크는 새 탭에서 열리는 평범한 앵커입니다. 링크 텍스트에서는 새 탭이라는 것을 아무것도 알려 주지 않습니다. `rel="noopener noreferrer"`는 힌트가 아니라 보안 계약입니다. 문구가 중요하면 `title`에 넣으십시오("opens the registry in a new tab").
- 푸터 전체는 `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)`로 그려집니다. 전용 약한 잉크 토큰이 아니라 음소거된 잉크입니다. 배경 자체가 옅게 물든 페이지에서는 화면에서 가장 조용한 텍스트이므로, 등록 문구를 방문자가 반드시 읽어야 한다면 대비를 확인하십시오.
- 셸은 포커스 관리도 키보드 처리도 더하지 않습니다. 포커스 순서는 세 행의 읽기 순서 그대로이며, 그것이 시각적 순서이기도 합니다.

## 관련 컴포넌트

- [AuthCard](./auth-card.md) — 스테이지에 속하는 카드입니다.
- [AuthHandoff](./auth-handoff.md) — 이 셸을 이미 조합해 쓰는, 폼이 없는 로그인 화면입니다.
- [CornerText](./corner-text.md) — 앱 내 페이지의 헤더나 푸터 모서리를 위해 같은 크롬처럼 조용한 텍스트 레인을 줍니다.
