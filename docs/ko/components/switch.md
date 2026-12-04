---
title: Switch 스위치
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch 스위치

`HkSwitch`는 즉시 적용되는 켜기/끄기 설정입니다: 값이 켜져 있을 때 오른쪽으로 미끄러지는 썸이 달린 트랙입니다. `<label>` 안에 숨겨진 네이티브 `<input type="checkbox">`로 만들어져서, 캡션, 트랙, 썸 어디를 클릭해도 같은 값을 토글하며, 변경은 체크박스가 그러하듯 안내됩니다. 값을 뒤집으면 즉시 효력이 나는 경우 — 선호 설정, 라이브 필터 — 에 사용하십시오. 제출을 위해 모아 두는 값에는 쓰지 마십시오.

- 폼에 모여 나중에 확인되는 값에는 [HkCheckbox](./checkbox.md)를 사용하십시오.
- 형제 항목을 배제하는 선택에는 [HkRadio](./radio.md)를 사용하십시오.
- 범위를 따라 고르는 숫자 수준에는 [HkSlider](./slider.md)를 사용하십시오.

## 임포트

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Switch(SwitchProps { … })`입니다. `modelValue`는 `checked`가 되고, `update:modelValue`는 `on_change`가 되며, 이는 호스트가 이미 지니고 있는 값이 아니라 뒤집힌 값을 전달합니다.

## 크기와 색

트랙 크기 세 가지 — `sm`, `md`(기본값), `lg` — 와 켜짐 잉크 네 가지 — `primary`(기본값), `secondary`, `danger`, `warning` — 가 있습니다. `color`는 스위치가 켜져 있는 동안에만 트랙을 칠하며, 꺼진 트랙은 공용 중립 채움입니다. 그래서 꺼진 `danger` 스위치는 다른 스위치와 똑같아 보입니다.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## 트랙 안의 텍스트

`checkedContent`와 `uncheckedContent`는 썸 옆, 트랙 안에 짧은 단어를 넣습니다: 둘 중 하나만 렌더링되고, 그것도 자기 상태 쪽에서만 렌더링됩니다. 슬롯이 아니라 평범한 문자열이므로, 트랙은 추가 마크업 없이 `ON` / `OFF`를 말할 수 있습니다.

Vue 예제는 라이브입니다: 스위치를 눌러 트랙 단어가 바뀌는 것을 확인하십시오.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## 비활성화, 캡션, 접근 가능한 이름

`disabled`는 스위치를 흐리게 하고 두 토글 경로를 모두 침묵시킵니다. 캡션은 `label`이며, 풍부한 내용에 대해서는 기본 슬롯이 그보다 우선합니다. `ariaLabel`은 컨트롤의 이름을 명시적으로 정합니다: `label`보다 우선하고, 빈 문자열은 결코 이름을 지어내지 않습니다 — 따라서 외부 캡션으로 구동되는 스위치도 컴포넌트가 빈 레이블을 만들어 내지 않고 계속 동작합니다.

아래 Rust 예제는 핸들러를 붙입니다. 이 펜스는 브라우저 없이 실행되므로 출력은 렌더링된 스냅샷입니다.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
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
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**속성** — `Switch`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 루트는 네이티브 `<input type="checkbox">`를 감싼 `<label>`이므로, 캡션이 스위치의 이름이고 행 어디를 클릭해도 토글됩니다.
- 네이티브 입력이 role과 체크 상태를 소유하며, 컴포넌트는 상태를 두 번 안내하게 될 `aria-checked`를 추가하지 않습니다.
- `ariaLabel`은 캡션이 없는 스위치에 결정적인 이름을 줍니다: 명시적 레이블이 우선하고 `label`이 폴백이며, 둘 다 비어 있으면 아무것도 지어내지 않습니다. 이것이 없으면 트랙에 `ON` / `OFF`를 보여 주는 스위치가 그 단어를 이름의 일부로 취하게 됩니다.
- 입력은 시각적으로 지워지므로 포커스 링은 입력의 `:focus-visible`에서 트랙 위에 그려지며, 스위치는 Tab 순서에서 계속 도달 가능하고 보입니다.
- `disabled`는 네이티브 어트리뷰트를 쓰므로, 컨트롤이 키보드 순서에서 빠지고 사용할 수 없음으로 안내됩니다.

## 관련 컴포넌트

- [HkCheckbox](./checkbox.md) — 폼에 모이는 값으로, 세 번째의 불확정 상태가 있습니다.
- [HkRadio](./radio.md) — 단일 선택 그룹입니다.
- [HkSlider](./slider.md) — 범위를 따라 고르는 숫자입니다.
- [HkFormField](./form-field.md) — 레이블 줄이 필요한 컨트롤을 위한 캡션과 메시지 껍데기입니다.
