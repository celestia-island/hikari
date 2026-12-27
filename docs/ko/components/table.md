---
title: 테이블
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table 테이블

`HkTable`은 이 라이브러리의 유일한 데이터 그리드이며, 이 그룹의 나머지가 딛고 서는 기반입니다. **칼럼 리스트**로 테이블을 서술하고 **행**의 배열을 넘기면, `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` 셸을 렌더링합니다. 칼럼 헤더는 위쪽에 정확히 한 번 그려지고, 본문은 평평한 `<tbody>` 하나이거나 그룹마다 하나씩인 `<tbody>` 하나씩입니다(`sections` 모드). 그 밖의 모든 것(체크박스 칼럼, 드래그 그립 칼럼, 후행 ⋯ 칼럼, 클릭 정렬, 인라인 셀, 빈 상태)은 그 쌍 위에 얹히는 옵트인 레이어입니다.

- 셀이 **편집 가능한** 그리드는 [HkEditableTable](./editable-table.md)입니다. 이 컴포넌트에 에디터, 제거 칼럼, 행별 검증을 더한 것으로, 아래에 문서화된 셀 슬롯을 통해 밀어 넣습니다.
- 레코드의 세로 리스트가 칼럼보다 행으로 읽는 편이 나은 경우는 [HkCardList](./card-list.md)이고, 긴 리스트를 세는 스크롤 필은 [HkScrollProgressDock](./scroll-progress-dock.md)입니다.
- 명단 위의 필터 칩은 [HkFilterBar](./filter-bar.md)입니다. 이 컴포넌트의 마크업에는 필터 행도 페이저도 없습니다.

## 임포트

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

Rust 형태는 일반 함수, `Table(TableProps { … })`이며, 제어형 모습의 **같은 컴포넌트**입니다. Vue가 클로저 ref에 두는 세 가지 조각의 상태(`sortKey` / `sortDirection` / `selectedRowKeys`)가 여기서는 prop(`sort_column` / `sort_direction` / `selected_keys`)이고, 모든 전이는 콜백으로 나갑니다. `rsx!` 안에서는 `columns`를 빼고 모든 prop을 생략할 수 있습니다. `SortDirection`, `SortConfig`, `ColumnAlign`은 크레이트 루트에서만 게시되며 **프렐류드에 없습니다**. 이름으로 쓰는 호스트는 크레이트 루트에서 임포트해야 합니다(위의 임포트 블록을 보십시오).

## 칼럼과 행

Vue 칼럼은 `{ key, title }`에 선택 필드 일곱 개를 더한 것(아래 표)이고, 행 쪽은 라이브러리에서 가장 단순한 모양입니다. `rows`는 객체의 어떤 배열이든 됩니다(`HkTableRow = object`라서 인터페이스도 됩니다. 그것을 인덱싱하는 것은 컴포넌트의 일입니다. 바깥으로 나가는 페이로드 `update:selectedRows`, `manage`만 `Record<string, unknown>`을 넘겨 줍니다). 셀은 `row[column.key]`로 읽고, **값은 그대로 렌더링됩니다**. 문자열이나 숫자는 출력되고 그 밖의 것은 Vue의 평범한 자식 규칙을 따릅니다(`false` / `null` / `undefined` 셀은 아무것도 출력하지 않습니다). 배지, 칩, 버튼 같은 구조화된 내용을 렌더링하려면 `cell-<key>`슬롯으로 그 칼럼을 넘겨받으십시오. 그 페이로드는 `{ row, value, index }`이며, `index`는 현재 본문 안의 **표시** 인덱스입니다(그룹 모드에서는 섹션 로컬).

| 필드 | 하는 일 |
| --- | --- |
| `key` | 셀이 읽는 행 필드이며, 슬롯 이름(`cell-<key>`)과 정렬 키이기도 합니다 |
| `title` | 헤더의 보이는 레이블입니다 |
| `headerLabel` | 헤더 셀의 `aria-label`이며, 가진 보이는 `title`(없을 수도 있습니다)과 함께 쓰입니다 — 문서화된 역할은 보이는 헤더가 비어 있을 때 글리프 / ⋯ 스타일 열을 이름붙이는 것이며, 텍스트를 결코 렌더링하지 않고 정렬에도 끼지 않습니다 |
| `width` | 헤더 셀의 `style="width: …"`에 그대로 쓰입니다 |
| `sortable` | 테이블 수준 `sortable`이 꺼져 있어도 이 열의 클릭 정렬을 켜둡니다 |
| `align` | `left` / `center` / `right`이고, 헤더와 셀 모두에 시트의 `hk-text-*` 헬퍼를 발생시킵니다 |
| `copyable` | `false`면 이 열을 클릭 복사 레이어에서 제외합니다(컨트롤 전용 열, 편집 가능한 미리보기) |
| `singleLine` | 식별·이름 열은 한 줄만 — `width`를 넘는 부분은 말줄임표로 잘리고 줄바꿈하지 않습니다 — hover title에는 항상 전체 값이 들어갑니다(잘림이 없어도 무해). `width`와 함께 지정해 잘림 경계를 주세요. Rust 미러는 열 `width`를 완전한 선언(`"width:12rem"` — 구식 패스스루 표기)으로 써도 받아들이며, 벗은 값으로 정규화합니다. |
| `minWidth` | `singleLine` 열의 하한(헤더와 셀의 `min-width`)으로 짧은 값에서도 열의 가독 폭을 유지합니다 |
| `sticky` | `"start"` / `"end"`는 이 열을 가로 스크롤 영역의 **논리** 가장자리에 고정합니다(RTL 호스트는 자동 미러). 같은 가장자리의 연속된 고정 열은 `width`(`px` 표기만)를 누적합니다. `width`는 열의 가장 넓은 내용 이상으로 주세요. **양축**으로 스크롤하는 호스트 컨테이너가 필요합니다(「고정 헤더와 고정 열」 참고) |

미러의 행은 객체가 아니라 **위치 기반 문자열 셀**입니다. `TableRow::new(vec!["Ada", "36"])`은 칼럼 리스트와 인덱스대로 짝지어지고, 짧은 행은 후행 셀을 그냥 비웁니다. Vue가 행에 나르는 필드를 위한 빌더가 둘 있습니다. `.key("…")`은 Vue의 `rowKey` 값이고 `.manage(TableManageMode::Disabled)`는 뒤의 행 동작 절이 다루는 행별 판정입니다.

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

`state` 칼럼은 양쪽 모두 텍스트 셀입니다. Rust 면에는 이번 웨이브에서 셀별 슬롯이 없으므로, TSX 카드가 배지를 그리는 자리에 미러는 `healthy` / `degraded`를 출력합니다. 이것이 두 형태 사이에서 가장 큰 단일 차이이며, 스타일 차이가 아니라 구조적 차이입니다. 미러가 렌더링하는 구조화된 콘텐츠는 그것이 스스로 그리는 글리프(체크박스 표시, 정렬 셰브론, 드래그 그립, ⋯ 트리거)뿐입니다.

## 선택

`selectable`은 40px의 선행 체크박스 칼럼을 더합니다. **헤더** 체크박스는 표시된 모든 행을 한 번에 선택하거나 해제하고, 행 체크박스는 키 하나를 토글합니다. Vue는 그 상태를 로컬 `Set`에 두고 `update:selectedRows`로 보고하며(키가 아니라 행입니다), 구동하고 싶은 호스트는 자체 배열을 유지하고 결과를 되돌려 넘깁니다. 행 정체성은 `rowKey` 필드가 null이 아닐 때 그 값이고, 그 밖의 경우에는 표시 인덱스입니다. 따라서 키 없는 테이블은 순서가 바뀔 때마다 행을 *다시 식별*하며, 정렬이 활성인 순간 이것이 중요해집니다.

`v-model:selectedRows`가 사용할 바인딩입니다. `HkTable`은 `update:selectedRows`를 발생시키고 자체 `selectedRows` prop은 선언하지 않으므로 타입이 붙는 형태는 `v-model` 형식입니다. 컴포넌트에 맨 `selectedRows` / `onUpdate:selectedRows` 쌍을 넘기면 `TS2322`입니다.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

미러는 행이 아니라 **키**를 배포하며(`on_selected_change: Option<EventHandler<Vec<String>>>`), Vue가 결코 그리지 않는 상태 하나를 렌더링합니다. 표시된 행의 일부만 체크되어 있을 때 헤더 input이 `aria-checked="mixed"`를 가지는데, Vue는 이분형 체크박스를 그립니다. `selected_keys`에 든 낡은 키도 헤더 토글을 뒤집을 수 없습니다. 미러는 "집합의 크기가 행 개수와 같은가"가 아니라 삼분 상태를 묻기 때문입니다.

## 정렬

클릭 정렬은 **삼분 상태**이고, 세 번째 클릭이 그 요점입니다. 오름차순 → 내림차순 → 정렬 없음이며, 마지막이 호스트가 넘긴 순서를 복원합니다. 새 칼럼은 항상 오름차순에서 시작하고, 한 번에 한 칼럼만 정렬됩니다. 테이블 수준 `sortable`이 켜져 있거나 **또는** 그 칼럼 자체의 `sortable`이 참일 때 칼럼이 클릭을 받습니다. 정렬된 헤더는 `ChevronUp` 글리프를 가지며 내림차순 상태에서 반 바퀴 회전합니다.

정렬은 *도출*됩니다. Vue는 당신의 배열을 결코 재정렬하지 않습니다. 비교자는 원시 셀 값을 읽습니다. 숫자는 숫자로, 문자열은 사전순으로 비교하고, 다른 값끼리는 JavaScript 자체의 `<` / `>` 강제 변환으로 비교합니다. 그래서 숫자를 담은 숫자 칼럼은 숫자로 정렬되고, 같은 칼럼이 숫자 **문자열**을 담으면 텍스트로 정렬됩니다. 없는 셀(`null` / `undefined`)은 **양쪽 방향 모두에서 맨 아래로 가라앉습니다**. null 분기가 방향 배수보다 먼저 실행되기 때문입니다.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

미러의 `sort_column` + `sort_direction`은 **제어형**이고, 클릭 핸들러는 다음 `SortConfig`로 `on_sort_change`를 호출합니다. 컴포넌트가 저장하는 상태가 아니라 삼분 순환이 *만들어 냈을* 값(`table_next_sort`)입니다. 그 아래에 문서화된 차이가 하나 있습니다. Rust 행은 문자열이라서 미러의 비교자는 두 셀을 먼저 숫자로 파싱하고 텍스트 순서로만 폴백합니다. 위 샘플에서 이 때문에 미러의 내림차순은 `1204, 311, 96`이 됩니다. 반면 셀이 실제 숫자인 Vue 형태는 같은 세 행을 같은 방식으로 정렬합니다. 두 형태가 갈라지는 것은 칼럼이 숫자처럼 보이는 **문자열**을 담을 때뿐이며, Vue는 텍스트로, 미러는 숫자로 비교합니다.

## 그룹 본문 (sections)

`sections`는 `rows`를 `{ key, label, rows }` 그룹의 리스트로 대체하고, 본문은 **섹션마다 `<tbody>` 하나**가 되며 각각 밴드 행(`<th scope="rowgroup">`, 모든 칼럼에 걸친 `colspan`)이 앞섭니다. 칼럼 헤더는 여전히 위쪽에 한 번 그려집니다. 정렬은 각 섹션 *안에서* 돌고 섹션 자체를 재정렬하지 않으며, 선택은 테이블 전체에 걸칩니다(헤더 체크박스가 모든 섹션에 닿습니다). 드래그 재정렬은 누른 행의 섹션에 한정됩니다. 빈 섹션은 밴드를 유지하며(이 모드의 요점입니다), 모든 섹션이 비었을 때도 후행 "no data" 행이 밴드 아래에 여전히 렌더링됩니다.

섹션 `key`는 고유해야 합니다. 섹션 본문의 Vue 키이고, 드래그 엔진이 한정된 스트립을 해석하는 방식이기도 합니다.

`collapsibleSections`는 각 밴드를 공개 컨트롤(`aria-expanded`와 장식용 셰브런이 있는 실제 `<button>`)로 바꿉니다: `collapsedSections`(`v-model:collapsedSections`)에 나열되었거나 `defaultCollapsedSections`로 씨를 뿌린 섹션은 밴드를 유지한 채 행을 숨기며, 선택과 `reorder`가 쓰는 평탄 인덱스 공간(섹션 오프셋 포함)은 그대로입니다. `update:collapsedSections`는 다음 접힘 키 목록 전체를, `section-toggle`은 `{ key, collapsed }`를 싣습니다. `sectionCells`는 밴드를 단일 `colspan` 헤더 셀 대신 열 헤더에 맞춘 열당 한 셀로 그립니다: 첫 번째 데이터 열이 공개 컨트롤 + 라벨을 맡고, 그 열의 `section-<key>` 슬롯이 그 셀을 가져가면 예외입니다. 각 `section-<key>` 슬롯은 `{ section, index, col, collapsed, toggle }`를 받습니다 — 열별 집계를 둘 자리입니다. 밴드 라벨 내용은 `band-label` 슬롯(페이로드 `{ section, index, collapsed }`)이 공개 컨트롤 안에서 바꿉니다; `section` 슬롯은 밴드 모드에서 밴드 전체를(페이로드 `{ section, index, collapsed, toggle }`), `sectionCells` 모드에서는 첫 번째 밴드 셀을 맡습니다(페이로드에 `col`이 함께 실리며, 그 열에 `section-<key>` 슬롯도 있으면 그쪽이 우선입니다). 접힌 섹션이 행을 숨기고 있는 동안 스크롤 진행 필의 분모는 보이는 행 수입니다. `band-label` 내용은 구 수준으로 유지하세요——섹션이 접힘 가능일 때 공개 버튼 위에 실립니다.

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections`는 Vue 전용입니다. 미러는 이것을 빼는데, 그 이유가 소스 헤더에 기록되어 있습니다. 이번 웨이브에서 밴드 렌더가 이월되지 않았고, 섹션에 한정된 *포인터* 스트립만 섹션별 DOM 상태가 필요했을 것입니다. 키보드 쪽은 이미 평평한 인덱스를 내보냅니다. 밴드가 필요한 Rust 페이지는 대신 `Table` 여러 개(또는 호스트 마크업)를 렌더링합니다. 위의 평평한 샘플은 두 밴드 없이 행의 정직한 미러입니다.

## 행 동작, 드래그 그립, 복사 셀

`manageable`은 행마다 ⋯ 트리거 하나를 담은 36px 후행 칼럼(트리거 모드의 `HkRowActions`)을 더하고, 누르면 `manage(row, opener)`가 발생합니다. opener 엘리먼트가 있는 것은 호스트의 메뉴가 닫힐 때 포커스를 복원할 수 있게 하기 위해서입니다. 이 prop은 **게이트**도 받습니다. 함수로 주면 `true`(트리거 렌더), `false`(빈 셀. 동작 없는 행은 죽은 버튼이 아니라 ⋯가 없는 것이 명단 관례입니다), `"disabled"`(편의는 보이지만 누름을 거부합니다. 읽기 전용 행을 위한 것입니다)를 반환합니다.

`draggable`은 선행 그립 칼럼을 더하며, 그 손잡이는 `span[role="button"]`입니다. 의도적으로 `<button>`이 아닌데, 버튼에 대한 누름은 활성화이고 재정렬 엔진은 그것을 드래그로 읽어야 하기 때문입니다. 키보드 경로는 일급입니다. 포커스된 손잡이가 ArrowUp / ArrowDown을 받고 **`rows`에 대한 인덱스**와 함께 `reorder(from, to)`를 발생시킵니다(태그 input의 `moveTo` 의미론: 항목이 대상의 자리를 취하고 그 사이의 모든 것이 한 칸씩 밀립니다). 칼럼 정렬이 활성인 동안 재정렬은 **무효**입니다. 손잡이는 흐리게 렌더링되고, 누름을 거부하고, 키보드 쌍둥이를 내려놓습니다. 두 인덱스로는 도출된 배열 안에서의 이동을 서술할 수 없기 때문입니다. 호스트가 드래그를 되찾는 방법은 정렬된 헤더의 세 번째 클릭(정렬 없음으로)입니다.

`copyCells`(기본값 **켜짐**)는 2026-10-18 "셀은 산문이 아니다" 계약입니다. 셀의 일반 텍스트를 클릭하면 라이브러리의 클립보드+토스트 경로로 복사되고, 테이블 위에서의 드래그 대량 선택은 죽어 있습니다(`data-copy-cells`가 no-select 스타일을 한정합니다). **텍스트 잎**만 복사합니다. 칩을 감싼 레이아웃 래퍼를 클릭하면 모든 하위 요소의 텍스트를 쓸어 담지 않고 아무 일도 하지 않습니다. 그리고 상호작용하는 하위 요소(버튼, 링크, input, `[data-no-copy]`)는 자체 클릭을 유지합니다.

미러는 칼럼 플래그(`copyable`, `align`, `width`, `sortable`, `singleLine`, `minWidth`)와 `data-copy-cell` / `title` 표식을 충실히 나르지만, `copy_cells` 스위치는 **기본값이 `false`**입니다. 이번 웨이브에서 Rust 쪽에 배선된 클립보드 런타임이 없기 때문입니다. `True`를 주면 호스트가 Vue의 편의(no-select 셀과 `title` 힌트)를 얻고, 실제 복사 동작은 호스트의 몫이 됩니다. `cell-<key>` 슬롯도 대응물이 없으며, 미러된 것은 `empty` 슬롯뿐입니다.

미러의 ⋯ 트리거는 미러된 `IconButton`(ghost, 크기 28, `DotsHorizontal`)입니다. `HkRowActions`가 렌더링하는 그 버튼이며, `on_manage`는 행 객체와 opener가 아니라 해석된 행 **키**를 호스트에 넘깁니다. **포인터** 드래그 엔진(들어 올린 고스트 복제, 이웃의 FLIP 이동, 실시간 스트립 측정)은 미러되지 않습니다. 인스턴스별 ref와 레이아웃 측정에 의존하는데 프레임워크가 이곳에서 표현할 수 없으므로, Rust 그립 칼럼은 키보드 쪽 절반뿐입니다. Vue의 게이트(행별 *함수*)도 props 필드가 될 수 없으므로 판정이 행으로 옮겨 갔습니다.

## 빈 상태와 캡션

빈 상태는 모든 칼럼에 걸친 행 하나이며(`colspan` = 칼럼 수 + 선택적인 선택 / 드래그 / 관리 칼럼), 표시할 행이 없을 때 본문이 렌더링하는 유일한 행입니다. 정렬로 비었거나 필터로 빈 테이블도 여전히 헤더를 보여 줍니다. `empty` 슬롯이 텍스트를 대체하고, `emptyText`는 `""`로 기본값이 잡히며 빈 문자열은 현지화된 "No data" 문자열로 폴백하므로 기본값이 빈 셀이 되는 일은 없습니다.

`caption`은 스크린 리더 전용 `<caption>`을 렌더링합니다. 근처에 제목이 없는 호스트에서 테이블 이름을 두는 옳은 자리이며, 눈에 보이는 제목은 아닙니다.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## 크기, 밀도, 호스트의 스크롤

`size`는 밀도 단계를 고르며(`sm` / `md` / `lg`, 기본값 `md`) 유일한 치수 노브입니다. `table.hk-table` 루트에 `hk-table-{size}`를 쓰고, 시트가 단계마다 행 높이, 셀 패딩, 글꼴 단계를 소유합니다. `bordered`는 격자선과 바깥 박스를 그리고, `striped`는 짝수 행을 엷게 칠하고, `hover`는 행 워시를 더합니다. 셋은 독립적인 불리언이고, 번들된 `HkTable.scss`는 두 면이 컴파일하는 같은 시트이므로 같은 플래그를 가진 Vue 테이블과 Rust 테이블은 똑같이 보입니다.

가로 스크롤러는 호스트가 아니라 컴포넌트의 것입니다. 루트는 `div.hk-table-host`이고 `overflow-x: auto`를 가진 유일한 엘리먼트는 그 안의 `div.hk-table-wrapper`입니다. 그래서 넓은 테이블이 페이지를 늘리는 대신 자기 가장자리에서 스크롤됩니다. 페이지 나누기는 별도 컴포넌트입니다. 두 가지 고정은 컴포넌트 안에 있습니다. `stickyHeader`는 헤더 행을 스크롤 조상의 상단에 고정하고, 열의 `sticky: "start" | "end"`는 그 열을 논리적 가장자리에 고정합니다(위의 고정 절 참고).

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```

두 카드는 밀도 플래그만 다르며, 긴 첫 셀이 두 곳 모두에서 래퍼 자체의 스크롤을 보이게 합니다. 420px 프레임은 결코 넓어지지 않습니다. 두 번째 테이블의 `total`은 Vue 전용 통합이며, 감싸는 스크롤 진행 독 아래에서만 의미가 있습니다(아래를 보십시오).

### 고정 헤더와 고정 열 (2026-12-19 사용자 결정)

두 가지 고정은 호스트 스타일시트가 각자 복제하는 대신 **컴포넌트 안**에 있습니다. `stickyHeader`는 헤더 행을 스크롤 조상의 상단에 유지하고, 열의 `sticky: "start" | "end"`는 그 열을 **논리** 가장자리(`inset-inline-start` / `inset-inline-end`)에 고정합니다(RTL 호스트는 자동으로 미러). 같은 가장자리에 연속된 고정 열은 `width`(`px` 표기만)를 **누적**하므로 여러 열의 식별 블록이 한 덩어리로 고정됩니다. `end` 가장자리의 순서는 반대이며(첫 열이 오른쪽 끝), 고정 셀의 배경은 불투명하고 `border-box`입니다 — 그 대가로 해당 행의 호버/줄무늬 색은 보이지 않습니다.

두 고정 모두 **양축**으로 스크롤하는 호스트 측 컨테이너(`HkScrollContainer axis="both"` 또는 `overflow: auto` 패널)를 필요로 합니다. 컴포넌트 자체 래퍼는 가로로만 스크롤되고 높이가 표와 같아서 `top: 0`이 움직일 여지가 없습니다. sticky 헤더가 있는 표는 래퍼의 스크롤 역할을 그 조상에 넘깁니다(`:has(> .hk-table-sticky-header)`일 때 `overflow-x: visible`). 가로와 세로 모두 호스트 컨테이너가 맡습니다. 그런 조상이 없으면 이 스위치는 no-op입니다(가로 스크롤도 함께 사라집니다). 또한 `sticky`에는 열의 가장 넓은 내용 이상인 `px` 단위 `width`를 주세요. 그렇지 않으면 같은 가장자리의 다음 열이 앞 열을 덮습니다.

### 스팬 행 (2026-12-19 사용자 결정)

비교 표의 '적용 안 됨' 행이나 항공 요약 행처럼 열 모델에 맞지 않는 행이 있습니다. 행 객체에 내보낸 상수 `HkTableRowSpanField`(값 `true`)를 붙이면 **스팬 행**이 됩니다. `sticky: "start"` identity 열은 모두 정상적으로 렌더링되고(고정 블록은 다른 행처럼 정렬·고정), 나머지는 `colspan` 셀 하나로 접혀 `span-row` 슬롯(페이로드 `{ row, index }`)에서 내용을 공급받습니다.

스팬 행은 **불활성**입니다: 선택, 드래그 재정렬, 클릭 복사에 참여하지 않습니다. `selectable` / `draggable` / `manageable`이 켜져 있어도 이러한 선행 셀은 **비어 있는** 채 렌더링되어 열 정렬을 유지하고 어떤 동작도 약속하지 않습니다. Rust 미러는 아직 스팬 행을 carried하지 않습니다(`sections`와 같은 Vue-only delta).

### 사용자 정의 열 머리글 (2026-12-20 사용자 결정)

조합하는 소비자는 표가 알 수 없는 머리글 셀이 필요할 때가 있습니다(필드 타입 아이콘, 열 메뉴, 필수 표시). `header-<key>` 슬롯은 **라벨만** 대신합니다. `<th>`, 그 클래스, 스티키 인셋, 정렬 동작은 표에 남으므로 그 열은 계속 고정·정렬되면서 소비자는 필요한 것을 그립니다.

페이로드는 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`입니다. `toggleSort()`는 표 자체의 정렬을 실행하며 `canSort`가 거짓이면 무동작입니다. `sortKey` / `sortDirection`은 **표**의 라이브 정렬 상태이므로, 열별 표시자는 `sortKey`와 `col.key`를 비교해 같을 때만 `sortDirection`을 읽습니다. `colIndex`는 **열** 번호이며 DOM 셀 위치가 아닙니다(선택·드래그·행 작업 유틸리티 열이 데이터 열보다 앞에 올 수 있습니다).

슬롯 **안**의 컨트롤을 누르는 것은 그 컨트롤의 동작이며 정렬로 버블되지 않습니다(복사 레이어가 셀 내용에 적용하는 것과 같은 규칙). 클릭을 직접 다루려는 비컨트롤 내용은 `data-no-copy`를 붙이면 마찬가지로 정렬로 흡수되지 않습니다.

슬롯은 라벨의 인라인 래퍼를 대체합니다. 블록 레벨 루트는 표 자체의 정렬 화살표를 둘째 줄로 밀어낼 수 있고, 슬롯 텍스트는 헤더의 uppercase / nowrap / `user-select: none`을 상속합니다. 아이콘만 있는 헤더는 `Column.headerLabel`을 설정해야 합니다 — 슬롯이 `<th>`의 유일한 텍스트 이름을 없애므로 접근 이름은 `aria-label`이 담당합니다(둘 다 있으면 보이는 슬롯 텍스트보다 우선합니다).

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**속성** — `Table`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

위의 생성된 표들이 보여 줄 수 없는 세 가지가 있습니다. prop 선언이 아니기 때문입니다:

- **슬롯.** `cell-<key>`, `header-<key>`(페이로드 `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row`(페이로드 `{ row, index }`), `section`(페이로드 `{ section, index, collapsed, toggle }`), `empty`는 이 컴포넌트의 Vue 슬롯입니다. children 객체로 넘기고(`{{ "cell-state": … , empty: () => … }}`) prop으로는 결코 넘기지 마십시오. 셋 다 props 표에 나타나지 않습니다. `footer-<key>` 슬롯은 그 열의 푸터 셀을 렌더링합니다(페이로드 `{ col, colIndex }`). 푸터 슬롯이 하나라도 있으면 표는 `<tfoot>` 행을 렌더링합니다(나머지 셀은 빈칸). `band-label` 슬롯(페이로드 `{ section, index, collapsed }`)은 공개 컨트롤의 라벨 이름을 정합니다; `section-<key>` 슬롯(페이로드 `{ section, index, col, collapsed, toggle }`, `<key>` = 열 key)은 `sectionCells` 모드에서 밴드 셀 하나를 채웁니다.
- **칼럼 필드.** `Column` 인터페이스(`key`, `title`, `headerLabel`, `width`, `sortable`, `align`, `copyable`, `singleLine`, `minWidth`)는 `columns`의 엘리먼트 타입입니다. 표는 prop을 나열할 뿐 그 엘리먼트의 모양은 나열하지 않으며, 그 모양은 위의 `Columns and rows` 절입니다.
- **`selectedRows` prop 없음.** 컴포넌트는 `emits`에 `update:selectedRows`만 선언하므로 지원되는 바인딩은 `v-model:selectedRows`입니다. 리터럴 `selectedRows` / `onUpdate:selectedRows` 쌍은 타입 검사에서 `TS2322`로 실패합니다(이 페이지 자체 예제로 확인했습니다).

## 접근성

- 테이블은 `<thead>` / `<tbody>`를 가진 실제 `<table>`이므로 칼럼 헤더가 칼럼별로 알려집니다. `caption`은 `<caption>`(스크린 리더 전용 스타일)이 되며, 호스트 페이지에 자체 제목이 없는 테이블에 의도된 이름입니다.
- 정렬 가능한 헤더는 클릭되는 `<th>`이고 두 형태 모두에 `aria-sort`가 없습니다. 현재 방향은 글리프(`ChevronUp`, 내림차순일 때 회전)와 `hk-table-header-sorted` 클래스로 전달됩니다. 변경에 대해 알리는 것은 아무것도 없습니다. 헤더는 버튼이 아니고 눌린 상태도 없습니다. 따라서 서버 쪽에서 정렬되는 테이블은 셰브론에 기대지 말고 자기 순서를 텍스트로(caption 줄, 상태 행) 보고해야 합니다.
- 선택 체크박스는 `<label>` 안의 네이티브 input이므로, 헤더 체크박스와 행 체크박스는 여느 체크박스처럼 도달되고 토글됩니다. 미러는 부분 상태를 위해 `aria-checked="mixed"`를 더하지만, Vue의 헤더 체크박스는 이분형이라 부분 선택이 체크 안 됨으로 읽힙니다.
- 글리프만 있는 칼럼은 `headerLabel`에서 접근 가능한 이름을 얻습니다(Vue 전용입니다. 미러의 `TableColumn`에는 그런 필드가 없으므로 그곳에서 빈 title은 정말로 이름 없는 헤더입니다). ⋯ 칼럼의 헤더는 양쪽 모두 `sr-only` "Row actions" span이고, 드래그 칼럼의 헤더는 `aria-hidden`입니다.
- 드래그 손잡이는 포커스를 받을 수 있고(`tabindex="0"`, `role="button"`), 행의 첫 셀로부터 "Reorder …"로 이름 붙으며, `aria-keyshortcuts="ArrowUp ArrowDown"`을 광고합니다. 정렬이 활성인 동안에는 `aria-disabled`이고 포인터와 키 둘 다 거부하므로, 무효 상태가 조용하지 않고 알려집니다.
- 클릭 복사는 양쪽 면에서 향상 기능이며, 그것을 켜는 플래그가 필요합니다. Vue는 `copyCells`를 기본으로 켜고 복사 중인 셀을 `pointer` 커서와 현지화된 `title` 힌트로 표시합니다. 미러의 `copy_cells`는 기본값이 **꺼짐**이라서(클립보드 런타임이 배선되지 않았습니다) 호스트가 설정하기 전까지 Rust 테이블은 아무것도 복사하지 않습니다. 그러면 `data-copy-cells`, 셀 표식, `title` 힌트가 Vue가 쓰는 것과 같은 술어로 함께 나타납니다. 상호작용하는 하위 요소는 양쪽 면에서 자체 활성화를 유지하므로, 복사되는 셀 안의 버튼도 여전히 버튼입니다.
- 래퍼는 `overflow-x: auto` 박스입니다. 자체적으로 포커스를 받는 스크롤 영역이 아니므로, 키보드 스크롤은 Tab 정지점이 아니라 포커스된 셀을 통해 도달합니다. Vue 형태의 오버레이 스크롤바는 그 위에 얹히는 포인터 드래그 외곽입니다.

## 관련 컴포넌트

- [HkEditableTable](./editable-table.md) — 이 컴포넌트에 에디터, 제거 칼럼, 검증 줄을 더한 것입니다.
- [HkCardList](./card-list.md) — 같은 레코드를 칼럼이 아니라 리스트 행으로, 아이콘 칩과 후행 레인을 곁들여 보여 줍니다.
- [HkScrollProgressDock](./scroll-progress-dock.md) — 이 테이블이 등록하는 뷰포트 필이며, 그 `total` 분모입니다.
- [HkFilterBar](./filter-bar.md) — 명단이 테이블에 닿기 전에 좁히는 칩 행입니다.
- [HkRowActions](./row-actions.md) — 관리 칼럼이 렌더링하는 ⋯ 트리거이며, 트리거 모드와 메뉴 모드를 가집니다.
