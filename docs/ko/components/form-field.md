---
title: FormField 폼 필드
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField 폼 필드

`FormField`는 레거시 마이그레이션 표면입니다: 캡션, 자식으로 넘긴 어떤 컨트롤이든, 그리고 도움말 텍스트나 오류 메시지인 마지막 텍스트 줄을 세로로 쌓는 열입니다. 캡션을 상태 잉크로 칠하기도 합니다. 이것들은 기존 페이지를 위해 유지되는 레거시 마이그레이션 표면이며, 새 코드는 [Input](./input.md)을 쓰는 편이 좋습니다. Input의 `label`, `hint`, `error`, `required` 프로퍼티가 같은 캡션 / 메시지 / 필수 표시 삼중주를 필드 자체 안에서 제공합니다.

- 여러 가지 서로 다른 컨트롤을 하나의 캡션 + 메시지 껍데기로 감싸는 페이지를 마이그레이션하는 동안에는 이것을 사용하세요 — 자식은 텍스트 필드만이 아니라 어떤 노드든 될 수 있습니다.
- 평범한 텍스트나 숫자 필드에는 [Input](./input.md)과 [NumberInput](./number-input.md)이 이미 자체 캡션과 메시지 줄을 렌더링합니다.
- 상태는 아무것도 검증하지 않습니다: `status`는 캡션과 박스에 칠할 잉크만 고르며, 직접 만든 검증 결과에서 설정합니다.

## 임포트

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `FormField(FormFieldProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고 — 생략한 프로퍼티는 기본값을 취합니다 — 자식이 필드의 기본 슬롯입니다. 아래 예제들은 이 페이지에서 방금 보여 준 임포트를 생략합니다.

## 레이블, 필수 표시, 도움말 텍스트

`label`은 캡션을 렌더링하며, 빈 문자열은 “캡션 없음”을 뜻합니다. `required`는 여기에 빨간 별표를 덧붙입니다. `help_text`는 컨트롤 아래에 한 줄을 렌더링합니다. 자식은 이들 사이에 넣은 무엇이든 됩니다.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## 상태와 오류 줄

`status`는 캡션과 래퍼를 네 가지 잉크 중 하나로 칠합니다: `FormFieldStatus::Default`(기본값), `Error`, `Warning`, `Success`. 메시지 줄은 `help_text`가 설정되어 있을 때마다 그것을 보여 주며, `help_text`가 설정되지 않았을 때만 `error_message`를 보여 줍니다(오류 잉크만으로 도움말 텍스트가 억눌리지는 않습니다). `show_status`를 기본값(`true`)으로 두면 `error_message`가 설정될 때마다 그 줄이 나타나고, 끄면 잉크는 유지한 채 줄만 숨깁니다. 예제는 `help_text: None`을 넘겨 각 판정이 직접 말하게 합니다.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## 도움말 텍스트와 메시지, 그리고 임의 컨트롤을 자식으로

`help_text`가 `error_message`보다 우선합니다: 둘 다 설정되면 도움말 줄만 렌더링됩니다. 따라서 도움말 텍스트는 항시 지침을 두는 자리, 메시지 줄은 현재 판정을 두는 자리가 되며, 판정이 말하게 하려면 도움말 텍스트를 비워야 한다는 뜻입니다. 자식은 슬롯이므로 필드가 스위치, 체크박스, 목록 등 무엇이든 담을 수 있습니다.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `FormField`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 노트

- 마지막 줄은 메시지 하나만 담지 두 개를 담지 않습니다: 도움말 텍스트와 오류 메시지가 슬롯을 공유하며, 도움말 텍스트가 항상 이깁니다. 둘 다 동시에 보여 줘야 하는 필드는 자체적인 두 번째 줄이 필요합니다.
- `status`는 표현일 뿐입니다. 이 컴포넌트의 어떤 부분도 자식을 검사하거나 값이 유효한지 판단하지 않습니다.
- `show_status`는 메시지 줄만 제어합니다. 상태 잉크는 어느 경우든 캡션에 남고, `help_text`가 설정되어 있는 동안에는 여전히 우선합니다.
- 메시지 줄은 상태가 무엇이든 항상 `hk-form-field-error-msg` 클래스를 가집니다 — 경고와 성공을 구분하는 것은 캡션의 잉크이며, 줄 자체는 그렇지 않습니다.
- 자식은 주어진 그대로 렌더링됩니다: 어떤 캡션도 프로그래밍 방식으로 자식과 연결되지 않고, id도 생성되지 않습니다.
- `class`와 `style`은 래퍼에 적용됩니다.

## 접근성

- 캡션은 `for`가 없는 `<label>` 엘리먼트이므로 자식 컨트롤에 묶여 있지 않습니다. 자식에 자체 `id`를 주고 명시적으로 연결하거나, `aria-labelledby`를 쓰거나, 스스로 이름을 짓는 컨트롤을 쓰세요.
- 필수 표시는 `*` 글리프이며 시각적일 뿐입니다. 보조 기술이 알 수 있도록 컨트롤 자체에 `required`를 설정하세요.
- 메시지 줄은 컨트롤의 설명으로 연결되어 있지 않습니다. 중요하다면 자식에서 `aria-describedby`로 연결하세요.
- 상태 잉크는 색상뿐입니다 — 무엇이 잘못되었는지는 메시지 텍스트가 함께 말해야 합니다.

## 관련 컴포넌트

- [Input](./input.md) — 자체 캡션, 힌트, 오류 줄, 필수 표시를 갖춘 현재의 텍스트 필드입니다.
- [NumberInput](./number-input.md) — 끝에 스텝 열이 붙은 숫자 필드입니다.
