---
title: 화살표
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow 화살표

`Arrow`는 Rust 전용 방향 표시자입니다: 하나의 글리프 — lucide 셰브론 표식 — 를 스팬 안에 담고 방향 클래스로 회전시켜서, 접힌 캐럿, 펼쳐진 캐럿, “이동” 표식이 모두 네 개의 `transform` 값으로 표현되는 같은 컴포넌트가 됩니다. 상태도 이벤트도 가지지 않으며, 이것은 글리프이지 디스클로저가 아닙니다.

이 페이지는 **Rust 크레이트 고유 컴포넌트(미러 이전의 원본)**를 문서화합니다. `Arrow`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에서 태어났고, 오늘날에도 살아 있는 컴포넌트 안에서 조합됩니다. 살아 있는 `Menu`는 서브메뉴 제목의 캐럿으로 이것을 그리고, `TreeNodeArrow` — 트리 노드의 펼침/접힘 캐럿 — 은 그 위에 얹힌 얇은 껍데기입니다. 디자인 시스템에는 이에 대응하는 Vue 쌍둥이가 없습니다 — `packages/vue/src`에는 `HkArrow`가 없으므로 Vue 배럴에서 내보내는 것도 없고, 다른 페이지들이 설명하는 공유 스타일시트 미러에도 여기에 대응하는 것이 없습니다. 이 컴포넌트를 문서화하는 이유는 그 호출자들과 Rust 호스트가 계속 사용할 수 있게 하기 위해서입니다. 그 형태는 동결된 것으로 다루고, 새 표면에서 새 표시자에 쓰는 사내 표준 패턴으로 삼지 마세요.

- 가장 가까운 대체품은 호스트가 직접 회전시키는 아이콘 글리프입니다: `Icon`을 통해 `MdiIcon::ArrowRight`(또는 `MdiIcon::ChevronRight`)을 쓰고, `style`에 회전을 담은 래퍼를 두면 됩니다.
- 글리프는 어느 방향에서든 하나의 셰브론입니다: `Direction`은 어떤 표식을 그릴지 전혀 바꾸지 않고 래퍼에 적용되는 회전만 바꾸므로, `Right`는 `0deg`, `Down`은 `90deg`, `Up`은 `-90deg`, `Left`는 `180deg`입니다. 따라서 여기서 셰브론과 화살표는 서로 다른 두 모양이 아닙니다.
- 트리 노드의 자식을 토글하는 셰브론은 그 트리의 일이지 이 원자 컴포넌트의 일이 아닙니다: 이 원자는 펼침 상태도 클릭 핸들러도 가지지 않습니다.

## 임포트

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow`는 평범한 함수이며, `Arrow(ArrowProps { … })` 형태로 씁니다. `rsx!` 안에서는 엘리먼트 형태인 `Arrow { … }`로 쓰고 모든 프로퍼티를 생략할 수 있습니다. 자식이 없어서 자식으로 넘긴 것은 렌더링되지 않습니다.

## 방향

`direction`은 `Right`(기본값), `Down`, `Up`, `Left` 중 하나이며, 래퍼 스팬의 회전 클래스로 전달됩니다. 기준 표식이 오른쪽을 가리키므로 `Right`는 회전하지 않은 경우이고, 나머지 셋은 같은 글리프를 사분의 일, 마이너스 사분의 일, 반만큼 돌린 것입니다.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## 크기

`size`는 `u32`이며 기본값은 `16`입니다. `14`, `16`, `20`만 전용 크기 클래스를 가지며, **그 밖의 숫자도 글리프 크기는 여전히 조정되지만** 래퍼 스팬에는 너비나 높이 클래스가 붙지 않아 차지하는 박스가 표식과 더 이상 맞지 않게 됩니다. 임의의 숫자 대신 세 단계 중 하나를 넘기고, 그럴 수 없다면 레이아웃을 확인하세요.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## 장식과 탈출구

표식은 장식이며, 스타일시트에는 바로 그 용도를 위한 유틸리티가 있습니다: `hk-hidden`은 `display: none`을 설정하므로, 호스트는 블록을 언마운트하지 않고도 화살표를 숨길 수 있습니다. `class`는 컴포넌트 자체의 방향 및 크기 클래스 뒤에 덧붙으므로, 같은 특이도를 가진 호스트 규칙으로 회전을 재정의할 수 있습니다.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Arrow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 표식은 장식입니다: 글리프는 스팬 안의 아이콘이고, 컴포넌트는 `aria-hidden`도 `role`도 레이블도 설정하지 않습니다. 화살표가 독자에게 무슨 일이 일어날지 알려주는 유일한 단서일 때(디스클로저 캐럿, “다음” 안내)는 그 의미를 옆 텍스트에 담거나, 화살표를 숨기고 컨트롤에 레이블을 붙이세요.
- 스팬은 상호작용이 없고 포커스를 받지 않으므로 Tab 순서에 정지점이 생기지 않고 클릭 대상도 되지 않습니다. 무언가를 토글하는 컨트롤은 호스트의 버튼이고, 화살표는 그 장식입니다.
- 회전은 CSS `transform`입니다. 스타일시트는 회전에 대한 전환을 제공하지 않으므로(존재했던 전환은 의도적으로 주석 처리되어 있어 표식 주변의 글로우 효과가 회전을 애니메이션하지 않습니다) 방향 변경은 즉시 일어납니다 — `prefers-reduced-motion`에서 지켜야 할 것이 없습니다.
- 크기는 글리프에 그대로 전달되므로 `14`보다 훨씬 작은 `size`는 표식을 어떤 쾌적한 타깃보다도 작게 줄입니다. 화살표가 핵심 정보를 담당한다면 세 단계 가운데 하나를 유지하세요.

## 관련 컴포넌트

- [HkQuote](./quote.md) — 인용 산문 블록이며, 그 강조 막대는 이 시스템의 다른 인라인 방향 표식입니다.
- [HkKbd](./kbd.md) — 화살표와 짝을 이루는 단축키를 표시하는 키캡 원자입니다.
