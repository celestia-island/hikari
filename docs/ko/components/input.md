---
title: 입력 필드
icon: text-cursor-input
component:
  layer: layer1
  group: text-inputs
  order: 10
  vue: HkInput
  rust: Input
---

# Input 입력 필드

`HkInput`은 디자인 시스템의 공용 텍스트 필드 셸입니다: 캡션, 테두리 박스, 양쪽의 선택적인 affix, 네이티브 필드, 메시지 줄로 구성되며 모두 폼에 맞게 연결되어 있습니다(`label` / `for`, `required`, `error`, `hint`, `submitOnEnter`). `<input>`을 렌더링하거나, `type="textarea"`이면 같은 프레임 안에 `<textarea>`를 렌더링합니다. 레이블이나 검증 메시지가 필요한 자유 텍스트 입력에 쓰십시오.

- 캡션 프레임 없이 문자 카운터가 붙은 순수한 여러 줄 편집기는 [HkTextarea](./textarea.md)를 쓰십시오.
- 목록을 필터링하는 것만 하는 필드는 [HkSearchInput](./search-input.md)을 쓰십시오.
- ± 스텝퍼 열이 붙은 숫자 필드는 [HkNumberInput](./number-input.md)을 쓰십시오.

## 임포트

```tsx
import { HkInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Input, InputSize, InputVariant, InputAlign
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 형태는 평범한 함수 `Input(InputProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며 생략된 prop은 기본값을 취합니다. Vue 형태는 제어되므로(`modelValue` + `update:modelValue`) 값을 전달하지만, Rust 형태는 정적 사진이므로 그 예제는 필드가 담고 있는 값을 그대로 전달합니다.

## 크기

`sm` / `md`(기본값) / `lg` 세 단계가 있고 `hk-input-box-{size}`가 그것을 전달합니다: 박스 높이, 패딩, 글자 크기를 함께 설정합니다.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Small" size="sm" placeholder="Compact rows" />
    <HkInput label="Medium" placeholder="The default step" />
    <HkInput label="Large" size="lg" placeholder="Touch targets" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Input {
            label: Some("Small".to_string()),
            size: InputSize::Small,
            placeholder: Some("Compact rows".to_string()),
        }
        Input {
            label: Some("Medium".to_string()),
            placeholder: Some("The default step".to_string()),
        }
        Input {
            label: Some("Large".to_string()),
            size: InputSize::Large,
            placeholder: Some("Touch targets".to_string()),
        }
    }
}
```

## 캡션, 힌트, 오류

`label`은 박스 위에 캡션을 렌더링하고, `hint`는 그 아래의 조용한 줄이며, `error`는 그 줄을 대체하고 박스를 빨간색으로 바꿉니다. `required`는 캡션 끝에 `*` 표시를 덧습니다. `hideLabel`은 캡션을 보이지 않게 하면서 의미는 유지합니다 — 필드가 그것을 `aria-label`로 지닙니다.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Email" required hint="We only use it for receipts." placeholder="you@example.com" />
    <HkInput label="Email" required error="Enter a valid address." modelValue="you@" />
    <HkInput label="Account" placeholder="A second caption would repeat the row header" hideLabel />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Email".to_string()),
            required: true,
            hint: Some("We only use it for receipts.".to_string()),
            placeholder: Some("you@example.com".to_string()),
        }
        Input {
            label: Some("Email".to_string()),
            required: true,
            error: Some("Enter a valid address.".to_string()),
            model_value: "you@".to_string(),
        }
        Input {
            label: Some("Account".to_string()),
            placeholder: Some("A second caption would repeat the row header".to_string()),
            hide_label: true,
        }
    }
}
```

## Affix와 정렬

`#prefix` / `#suffix`는 박스 안에 임의의 내용을 넣고, `#prefixIcon` / `#suffixIcon`은 글리프만 넣는 축약형입니다. 슬롯은 항상 아이콘보다 우선합니다. `align`은 텍스트 줄의 위치를 고릅니다: `center`(기본값)는 캐릿이 박스 축에 있도록 양쪽 affix의 공간을 대칭으로 확보하고, `start`와 `end`는 실제로 있는 쪽의 affix에만 여백을 준니다.

Rust 미러는 같은 네 슬롯을 엘리먼트 prop으로 받으며, 거기서도 슬롯이 아이콘보다 우선하는 점은 Vue와 같습니다.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import { Search } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput
      label="Search the catalogue"
      placeholder="Type a query"
      v-slots={{ prefixIcon: () => <Search size={16} /> }}
    />
    <HkInput
      label="Address"
      modelValue="example.com/path"
      align="start"
      v-slots={{ prefix: () => <span>https://</span>, suffix: () => <span>.app</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Search the catalogue".to_string()),
            placeholder: Some("Type a query".to_string()),
            prefix_icon: Some(rsx! { Icon { icon: MdiIcon::Magnify, size: 16 } }),
        }
        Input {
            label: Some("Address".to_string()),
            model_value: "example.com/path".to_string(),
            align: InputAlign::Start,
            prefix: Some(rsx! { span { "https://" } }),
            suffix: Some(rsx! { span { ".app" } }),
        }
    }
}
```

## 네이티브 날짜/시간 타입

`HkInput`은 브라우저의 네이티브 날짜/시간 컨트롤을 렌더링하지 않습니다. `date`, `time`, `datetime-local`, `week`, `month` 입력 타입은 Vue와 Rust 모두에서 `type="text"`로 폴백하며, Vue는 차단한 각 타입마다 개발 환경에서 한 번만 경고를 기록합니다. 날짜와 시간 필드에는 `HkDatePicker`, `HkDateTimePicker`, `HkTimePicker`를 사용하고, `week`와 `month`에는 아직 전용 선택기가 없다는 점을 참고하세요. `textarea` 타입과 기타 모든 입력 타입은 변경되지 않습니다.

## 변형과 상태

`variant="number"`는 엘리먼트를 `type="number"`로 매핑하고 네이티브 스핀 버튼을 숨깝니다. Rust 미러에서 변형은 클래스 전용입니다: 그 마커 동작은 유지하지만 ± 스텝퍼 열은 제공하지 않습니다 — 단계 조절이 있는 숫자 필드는 [HkNumberInput](./number-input.md)의 역할입니다. `type="textarea"`는 엘리먼트를 같은 박스 안의 `<textarea>`로 바꾸고, `rows`와 `autoGrow`가 높이를 결정합니다. `disabled`와 `readonly`는 네이티브 상태입니다 — 비활성화된 필드는 흐려지고 Tab 순서에서 건너뜁되며, 읽기 전용 필드는 여전히 포커스를 받아 텍스트를 선택하고 복사할 수 있습니다.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Quantity" variant="number" modelValue="12" hint="Whole units only." />
    <HkInput type="textarea" label="Notes" modelValue="" rows={4} autoGrow placeholder="Anything else?" />
    <HkInput label="Disabled" modelValue="Locked by the plan" disabled />
    <HkInput label="Read-only" modelValue="acct_9f2c41" readonly hint="Copy it with Ctrl+C." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Quantity".to_string()),
            variant: InputVariant::Number,
            model_value: "12".to_string(),
            hint: Some("Whole units only.".to_string()),
        }
        Input {
            input_type: Some("textarea".to_string()),
            label: Some("Notes".to_string()),
            rows: 4,
            auto_grow: true,
            placeholder: Some("Anything else?".to_string()),
        }
        Input {
            label: Some("Disabled".to_string()),
            model_value: "Locked by the plan".to_string(),
            disabled: true,
        }
        Input {
            label: Some("Read-only".to_string()),
            model_value: "acct_9f2c41".to_string(),
            readonly: true,
            hint: Some("Copy it with Ctrl+C.".to_string()),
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
| `type` | `String` | `"text"` | — |
| `placeholder` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `spellcheck` | `Boolean` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autocomplete` | `String` | `undefined` | — |
| `rows` | `Number` | `3` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `autoGrowMax` | `Number` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `variant` | <code>String as () =&gt; "text" &#124; "password" &#124; "number"</code> | `"text"` | — |
| `passwordTrailing` | <code>String as () =&gt; "eye" &#124; "strength" &#124; "none"</code> | `"eye"` | — |
| `revealStrategy` | <code>String as () =&gt; "filter" &#124; "sweep" &#124; "noise" &#124; "plain"</code> | `"filter"` | — |
| `revealTrigger` | <code>String as () =&gt; "hold" &#124; "toggle"</code> | `"hold"` | — |
| `revealAutoHideMs` | `Number` | `8000` | — |
| `strengthEvaluator` | `Function as PropType<PasswordStrengthEvaluator>` | `undefined` | — |
| `align` | <code>String as () =&gt; "center" &#124; "start" &#124; "end"</code> | `"center"` | — |
| `placeholderVariant` | <code>String as () =&gt; "marquee" &#124; "truncate"</code> | `"marquee"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**속성** — `Input`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `value` | `Option<String>` | `None` | Pre-mirror alias of `InputProps::model_value`; wins when `Some`. |
| `input_type` | `Option<String>` | `None` | Vue's `type` (`"text"`, `"number"`, `"textarea"`, …); `None` renders `"text"`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`, default undefined). |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `InputProps::hint`. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at (Vue: `id`, `useId()` when omitted — no Rust analogue, see the header deltas). |
| `spellcheck` | `Option<bool>` | `None` | Native `spellcheck` toggle; `None` keeps the browser default. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders `"off"` (Vue's `?? "off"`). |
| `autofocus` | `bool` | `false` | Focus the field on mount (Vue leaves this to the attrs spread). |
| `rows` | `u32` | `3` | Textarea row count (Vue: `rows`, default 3). |
| `auto_grow` | `bool` | `false` | Textarea auto-grow opt-in (Vue: `autoGrow`); adds the `data-autogrow` box marker and the element's autogrow class. |
| `size` | `InputSize` | `InputSize::Medium` | Size step (`hk-input-box-{size}`). |
| `hide_label` | `bool` | `false` | Keep `label` semantic but off screen: the element gets `aria-label={label}` instead (Vue: `hideLabel`). |
| `variant` | `InputVariant` | `InputVariant::Text` | Input variant; `number` maps the element type, `password` renders the password surface. |
| `align` | `InputAlign` | `InputAlign::Center` | Text-line alignment (`data-align`). |
| `prefix` | `Option<Element>` | `None` | Affix slot (Vue: `#prefix`); wins over `InputProps::prefix_icon`. |
| `prefix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Affix slot (Vue: `#suffix`); wins over `InputProps::suffix_icon`. |
| `suffix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#suffixIcon`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onfocus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `onblur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `onkeydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit (after the submit-on-Enter interception). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `password_trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | Right-edge affordance of the password surface (Vue: `passwordTrailing`, default `eye`). |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction of the password eye (Vue: `revealTrigger`, default `hold`). |
| `host_password_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict for the strength dot (Vue: `strengthEvaluator`). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the eye reveal paints (Vue: `revealStrategy`, default `filter`). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Vue's `revealAutoHideMs` (default 8000, `0` disables) — the delay the surface publishes through its own `on_auto_hide` intent; this shell runs no clock. |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`). |
| `password_visible` | `bool` | `false` | The controlled reveal state of the password surface (Vue's local `revealing` ref). |
| `password_reveal` | `Option<Element>` | `None` | What the reveal shows (Vue: the canvas reveal pass, &#91;D1&#93; here): rendered after the text lanes and before the input while `password_visible`. |
| `on_password_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT of the password surface: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no caption, box, affixes or message line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |
| `glow` | `bool` | `false` | Retired glow toggle; the Vue sheet owns the field chrome. |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | Retired glow blur step. |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | Retired glow ink. |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | Retired glow intensity. |

<!-- api:end -->

## 접근성

- 캡션은 실제 `<label>`이고 그 `for`가 필드를 가리킵니다. Vue에서는 `id`가 생략될 때 `useId()`로 필드 id를 생성하므로 맨 `label`만 써도 호출자의 수고 없이 연결됩니다. Rust 미러는 id를 생성하지 않으므로, 캡션과 필드를 프로그램으로 연결해야 할 때는 `id`를 전달하십시오.
- `hideLabel`은 이름을 제거하지 않습니다: 그러면 필드가 보이는 캡션 대신 `aria-label={label}`을 지닙니다.
- `error`는 필드 아래 텍스트로 알려집니다. 재렌더링 후에도 연결이 유지되어야 한다면 자신의 `aria-describedby`에 연결하십시오. 스크린 리더가 알릴 수 있도록 필드에 `required`도 유지하십시오.
- 수정자 없이 Enter를 누르면 `submitOnEnter`가 실행됩니다 — 단, textarea에서는 `submitOnEnter`가 주어지지 않는 한 Enter가 네이티브 줄바꿈입니다. 그러면 필드는 포커스를 유지합니다. 브라우저의 암시적 폼 제출은 먼저 차단됩니다.
- `autocomplete="off"`가 기본값이며, 비밀번호 관리자 자동 완성을 거부하는 필드(`data-1p-ignore` / `data-lpignore`)는 자신의 엘리먼트에서 그것을 지정합니다.

## 관련 컴포넌트

- [HkTextarea](./textarea.md) — 캡션과 affix 프레임 없이 문자 카운터를 덧한 같은 편집기입니다.
- [HkSearchInput](./search-input.md) — 앞쪽에 돋보기와 지우기 버튼이 붙은 바로 그 검색 필드입니다.
- [HkNumberInput](./number-input.md) — 스텝퍼 열과 필드 내 affix가 붙은 숫자 필드입니다.
- [HkPhoneInput](./phone-input.md) — 선행 affix가 국가 코드 선택기인 Input입니다.
- [HkOtpInput](./otp-input.md) — 일회용 코드용으로 문자마다 하나의 칼을 가진 입력입니다.
