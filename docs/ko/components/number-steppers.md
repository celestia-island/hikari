---
title: NumberSteppers 숫자 스텝퍼
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers 숫자 스텝퍼

`NumberSteppers`는 hikari의 숫자 필드가 끝쪽에 렌더링하는 공용 두 버튼 단계 열입니다: 위 체브로과 아래 체브로가 하나의 스택에 들어가고 필드와 같은 크기로 정해집니다. 상태가 없으며(값은 호스트가 소유합니다) 유일한 출력은 단계 의도입니다.

- 숫자 필드를 직접 만들 면서 크레이트 자체 숫자 필드와 같은 어포던스를 원하면 직접 마운트하십시오.
- 두 버튼 모두 탭 순서에서 빠져 있습니다(`tabindex="-1"`). 키보드 사용자는 필드의 네이티브 화살표 키로 단계를 올리고, 이 열은 포인터용 어포던스입니다.
- 이 컴포넌트의 Vue 소스는 패키지 배럴에서 내보내지 않은 채로 배포되므로 이 페이지는 Rust 형태만 문서화합니다.

## 임포트

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `NumberSteppers(NumberSteppersProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며 생략된 prop은 기본값을 취합니다.

## 크기

`size`는 스택 루트에 수정자로 붙어 숫자 필드 자체의 단계와 일치합니다: `NumberInputSize::Small`, `Medium`(기본값), `Large`. 체브로는 항상 14px로 칠해지고 시트의 단계별 규칙이 버튼의 박스를 설정합니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## 경계

`can_up`과 `can_down`(둘 다 기본값 `true`)은 그 방향에 아직 여유가 있는지 말합니다. 경계가 닫힌 방향은 그 버튼을 비활성화하고 눌러도 아무것도 발생시키지 않으며, 열의 `disabled`는 둘 다를 회색으로 만듭니다. 각 방향은 자기 경계만 읽습니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## 단계 이동과 누르고 있음 비트

`on_step`은 `NumberStepperDirection` — `Up` 또는 `Down` — 을 받아 클릭마다 한 번 발생합니다. 300ms 장전 지연을 넘길 만큼 누르고 있으면 열이 50ms마다 반복합니다. 반복 단계에 도달한 누름은 놓는 순간의 클릭을 삼킨니다. 따라서 누르고 있는 동안의 실행은 틱이 발생한 횟수만큼의 단계를 전달하고 더 더하지 않습니다. 또한 누르고 있는 중에 그 방향의 경계가 닫히면 누름이 증다 끊깁니다. 기본 버튼만 누름을 장전시키고, 버튼을 벗어나면 취소됩니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `NumberSteppers`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## 주의

- 열은 제어된 컴포넌트입니다: 값을 유지하지 않고 클램프하지도 않습니다. 호스트가 값을 결정하고, 방향에 여유가 있는지를 정하고(`can_up` / `can_down`의 역할)에, 다시 렌더링합니다.
- 두 버튼은 Rust 미러에서 스스로 이름을 지정하고(`aria-label="Increase"` / `"Decrease"`), 글리프는 `aria-hidden`으로 남습니다. 이는 두 버튼에 레이블이 없는(lucide SVG가 `aria-hidden`인) Vue 형태보다 나아진 점으로 문서화되었습니다. 그쪽에서는 스크린 리더가 이름 없는 버튼 둘을 읽습니다.
- 한 번에 누름 하나만 살아 있는데, 포인터가 버튼 하나만 잡기 때문입니다. 반복 단계 플래그는 Vue 형태의 인스턴스단 플래그처럼 두 방향이 공유합니다.
- 타이머 연산이 없는 호스트는 그저 반복 비트가 없을 뿐이라 클릭은 여전히 한 단계를 올리므로, 어포던스가 멈추지 않고 클릭 전용으로 내려간다.
- 이 컴포넌트의 Vue 소스는 패키지 배럴에서 내보내지 않고 배포되므로 이 페이지에는 Vue 탭이 없습니다.

## 접근성

- 버튼은 명시적 접근 가능 한 이름을 가진 `<button type="button">`이므로 스크린 리더가 이름 없는 두 버튼 대신 목적을 알립니다.
- 두 버튼 모두 `tabindex="-1"`을 가집니다: 키보드 경로는 모든 호스트가 실제 숫자 의미로 유지하는 필드 자체의 위/아래 화살표입니다.
- 경계에 다다른 방향은 네이티브 `disabled` 쏀성을 렌더링하므로 보조 기술이 눌림이 조용히 버려지는 대신 막다리를 읽습니다.

## 관련 컴포넌트

- [NumberInput](./number-input.md) — 단계 열이 이미 마운트된 박스형 숫자 필드입니다.
- [Input](./input.md) — 일반 텍스트 필드와 숫자 모드입니다.
- [PasswordSurface](./password-surface.md) — 후미 어포던스가 붙은 다른 필드 표면입니다.
