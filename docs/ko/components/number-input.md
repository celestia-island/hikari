---
title: NumberInput 숫자 입력
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput 숫자 입력

`HkNumberInput`은 박스형 숫자 필드입니다: 필드 내 접두사와 접미사 affix, `min` / `max` 경계, 오른쪽의 공용 `HkNumberSteppers` 열로 보호되는 네이티브 `type="number"` 엘리먼트입니다. 값은 선언된 경계로 클램프되고 절대 단계 그리드에 맞추어 조정되지 않습니다. 수량, 개수, 정수 단위 가격 — 사용자가 하나씩 조절하는 것에 쓰십시오.

- 숫자처럼 보이는 자유 텍스트 입력은 [HkInput](./input.md)을 쓰십시오.
- 범위가 보이는 슬라이더형 선택기는 슬라이더 가족을 쓰십시오.
- 통화 마스크가 붙은 금액 필드는 접미사와 자신의 파서로 [HkInput](./input.md)를 감싸십시오.

## 임포트

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `NumberInput(NumberInputProps { … })`입니다. 이름 상의 차이가 하나 있습니다: Vue는 값을 `modelValue`(필수 prop)라고 부르고 Rust 미러는 `value: f64`라고 부르며, props 구조체가 `Default`로 생성되도록 `0.0`을 기본값으로 갖습니다.

## 경계와 단계

`min`과 `max`는 모든 경로 — 입력, ± 열, 네이티브 화살표 키 — 를 클램프하고, 각각은 열의 자기 쪽도 제어합니다: `max`에서는 위 버튼이, `min`에서는 아래 버튼이 회색으로 바뀝니다. `step`은 한 번 누를 때 이동하는 양과 네이티브 `step` 쏀성 모두입니다.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## Affix와 크기

`prefix`와 `suffix`는 필드 안에 텍스트를 렌더링하며 입력의 양쪽에서 flex 중앙 정렬됩니다. Vue에서는 `#prefix` / `#suffix` 슬롯이 텍스트 prop보다 우선합니다. `size` — `sm` / `md` / `lg` — 는 스텝퍼 열과 공유되므로 필드와 그 버튼이 하나의 블록으로 남습니다.

Rust 미러는 같은 두 affix를 텍스트 prop으로, 그리고 슬롯 prop `prefix_slot` / `suffix_slot`을 받으며 슬롯이 같은 순서로 우선합니다.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## 상태와 경계

비활성화된 필드는 박스, affix, 스텝퍼 열 전체를 한번에 흐리게 하므로 어느 것도 눌릴 수 있는 것처럼 보이지 않습니다. 경계에 있는 필드는 열의 한 쪽 반만 살아 있게 보입니다.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**속성** — `NumberInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## 접근성

- 필드는 네이티브 `<input type="number">`입니다: 보조 기술이 스핀 버튼으로 알리고 화살표 키가 네이티브로 단계를 올리며 네이티브 스핀 버튼은 스타일시트가 숨깝니다. 빈 페이로드는 JavaScript의 `Number("")`와 같이 `0`으로 읽힙니다.
- 캡션은 연결되어 있습니다: Vue는 `id`를 생략하면 `useId()`로 필드 id를 생성하고, Rust 미러는 호스트가 id를 전달하면 `for={id}`와 필드 자체의 `id`를 내보냅니다. 이름을 붙어 두려면 떨어진 형제 텍스트 대신 `label`을 전달하십시오.
- 두 단계 버튼은 `HkNumberSteppers`가 소유한 실제 버튼이며, 사용할 수 없는 곳에서는 사라지는 대신 회색으로 렌더링됩니다 — 경계는 도달하기 전에 보입니다.
- Rust에서 미러는 Vue의 단일 emit을 나눕니다: `oninput`은 허용된 값마다 발생하고 `onchange`는 커밋(포커스 이탈, Enter, 단계 누름)에서만 발생하며, 둘 모두 같은 클램프된 값을 전달합니다.

## 관련 컴포넌트

- [HkInput](./input.md) — 스텝퍼 열이 없는 숫자 변형을 가진 일반 텍스트 필드입니다.
- [HkSearchInput](./search-input.md) — 바로 그 검색 필드입니다.
- [HkPhoneInput](./phone-input.md) — 국가 코드 칩이 붙은 전화번호 필드입니다.
- [HkOtpInput](./otp-input.md) — 일회용 코드 필드입니다.
