---
title: Slider 슬라이더
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider 슬라이더

`HkSlider`는 설정과 폼을 위한 범위 컨트롤입니다: 레일, 항상 보이는 썸, 썸까지의 채움, 선택 사항인 눈금 점들이 있고, 값은 `min`에 고정된 `step` 그리드로 스냅됩니다. 레일을 클릭하면 썸이 그리로 이동하고 드래그하면 연속해서 움직입니다. 방향키는 한 단계, Page Up / Page Down은 네 단계, Home / End는 양 끝으로 점프합니다. 제어형 전용입니다 — `modelValue`를 전달하고 `update:modelValue`를 연결하십시오.

- 숫자를 입력하거나 버튼으로 조금씩 조정할 때는 [HkNumberInput](./number-input.md)을 사용하십시오.
- 자체 캡션 줄과 검증 메시지가 필요한 숫자는 이 컨트롤을 [HkFormField](./form-field.md)로 감싸십시오.
- 두 상태 설정에는 [HkSwitch](./switch.md)를 사용하십시오.

## 임포트

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Slider(SliderProps { … })`입니다. 이름 차이가 두 가지 있습니다: Vue는 값을 `modelValue`(필수 prop)라고 부르고 미러는 이를 `value: f64`라고 부르며, props 구조체가 `Default`로 생성 가능하도록 기본값은 `0.0`입니다. 그리고 실시간 발생 이벤트 `update:modelValue`는 `on_input`이 되며, Vue와 똑같이 드래그하는 동안 계속 발생합니다.

## 값, 경계, 단계

`min`과 `max`는 범위를 한정하며(기본값 0과 100), `step`은 스냅 그리드입니다 — 발생하는 값은 항상 `min + n * step`입니다. 0 이하의 `step`은 `1`로 대체됩니다. 넘겨받은 값과 보고되는 값 모두 `[min, max]`로 클램프되고 스냅되므로, 그리드에서 벗어난 `modelValue`는 주어진 위치가 아니라 가장 가까운 지점에 그려집니다. Vue 예제는 라이브입니다: 썸을 드래그하면 판독값이 따라옵니다.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## 눈금, 크기, 값 텍스트

`showTicks`는 지점마다 점 하나를 그리며, 이미 지나온 지점은 활성으로 표시됩니다. 점은 읽을 만한 지점 개수일 때만 그려집니다 — 지점이 두 개 미만이거나 서른두 개를 넘으면 레일을 맨몸으로 렌더링하므로, step 1의 0–100 범위는 깔끔한 채로 남습니다. `size`는 `sm` 또는 `md`(기본값)이며 `lg` 단계는 없습니다. `formatValue`는 값의 발화 형태(`aria-valuetext`)를 제공하며, 이렇게 해서 맨 숫자 대신 백분율이나 단위가 안내됩니다.

Rust 미러는 같은 포매터를 `format_value`, 즉 `Callback<f64, String>`으로 받습니다: `Callback::new`는 숫자에서 발화 텍스트로 가는 함수 하나를 감싸 줍니다.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## 수직, 비활성화, 드래그 추적

`vertical`은 레일을 세웁니다: 값은 아래에서 위로 올라가고, 썸과 눈금이 `left` 대신 `top`을 따르며, 채움의 범위는 `height`가 되고, 루트는 `aria-orientation="vertical"`을 안내합니다. 높이는 호스트가 정하며 — 컨트롤은 고유 높이를 갖지 않습니다 — 그래서 예제가 무대를 부여합니다. `disabled`는 레일을 흐리게 하고, Tab 순서에서 빼며, 포인터와 키보드를 모두 침묵시킵니다.

Rust 미러는 루트 엘리먼트 자체의 마우스 이벤트로 드래그를 추적합니다: 트랙을 벗어난 드래그는 포인터가 돌아올 때까지 발생을 멈추고, 바깥에서의 버튼 놓음은 버튼 상태로부터 복구되므로 이후의 호버가 값을 쓰는 일은 없습니다. Vue는 이동과 놓음 리스너를 대신 window에 붙이므로, 그쪽에서는 드래그가 엘리먼트 밖에서도 계속 추적됩니다.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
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
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**속성** — `Slider`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 루트는 `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`를 갖춘 `<div role="slider">`이므로, 현재 값은 포커스 시와 변경될 때마다 읽힙니다.
- `formatValue`가 주어지지 않으면 `aria-valuetext`는 숫자 자체의 렌더링입니다. 원시 숫자가 사용자가 듣는 값이 아닐 때마다(백분율, 단위, 단어) 하나를 전달하십시오.
- `ariaLabel`을 전달하십시오: 컨트롤에는 자체 보이는 캡션이 없으므로, 그렇지 않으면 role과 값으로만 안내됩니다.
- 루트는 포커스 가능하며(`tabindex="0"`, 비활성화 시 `-1`), 방향키, Page Up / Page Down, Home / End가 모두 이를 움직입니다. `aria-orientation="vertical"`은 수직 모드에서만 설정되고, 그곳에서도 키보드는 그대로입니다 — Up과 Right 모두 값을 올립니다.
- `formatValue`는 발화 값에만 호출되며, 발생하는 숫자를 바꾸는 일은 결코 없습니다.

## 관련 컴포넌트

- [HkFormField](./form-field.md) — 레이블 줄이 필요한 컨트롤을 위한 캡션과 메시지 껍데기입니다.
- [HkNumberInput](./number-input.md) — 드래그 대신 입력하거나 단계로 올리는 같은 스칼라 값입니다.
- [HkSwitch](./switch.md) — 두 상태 설정입니다.
- [HkCheckbox](./checkbox.md) — 독립적인 켜기/끄기 선택입니다.
