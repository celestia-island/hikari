---
title: Divider 구분선
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider 구분선

`HkDivider`는 표현용 선입니다: 1px 테두리를 지닌 맨 `div` 하나로, 직교하는 네 개의 수정 축 — `orientation`, `tone`, `variant`, `spacing` — 과 세로 전용 `length`를 지닙니다. 자식도, 텍스트도, 상태도 없고, 접근성 트리에서 숨으므로 스크린 리더가 알리는 구분자가 되는 일은 없습니다.

- 두 산문 덩어리 사이의 선은 구분선입니다. 제목과 본문이 필요한 패널 전체는 [HkSectionCard](./section-card.md)입니다.
- 리스트 내부의 행을 나누는 것은 리스트 자체의 행 간격이 맞는 자리입니다 — 모든 행 사이의 구분선은 리스트가 이미 소유한 크롬입니다.
- 선이 없는 간격은 여백이지 구분선이 아닙니다: 여기서 `spacing`은 선 자체에 딸린 숨 쉴 공간의 크기만 정합니다.

## 임포트

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Divider(DividerProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며, 다섯 개를 모두 생략하면 Vue 컴포넌트가 기본으로 렌더링하는 것과 같은 맨 `hk-divider` 선이 됩니다.

## 방향과 톤

`orientation`은 축을 고릅니다: `horizontal`(기본값)은 수정되지 않은 기반 클래스이고 인라인 폭 전체를 차지하며, `vertical`은 `hk-divider-vertical`을 더하고 플렉스 행의 블록 축을 따라 늘어나는 선이 됩니다. `tone`은 잉크 무게입니다 — `subtle`이 기본값이고, `faint`는 구역 사이에 쓰는 더 가벼운 헤어라인, `input`은 입력 행을 나누는 데 쓰는 더 무거운 선입니다. 기본값이 아닌 값만 수정자 클래스를 출력하므로 클래스 목록은 설정만큼 짧게 유지됩니다.

세로 선은 플렉스 행의 높이만큼 늘어납니다 — 행에 `alignItems: "stretch"`(또는 교차축 기본값)를 주면 가장 높은 이웃만큼 뻗고, `length`를 고정하면 그 크기로 가운데에 섭니다. `alignItems: "center"`인 행에서도 늘어난 선에는 문제가 없습니다. `align-self: stretch`가 컨테이너의 정렬을 이기기 때문입니다.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## 변형, 간격, 세로 길이

`variant`는 선을 바꿉니다: `solid`가 기본값이고 아무것도 출력하지 않으며, `dashed`는 `hk-divider-dashed`를 더합니다. `spacing`은 선 둘레의 숨 쉴 공간입니다 — `none`(기본값, 여백 전혀 없음)에 이어 `xs` / `sm` / `md` / `lg` / `xl`이 있으며, 가로 선에는 `margin-block`, 세로 선에는 `margin-inline`으로 적용되므로 같은 단계가 축에 따라 세로 공기나 가로 공기로 읽힙니다.

`length`는 세로 선의 자기 축 방향 크기입니다: `stretch`(기본값)는 `height: auto`와 함께 `align-self: stretch`를 유지하고, 다른 단계는 선을 가운데 정렬하며(`align-self: center`) 높이를 고정합니다. 가로 선은 `length`를 완전히 무시합니다 — 시트의 모든 길이 규칙은 `.hk-divider-vertical` 아래로 스코프됩니다.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**속성** — `Divider`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## 접근성

- 선은 두 형태 모두에서 `aria-hidden="true"`이므로 보조 기술에 보이지 않습니다: 경계를 알릴 수도 없고 포커스되거나 키보드로 닿을 수도 없습니다.
- 의미를 담은 시각적 구분 — "이 두 그룹은 다른 것" — 에는 그 의미가 마크업에 있어야 합니다: 헤딩, 레이블 붙은 그룹, 또는 콘텐츠 둘레에 직접 작성한 `role="separator"` 요소입니다. 구분선은 스타일링일 뿐입니다.
- 구분선은 장식이므로, 스타일시트를 잃은 페이지는 선만 잃습니다. 폼이나 리스트에서 구분선에 의존해 이해되는 것은 없습니다.

## 관련 컴포넌트

- [HkSectionCard](./section-card.md) — 제목 있는 섹션으로, 헤딩, 힌트, 카드를 갖춘 구조로 구분선이 암시만 하는 것입니다.
- [HkScrollContainer](./scroll-container.md) — 이 가족의 다른 페이지들이 다루는 가장자리를 지닌 스크롤 영역입니다.
- [HkCard](./card.md) — 나뉜 섹션이 보통 놓이는 테두리 있는 표면입니다.
