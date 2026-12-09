---
title: 에러 경계
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary 에러 경계

`HkErrorBoundary`는 인라인 크래시 가드입니다: 하위 트리를 감싸고, 자손이 렌더링 중이나 수명 주기 훅에서 던진 것을 잡아, 에러가 더 전파되지 않게 막은 뒤 하위 트리를 공유 에러 랜딩 — 전체 페이지 점령이 쓰는 것과 같은 카드의 `inline` 변형 — 으로 교체합니다. 여기에는 톤 아이콘, 칩으로 표시된 에러 이름, 메시지, 고정 높이 상세 창의 원시 이름 / 메시지 / 스택, 그리고 재시도 버튼이 있습니다.

`ErrorBoundary`는 Rust 미러입니다. 이것은 **포수(catcher)가 아닙니다**: Rust 형태는 제어된 에러 슬롯인데, 프레임워크에 에러 포착 훅이 없기 때문입니다.

- 독립적으로 실패할 수 있는 하위 트리 — 설정 패널, 데이터 패널, 서드파티 위젯 — 주위에 사용하십시오. 그래야 크래시 하나가 페이지가 아니라 한 영역만의 비용입니다.
- 페이지 전체라면 페이지 수준의 형제인 [ErrorLanding](./error-landing.md)의 `page` 변형을 쓰고, 아무것도 잡지 못한 에러라면 `createErrorReporting`을 마운트하고 [ErrorReportingOverlay](./error-reporting-overlay.md)가 넘겨받게 하십시오.
- 경계는 랜딩을 렌더링하며 별도의 폴백을 렌더링하지 않습니다: 패밀리의 모습은 하나의 디자인이고, 다른 카드를 원하는 호스트는 `fallback`을 넘깁니다.

## 임포트

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

Rust 임포트가 의도적으로 깁니다. `ErrorBoundary`는 `theme/error_boundary.rs`에 선언되어 있고 크레이트 루트 자신의 `pub use theme::{ … }` 재내보내기는 테마 **API**(`ThemeProvider`, 팔레트, 레지스트리)를 나열할 뿐 이 컴포넌트는 나열하지 않으므로, `use hikari_components::*`도, 맨 `ErrorBoundary { … }`도 이것을 가져오지 않습니다. 게이트에 대해 두 가지 표기를 시도했고 모두 실패합니다:

- 예제 래퍼의 글롭 위에서 맨 `ErrorBoundary { … }` — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`;
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — 컴포넌트 이름 아래에서 `error: unexpected token`(rsx! 컴포넌트 블록은 경로가 아니라 식별자를 받습니다).

`rsx!` 앞의 블록 수준 `use hikari_components::theme::ErrorBoundary;`가 동작하며, 이 페이지의 모든 펜스가 그렇게 합니다. 함수는 prop 구조체를 받으므로 펜스는 `ErrorBoundaryProps`도 함께 표기합니다 — 이것은 프렐류드에 있고, 예제는 함수 옆에서 이를 임포트하므로 래퍼의 글롭과 무관하게 펜스가 동일하게 읽힙니다.

컴포넌트 태그와 달리 미러는 인자로 prop 구조체를 받으므로, 이 페이지의 모든 Rust 펜스는 이를 `ErrorBoundary { … }` 블록이 아니라 자식 표현식 `{ErrorBoundary(ErrorBoundaryProps { … })}`로 렌더링합니다. 중괄호 표현식 형태는 컴파일되고 카드를 그립니다(게이트에서 확인했으며, 저장소 내 `status_bar.rs`와 `admin_table_page.rs`가 쓰는 것과 같은 형태입니다).

## 포착 모델: Vue는 잡고 Rust는 받습니다

Vue에서는 경계가 포착을 소유합니다. `onErrorCaptured`가 자손의 렌더링 에러를 가로채 `[ErrorBoundary:<name>]` 아래에 기록하고, 로컬 ref에 보관한 뒤 `false`를 반환해 전파를 멈춥니다. ref가 null이 아닌 동안 컴포넌트는 슬롯 대신 폴백(또는 내장 랜딩)을 렌더링하고, `retry()`가 ref를 비우면 슬롯이 다시 렌더링됩니다.

`[D]` Rust 형태는 경계를 **제어된 에러 슬롯**으로 바꿉니다: 호스트가 잡아 문자열화하고 `error`를 통해 주입하며, `error: None`이면 자식을 그대로 렌더링합니다 — Vue의 "에러가 잡히지 않은" 분기와 정확히 같은 것입니다. `on_retry`가 재시도 동사입니다: Vue의 `retry()`가 로컬 ref를 비웠다면, 여기서는 콜백이 발생할 때 호스트가 `error`를 `None`으로 되돌립니다. `console.error` 흔적도 호스트 측입니다; 미러는 렌더링하지, 기록하지 않습니다.

`BoundaryError { name, message, stack }`가 포착된 형태이고, `error_boundary_capture(name, message, stack)`이 Vue의 정규화입니다: 빈 `name`은 `"Error"`가 되는데, `Error`가 아닌 값이 던져졌을 때 들어오는 값이 바로 그것입니다.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

TSX 카드는 렌더링 중에 던지고, 경계가 이를 잡아 인라인 랜딩을 보여 줍니다; Rust 카드는 호스트가 공급한 에러로 같은 카드를 보여 줍니다. 그것이 두 쪽의 차이 전부를 한 그림으로 보여 준 것입니다.

## 폴백에 담기는 내용

`fallback` prop이 없으면 내장 랜딩은 `inline` 모드의 [ErrorLanding](./error-landing.md)이며, 다음과 같이 공급됩니다:

- `title` — `errorTitle`, 또는 번역된 기본값 "Something went wrong";
- `description` — 에러의 `message`;
- `code` — 에러의 `name`, 톤에 맞춘 칩으로 렌더링됩니다;
- `copyText` — 형식화된 에러, 즉 `Name: message`에 빈 줄과 (있다면) 스택을 붙인 것으로, 랜딩의 내장 복사 액션(레이블은 `copyErrorLabel`로 재정의 가능)에 전달됩니다;
- 상세 슬롯 — `{ name, message, stack?, boundary? }`의 [JsonTree](./json-tree.md)이며, `boundary`는 경계 이름이 `"unknown"`이 아닐 때만 나타납니다;
- 액션 행 — 레이블을 `retryLabel`로 재정의할 수 있는 `Retry` 버튼 하나입니다.

`[D]` 재시도 버튼의 글리프는 패키지에 들어 있는 lucide `loader-circle` 표시인 `MdiIcon::Loading`입니다 — 고정된 릴리스에는 `RefreshCw`가 없습니다. 그리고 랜딩의 복사 액션에는 이 런타임에 클립보드가 없습니다: `on_copy`를 발생시키며, 쓰기를 수행하고 피드백을 소유하는 것은 Rust 호스트입니다.

`fallback`은 카드 전체를 대체합니다. Vue에서는 `(formattedError, retry)`의 함수이고 — 재시도 클로저가 전달되므로 호스트의 카드가 경계를 건드리지 않고 재시도할 수 있습니다. `[D]` Rust에서는 형식화된 에러만 받습니다: `Option<Rc<dyn Fn(&str) -> Element>>`이며, 재시도 동사는 포착 자체와 마찬가지로 호스트가 소유합니다.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

두 폴백은 의도적으로 다른 형태입니다: Vue 쪽은 형식화된 텍스트와 재시도 클로저를 받고, Rust 쪽은 텍스트를 받아 카드를 직접 만듭니다. 어느 쪽도 미러 결함이 아닙니다 — 클로저 타입은 의도적으로 다릅니다.

## 건전성, 복구, 상세 레코드

경계가 건전한 동안에는 기본 슬롯을 그대로 렌더링합니다 — 래퍼도, 플레이스홀더도, 여분의 `div`도 없습니다. 이는 CSS에 중요합니다: 플렉스 부모와 그 자식 사이에 놓인 경계는 실패하기 전까지 레이아웃에 아무것도 바꾸지 않습니다.

복구는 두 언어 모두 호출자 소유이지만 메커니즘은 다릅니다. Vue에서 `retry()`는 내부 함수이고 내장 버튼이 이를 직접 호출합니다; 호스트 `fallback`은 두 번째 인자로 이를 받습니다. Rust에서는 컴포넌트 안의 어떤 것도 에러를 알지 못하므로 내장 Retry 버튼은 `on_retry`만 호출하고, 호스트가 자기 시그널을 초기화해야 합니다. 반응성은 호스트의 것입니다: `error: Some(…)`를 계속 렌더링하는 경계는 카드를 계속 렌더링합니다.

상세 레코드는 순수하고 테스트 가능합니다 — `name`과 `message`는 항상, `stack`은 있을 때만, `boundary`는 이름이 `"unknown"`이 아닐 때만 들어갑니다. 그 마지막 규칙 때문에 기본 이름은 `"boundary": "unknown"`을 쓰는 대신 키를 아예 빼 놓습니다.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

Rust 카드는 건전한 분기(스냅샷이 `healthy` false로 생성됩니다)를 렌더링하며, 이는 `retry()`가 ref를 비운 뒤 Vue가 취하는 "슬롯 그대로" 분기와 같습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**속성** — `ErrorBoundary`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## 접근성

- 폴백은 대화 상자가 아니라 내용입니다: 랜딩의 `inline` 변형에는 오버레이도, 포커스 트랩도, `role="alert"`도 없습니다. 크래시를 알리는 것은 없습니다 — 스크린 리더 사용자는 그 영역을 다시 읽어서야 알게 됩니다. 반드시 알려야 하는 호스트는 경계를 polite 라이브 영역으로 감싸야 합니다.
- 톤 아이콘은 장식이고(`aria-hidden`), 에러 이름 칩은 텍스트로 렌더링되므로 기술적인 이름은 한 번만 읽힙니다.
- 상세 창의 레이블("Raw error details") 자체가 `aria-hidden`입니다; 구조는 그 안의 트리가 제공합니다. 창은 고정 높이에 스크롤되므로 긴 스택에 도달할 수는 있지만, 페이지가 아니라 카드 안에서 스크롤해야 합니다.
- Retry 버튼은 실제 레이블을 가진 평범한 버튼으로, 메시지 뒤 읽기 순서에 있습니다. 실패 시 아무것도 포커스되지 않습니다 — 크래시는 포커스를 어디로도 옮기지 않으므로 키보드 사용자는 있던 자리에 그대로 남는데, 그곳은 더 이상 존재하지 않는 컨트롤일 수 있습니다.
- Rust에서는 `error`가 `Some`인 동안 하위 트리 전체가 단순히 없습니다: 자식은 렌더링되지도 숨겨지지도 않으므로, 크래시한 트리의 어떤 것도 접근성 트리에 남지 않습니다.
- 상세 레코드의 `boundary` 키는 보고서가 크래시가 어디서 일어났는지 말할 수 있는 유일한 방법입니다; 기본 이름에 놓인 경계는 위치 정보가 전혀 없는 레코드를 만들어 냅니다.

## 관련 컴포넌트

- [ErrorLanding](./error-landing.md) — 경계가 인라인 변형으로 렌더링하는 카드입니다.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — 아무것도 잡지 못한 에러를 위한, 같은 랜딩의 전체 뷰포트 점령 형태입니다.
- [JsonTree](./json-tree.md) — 원시 상세 창 안의 뷰어입니다.
