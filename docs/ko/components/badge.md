---
title: Badge 배지
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge 배지

`HkBadge`는 톤 코드가 붙은 작은 레이블입니다: 클릭을 받지 않으면서 개수, 버전, “b 베타”, 실시간 표시 같은 상태로 콘텐츠를 표시하는 알약(또는 정사각형, 또는 순수한 점)입니다. 색상 모델은 변수 기반입니다: `variant`가 텍스트, 배경, 테두리 채널을 일관되게 설정하고, `color` / `bgColor` / `borderColor`가 개별 채널을 재정의합니다.

- ×를 눌러 제거하는 칩 — 토큰, 필터, 선택 항목 — 은 [Tag](./tag.md)입니다.
- 다른 엘리먼트의 모서리에 고정된 개수나 점은 [HkCornerBadge](./corner-badge.md)입니다.
- 사람의 사진이나 이니셜을 담는 신원 칩은 [HkAvatar](./avatar.md)입니다.

## 임포트

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Badge(BadgeProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 컴포넌트의 자식이 배지 텍스트입니다 — `Badge { "Beta" }`는 `<HkBadge>Beta</HkBadge>`와 같은 마크업을 렌더링합니다.

## 변형

일곱 가지 톤이 있습니다: `default`(평범한 중립 알약), `primary`, `success`, `error`, `warning`, `info`, `muted`. 각 톤은 세 가지 색상 채널을 한꺼번에 설정하고 모두 테마 팔레트를 따르므로, 테마를 적용한 호스트는 이들을 한꺼번에 색을 바꿀 수 있습니다.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## 크기, 모양, 타이포그래피

`size`에는 `sm`과 `md`(기본값) 두 단계가 있고 `data-size`로 전달됩니다. `pill`은 기본값이 true이며, `pill={false}`를 주면 모서리가 각진 칩이 됩니다. `mono`는 레이블을 고정 폭 서체로 바꾸고, `uppercase`는 자간을 약간 더 준 상태로 대문자로 바꿉니다 — 버전 태그나 코드에 유용합니다.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## 점과 색상 재정의

`dot`은 텍스트 앞에 작은 둥근 표식을 두며, 콘텐츠가 전혀 없으면 배지가 점 하나로 접힙니다 — 배지가 패딩과 테두리, 배경을 모두 버려서 남는 것이 빈 알약 속의 점이 아니라 지시자 그 자체가 됩니다. Vue 형태에서 `pulse`는 그 점을 애니메이션합니다(실시간 / 진행 중 상태). 이는 `dot`과 함께일 때만 효력이 있으며, `prefers-reduced-motion` 호스트는 정지한 점을 봅니다.

세 가지 색상 프로퍼티는 `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border` 사용자 지정 속성을 기록하므로, 변형의 채널 중 정확히 하나만 재정의하고 나머지 둘은 그대로 둡니다.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**속성** — `Badge`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 배지는 `<span>`입니다: role이 없고 포커스를 받지 않으며 클릭도 받지 않으므로 Tab 순서에 절대 들어가지 않습니다.
- 접근 가능한 콘텐츠는 텍스트이며, 변형 색상은 절대 그렇지 않습니다. 초록색 채움으로만 “Success”를 말하는 배지는 “Success”라는 단어로만 알려지므로, 의미를 텍스트에 담아 두세요.
- 텍스트 없는 점은 빈 표식을 렌더링하며, 이는 장식입니다. 아무것도 알리지 않고, 그것은 의도된 동작입니다. 점이 상태를 전달하는 유일한 수단이라면 그 상태를 주변 텍스트에 넣으세요.
- `uppercase`는 시각적 변형일 뿐입니다: 텍스트 노드는 보조 기술과 복사-붙여넣기를 위해 원래 대소문자를 유지합니다.

## 관련 컴포넌트

- [Tag](./tag.md) — 선택적으로 닫기 버튼이 있는 제거 가능한 칩입니다.
- [HkCornerBadge](./corner-badge.md) — 다른 엘리먼트의 모서리에 붙는 점이나 개수입니다.
- [HkAvatar](./avatar.md) — 둥근 신원 칩입니다.
