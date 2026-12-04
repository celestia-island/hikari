---
title: Sort 정렬
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort 정렬

`Sort`는 레거시 마이그레이션 표면입니다. Rust 크레이트의 정렬 바(bar)로, `columns` 리스트의 정렬 가능한 칼럼마다 `<button>` 하나가 칼럼 제목과 방향 글리프를 출력하고, 방향이 설정되어 있는 동안에만 나타나는 "Clear" 버튼이 더해집니다. 이 컴포넌트는 컨트롤을 그려 다음 정렬 상태를 보고하며, 스스로 정렬을 수행하지 않고 테이블도 렌더링하지 않습니다.

새 코드는 `HkTable`을 통해 정렬해야 합니다. `HkTable`은 칼럼 헤더 자체를 정렬 컨트롤로 만듭니다. 테이블이나 단일 칼럼에 `sortable`을 켜면 무장되고, 헤더가 오름차순 → 내림차순 → 해제를 순환하며, 행은 컴포넌트 안에서 순서가 바뀝니다.

- 테이블을 손으로 그렸고 그 옆에 바가 필요한 Rust 페이지를 옮기는 동안에는 `Sort`를 쓰고, 새 테이블에서는 `HkTable`의 `sortable`을 쓰십시오.
- `Sort`는 칼럼의 바이고, `HkTable`의 정렬은 헤더에 있습니다. 둘은 한 테이블에 결코 공존하지 않습니다.
- 칼럼 바가 아니라 레코드에 대한 정렬 *필터*는 [FilterBar](./filter-bar.md)이고, 단일 선택기는 `HkSelect`입니다.

## 임포트

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort`는 일반 함수, `Sort(SortProps { … })`입니다. `rsx!` 안에서 `column`은 `""`, `direction`은 `SortDirection::None`, `columns`는 빈 리스트, `class`는 `""`, `on_sort_change`는 `None`으로 기본값이 잡히므로, 칼럼이 없는 바도 적법하며 빈 `div.hk-sort`를 렌더링합니다. `SortProps`는 프렐류드에 있고 `SortDirection`, `SortConfig`, `ColumnDef`는 없으므로, 이름으로 쓰는 호스트는 `hikari_components`에서 가져와야 합니다(`rsx!` 안에 쓴 enum 값은 임포트가 필요 없습니다).

## 바

컨테이너는 `div.hk-sort`(8px 간격의 줄바꿈되는 flex 행)이고 `class`가 그 뒤에 덧붙습니다. `sortable` 플래그가 켜진 칼럼만 버튼을 얻습니다. `hk-sort-button`에, 그 칼럼이 활성이고 방향이 `None`이 아닐 때는 `hk-sort-active`가 더해집니다. 각 버튼은 `span.hk-sort-title`(칼럼의 `title`)과 글리프인 `span.hk-sort-indicator`를 담습니다.

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## 방향과 Clear 버튼

방향은 아이콘이 아니라 문자로 표시됩니다. 정렬이 없으면 `⇅`, 오름차순이면 `↑`, 내림차순이면 `↓`이고, 활성 칼럼의 표시자만 화살표를 가지며 나머지 칼럼은 `⇅`를 유지합니다. `direction`이 `None`이 아니면 후행 `button.hk-sort-clear`가 덧붙으며, "Clear" 텍스트와 작은 십자 SVG를 담습니다. 이 버튼은 빈 칼럼과 `SortDirection::None`을 보고합니다.

`SortDirection::toggle`은 `None → Ascending → Descending → None`을 걷고, `SortDirection::icon`이 세 글리프를 만들어 냅니다. 폐기된 `SortDirection::class`는 소스 호환을 위해 여전히 존재하지만 `hk-sort-asc` / `hk-sort-desc`를 반환하며, 어느 컴포넌트도 이것을 발생시키지 않고 어느 시트도 스타일링하지 않습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## 누르면 보고되는 것

`on_sort_change`는 `EventHandler<SortConfig>`이고, `SortConfig`는 `column`과 `direction`을 나릅니다. 활성 칼럼을 누르면 `SortDirection::toggle`을 호출하고, 다른 칼럼을 누르면 항상 `SortDirection::Ascending`에서 시작합니다. Clear 버튼은 빈 칼럼과 `SortDirection::None`으로 그것을 호출합니다. 호스트가 순서를 적용하고 새 `column` / `direction`을 되먹입니다. 컴포넌트는 자체 상태를 가지지 않으며, 스냅샷은 핸들러를 결코 실행하지 않습니다.

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Sort`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## 접근성

- 모든 컨트롤은 실제 `<button>`이므로 Tab 순서에 있고, Enter와 Space로 활성화되며, 스크린 리더는 그 텍스트로 이름 붙은 버튼("Name", "Qty", "Clear")을 알립니다.
- 방향은 스크린 리더가 기호로 읽거나 건너뛸 수 있는 글리프(`⇅` / `↑` / `↓`)로 전달됩니다. 어디에도 `aria-sort`가 기록되지 않으며 활성 버튼은 `aria-pressed`를 받지 않습니다. 글리프를 볼 수 없는 사용자는 어느 칼럼이 어느 방향으로 정렬되었는지에 대한 안내를 받지 못합니다.
- 활성 상태는 표시자 색을 위해 쓰는 클래스(`hk-sort-active`)입니다. 비활성 칼럼의 글리프와 제목은 그 밖에는 동일하므로, 두 상태는 색과 화살표로만 다릅니다.
- Clear 버튼의 이름은 보이는 텍스트 "Clear"뿐이고 더 이상의 맥락이 없습니다. 칼럼 바 안에서 그것은 어느 정렬을 해제하는지 말하지 않습니다. 의미가 분명하지 않을 때는 호스트 자신의 텍스트로 그것을 바 옆에 두십시오.
- `sortable`로 표시되지 않은 칼럼은 버튼을 아예 만들지 않으므로, 그 부재는 아무것도 알려 주지 않습니다.

## 관련 컴포넌트

- `HkTable` — 칼럼 헤더가 정렬 컨트롤인 Vue 테이블이며, 순서 적용까지 대신 해 줍니다.
- [Cell](./cell.md) — 이 바가 정렬하는 데이터 셀입니다.
- [Selection](./selection.md) — 보통 정렬된 칼럼 옆에 놓이는 선택 칼럼입니다.
- [FilterBar](./filter-bar.md) — 리스트를 정렬하는 것이 아니라 좁히는 것입니다.
- [Table](./table.md) — 이 바가 쓰이도록 만들어진 Rust 테이블의 컴포넌트 페이지입니다.
