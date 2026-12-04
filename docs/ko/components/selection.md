---
title: Selection 선택
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection 선택

`Selection`은 레거시 마이그레이션 표면입니다. Rust 크레이트의 선택 칼럼으로, 키 리스트로부터 만들어지는 체크박스 모양(또는 라디오 모양) 행의 묶음이며, 그려진 모양은 진짜지만 네이티브 컨트롤은 아닙니다(접근성 절을 참고하십시오). 여기에 호스트 자신의 선택 가능한 전체 키 리스트로 구동되는 "전체 선택" 행이 위에 더해집니다. 이 컴포넌트는 칼럼만 렌더링하며 테이블도, 헤더도, 데이터 행도 없습니다.

새 코드는 이것을 테이블 옆에 마운트해서는 안 됩니다. `HkTable`은 자체 선택을 갖습니다. `selectable`이 선행 체크박스 칼럼과 그 전체 선택 헤더를 스스로 더하고, 선택된 행은 `v-model:selectedRows`를 통해 보고됩니다. 행이 아니라 타일 격자에 대한 선택은 `HkSelectionGrid` / `HkSelectionWaterfall`입니다.

- 이 칼럼을 자기 셀 옆에 렌더링하는 Rust 페이지를 마이그레이션하는 동안에는 `Selection`을 쓰고, 새 테이블에서는 `HkTable`의 `selectable`을 쓰십시오.
- 행별 형제는 [RowSelection](./row-selection.md)입니다. 한 행을 위한 자기 그리기의 체크박스 하나이고, `Selection`은 모든 행의 input을 스스로 그립니다. 이것에 의존하기 전에 접근성 절의 input 결함을 읽어 보십시오.
- 레이블이 붙은 단일 체크박스는 `HkCheckbox`이고, 필터 값 칩은 [FilterChip](./filter-chip.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection`은 일반 함수, `Selection(SelectionProps { … })`입니다. `rsx!` 안에서는 모든 필드를 생략할 수 있습니다. `row_keys`와 `available_keys`는 빈 리스트, `selection_type`은 `SelectionType::Checkbox`, `fixed_column`은 `false`, `class`는 `""`, `on_change`는 `None`으로 기본값이 잡힙니다. 다만 `total_rows`에는 손으로 쓴 기본값 `0`도 있는데, 컴포넌트는 이 값을 결코 읽지 않으므로 행 개수는 `available_keys`만으로 결정됩니다. `SelectionProps`는 프렐류드에 있고 `SelectionType`은 없으므로, 그 enum을 이름으로 쓸 호스트는 `hikari_components`에서 가져와야 합니다(`rsx!` 안에 쓴 enum 값은 임포트가 필요 없습니다).

## 체크박스와 전체 선택 행

바깥 `<div>`는 `hk-row-selection hk-selection-column`이고, `fixed_column`이 켜져 있으면 `hk-selection-fixed`가 더해집니다. 안쪽 `<div>`는 `hk-selection-column`(과 `hk-selection-fixed`)을 반복하고 행을 담습니다. 각 키는 `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox`가 되며, 키가 그 텍스트입니다.

체크박스 타입에서는 키 행들 **뒤에** 행이 하나 더 덧붙습니다. `div.hk-selection-header` → `label.hk-selection-all` → 텍스트도 자체 레이블도 없는 input입니다. 그 `checked`는 "전체 선택" 신호를 따르며, 이 신호는 `total_rows`가 아니라 `available_keys`로부터 컴포넌트가 도출합니다.

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## 라디오, 미리 선택된 키, 고정 칼럼

`selection_type: SelectionType::Radio`는 input 타입을 바꾸고 모든 input에 공유 `name="hk-selection-radio-group"`을 주므로 브라우저가 이들을 하나의 그룹으로 취급하며, 전체 선택 행은 사라집니다. `row_keys`는 호스트의 현재 선택입니다. 체크된 input을 시드하고, 사용자가 누르는 동안 컴포넌트가 유지하는 값입니다. `fixed_column`은 클래스일 뿐이고(`hk-selection-fixed`), 시트는 고정 변형을 표시하지만 위치 지정은 테이블의 몫입니다.

`class`는 바깥 `<div>`에서 팔레트 클래스 뒤에 덧붙으며 칼럼의 유일한 스타일링 훅입니다. `style` prop은 없습니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## 누르면 벌어지는 일

`on_change`는 `EventHandler<Vec<String>>`이며, 누른 뒤에 새 키 리스트와 함께 발생합니다. 이미 선택된 키는 제거되고 아니면 추가되며, 라디오의 경우 리스트는 그 키만 남도록 비워집니다. 전체 선택 행은 모두 선택되어 있으면 빈 리스트를, 그 밖의 경우에는 `available_keys` 전체 리스트를 쓰고 같은 핸들러를 호출합니다.

스냅샷은 선언적이며 어떤 핸들러도 실행하지 않으므로, 예제는 `row_keys`가 만들어 낸 상태만 보여 줍니다. 또한 라디오 칼럼을 누르면 **키가 리스트에 추가된다**는 점에 유의하십시오. 시각적인 "하나만"은 라디오가 `name`을 공유하기 때문이며, 컴포넌트가 단일 키를 강제하기 때문이 아닙니다.

<!-- api:start -->
## API

### Rust

**속성** — `Selection`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## 접근성

- **input은 결코 네이티브 컨트롤이 되지 않습니다.** 미러는 속성 이름을 원시 식별자(`r#type`)로 쓰는데 rsx가 이를 그대로 내보내므로, 렌더링된 마크업은 `<input name="" r#type="checkbox" class="hk-selection-checkbox">`입니다. `type` 속성이 결코 나타나지 않고 브라우저는 이 엘리먼트를 평범한 텍스트 input으로 다룹니다. 컴포넌트를 렌더링해 확인했으며, 세 행이 그런 엘리먼트 세 개를 만듭니다. 소스가 리터럴 `"type"` 키를 쓰기 전까지는 이것들을 체크박스나 라디오라고 설명하지 말고, 실제 폼에는 호스트가 그린 컨트롤을 주십시오.
- 그 때문에 키 텍스트는 미러가 함께 내보내는 `<label>` 래퍼를 통해서만 클릭할 수 있습니다. 클릭은 여전히 행 상태를 토글하지만, 보조 기술은 체크박스가 아니라 타입 없는 input이라고 알립니다.
- 전체 선택 input에는 **접근 가능한 이름이 전혀 없습니다**. 텍스트도 `aria-label`도 `title`도 없는 `label` 안에 있기 때문입니다. 스크린 리더 사용자는 아무것도 붙지 않은 이름 없는 필드를 듣게 되므로, 칼럼에 텍스트가 있는 실제 헤더 셀(또는 테이블의 caption)을 주어 의미가 전달되게 하십시오.
- 전체 선택 input에는 `aria-checked="mixed"`가 없습니다. 컴포넌트는 "불확정" 신호를 추적하지만 결코 DOM에 쓰지 않으므로, 부분 선택이 알려지지 않습니다.
- 아무것에도 그룹 역할이나 이름이 주어지지 않고 행은 평범한 `div`입니다. 칼럼은 리스트로 알려지지 않으며, 그 행들의 이름은 하나씩만 읽힙니다.
- 행에는 `aria-selected` / `aria-current`가 없습니다. 칼럼이 테이블 안에 있으면 행 의미는 이 컴포넌트가 아니라 테이블에서 옵니다.

## 관련 컴포넌트

- `HkTable` — 선택 칼럼이 내장된 Vue 테이블입니다(`selectable` + `v-model:selectedRows`). 손으로 배치한 `Selection`의 대체물입니다.
- [RowSelection](./row-selection.md) — 자기 그리기의 단일 행 체크박스입니다.
- [Cell](./cell.md) — 이 칼럼 옆에 놓이는 데이터 셀입니다.
- `HkSelectionGrid` — 테이블 행이 아니라 타일에 대한 선택입니다.
- [Table](./table.md) — 이 칼럼이 쓰이도록 만들어진 Rust 테이블의 컴포넌트 페이지입니다.
