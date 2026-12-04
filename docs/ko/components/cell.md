---
title: Cell 셀
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell 셀

`Cell`은 레거시 마이그레이션 표면입니다: Rust 크레이트의 단일 테이블 셀입니다. 호스트가 넘긴 `ColumnDef`에서 클래스 목록을 읽어(`hk-cell`에 칼럼 정렬을 더해) `<td>`를 출력하고, 행과 열 인덱스를 `data-*` 속성으로 각인하며, `value`를 출력하거나 호스트가 제공한 렌더러에 넘깁니다. 칼럼 헤더도, 행도, 테이블도, `thead`도 그리지 않습니다 — 호스트가 그것들을 조립합니다.

새 코드는 `Cell`로 본문을 구성해서는 안 됩니다. Vue 표면은 테이블 전체를 소유하는 `HkTable`을 제공합니다: 하나의 `columns` 배열과 하나의 `rows` 배열을 받아 `<thead>` / `<tbody>` / `<caption>`을 스스로 렌더링하고, 조각난 셀로 만든 페이지가 다시 발명해야 하는 크기, 줄무늬, 호버, 정렬, 선택, 행 동작, 복사 편의 기능을 추가합니다.

- 이미 이 형태를 렌더링하는 Rust 페이지를 마이그레이션하는 동안에만 사용하십시오. 새 표면에서는 `HkTable`을 쓰십시오 — 거기서 셀은 컴포넌트가 아니라 행 객체 안의 값입니다.
- `HkTable`은 헤더 셀마다 `scope="col"`을 주고 칼럼을 정렬 가능으로 표시할 수 있게 합니다. `Cell`은 칼럼에 `sortable` 플래그를 지니지만, 셀 자체는 정렬 편의 기능을 그리지 않습니다(`Sort`가 그것을 하는 별도의 막대입니다 — [Sort](./sort.md) 참고).
- 데이터 셀 대신 맨 앞의 체크박스 칼럼 하나는 [Selection](./selection.md) 또는 [RowSelection](./row-selection.md)이고, 셀 위의 행은 [ListRow](./list-row.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell`은 평범한 함수 `Cell(CellProps { … })`입니다. `rsx!` 안에서는 유일한 필수 필드인 `column`을 제외한 모든 prop을 생략할 수 있습니다(`ColumnDef`가 `Default`를 구현하므로 `column: ColumnDef::default()`는 컴파일됩니다 — 다만 빈 `data-key`와 왼쪽 정렬을 지닌 셀을 렌더링할 뿐입니다). `CellProps`와 `ColumnProps`는 프렐류드에 있고, `ColumnDef`, `ColumnAlign`, `CellRenderer`, `create_cell_renderer`는 없으므로 그것들의 이름을 쓰는 호스트는 위의 임포트 줄처럼 `hikari_components`에서 가져와야 합니다. `render` 클로저는 자유 함수 `create_cell_renderer`로 감싸지며, 이것이 그 타입의 유일한 공개 생성자입니다.

## 셀 하나

클래스 목록은 셀이 아니라 칼럼에서 만들어집니다: `hk-cell`, 그다음 `ColumnDef::align`에서 온 `hk-align-left` / `hk-align-center` / `hk-align-right`, 그다음 모든 인스턴스에 `hk-cell-hover`, 그다음 `editable`이 켜져 있으면 `hk-cell-editable`, 그다음 호스트가 추가한 `class`입니다. `<td>`는 항상 `data-row-index`, `data-col-index`(둘 다 주지 않으면 `"0"`), `data-key`(칼럼의 `column_key`)를 지니며 — 기본 경로에서만 — `data-editable`도 지닙니다.

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## 커스텀 렌더러

`render`는 `CellRenderer`, 즉 `Rc<dyn Fn(&str, usize, usize) -> Element>`를 받습니다. `create_cell_renderer`는 `value`와 두 인덱스를 받는 클로저로 이를 만듭니다. 렌더러가 있으면 컴포넌트는 기본 경로를 실행하기 **전에** `td`를 반환하므로 `data-editable`이 각인되지 않고 `editable`은 클래스 목록에만 닿습니다. 셀은 여전히 자체 래퍼를 출력하지 않습니다: 클로저가 반환하는 것은 무엇이든 `<td>` 안에 바로 놓입니다.

렌더러는 `CellProps`의 `PartialEq`에 포함되지 않습니다(비교되는 것은 `value`, `column`, 두 인덱스, `class`, `editable`뿐입니다). 따라서 같은 값들을 지닌 다른 클로저로 바꿔 끼워도 재렌더링이 일어나지 않습니다.

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## 형태에 대한 참고

- `ColumnDef`의 `title`은 `Cell`이 렌더링하지 **않습니다**: 그것은 다른 컴포넌트(`HkTable`의 `<th>`, 또는 `Column`)가 배치하는 헤더 텍스트입니다. 제목 있는 칼럼으로 만든 셀도 여전히 `value`만 보여 줍니다.
- `width`, `min_width`, `max_width`, `fixed`, `sortable`, `filterable`, `resizable`, 칼럼 자체의 `class`는 `Cell` 안에서 아무도 읽지 않습니다. 클래스 목록은 `align`과 호스트의 `class`에서만 옵니다.
- `class`는 자체 구분 공백 없이 팔레트 클래스 뒤에 덧붙으므로, `..Default::default()` 기반 칼럼과 빈 `class`는 팔레트 빌더가 남기는 끝 공백을 유지합니다 — 마크업상 미관 문제일 뿐 CSS에는 무해합니다.

<!-- api:start -->
## API

### Rust

**속성** — `Cell`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## 접근성

- 컴포넌트는 실제 `<td>`를 출력하므로 호스트가 그 둘레에 감싼 테이블의 시맨틱을 물려받습니다 — 그러나 `scope`도, 헤더 연관도, `role`도 쓰지 않습니다. `HkTable`은 헤더마다 `<th scope="col">`을 출력합니다. 손으로 만든 테이블은 헤더 행과 그 `scope`를 직접 공급해야 합니다.
- `data-*` 인덱스는 보조 기술이 아니라 호스트의 CSS와 테스트를 위한 훅입니다: 행과 열 위치가 그것들로 알려지는 일은 없습니다.
- `editable`은 클래스이고 (기본 경로에서는) `data-editable` 속성일 뿐입니다. `<input>`도, `contenteditable`도, `aria-readonly`도 없어서, 편집 가능으로 표시된 셀도 여전히 평범한 텍스트입니다 — 편집 편의 기능은 호스트가 만들어야 합니다.
- 텍스트는 셀 본문입니다. 커스텀 렌더러의 출력은 `<td>` 안에 그대로 삽입되므로 그 이름과 role에 대한 책임은 호스트에게 있습니다.

## 관련 컴포넌트

- `HkTable` — 손으로 조립된 셀 본문을 대체하는 Vue 테이블로, 칼럼 정의, 정렬, 선택, 행 동작을 한 컴포넌트에 담습니다.
- [Sort](./sort.md) — 한 셀의 편의 기능이 아니라 칼럼 집합에 속하는 정렬 막대입니다.
- [Selection](./selection.md)와 [RowSelection](./row-selection.md) — 맨 앞의 선택 칼럼과 행별 체크박스입니다.
- [ListRow](./list-row.md) — 데이터가 그리드가 아닐 때 리스트를 위한 행 형태입니다.
- [Table](./table.md) — 이 셀이 쓰이던 Rust 테이블의 컴포넌트 페이지입니다.
