---
title: Slider Field 슬라이더 필드
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field 슬라이더 필드

`HkSliderField`는 박스형 폼 슬라이더입니다. 선행 슬롯과 후행 슬롯 사이의 테두리 하나 달린 행 위에 [HkSlider](./slider.md)가 올라탑니다. 어느 슬롯이든 임의의 콘텐츠를 받고(값 편집기, 드롭다운, 배지), 슬라이더는 그들이 남긴 공간을 모두 차지하므로 행이 맨 레일이 아니라 하나의 컨트롤로 읽힙니다.

- 슬라이더에 행 안의 문맥이 필요할 때 쓰십시오. 양옆의 `−` / `+` 쌍, 끝에 고정된 숫자 판독값, 왼쪽의 실시간 배지가 그런 경우입니다.
- 순수하게 제네릭입니다. 값이 무엇을 뜻하는지 전혀 모르고, 슬라이더 자체의 동작은 어느 것도 바뀌지 않습니다. 레일에 관한 모든 것(스냅 그리드, 드래그, 방향키)은 [HkSlider](./slider.md)에 문서화되어 있습니다.
- 단계 사다리가 필요한 값은 호스트가 인덱스 공간(`min 0`, `max stops - 1`)에서 구동하고, 후행 슬롯이 사람이 읽을 레이블을 나릅니다.
- 박스 없는 평범한 레일에는 [HkSlider](./slider.md)를, 버튼으로 입력하거나 미세 조정하는 숫자에는 [HkNumberInput](./number-input.md)을 쓰십시오.

## 임포트

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수, `SliderField(SliderFieldProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. Vue와 다른 이름이 두 가지 있습니다. 값은 미러에서 `value`입니다(`modelValue`는 Vue에서 필수인데 Rust prop은 `Default`로 생성 가능해야 하므로 `value`는 `0.0`으로 기본값이 잡힙니다). 그리고 `update:modelValue`는 `on_input`이 되며, Vue가 자체 emit을 전달하듯 내부 슬라이더로부터 그대로 전달됩니다.

## 행과 두 슬롯

`#leading`과 `#trailing`은 `data-side="leading"` / `"trailing"`을 가진 `.hk-slider-field-slot` 박스로 렌더링됩니다. 슬롯이 없으면 그 박스도 없고(빈 박스가 아니라 없습니다) 슬라이더가 그만큼 공간을 더 차지합니다. 테두리와 패딩은 박스가 소유하며, 슬라이더의 루트 클래스 목록은 `hk-slider hk-slider-field-slider`가 되므로 시트는 슬라이더 자체 규칙을 건드리지 않고 행 안의 레일 크기를 정할 수 있습니다.

`size`는 슬라이더의 두 단계 스케일인 `sm` 또는 `md`(기본값)이고, 내부 레일에 `data-size`로 내려앉습니다. `showTicks`는 정지점마다 점 하나를 그리고, `formatValue`는 레일의 `aria-valuetext`가 되며, `disabled`는 그룹(`is-disabled`)과 레일(`aria-disabled`, `tabindex="-1"`)을 모두 표시합니다.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

Rust 카드는 정지 프레임입니다. 썸은 `42%`와 `3/5`에 놓이고, 틱은 그려져 있으며, 어떤 핸들러도 실행되지 않습니다. 두 번째 행에서는 후행 박스가 정적 텍스트를 담습니다. 위의 실제로 동작하는 버전은 `ref`를 유지하고 그것으로 판독값을 씁니다.

## 값, 단계, 비활성 상태

`min` / `max`는 범위를 정하고(기본값 0과 100) `step`은 스냅 그리드입니다. 내보내는 값은 `min + n * step`이고, 0 이하의 step은 `1`로 폴백하며, 범위를 벗어난 값은 그리기 전에 클램프됩니다. 필드 자체는 값 계산을 하지 않습니다. 모든 prop을 슬라이더로 전달하고 돌아온 것을 바꾸지 않고 다시 발생시키므로, 그리드를 벗어난 `modelValue`는 주어진 위치가 아니라 가장 가까운 정지점에 그려집니다.

`disabled`는 그룹과 내부 레일 둘 다에 도달합니다. 비활성 필드는 흐려지고, 레일은 Tab 순서에서 빠지며, 슬롯은 계속 보입니다(잠긴 값 옆의 판독값이 보통 요점이기 때문입니다). 슬롯 안에 두는 컨트롤에는 `disabled`를 직접 붙이십시오.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## 상호작용

행은 Vue에서 제어형입니다. `update:modelValue`는 내부 슬라이더에서 바뀌지 않고 오므로 쓰기는 전부 호스트가 합니다. 아래 카드는 후행 판독값과 그것이 읽는 값을 짝지어 두었으므로, 레일에서 누르거나 드래그하거나 방향키를 누르면 둘 다 움직입니다.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

같은 루프의 Rust 쪽은 `on_input`입니다. Vue와 똑같이 드래그하는 동안 계속 발생하며, 정지 프레임은 결코 그것을 실행하지 않습니다. Rust 호스트는 `value`를 자체 상태에 두고 보고된 숫자를 되씁니다.

## 접근성

- 행은 `role="group"`이고 이름은 `ariaLabel`에서 옵니다. `[D]` 미러는 Vue의 이중 발생을 유지합니다. 이름이 그룹에 붙고 레일에도 전달되므로, 슬라이더 자체가 같은 이름의 그룹 안에서 "Output volume, slider"로 알려집니다. Vue도 정확히 똑같이 하므로, 이것은 이름을 잃은 것이 아니라 같은 이름을 두 번 듣는 것입니다.
- 레일은 포커스를 받을 수 있는 컨트롤이며(`role="slider"`, `tabindex="0"`), 전달된 prop에서 `aria-valuemin` / `aria-valuemax` / `aria-valuenow`를 얻습니다. Tab 정지점이 하나이고, 방향키 / Page Up / Page Down / Home / End는 [HkSlider](./slider.md)에 문서화된 대로 동작합니다.
- `formatValue`는 값에 스크린 리더를 위한 의미를 부여하는 방법입니다. 그것이 `aria-valuetext`가 되어 `"Level 3"`나 `"80 %"`가 맨 숫자를 대체합니다.
- `disabled`는 `aria-disabled="true"`를 설정하고 레일을 Tab 순서에서 뺍니다(`tabindex="-1"`). 그룹은 이름을 유지하므로 행은 여전히 무엇인지 알립니다.
- 슬롯에 두는 콘텐츠는 당신 자신의 마크업입니다. 맨 `<span>42%</span>`는 슬라이더 바로 뒤에서 한 번 읽히고, 슬롯 안의 input에는 자체 레이블이 필요합니다.

## 관련 컴포넌트

- [HkSlider](./slider.md) — 이 필드가 감싸는 박스 없는 레일이며, 전체 키보드와 단계 계약을 지닙니다.
- [HkNumberInput](./number-input.md) — 드래그가 아니라 입력하는 값을 위한 스텝퍼 칼럼 딸린 숫자 필드입니다.
- [HkFormField](./form-field.md) — 단일 컨트롤을 감싸는 캡션과 메시지 래퍼입니다.
- [HkFilePickerField](./file-picker-field.md) — 컨트롤과 후행 동작을 짝지은 또 다른 필드입니다.
- [HkImagePreview](./image-preview.md) — fields 가족의 또 다른 상태 있는 타일입니다. 슬롯 콘텐츠가 미리보기일 수 있습니다.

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**속성** — `SliderField`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md) — 같은 양면 표면을 가진 fields 가족의 형제 페이지입니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — 같은 양면 표면을 가진 fields 가족의 형제 페이지입니다.
