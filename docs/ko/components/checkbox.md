---
title: Checkbox 체크박스
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox 체크박스

`HkCheckbox`는 독립적인 켜짐 / 꺼짐 선택입니다: 체크 글리프가 있는 정사각 박스, 선택적인 캡션, 그리고 “아래 항목 중 일부가 선택됨”을 대시로 그리는 세 번째 상태 — 부분 선택 — 가 있습니다. 제어 전용입니다: 호스트가 `modelValue`를 넘기고 `update:modelValue`를 듣습니다. 같은 컴포넌트가 라디오 세트의 한 행이 되는 둥근 변형(`type="radio"`)도 렌더링합니다.

- 형제를 배제하는 선택 — 집합에서 정확히 하나 — 에는 집합 전체와 그 옵션을 소유하는 [HkRadio](./radio.md)를 쓰세요.
- 폼 제출 없이 즉시 적용되는 설정에는 [HkSwitch](./switch.md)를 쓰세요.
- 범위를 따라 고르는 숫자 값에는 [HkSlider](./slider.md)나 숫자 스테퍼 필드인 [HkNumberInput](./number-input.md)을 쓰세요.

## 임포트

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Checkbox(CheckboxProps { … })`입니다. Vue는 상태를 `modelValue`라고 부르며, 이 `boolean`이 삼상태 표시(`null`이면 대시)를 겸합니다. Rust 미러는 이를 `checked`와 `indeterminate` 두 플래그로 나누는데, Rust의 `bool`은 `null`을 담을 수 없기 때문입니다.

## 선택됨, 선택 안 됨, 부분 선택

`modelValue`가 전체 상태입니다: `true`는 체크 글리프, `false`는 빈 상자, `null`은 부분 선택 대시를 그립니다. 대시 상태에서 클릭하면 `true`를 보고합니다 — 브라우저가 대시를 지우고 상자를 체크하기 때문입니다 — 따라서 같은 컨트롤이 “아래 모든 행”을 뜻한 뒤 스스로 정리될 수 있습니다. Rust 미러에서 그 첫 번째 상자는 `checked: false` / `indeterminate: true` 쌍입니다. 아래 Vue 예제는 실제로 동작합니다: 상자를 클릭하면 상태가 클릭을 따라가는 것을 볼 수 있습니다.

`HkCheckbox`는 `modelValue`를 `Boolean` 프로퍼티로 선언하므로, `null` 갈래는 선언된 TypeScript 타입이 아니라 런타임 상태입니다. 대시 상태를 다루는 호스트는 자체 `boolean | null` 상태를 유지하고 그대로 넘깁니다. 이 페이지의 예제들은 선언된 타입에 머뭅니다.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## 크기와 라디오 변형

`size` — `sm` / `md`(기본값) / `lg` — 는 상자, 글리프, 캡션을 함께 조정합니다. `type="radio"`는 정사각 상자와 체크 글리프를 점이 있는 둥근 상자로 바꾸고, 그 갈래에서는 `indeterminate`가 무시됩니다: 라디오에는 세 번째 상태가 없습니다.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## 비활성, 캡션, 변경

`disabled`는 컨트롤을 흐리게 하고 Tab 순서에서 빼며 변경을 침묵시킵니다: 클릭해도 아무것도 보고하지 않습니다. 캡션은 `label`이며, 호출자가 텍스트가 아닌 마크업을 필요로 할 때는 기본 슬롯이 그것보다 우선합니다 — Rust 미러가 `label`과 `children` 엘리먼트 사이에서 유지하는 것과 같은 순서입니다. 허용되는 모든 토글은 브라우저가 현재 보고하는 체크 상태와 함께 `update:modelValue`를 발생시키므로, 그곳에 자체 상태를 연결하세요.

이 절의 Rust 예제들은 이벤트 핸들러를 붙입니다. 펜스는 브라우저 없이 실행되므로 출력은 렌더링된 스냅샷입니다.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**속성** — `Checkbox`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 루트가 `<label>`이고 네이티브 `<input type="checkbox">`가 그 안에 있으므로, 캡션이나 상자 어디를 클릭해도 컨트롤이 활성화되고, `id` 연결 없이 캡션이 접근 가능한 이름이 됩니다.
- role과 체크 상태는 input이 소유합니다. 컴포넌트는 자체 `aria-checked`를 추가하지 않으며, 추가하면 상태가 두 번 알려지게 됩니다.
- 부분 선택 상태는 input의 브라우저 자체 `indeterminate` 플래그입니다. 대시는 그 옆에 그려지며, 따로 설명할 두 번째 상태가 아닙니다.
- `disabled`는 네이티브 속성을 쓰므로 컨트롤이 Tab 순서에서 빠지고 사용 불가로 알려집니다.
- 포커스 링은 중첩된 input의 `:focus-visible`에서 상자에 그려지므로, input이 투명해도 키보드 포커스가 보입니다.

## 관련 컴포넌트

- [HkRadio](./radio.md) — 단일 선택 형제로, 옵션마다 한 행이고 그 주위에 그룹이 있습니다.
- [HkSwitch](./switch.md) — 즉시 적용되는 켜기 / 끄기 설정입니다.
- [HkSlider](./slider.md) — 숫자 범위를 따른 선택입니다.
- [HkFormField](./form-field.md) — 레이블 줄이 필요한 컨트롤을 위한 캡션과 메시지 껍데기입니다.
