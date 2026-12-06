---
title: 에러 랜딩
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding 에러 랜딩

`HkErrorLanding`은 패밀리의 유일한 에러 카드입니다. 톤 아이콘, 칩으로 표시되는 와이어 에러 코드 및/또는 HTTP 상태, 헤드라인, 설명, 항상 열려 있는 원시 상세 창, 액션 행을 그립니다 — 전체 뷰포트 페이지(`variant="page"`, 기본값)로 그릴 수도 있고, 자기를 잡은 영역을 채우는 흐름 내 카드(`variant="inline"`)로 그릴 수도 있습니다.

- 독립된 에러 페이지나 라우트 수준 점령에는 `page`를, 카드가 패널 안에 있을 때는 `inline`을 사용하십시오 — [ErrorBoundary](./error-boundary.md)가 내장 고객입니다.
- 카드는 표시 전용이며 라우트와 무관합니다: 라우터를 절대 건드리지 않으므로 SPA 오버레이, 모달, 서버 렌더링 에러 페이지 모두 이를 마운트할 수 있습니다.
- 호스트가 번역할 내용은 모두 미리 번역되어 들어오고(`title`, `description`), 내장 액션의 문구도 호스트에서 옵니다; 컴포넌트가 번역하는 것은 자체 레이블뿐입니다.

`ErrorLanding`은 크레이트의 `theme` 모듈에 있는 Rust 미러입니다.

## 임포트

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

Rust 임포트는 이름을 붙여야 합니다: 크레이트 루트의 `pub use theme::{ … }`는 테마 API를 나열할 뿐 이 카드는 나열하지 않으므로, `use hikari_components::*`만으로는 `ErrorLanding`이 해석되지 않고 `rsx! { theme::ErrorLanding { … } }`는 파싱되지 않습니다(rsx! 컴포넌트 블록은 경로가 아니라 식별자를 받습니다). 둘 다 게이트에서 확인했습니다. 형제와 마찬가지로 미러는 prop 구조체를 받으므로 펜스는 이를 `{ErrorLanding(ErrorLandingProps { … })}`로 렌더링합니다.

## 페이지와 인라인, 그리고 고정 상세 프레임

`variant`는 `"page"`(전체 뷰포트 배경 — 독립 에러 페이지와 오버레이용) 또는 `"inline"`(배경 없음; 카드가 뷰포트 대신 호스트 영역의 높이를 채우므로 같은 카드가 자기를 잡은 패널 안에서 가운데 정렬됩니다)입니다.

`fill`은 `inline`에서만 의미가 있고 컴포넌트는 이를 강제합니다: `fill`이 참이고 **그리고** 변형이 inline일 때 `is-fill` 클래스가 붙으며, Vue의 복합 조건을 그대로 옮긴 것입니다. Fill은 카드를 고정 높이 플렉스 패널의 축소 영역으로 다시 앉힙니다: 남은 공간으로 커지고 상세 프레임을 바닥값까지 압축하므로, 패널보다 큰 카드가 페이지를 스크롤로 밀어내지 않습니다. 호스트는 카드를 확정된 높이를 가진 플렉스 자식으로 배치해 이 계약의 자기 몫을 지켜야 합니다.

상세 창은 내용에 따라 결코 늘었다 줄었다 하지 않습니다: **고정 상시 프레임**(9rem과 약 20vh 중 큰 값)이고, JSON 노드를 접거나 펼쳐도 그 안에서 렌더링되는 내용만 바뀝니다. 긴 스택은 카드를 늘리는 대신 프레임 안에서 스크롤됩니다. 이는 의도적인 되돌림입니다 — 내용에 맞춰 늘어나는 프레임은 접기 상태마다 모바일에서 에러 카드 전체를 흔들리게 했습니다.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

`page` 변형은 의도적으로 여기서 상자 처리됩니다: 전체 뷰포트를 소유하므로, 문서 스테이지에 상자 처리 없이 놓인 인스턴스는 페이지 전체를 덮어 그립니다.

## 톤, 칩, 복사 액션

`tone`은 `"error"`(기본값), `"warning"`, `"info"`입니다. 톤은 아이콘(error와 warning에는 `TriangleAlert`, info에는 `Info`), `is-{tone}` 루트 클래스, 그리고 — 놓치기 쉬운 부분인 — **코드 칩의 배지 변형**을 구동하므로, 칩과 아이콘과 카드의 물결 색이 항상 같은 심각도를 말합니다.

`code`는 랜딩 자체의 `__code` 클래스를 지닌 mono `sm` 배지로, `status`는 `HTTP {status}`를 담은 mono 흐린 배지로 렌더링됩니다. 어느 쪽이든 없을 수 있고, 둘 다 없으면 메타 행 자체가 없습니다. 빈 `code` 문자열은 없는 것으로 간주됩니다 — 칩은 생략되고 결코 빈 채로 렌더링되지 않습니다.

내장 복사 액션은 디자인의 표준을 따릅니다: `copyText`(호스트가 클립보드에 넣고 싶은 전체 에러 정보)를 넘기면 카드가 "Copy error details" 버튼을 **첫 번째** 액션으로, `actions` 슬롯이 렌더링하는 것의 왼쪽에 앉힙니다. 빈 `copyText`는 이를 비활성화합니다. Vue는 공유 클립보드-토스트 경로를 타고, 버튼의 텍스트는 "Copied"로 바뀌지 않습니다 — 토스트가 유일한 피드백입니다. `copyLabel`이 문구를 재정의합니다.

`[D]` Rust 미러에는 클립보드가 없습니다: 버튼이 `on_copy`를 발생시키고, 쓰기와 모든 피드백은 호스트가 소유하며, 미러링할 복사됨 상태가 없으므로 레이블과 글리프는 일정하게 유지됩니다.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## 상세, 액션, 레이블 계약

기본 슬롯이 **바로** 원시 상세 창입니다: 호스트가 이를 제공하면 카드는 슬롯 내용 위에 "Raw error details" 레이블을 붙인 고정 프레임을 렌더링합니다. 슬롯이 없으면 상세 블록 자체가 없습니다. 호스트는 보통 이곳에 [JsonTree](./json-tree.md)를 렌더링합니다.

`actions` 슬롯은 내장 복사 버튼 뒤, `aria-live="polite"`인 행 안에 렌더링됩니다. 이 행은 슬롯이 존재하**거나** `copyText`가 비어 있지 않으면 나타나므로, 복사만 있는 카드도 행을 갖습니다. `brand` 슬롯은 카드 맨 위, 아이콘 위에 자체 래퍼 없이 렌더링됩니다.

세 가지 레이블은 컴포넌트 자신의 것이며 번들에서 번역됩니다: 기본 헤드라인(`title`이 비어 있을 때 "Something went wrong" — 참/거짓 판정이므로 `title: ""`도 기본값으로 떨어집니다), 상세 레이블, 복사 버튼의 레이블입니다. 그 밖의 모든 것 — `description` 포함 — 은 적힌 그대로 받아들입니다.

`[D]` 스타일을 입히기 전에 알아 둘 미러 차이가 둘 있습니다: 압축 아이콘 세트에는 lucide `Braces`나 `Copy` 글리프가 없으므로 상세 레이블은 `MdiIcon::Code`를, 복사 버튼은 `MdiIcon::ContentCopy`를 씁니다; 그리고 Vue 카드가 상세 창에 양축으로 붙이는 오버레이 스크롤바에는 Rust 대응물이 없습니다 — 창은 여전히 스크롤되지만(시트의 `overflow: auto`) 그려지는 썸만 없습니다.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**속성** — `ErrorLanding`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## 접근성

- 헤드라인은 `h1`입니다. 이미 `h1`이 있는 페이지 안에 중첩되기 쉬운 것은 `inline` 변형이며, 그 자리에서는 두 번째 최상위 제목을 추가합니다 — 카드가 패널 안에 놓일 때 개요를 확인하십시오.
- 톤 아이콘은 `aria-hidden="true"`를 지닌 `div` 안에 있으므로, 심각도는 레이블이 아니라 `is-{tone}` 클래스와 칩 색으로 전달됩니다 — 스크린 리더 사용자는 "error"가 아니라 코드 텍스트를 듣습니다.
- 코드와 상태 칩은 배지, 즉 텍스트입니다; mono `data-mono` 속성은 표현일 뿐입니다. 이들에는 `aria-live`가 없으므로 이미 마운트된 카드에서 상태가 바뀌어도 알려지지 않습니다.
- 액션 행은 `aria-live="polite"`이며, 이것이 복사 확인이나 새로 추가된 액션이 알려지게 하는 장치입니다. 복사 버튼 자체의 레이블은 결코 바뀌지 않는다는 점에 유의하십시오; 알림이 있다면 그것은 호스트의 토스트입니다.
- 줄바꿈을 포함한 `description`은 시트가 `white-space: pre-line`으로 렌더링하므로, 여러 줄 진단은 화면에서 줄바꿈을 유지합니다; 보조 기술은 여전히 이를 하나의 텍스트 블록으로 읽습니다.
- 상세 창은 `tabindex`가 없는 고정 높이 스크롤 영역입니다: 키보드 사용자는 내용 자체의 포커스 가능한 요소를 통해서만 그 내용에 도달하고, 그런 요소가 없는 스택은 마우스 없이는 스크롤할 수 없습니다. 위의 레이블은 `aria-hidden`이므로 창 자체에는 알려진 이름이 없습니다.
- Vue는 패밀리 오버레이 스크롤바를 창의 양축에 붙입니다. Rust 카드는 그려지는 썸 없이 스크롤됩니다: 창의 키보드 및 스크린 리더 동작은 같고, 눈에 보이는 어포던스만 빠져 있습니다.

## 관련 컴포넌트

- [ErrorBoundary](./error-boundary.md) — 이 카드를 인라인 변형으로 렌더링하는 인라인 크래시 가드입니다.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — 이 카드 위에 지은 전체 뷰포트 점령입니다.
- [JsonTree](./json-tree.md) — 원시 상세 창의 통상적인 내용입니다.
- [Badge](./badge.md) — 코드와 상태가 렌더링되는 칩입니다.
