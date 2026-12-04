---
title: OtpInput OTP 입력
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput OTP 입력

`HkOtpInput`은 문자마다 하나의 셀 가진 코드 필드입니다: TOTP, SMS, 이메일 인증 코드, 초대 코드, 복구 코드. 셀는 단일 `modelValue` 문자열의 투영이므로 필드는 계속 제어된 상태입니다: 연속으로 입력하면 셀를 가로질러 퍼지고, 붙여넣기하면 클립보드 전체가 셀를 거쳐 흐르며, Backspace는 셀 하나를 된돌리고, `complete`는 짧은 상태에서 가득 찬 경계에서 한 번 발생합니다. 코드가 짧고 연속되며 다른 기기에서 입력될 때 쓰십시오.

- 폼 내의 숫자 수량은 [HkNumberInput](./number-input.md)을 쓰십시오.
- 사용자가 직접 구성하는 임의의 문자열은 [HkInput](./input.md)을 쓰십시오.
- 코드를 받는 전화번호는 [HkPhoneInput](./phone-input.md)을 쓰십시오.

## 임포트

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `OtpInput(OtpInputProps { … })`입니다. `length`는 Vue의 `cellCount`와 똑같이 미러에서 `1..=12`로 클램프됩니다.

## 길이와 그룹화

`length`는 셀 수를 설정합니다 — 6은 TOTP와 SMS의 보편적인 너비, 4는 PIN입니다. `separated`는 짝수 행을 두 그룹(`123 456` 모양)으로 나누며 수가 홀수면 무시됩니다. `size` — `sm` / `md` / `lg` — 는 클래스 전용입니다: 스타일시트가 각 레임의 셀 박스, 간격, 글자 크기 상한을 소유합니다.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```

## 문자 집합

기본적으로 숫자만 받으며, `alphanumeric`은 초대 코드와 복구 코드를 위해 허용 집합을 `[0-9A-Za-z]`로 넓힙니다. 문자 집합은 두 번 강제됩니다 — 들어올 때 걸러내고 터치 기기에서는 `inputmode`로 숫자 키패드를 띄우므로 — 숫자 전용 행에 문자만 있는 붙여넣기는 셀에 칠해지지 않고 버려집니다.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```

## 상태와 메시지

`error`는 행과 셀를 오류 채널로 칠하고 메시지 줄을 표시합니다. `hint`는 오류가 없을 때 보이는 조용한 줄입니다. `disabled`와 `readonly`는 모든 셀에 미치고, 비활성화된 셀는 `aria-disabled`도 내보냅니다. 짧은 상태에서 가득 찬 경계가 호스트가 제출하거나 검증하는 지점이며, `complete`가 거기서 한 번 발생하고 `autoSubmit`이 그것을 제출 신호로 바꿉니다.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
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
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**속성** — `OtpInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->

## 접근성

- 행은 `aria-label`로 이름 붙은 `role="group"`이고 없으면 `label`을 씁니다. 선택적 설명은 힌트 줄의 id(`{id}-hint`)를 가리킵니다. 보이는 캡션은 `for`가 첫 셀의 id를 가리키는 `<label>`이고, 첫 셀 이후의 각 셀는 `{id}-{index}`를 받습니다.
- 모든 셀는 자신의 이름을 가집니다. 기본적으로는 `Digit {n}`이고, 그렇지 않으면 1부터 시작하는 위치에 대해 `cellAriaLabel`이 반환하는 값입니다 — 따라서 스크린 리더는 이름 없는 여덟 개 입력 대신 "Digit 2 of 6"을 듣습니다. 행에 캡션이 줄 수 없는 이름이 필요하면 `ariaLabel`을 전달하십시오.
- `error`는 모든 셀에 `aria-invalid`를 설정하고 메시지를 `role="alert"` 문단으로 렌더링하므로 검증 실패가 수동 재포커스 없이 알려집니다.
- 키보드: 입력한 문자는 캐릿을 앞으로 이동시키고, Backspace는 현재 셀를 지우거나 이전 셀로 된돌리며, Delete는 현재 셀만 지움니다. 화살표 키와 Home, End는 행을 걸어갑니다(Home/End는 양 끝으로 이동). 각 셀는 자신의 탭 정지점입니다.
- 브라우저에서 행은 일회용 코드 자동 완성을 사용하고(첫 셀가 `autocomplete="one-time-code"`를 가집니다), autocapitalize, autocorrect, spellcheck를 끄어 코드가 “교정”되는 일이 없도록 합니다.
- Rust 미러는 포커스를 올길 수 없으므로 Vue가 포커스했을 인덱스를 `on_cursor_change`로 전달하고 호스트가 이동을 수행합니다. Enter는 Vue의 `submitOnEnter`가 제출하는 곳에서 제출하고, `autoSubmit`은 짧은 상태에서 가득 찬 경계에서 그것을 발생시킵니다.

## 관련 컴포넌트

- [HkPhoneInput](./phone-input.md) — 코드를 받는 번호입니다.
- [HkInput](./input.md) — 자유 텍스트 또는 비밀 입력 전반입니다.
- [HkNumberInput](./number-input.md) — 스텝퍼가 붙은 숫자 수량입니다.
- [HkSearchInput](./search-input.md) — 바로 그 검색 필드입니다.
