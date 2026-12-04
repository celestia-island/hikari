---
title: RowSelection 행 선택
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection 행 선택

`RowSelection`은 레거시 마이그레이션 표면입니다. Rust 크레이트의 행 하나 선택 컨트롤로, 시트라면 손으로 그린 컨트롤 아래 숨겼을 입력 필드(그 클래스에는 오늘날 시트 규칙이 없음 — 접근성 참고)이며, 호스트의 `selected_keys`로 체크되고 누를 때 행 키를 보고합니다. 선택 열의 행별 절반이고, 모든 행과 전체 선택 행을 그리는 열은 [Selection](./selection.md)입니다.

새 코드는 `HkTable`의 `selectable` 열을 써야 합니다. 행마다 체크박스 하나를 렌더링하고 전체 선택 헤더를 가지며, 고른 행을 `v-model:selectedRows`로 보고합니다. 행과 무관한 독립 체크박스는 `HkCheckbox`입니다.

- 자체 행 마크업을 그리고 그 머리에 이 컨트롤이 필요한 Rust 페이지를 마이그레이션하는 동안 `RowSelection`을 쓰고, 새 테이블에서는 `HkTable`의 `selectable`을 쓰십시오.
- 그릴 수 있는 두 형태는 체크 글리프가 있는 체크박스와 채워진 점이 있는 라디오이고, `selection_type`으로 고릅니다.
- 모든 행을 소유하는 열은 [Selection](./selection.md)이고, 그 옆의 데이터 셀은 [Cell](./cell.md)입니다.

## 임포트

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection`은 평범한 함수 `RowSelection(RowSelectionProps { … })`입니다. `rsx!` 안에서 `row_key`는 기본값이 없는 유일한 필드인데도 생략할 수 있으며(매크로가 채우므로 빈 문자열) 모든 prop이 값을 가집니다. `selected_keys`는 빈 값, `selection_type`은 `SelectionType::Checkbox`, `class`는 `""`, `on_select`는 `None`이 기본값입니다. `RowSelectionProps`는 prelude에 있지만 `SelectionType`은 없으므로, 그 이름을 쓸 때는 `hikari_components`에서 가져오십시오.

## 체크박스 하나

컨트롤은 `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input`(어떤 스타일시트가 그 클래스를 덮는다면 시트가 감춰 둘 입력 필드 — 접근성 참고) → `span.hk-row-selection-custom`이며, `row_key`가 `selected_keys`에 있으면 `hk-row-selection-checked`가 붙습니다. 체크된 체크박스는 그 span 안에 체크 SVG를 더하고, 체크되지 않은 것은 비워 둡니다.

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## 라디오 형태

`selection_type: SelectionType::Radio`는 그린 컨트롤을 점으로 바꿉니다. 체크된 라디오는 체크 대신 `span.hk-row-selection-radio-dot`을 렌더링하고, 모든 인스턴스가 `name="hk-selection-radio-group"`을 공유하므로 브라우저가 상호 배타적으로 유지합니다.

입력 필드의 속성 이름은 원시 식별자(`r#type`)로 쓰이므로, 모드와 무관하게 `type` 속성은 DOM에 결코 도달하지 않습니다. 보이는 모양과 공유 `name`은 `selection_type`에서 오지만, "type"은 그것을 따르지 않습니다. 접근성 참고.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## 행 안에서, 그리고 호스트 클래스

컴포넌트는 행 콘텐츠를 받지 않습니다. 그것은 컨트롤이고, 호스트가 행 자체 마크업 옆에 놓습니다(위 샘플은 flex 행에서 옆에 `span`을 둠). `class`는 `hk-row-selection` 뒤의 바깥 `div`에 적용되므로, 호스트가 한 행의 컨트롤을 다시 스킨하는 방법입니다. `style` prop은 없습니다.

`on_select`는 입력 필드가 바뀔 때 `row_key`와 함께 발생하는 `EventHandler<String>`입니다. 컴포넌트는 자체 상태를 유지하지 않으므로 `selected_keys`가 진실 전부이고, 새 리스트를 되먹이지 않는 호스트는 체크가 있던 자리에 그대로 있는 것을 봅니다. 스냅숏은 핸들러를 결코 실행하지 않습니다.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `RowSelection`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 접근성

- **그 입력 필드는 네이티브 체크박스가 아닙니다.** 미러는 속성을 원시 식별자(`r#type`)로 쓰고 rsx는 그것을 그대로 내보내므로, 마크업은 `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`입니다. `type` 속성은 DOM에 도달하지 않으므로 체크박스로 알려지는 것이 없습니다. 또한 상자를 숨겼을 클래스(`hk-row-selection-input`)에는 어느 시트에도 규칙이 없어, 타입 없는 입력 필드가 보이는, 위치 잡히지 않은 필드로 렌더링됩니다. 컴포넌트를 렌더링해 확인했습니다.
- 그린 상자를 눌러도 행은 여전히 토글됩니다. `<label>`이 입력 필드와 span을 모두 감싸기 때문입니다. 상태 자체는 맞고, 노출되는 역할만 틀립니다.
- 입력 필드에는 **접근 가능한 이름이 없습니다.** `<label for>`도, 레이블 안의 텍스트도, `aria-label`도 없습니다. 이름이 비어 있으므로 행의 텍스트가 의미를 공급해야 하고, 샘플처럼 컨트롤 밖에서 해야 합니다.
- 그린 span은 장식이지만(체크 글리프나 점) `aria-hidden`이 없는 맨 `<span>`이고, 그것을 그렇게 표시하는 것은 없습니다.
- 살아 있는 `type` 속성이 아예 없으므로, 라디오 형태의 행도 라디오로 알려지지 않습니다. "이 중 하나 고르기" 의미가 중요한 곳에는 `HkRadioGroup`을 두십시오. `Selection`의 라디오 모드도 같은 빠진 속성을 지녀 그 자리를 대신할 수 없습니다.
- 행에 `aria-selected`나 `aria-current`를 쓰는 것은 없습니다. 선택 상태는 입력 필드에만 있습니다.

## 관련 컴포넌트

- [Selection](./selection.md) — 전체 선택 행을 포함한 선택 열 전체입니다.
- `HkTable` — `selectable` 열이 이 컨트롤의 내장 대체물인 Vue 테이블입니다.
- `HkCheckbox` — 선택이 테이블 행이 아닐 때의, 레이블이 있는 독립 체크박스입니다.
- [Cell](./cell.md) — 행이 짝을 이루는 데이터 셀입니다.
- [Table](./table.md) — 이 컨트롤이 쓰여진 Rust 테이블의 컴포넌트 페이지입니다.
