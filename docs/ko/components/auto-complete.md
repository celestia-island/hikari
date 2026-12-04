---
title: AutoComplete 자동 완성
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete 자동 완성

`AutoComplete`는 레거시 마이그레이션 표면입니다: 필드에 포커스가 있는 동안 열리는 제안 드롭다운이 달린 텍스트 필드입니다. 호스트가 값을 다시 먹여 주면 자신의 옵션을 접두사로 필터링하고, 선택은 모두 하나의 콜백으로 보고합니다. 이것들은 기존 페이지를 위해 유지되는 레거시 마이그레이션 표면이며, 새 코드는 호스트가 직접 렌더링하는 제안 목록과 함께 [Input](./input.md)을 쓰는 편이 좋습니다 — 이제 크레이트는 팝업을 고정 드롭다운이 아니라 호스트의 결정으로 두는 필드 프리미티브를 제공합니다.

- 이미 이 형태를 쓰는 페이지를 마이그레이션하는 동안에는 이것을 사용하세요: 제어된 값, 평범한 문자열 목록, 그리고 “사용자가 무언가를 골랐다”를 알리는 하나의 콜백입니다.
- 선택 의미론은 의도적으로 단순합니다: 콜백이 선택 시뿐 아니라 키 입력 시에도 발생하므로, 호스트는 이를 “값이 바뀌었다”로 취급하고 원한다면 외부에서 필터링할 수 있습니다.
- 옵션은 소문자로 바꾼 전체 값에 대한 접두사로 매칭되므로, 빈 필드는 모든 옵션을 나열합니다.

## 임포트

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `AutoComplete(AutoCompleteProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 생략한 프로퍼티는 기본값을 취합니다. 아래 예제들은 이 페이지에서 방금 보여 준 임포트를 생략합니다.

## 값, 옵션, 플레이스홀더

`value`는 필드의 텍스트이고 `options`는 제안 풀이며, 둘 다 필수 프로퍼티이고 필드는 제어됩니다 — 호스트가 `on_select`가 보고한 값을 저장하고 다시 넘깁니다. 보이는 제안은 현재 값이 접두사인(대소문자 구분 없이) 옵션이며, 값이 비어 있는 동안에는 모든 옵션이 나열됩니다. 드롭다운은 필드가 열려 있고 제안이 있을 때만 존재합니다.

스냅샷은 드롭다운을 열 수 없습니다: 필드는 닫힌 상태로 시작하고, 포커스나 키 입력, 선택에 의해서만 열립니다. 따라서 예제는 정지 상태를 보여 줍니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## 지우기

`allow_clear`는 필드에 텍스트가 있고 활성 상태일 때 필드 끝쪽에 작은 지우기 버튼을 렌더링합니다. 누르면 같은 콜백으로 빈 문자열을 보고하고 드롭다운을 닫습니다. 기본값은 꺼짐입니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## 값 보고

`on_select`가 유일한 채널입니다: 키 입력 때마다 필드의 전체 값과 함께 발생하고, 클릭이나 강조된 옵션에서의 Enter, 또는 지우기 버튼(빈 문자열)일 때 선택된 옵션과 함께 발생합니다. `class`는 드롭다운 자체의 클래스에 덧붙고, `style`은 배치 규칙보다 앞서 래퍼에 기록됩니다.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `AutoComplete`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 노트

- 필드는 제어됩니다: 화면에 표시하는 값을 스스로 저장하지 않으며, 호스트가 모든 보고를 `value`로 다시 먹여 주어야 합니다. 그때까지 입력은 사용자가 타이핑한 내용을 유지하므로, 스냅샷은 항상 초기값 `value`를 보여 줍니다.
- `on_select`는 “사용자가 선택을 마쳤다”가 아니라 “이 필드가 이제 가져야 할 값”입니다 — 키 입력도 보고합니다. 별도의 선택 신호가 필요한 호스트는 보고된 값을 옵션 목록과 비교하거나 드롭다운이 닫히는 것을 감시하세요.
- 키보드 동작: Down과 Up은 보이는 제안 사이에서 강조를 순환 이동하고, Enter는 강조된 것을 선택하며, Escape는 드롭다운을 닫습니다. Enter를 제외한 어느 것도 값을 편집하지 않습니다.
- 드롭다운은 현재 값이 필터링해 내는 옵션을 나열하며, 블러, Escape, 임의의 선택에 의해 닫힙니다.
- 옵션은 컴포넌트가 렌더링될 때 받은 값으로 한 번만 필터링되므로, 드롭다운은 필드에 실제로 들어 있는 원시 텍스트가 아니라 호스트가 다시 넘기는 값을 따릅니다.
- `style`은 래퍼 자체의 `position: relative` 규칙에 이어 붙으므로, 여기서 함께 설정한 속성은 대체되지 않고 중복됩니다.

## 접근성

- 필드는 `placeholder`만 가진 평범한 `<input type="text">`이므로, 직접 보이거나 프로그래밍 방식으로 접근 가능한 레이블을 주세요. 플레이스홀더는 접근 가능한 이름이 아닙니다.
- 드롭다운은 콤보박스로 필드와 연결되어 있지 않습니다: `role="listbox"`도, `aria-expanded`도, `aria-activedescendant`도 없으므로 키보드 강조가 스크린 리더에 보이지 않습니다. 키보드 선택은 포인터 사용자를 위한 편의 기능으로 취급하세요.
- 지우기 버튼에는 자체 접근 가능한 이름이 없습니다. 필드를 비우는 유일한 경로가 이것이라면 호스트가 다른 경로를 함께 제공해야 합니다.
- 옵션은 평문이므로 짧고 모호하지 않게 유지하세요. 그것들을 설명해 주는 다른 것이 없습니다.

## 관련 컴포넌트

- [Input](./input.md) — 캡션, 힌트, 오류 줄, 접사 슬롯을 갖춘 현재의 텍스트 필드입니다.
- [Search](./search.md) — 제안 드롭다운과 포털로 배치되는 패널이 있는 검색 필드입니다.
- [SearchInput](./search-input.md) — 순수한 검색 필드입니다.
