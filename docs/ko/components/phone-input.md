---
title: PhoneInput 전화번호 입력
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput 전화번호 입력

`HkPhoneInput`은 왼쪽 가장자리에 국가 코드 칩이 붙은 전화번호 필드입니다. 칩은 검색 가능한 국가 목록을 열고, 번호 자체는 국내 번호 부분일 뿐이며, 필드는 받는 것을 정제합니다: 숫자, 공백, 대시는 살아남고 나머지(붙여넣은 `+86`, 괄호, 엉띄 문자)는 버려집니다. 필드에서 포커스가 벗어나면 합성된 E.164 형태를 발생시킵니다.

- 주소, ID 등 자유 텍스트는 [HkInput](./input.md)을 쓰십시오.
- 휴대폰으로 받는 여섯 자리 인증 코드는 [HkOtpInput](./otp-input.md)을 쓰십시오.
- 국가가 배포별로 고정되어 있다면 `+86` 접두사를 붙인 `HkInput`으로 충분합니다.

## 임포트

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `PhoneInput(PhoneInputProps { … })`입니다. 국가 카탈로그는 `countries`가 대체하지 않는 한 `DIAL_CODES`이고 칩 레이블은 `dial_code`입니다.

## 폼 행

`modelValue`는 국내 번호만 — 절대 국제 코드가 아님 — 이므로 저장된 값은 국가가 바뀌어도 유효합니다. `dialCode`는 어떤 형태든(`"+86"`, `"86"`, `"0086"`) 받고 메칭용으로만 정구화되므로 `v-model` 왕복은 호출자의 표기를 유지합니다. `label`, `hint`, `error`는 이 필드가 품는 [HkInput](./input.md)에서 그대로 오습니다.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## 크기, 읽기 전용, 비활성화

`size`는 중첩된 필드에 실립니다: `sm` / `md` / `lg`. `disabled`와 `readonly`는 필드와 칩 모두에 미칩니다 — 읽기 전용 수신자는 그대로 복사해야 하는 번호를 보여 주며 국가도 바꿀 수 없습니다.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## 국가 카탈로그

`countries`는 목록의 범위를 정합니다 — 본토만 대상이라면 행 하나만 전달하며, 번들 카탈로그(`DIAL_CODES`, 중국 우선)가 기본값입니다. 칩은 해석된 국가의 표준 `+` 코드와 캐릿을 보여 줍니다. 행을 고르면 국제 코드를 발생시키고 합성된 변경을 발생시키며, Vue에서는 번호 필드에 다시 포커스를 주어 고른 뒤 입력하는 데 두 번째 탭이 필요 없습니다. Rust 미러는 포커스를 올길 수 없으므로 제어되는 `open` / `on_open_change` 쌍으로 요청을 전달합니다.

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `modelValue` | `String` | `""` | — |
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**속성** — `PhoneInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## 접근성

- 칩은 `aria-haspopup="listbox"`와 `aria-expanded`를 내보내는 실제 `<button type="button">`이고, 국가와 현지화된 "국가 코드 선택"로 이름붙어집니다 — 보이는 텍스트는 코드뿐입니다. Rust 미러에서패널은 인라인 리스트박스(`role="listbox"`, 행마다 `aria-selected`를 가진 `role="option"`)이고, Vue 형태에서는 공유 affix 선택기를 엽니다.
- 번호 필드는 중첩된 [HkInput](./input.md)이므로 그 필드의 캡션 연결, `error` / `hint` 줄, Enter 처리를 유지합니다. Vue에서는 필드가 `inputmode="tel"`(터치 기기에서 다이얼 패드를 띄웁니다)과 `maxlength="18"`도 갖고, Rust 미러는 두 다 호스트에 맡깁니다.
- `readonly`는 필드와 함께 칩도 비활성화합니다: 편집할 수 없는 번호는 다른 국가의 접두사로 다시 지정되어서는 안 됩니다.
- 합성된 E.164는 블러 시 `change`로 도착합니다 — 다시 도출하지 말고 그 페이로드로 검증하거나 제출하며, 저장용으로는 국내 번호를 유지하십시오.
- 범위를 너무 좁히면 대가가 있습니다: 중국 본토로 제한된 필드는 사용자가 붙여넣은 `+1` 번호를 조용히 거부합니다. 모든 발송 경로를 전화번호 지원 상태로 유지하십시오.

## 관련 컴포넌트

- [HkInput](./input.md) — 이 컨트롤이 품는 필드 셸입니다.
- [HkSearchInput](./search-input.md) — 지우기 버튼이 붙은 바로 그 검색 필드입니다.
- [HkNumberInput](./number-input.md) — 스텝퍼 열이 붙은 숫자 필드입니다.
- [HkOtpInput](./otp-input.md) — SMS가 전달하는 일회용 코드입니다.
