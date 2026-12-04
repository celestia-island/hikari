---
title: Radio 라디오
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio 라디오

`HkRadio`는 단일 선택 그룹입니다: `options` 배열을 받아 옵션마다 한 행을 그리고, 선택된 값을 `update:modelValue`로 보고합니다. 한 번에 한 행만 선택할 수 있으며, `null`은 아직 아무것도 고르지 않았음을 뜻합니다 — 사용자가 답하기 전에 폼이 필요로 하는 형태입니다. 이 그룹이 행을 소유하므로, 따로 배치할 독립형 라디오는 존재하지 않습니다.

- 형제 항목을 배제하지 않는 선택 — 몇 개든 켜져 있어도 되는 경우 — 에는 [HkCheckbox](./checkbox.md)를 사용합니다.
- 폼 제출 없이 즉시 효력이 나는 설정에는 [HkSwitch](./switch.md)를 사용합니다.
- 서로 배타적인 값이 길게 이어지는 경우에는 라디오 행을 한 줄로 늘어놓는 것보다 select나 자동 완성이 친절합니다. 텍스트 입력 페이지는 [HkInput](./input.md)부터 시작합니다.

## 임포트

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수이며, 이름이 Vue 형태와 다릅니다: `RadioGroup(RadioGroupProps { … })`입니다. Vue는 선택값을 `modelValue`라고 부르고(아무것도 고르지 않았을 때는 `null`), Rust 미러는 이를 `value: Option<String>`이라고 부르므로, `None`이 바로 그 “아무것도 선택되지 않음” 상태입니다.

## 옵션과 선택된 값

`options`는 필수이고 순서가 있습니다: 각 항목은 `value`, `label`, 그리고 선택 사항인 자체 `disabled`를 가집니다. `modelValue`는 선택된 옵션을 값으로 지목하며, 이미 선택된 행을 클릭해도 아무것도 발생하지 않습니다 — 네이티브 라디오는 체크 상태가 될 때만 change를 발생시키기 때문입니다. 아래 스냅샷은 두 그룹을 보여 주는데, 하나는 선택이 있고 다른 하나는 아직 답하지 않은 상태입니다.

Vue 예제는 라이브입니다: 행을 클릭하면 선택이 옮겨집니다.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## 방향과 크기

`direction`은 `horizontal`(기본값) 또는 `vertical`이며, 그룹의 flex 방향과 줄바꿈만 정할 뿐이므로 넓은 옵션 목록은 넘치지 않고 줄바꿈됩니다. `size` — `sm` / `md`(기본값) / `lg` — 는 간격, 박스, 캡션을 같은 단계에서 함께 조정합니다.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## 행 및 그룹 전체 비활성화

`disabled`는 그룹 전체를 동작하지 않게 만듭니다. 옵션 자체의 `disabled`는 해당 행만 비활성화하며, 둘은 OR로 결합되므로 그룹 수준 플래그가 행보다 우선합니다 — 그러지 않으면 선택할 수 있었을 행에 그대로 덮여 버리기 때문입니다. 비활성화된 행은 흐리게 표시되고, 키보드에서 건너뛰어지며, 아무것도 발생시키지 않습니다.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**속성** — `RadioGroup`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 각 옵션은 네이티브 `<input type="radio">`를 감싼 `<label>`이므로, 캡션 텍스트가 그 행의 이름이 되고 행 어디를 클릭해도 선택됩니다.
- 행들은 어떤 `name` 어트리뷰트도 공유하지 않으므로, 브라우저가 이를 네이티브로 묶지 않습니다. 이 집합을 배타적으로 만드는 것은 컴포넌트 자체의 `modelValue`입니다. 폼의 네이티브 그룹화에 기대지 말고 값은 여러분 의 상태 기계에 보관하십시오.
- 네이티브 입력이 role과 체크 상태를 소유하며, 컴포넌트는 자체적인 `aria-*`를 전혀 추가하지 않습니다.
- `options`에는 그룹 이름이 없습니다. 선택이 중요한 경우에는 여러분 의 마크업에서 감싸는 그룹에 접근 가능한 이름을 주십시오(`legend`가 있는 `fieldset`, 또는 레이블이 붙은 컨테이너).
- 비활성화된 행은 네이티브 어트리뷰트를 쓰므로 키보드 순서에서 빠지고 사용할 수 없음으로 안내됩니다.

## 관련 컴포넌트

- [HkCheckbox](./checkbox.md) — 형제 항목과 함께 선택할 수 있는 독립적인 켜기/끄기 선택입니다.
- [HkSwitch](./switch.md) — 즉시 적용되는 켜기/끄기 설정입니다.
- [HkSlider](./slider.md) — 숫자 범위 위에서의 선택입니다.
- [HkFormField](./form-field.md) — 레이블 줄이 필요한 그룹을 위한 캡션과 메시지 껍데기입니다.
