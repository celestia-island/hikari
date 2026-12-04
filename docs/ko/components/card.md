---
title: Card 카드
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card 카드

`HkCard`는 표준 표면입니다: 선택적인 헤더와 선택적인 푸터 아래에 관련 콘텐츠를 묶는, 테두리가 있고 블러 배경을 쓰는 패널입니다. 라이브러리의 컨테이너 패딩 토큰을 소유하며, `scrollable`일 때 본문이 카드의 유일한 스크롤 영역이 되므로 호스트가 자체 스크롤 레이어를 중첩할 일이 없습니다.

- 행에 붙는 짧은 상태 줄이나 개수는 카드가 아니라 [Badge](./badge.md)입니다.
- 첫 항목을 청하는 빈 표면 — 점선으로 된 “하나 더 추가” — 은 카드가 아니라 타일입니다.
- 카드는 표현일 뿐입니다: 표면 전체에 클릭 핸들러를 붙이는 것은 호스트의 몫이며, 이 페이지의 상호작용 노트를 참고하세요.

## 임포트

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 형태는 평범한 함수 `Card(CardProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 생략한 프로퍼티는 기본값을 취하며, 컴포넌트의 자식이 본문 슬롯을 채웁니다.

## 헤더, 본문, 푸터

`title`은 헤더 안에 `h3.hk-card-title`을 렌더링합니다. `#header` 슬롯은 그 헤더 콘텐츠를 통째로 대체하며 `title`보다 우선합니다. 기본 슬롯은 본문입니다. `#footer` 슬롯은 주어졌을 때만 렌더링되고, 자체 상단 테두리로 분리됩니다.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## 패딩

본문의 안쪽 여백은 공유 `--hk-pad` 토큰을 읽으며, 기본값은 카드의 기존 16px입니다. `padding` 프로퍼티는 이름 있는 단계 — `none`, `xs`, `sm`, `md`, `lg` — 를 그 토큰에 매핑하고, `padded={false}`는 안쪽 여백을 완전히 없앱니다(`hk-card-body-unpadded` 클래스). `padded`가 false일 때도 명시적인 `padding`은 여전히 적용되는데, 패딩 없음 규칙이 같은 토큰을 폴백 `0`으로 읽기 때문입니다.

Rust 미러는 같은 스케일을 `Option<HkPad>`로 받으며, `None`은 Vue에서 프로퍼티를 설정하지 않은 것과 똑같이 기존 모습을 유지합니다. `HkPad`는 prelude가 아니라 크레이트의 `utils` 모듈에 있으므로, 예제는 `hikari_components::utils::HkPad`로 풀어 적습니다.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## 스크롤 본문과 호버

`scrollable`이면 카드가 열이 됩니다: 헤더와 푸터는 자연 높이를 유지하고, 본문이 나머지를 채우며 스크롤되고, 콘텐츠 패딩이 스크롤 영역 안쪽으로 옮겨져 스크롤바가 카드 가장자리에 붙습니다. 카드는 문맥에서 높이를 받아야 합니다 — 그리드 늘림, 최대 높이, 플렉스 부모 — 그렇지 않으면 스크롤할 것이 없습니다. Rust 미러에서는 그 박스가 래퍼여야 합니다: `CardProps`에는 `style` 필드가 없으므로 카드가 자체 높이를 렌더링하지 않고, 예제는 높이를 둘러싼 `div`에 줍니다.

`hoverable`은 포인터 커서와 테두리 강조를 더합니다: 테두리가 밝아지고, 눌리는 동안 다시 옅어지며, 카드가 포커스를 받을 수 있으면 눈에 보이는 포커스 링이 생깁니다. 변형(transform)은 쓰지 않으므로 호버가 이웃을 밀어내는 일이 없습니다.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## 상호작용

카드는 표면 어디를 눌러도 `click`을 발생시키며, hoverable 카드가 표면 전체 타깃처럼 동작하게 만드는 방법이 이것입니다. 핸들러는 포커스 가능성에 대해 아무 말도 하지 않고, 컴포넌트는 `tabindex` 프로퍼티를 받지 않습니다 — 속성은 루트 `<div>`로 흘러 내려가지만 Vue의 JSX 타이핑은 컴포넌트가 선언한 프로퍼티만 받으므로, 카드를 Tab 순서에 넣는 이식성 있는 방법은 래퍼 엘리먼트를 두는 것입니다. `hoverable` 스타일은 그 계약의 시각적 절반입니다.

Rust 미러는 같은 누름을 `onclick`으로 보고합니다. 스냅샷은 이벤트 핸들러를 절대 실행하지 않으므로, 아래에서 상호작용이 되는 것은 Vue 예제뿐입니다.

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**속성** — `Card`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## 접근성

- 카드는 평범한 `<div>`입니다: 랜드마크 role도 접근 가능한 이름도 없습니다. `title`은 실제 `h3`이므로 제목 개요에 들어갑니다 — 페이지 자체의 제목과 상대적으로 납득되는 단계를 유지하고, 카드의 캡션이 제목이 되어서는 안 될 때는 `#header` 슬롯을 쓰세요.
- `hoverable` 카드는 클릭 가능해 보이므로 키보드로도 조작 가능해야 합니다. 카드는 `tabindex` 프로퍼티를 선언하지 않으므로, 이식성 있는 형태는 카드를 감싼 포커스 가능 래퍼(`role="button"`과 `tabindex="0"`, Enter / Space 처리)나 카드 안의 실제 동작 버튼입니다. 컴포넌트는 카드 자체가 포커스를 받을 수 있을 때 포커스 링을 제공하지만, 키 처리는 제공하지 않습니다.
- 스크롤 본문이 스크롤 컨테이너입니다. 키보드 사용자는 그것이 포커스를 받을 수 있을 때만 도달할 수 있으므로, 포인터 없이 콘텐츠를 스크롤해야 한다면 `tabindex="0"`을 주세요.

## 관련 컴포넌트

- [Badge](./badge.md) — 보통 카드 헤더에 놓이는 작은 톤 코드 레이블입니다.
- [Tag](./tag.md) — 카드 안의 필터와 선택을 위한 제거 가능한 칩입니다.
- [HkAvatar](./avatar.md) — 카드의 소유자 행을 위한 신원 칩입니다.
