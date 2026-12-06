---
title: PasswordSurface 비밀번호 표면
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface 비밀번호 표면

`PasswordSurface`는 Rust 크레이트의 박스형 비밀번호 필드입니다: 자물쇠 자리, 점 행렬, 세 개의 오버레이 레인(플레이스홀더 / 입력된 힌트 / 전체 선택 힌트), 마스크처리된 `<input>`, 선택적인 강도 점 또는 보기 눈, 그리고 caps-lock과 전체 폭 피드백을 위한 박스 아래의 힌트 쌍으로 구성됩니다. 비밀번호 필드 뒤의 렌더링 엔진이며, 표시하는 모든 상태는 호스트가 소유한 prop입니다.

- 폼이 비밀값을 모으고 호스트가 필드 상태를 직접 유지할 수 있을 때 쓰십시오: `value`, `visible`, `PasswordFeedback` 묶음.
- 필드 자체의 래퍼, 레이블, 오류 줄, 힌트 줄은 이 표면의 일부가 아닙니다 — 그것들이 필요한 호스트는 주변에 자신의 크롬을 구성합니다.
- 옆에 배포되는 순수 함수(`password_level`, `password_validation`, `password_candidates`)는 표면을 렌더링하지 않고도 체크리스트나 제안 목록에 딱 쓸 수 있습니다.

이 컴포넌트의 Vue 소스는 패키지 배럴에서 내보내지 않고 배포되므로 이 페이지는 Rust 형태만 문서화합니다.

## 임포트

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

Rust 형태는 평범한 함수 `PasswordSurface(PasswordSurfaceProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며 생략된 prop은 기본값을 취합니다. 아래 예제는 이 페이지가 방금 보여 준 임포트를 생략합니다.

## 크기, 상태, 힌트

`size`는 세 가지 박스 높이 중 하나를 고릅니다(`PasswordSize::Sm`, `Md` — 기본값 —, `Lg`). `error`는 오류 잉크를 칠하고, `disabled`와 `readonly`는 네이티브 엘리먼트에 미치며, `required`는 필드를 표시합니다. 오버레이 레인은 `feedback` 묶음을 따릅니다: 포커스된 필드는 포커스 플레이스홀더를, 값이 채워졌지만 포커스되지 않은 필드는 입력된 힌트를 보여 주밋니다. `caps_lock` / `full_width`는 박스 아래의 두 힌트 줄을 올립니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## 후미 어포던스와 보기

`trailing`은 오른쪽 끝에 무엇이 오는지 결정합니다: `PasswordTrailing::Eye`(기본값)는 보기 눈을, `PasswordTrailing::Strength`는 툴팁이 붙은 신호등 점을 렌더링하고, `PasswordTrailing::None`은 둘 다 렌더링하지 않습니다. 점은 필드에 값이 있을 때만 나타나며, 그 레벨은 호스트의 `host_strength`가 있으면 그 값을, 없으면 내장 `password_level`을 딱니다.

표면은 보기 상태를 스스로 뒤집지 않습니다: 누르면 요청된 상태를 `on_visibility_change`로 내보내고 호스트가 `visible`에 저장하며, `visible`인 동안 눈은 줄을 그은 글리프로 바뀌고 `data-revealing`을 칠합니다. `reveal_trigger`는 그 누름이 길게 누르기(`PasswordRevealTrigger::Hold`, 기본값)인지 토글인지를 정합니다. 보여지는 글리프는 호스트 콘텐즈(`reveal_content`)이며 `visible`일 때만 렌더링됩니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## 슬롯과 값 계약

호출자의 슬롯은 Vue 형태의 우선순위를 유지합니다: `prefix`가 `prefix_icon`보다 우선하고 둘 중 하나는 내장 자물쇠를 대체합니다. `suffix`가 `suffix_icon`보다 우선하고 둘 중 하나는 내장 눈이나 점을 제거합니다. `class`와 `style`은 박스 자체에 적용됩니다.

값은 밖으로 나갈 때 정제됩니다. `on_value_change`는 편집 후 필드가 담아야 할 값을 받습니다: `pending_clear`가 설정되어 있으면 저장된 비밀번호는 플레이스홀더일 뿐이므로 그 위에 입력하면 새로 입력한 끝부분만 유지됩니다. 전체 폭 문자(소스와 같이 한 번에 하나)는 버려지고 `on_feedback_change`가 그것을 `full_width`로 보고합니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `PasswordSurface`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## 주의

- 표면은 아무것도 저장하지 않습니다. 모든 일시 플래그는 `PasswordFeedback` 묶음(`focused`, `caps_lock`, `full_width`, `all_selected`, `pending_clear`)에 살며, 컴포넌트는 입력/포커스/블러 전환을 도출해 `on_feedback_change`로 내보내고 호스트가 그 묶음을 그대로 다시 전달합니다.
- caps-lock과 전체 선택 피드백은 호스트가 관찰합니다: 크레이트의 키보드 이벤트에는 수정자 상태가 실리지 않고 선택 API도 없으므로 그 두 플래그는 `feedback`를 통해 들어옵니다.
- 점 행렬은 canvas가 아니라 정적 SVG이므로 물결이나 호흡 애니메이션, 프레임단 흔들림이 없습니다. `currentColor`로 칠해집니다.
- 보여지는 글리프는 호스트의 `reveal_content`입니다. 엘리먼트 자체는 네이티브 `input`을 `type="text"`로 바꾸지 않습니다.
- 문서 수준 리스너가 없습니다: 길게 누르는 보기도 박스 자체의 놓음과 이탈 가장자리에서 끝나므로 박스 밖으로 끌어내려도 일찍 끝납니다 — 끝어붙은 채로 남거나 요구보다 오래 보이는 일은 없습니다.
- Enter 제출은 `submit_on_enter`이고, IME 조합 중이 아니면서 수정자 없는 Enter에서만 발생합니다.
- 표면 옆의 순수 함수는 직접 호출할 가치가 있습니다: `password_level`(`Weak` / `Fair` / `Strong`), `password_rule_table` / `password_validation`(비밀번호 / 확인 쌍의 첫 번째 실패 규칙), `password_candidates`(결정론적 제안 생성기 — 같은 시드는 같은 목록을 생성).
- 이 컴포넌트의 Vue 소스는 패키지 배럴에서 내보내지 않고 배포되므로 이 페이지에는 Vue 탭이 없습니다.

## 접근성

- 박스는 `autocomplete`(기본값 `"off"`)와 `data-1p-ignore`, `data-lpignore`를 가진 실제 `<input type="password">`로, 호스트가 흐름을 소유하는 동안 비밀번호 관리자가 개입하지 못합니다.
- 눈은 현지화된 `aria-label`이 트리거 모드를 따르는 `<button type="button">`입니다: 토글이면 "비밀번호 표시" / "비밀번호 숨기기", 누르기면 "누르고 있는 동안 비밀번호 표시"입니다. Space 또는 Enter로 키보드 조작이 가능하고, 길게 누른 키의 자동 반복은 무시됩니다.
- 강도 점은 `role="img"`와 "비밀번호 강도: Fair" 형태의 `aria-label`을 가집니다. 점 행렬 자체는 `aria-hidden` 장식입니다.
- `placeholder`는 카탈로그의 "비밀번호를 입력하세요"로 돌아갑니다. 플레이스홀더는 힌트일 뿐 이름이 아니므로 필드에 보이거나 프로그래밍된 레이블을 따로 지정하십시오.

## 관련 컴포넌트

- [Input](./input.md) — 일반 텍스트 필드입니다: 캡션, 힌트, 오류 줄, textarea와 숫자 모드.
- [SearchInput](./search-input.md) — 자체 선행 글리프와 지우기 어포던스가 붙은 바로 그 검색 필드입니다.
- [NumberInput](./number-input.md) — 단계 열이 붙은 박스형 숫자 필드입니다.
