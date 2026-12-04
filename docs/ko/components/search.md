---
title: Search 검색
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search 검색

`Search`는 레거시 마이그레이션 표면입니다: 앞쪽에 돋보기가 붙은 테두리 있는 검색 필드, 뒤쪽 동작, 그리고 넘겨받은 검색어에 대한 제안 드롭다운을 갖춘 것입니다. 자체 텍스트를 소유하고, 제안을 부분 문자열로 거르며, 드롭다운을 포털에서 열어 패널이 필드의 컨테이너에 잘리지 않게 합니다. 기존 페이지를 위해 유지된 레거시 마이그레이션 표면들이며, 새 코드는 제안 패널을 호스트에 맡기는 맨 검색 필드인 [SearchInput](./search-input.md)을 선호해야 합니다.

- 이미 이 형태를 쓰고 있는 페이지를 마이그레이션하는 동안에는 이것을 사용하십시오: 자체 제안 목록을 걸러 내고 포커스 시 포털 패널을 여는 검색 상자입니다.
- 이 필드는 비제어형이며 — 입력된 내용을 스스로 저장하고 — 모든 키 입력이 `on_search`로 보고되므로, 호스트도 외부에서 필터링할 수 있습니다.
- 평범한 검색 상자에는 드롭다운 없이 같은 선행 글리프와 지우기 동작을 제공하는 [SearchInput](./search-input.md)이 있습니다.

## 임포트

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `Search(SearchProps { … })`입니다. `rsx!` 안에서는 필수 세 가지 — `value`, `placeholder`, `suggestions` — 를 제외한 모든 prop을 생략할 수 있습니다. 아래 예제들은 이 페이지가 방금 보여 준 임포트들을 생략합니다.

## 값, 플레이스홀더, 제안

`value`는 필드의 초기값을 심고, `placeholder`는 비어 있는 동안 필드에 레이블을 붙이며, `suggestions`는 검색어 풀입니다. 제안은 필드가 현재 담고 있는 내용에 대해 대소문자를 구분하지 않고 부분 문자열로 걸러집니다. 필드가 비어 있는 동안에는 드롭다운이 닫힌 채로 있습니다(그리고 풀은 아예 보이지 않습니다). 스냅샷은 드롭다운을 열 수 없습니다 — 포커스 시 열리므로 — 예제들은 정지 상태의 필드를 보여 줍니다.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## 뒤쪽 동작: 지우기, 제출, 로딩

뒤쪽 슬롯에는 항상 정확히 하나의 컨트롤만 들어갑니다. 필드에 텍스트가 있고 활성 상태이면 그것은 지우기 버튼(`allow_clear`, 기본적으로 켜짐)이고, 필드가 비어 있으면 값을 `on_search`로 보고하는 제출 화살표이며, `loading`이 설정되어 있으면 스피너 글리프가 되고 두 동작은 모두 물러납니다. 그리고 `allow_clear`를 꺼 두면 비어 있지 않은 필드도 제출 화살표를 유지합니다.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## 검색어와 선택 보고

`on_search`는 모든 키 입력마다, 그리고 제출 화살표에서 필드 값 전체와 함께 발생하며, 드롭다운에서 제안을 클릭하면 선택된 제안과 함께 발생합니다. `on_suggestion_click`은 그에 바로 앞서 같은 제안과 함께 발생하고, `on_clear`는 지우기 버튼이 필드를 비울 때 발생합니다. `glow`는 필드의 하이라이트를 토글하며(기본적으로 켜짐), `class` / `style`은 바깥 래퍼에 적용됩니다.

이 페이지의 예제들은 드롭다운이 필요로 하는 포털 표면을 트리 앞에 만듭니다: `Search`는 조상으로부터 포털 컨텍스트를 읽으므로, 그것이 없는 맨 `Search`는 패닉합니다. 실제 호스트는 대신 페이지 전체를 포털 프로바이더로 감쌉니다. 아래 스니펫은 스냅샷을 위한 최소한의 대역입니다.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Search`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## 참고

- 이 필드는 비제어형입니다: `value`로 초기값을 심고 그 뒤로는 자체 텍스트를 유지합니다. 호스트에서 `value`를 바꿔도 커서가 되돌아가지 않습니다 — 필드는 `on_search`로 읽고, `value`는 초기값으로 취급하십시오.
- 드롭다운은 필드 아래에 배치되는 포털 항목이므로 필드 자체의 overflow를 벗어납니다. `Search`는 트리 위쪽에 포털 컨텍스트가 필요하며, 없으면 패닉합니다. 드롭다운은 Escape(필드에 포커스가 있을 때), 제안 선택, 지우기 버튼에서 닫힙니다.
- 제안을 고르면 필드가 해당 제안으로 설정된 뒤, `on_suggestion_click`(주어진 경우)과 `on_search`로 보고됩니다.
- 제안은 필드에 텍스트가 있을 때만 제공되므로, 빈 필드는 아무것도 열지 않습니다 — 제출 화살표가 빈 상태의 동작입니다.
- `glow`는 필드 래퍼가 지니는 하이라이트 프리셋을 토글합니다. 그 프리셋의 흐림, 강도, 색은 prop이 아니라 이 컴포넌트가 고정합니다.

## 접근성

- 이 필드는 `<input type="search">`입니다: 플랫폼 자체의 검색 의미를 지니며, `placeholder`가 유일한 레이블이므로 페이지에 보이는 레이블이나 자체 `aria-label`을 주십시오.
- 뒤쪽의 지우기와 제출 컨트롤은 `aria-label`이 없는 아이콘 버튼입니다. 스크린 리더 사용자는 글리프만으로는 이들을 구별할 수 없습니다. 동작이 중요하다면 이를 보이는 크롬에도 함께 반영하십시오.
- 키보드: Escape는 필드에 포커스가 있는 동안 제안 드롭다운을 닫고, Enter는 브라우저 자체의 것입니다 — 컴포넌트는 이를 가로채지 않습니다.
- 드롭다운에는 리스트박스 role이 없으므로, 그 제안은 사실상 포인터 전용입니다. 중요한 것은 보이는 대체 경로를 마련하십시오.

## 관련 컴포넌트

- [SearchInput](./search-input.md) — 맨 검색 필드입니다: 선행 글리프와 지우기 동작이 있고 드롭다운은 없습니다.
- [AutoComplete](./auto-complete.md) — 드롭다운이 포털이 아니라 인라인인 제안 필드입니다.
- [Input](./input.md) — 캡션, 힌트, 오류 줄을 갖춘 일반 텍스트 필드입니다.
