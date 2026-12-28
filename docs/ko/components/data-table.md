---
title: 데이터 테이블
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# 데이터 테이블

`HkDataTable`는 타입 있는 필드 그리드 — Feishu/Airtable 형태 — 를 [HkTable](./table.md) 위에 **조합한** 것입니다. 열은 필드 모델(`HkDataField`: 텍스트, 숫자, 단일 선택, 다중 선택, 날짜, 불리언, 상태, 수식, 관계)에서 나오고, 행은 안정적인 id를 가진 레코드이며, 셀은 필드 키로 주소화합니다. 그리드(헤더 리듬, 섹션 밴드, 스크롤 등록, 접근성)는 HkTable에 남기고, 이 컴포넌트가 필드 헤더(`header-<key>` 슬롯), 타입 있는 셀 렌더링(`cell-<key>` 슬롯), 정렬, 편집, 수식/관계 접점을 더합니다.

Rust 쪽은 Rust `Table` 위에 조합된 **읽기 전용 미러**입니다. 타입 있는 레코드를 같은 타입 글리프 헤더로, 호스트가 넘긴 순서대로 렌더링합니다. 수식은 결코 평가하지 않으며(수식 셀은 호스트가 계산한 값을 표시), 편집·정렬·검색·필터도 없습니다 — 그것들은 Vue 컴포넌트에 있습니다. 데이터 계층은 `HkDataTable.ops.ts`의 순수 함수들입니다. Vue 컴포넌트는 정렬·필터·검색·변환·수식 투영 helper에 더해 그룹화(`groupBy`), 페이지네이션(`pageSize` / `page`), 열 요약(`summaries`), 고정 행 높이 가상 윈도(`virtual`)를 연결합니다. CSV helper만 호스트 측에 남습니다 — 가져오기/내보내기 도구 모음은 없습니다.

## 시작하기
표에는 필드 모델과 레코드 목록이 필요합니다. 편집은 제어됩니다. `records`는 호스트가 소유하고 `update:records`를 적용합니다(무시하면 셀은 이전 값을 유지합니다).

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## 타입 있는 필드

아래 세 절은 **Vue** 컴포넌트를 설명합니다. Rust 미러는 같은 셀을 렌더링하지만 편집·정렬·검색·필터 동작은 없습니다 — 그 경계는 아래 «Rust 미러»를 참고하세요.

- `text` / `date` / `select` / `status` / `multi-select`는 텍스트로 렌더링하며 편집기는 텍스트 입력입니다(다중 선택은 쉼표로 분할, select/status는 trim).
- `number`는 숫자를 렌더링하고 숫자 입력으로 편집합니다. 해석할 수 없는 입력은 조용히 0이 되지 않고 원문을 유지합니다.
- `boolean`은 참일 때 체크를 렌더링하고 변환된 참/거짓 값으로 편집합니다.
- `formula`는 계산된 값을 렌더링하며 편집할 수 없습니다.
- `relation`은 호스트 훅 또는 원시 대상 id를 렌더링합니다. `editable`에서는 플레인 텍스트로 편집합니다(대상 id를 쉼표로 구분) — 선택기가 필요한 호스트는 자체 `cell-<key>` 슬롯을 제공합니다.

필드는 `width`(임의의 CSS 길이)와 `align`(`"left" | "center" | "right"`)도 가질 수 있습니다. 둘 다 그대로 표의 컬럼 모델로 전달되므로, 소비자 스타일시트 없이 숫자 컬럼을 좁고 오른쪽 정렬로 만들 수 있습니다. `width`를 생략한 컬럼은 내용에 맞춰 자동 크기입니다.

## 정렬, 검색, 필터

모든 헤더 셀은 오름차순 → 내림차순 → 해제를 순환하는 정렬 컨트롤을 가지며 `sort-change`를 발신합니다(정렬 스택의 주 컬럼을 보고). 두 정렬 prop을 모두 전달하지 않으면 단일 컬럼으로 유지되며, 다른 컬럼을 누르면 현재 컬럼을 **교체**합니다.

`defaultSort`는 비제어 표에 `{ field, direction }` 우선순위 스택(`index 0`이 주 컬럼)을 초기값으로 주고 다중 컬럼 정렬로 전환합니다. `multiSort`는 제어 형태(`v-model:multiSort`)로 배열은 호스트가 소유하고 변경은 `update:multiSort`로 통보됩니다. 스택 전체가 사전식으로 적용되며 각 헤더는 각자의 오름차순 → 내림차순 → 해제를 유지하고 다른 컬럼을 **지우지 않습니다**. 전환마다 `sorts-change`가 전체 스택을 보고합니다. `search`는 셀을 가로지른 부분 문자열 일치이고 `filters`는 필드 키를 기대값으로 매핑합니다(select / status / boolean은 정확 일치, 그 외는 대소문자 무시 부분 문자열). 모두 prop이며 컴포넌트는 도구 모음을 소유하지 않습니다.

## 그룹, 페이지, 큰 표

`groupBy`는 그 필드를 키로 한 밴드 아래에 행을 둡니다(**표시 값**으로 그룹화합니다 — 수식 결과, 관계 텍스트. 검색·필터·정렬이 읽는 것과 같은 값입니다. 밴드 라벨은 그 값, 처음 나타난 순서). `pageSize`와 `page`(`v-model:page`)는 표 아래에 페이지어를 렌더링합니다. 페이지는 호스트가 소유하고 `update:page`를 받습니다. `virtual`은 `{ height, rowHeight, overscan }`을 받습니다. 양수 height는 표 자체를 고정 높이 스크롤포트로 만들고 보이는 슬라이스만 위아래 스페이서와 함께 렌더링합니다. `groupBy`가 끄는 것은 그 **윈도**일 뿐 스크롤포트가 아닙니다. 그룹화한 표는 같은 고정 높이 뷰포트를 유지하고 그룹의 모든 행을 렌더링합니다(밴드는 그 행과 붙어 있어야 하니까요). `scrollDock`은 그 뷰포트 위에 [HkScrollProgressDock](./scroll-progress-dock.md)을 올리고(필은 로드된 행 수로 셉니다 — 접힌 섹션이 행을 숨기는 동안은 보이는 행만 셉니다), 문서 껍데기의 도크 아래에서도 표 자신의 하위 트리를 넘겨받습니다. `summaries`는 숫자 필드를 모드로 매핑하고 검색과 필터를 통과한 모든 행(전체 페이지) 위에 푸터 행을 렌더링합니다. `footer-<key>` 슬롯이 개별 셀을 덮어씁니다. `collapsibleSections`, `collapsedSections`(`v-model:collapsedSections`), `defaultCollapsedSections`, `sectionCells`는 HkTable로 그대로 전달되며, `section` / `band-label` / `section-<key>` 슬롯도 함께 전달됩니다. `update:collapsedSections`와 `section-toggle`은 다시 발신됩니다.

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`visible-range`(`{ r1, r2 }`, 전역 표시 행)는 가상 창이 **새** 행 구간을 표시할 때 발생합니다. 같은 구간 안의 스크롤은 발생하지 않으며 빈 창에서도 발생하지 않습니다. `rangeSelect`와 무관하며, 큰 시트를 필요할 때 가져오는 호스트가 해당 구간을 미리 가져오는 데 쓰입니다.

## 수식

`formula` 필드는 hikari-wasm-formula 엔진이 `useFormula`를 통해 평가하는 수식 텍스트를 담습니다. 레코드는 `evalFormulaBatch`로 일괄 계산하고 `toFormulaCells`로 엔진의 값 영역에 투영합니다(배열은 쉼표로 연결, 객체는 공백). 엔진 오류는 셀을 경고색으로 칠하고 `code` / `detail`을 title에 넣습니다.

## Rust 미러

읽기 전용 Rust `DataTable`은 Rust `Table` 위에 조합됩니다. 타입 있는 레코드, 같은 타입 글리프 헤더, 주어진 순서대로입니다. 수식 셀은 호스트가 계산한 값을 표시하고 관계 셀은 id를 이어 붙입니다(멤버가 없으면 대시); 불리언은 현지화된 단어를 출력합니다. 이 쪽에는 편집·정렬·검색·필터가 없습니다 — 레코드를 넘기기 전에 정렬해 두세요.

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## 관계

관계 셀은 대상 레코드 id만 저장합니다. 컴포넌트는 다른 표를 결코 해석하지 않습니다. `relationDisplay(field, value)`를 전달하면 호스트가 자체 조회를 합니다. 없으면 원시 id를 쉼표로 연결합니다.

## 편집

완전히 **제어**됩니다: 셀을 두 번 클릭하거나(또는 포커스 후 Enter / F2) Enter 또는 blur로 확정, Escape로 취소. 편집기는 열리는 순간 포커스를 받습니다. Enter와 Escape는 편집기가 소비하므로 표를 감싼 호스트 폼은 제출되지 않고 바깥 대화상자도 닫히지 않습니다. 컴포넌트는 `update:records`(새 배열)와 `cell-change`를 발신하며 호스트의 배열을 결코 변경하지 않습니다 — `update:records`를 무시하는 호스트는 이전 값을 유지합니다. 복사는 얕습니다: 변경된 레코드와 그 `cells`는 새 객체이고 다른 레코드는 참조를 유지하며 중첩 배열은 공유됩니다.

## 범위 선택

`rangeSelect`는 그리드를 범위 선택기로 바꾸어, 호스트가 선택을 자신의 좌표(예: `Sheet1!B2:D5`의 표 메모)로 매핑할 수 있게 합니다. `{ mode }`를 전달하며 `mode`는 `cells` / `rows` / `cols` / `any`입니다. 선택은 `v-model:range`로 `HkDataRange`(`{ r1, c1, r2, c2, kind }`, 0기반·양끝 포함·정규화됨)로 **표시 인덱스 공간**에서 보고됩니다. 행은 정렬과 필터 뒤의 모든 페이지에 걸친 순서, 열은 `fields` 순서입니다. 셀을 누르면 사각형이 고정되고 드래그로 넓어집니다(표 밖으로 나가도 포인터가 돌아오면 드래그가 이어지며, 어디서 놓든 제스처는 끝납니다). Shift+헤더 누름은 열 전체(일반 헤더 누름은 정렬이며 열 선택의 클릭은 결코 정렬하지 않음), 행 머리 스트립을 누르면 행 전체를 선택합니다. Shift+셀 누름은 기존 앵커에서 넓어집니다. 앵커 셀에 초점이 가므로 방향키로 이동하고 Shift+방향키로 셀 사각형을 넓히며 Escape로 해제합니다. 행과 열은 포인터로 선택합니다. 편집 가능 셀의 두 번 클릭은 원래 의미를 유지합니다. 스스로 정렬하거나 필터하는 호스트는 선택을 지워야 합니다. 페이지 나눔 또는 창 표시에서 키보드가 렌더링된 행을 지나가면 앵커가 초점을 받기 전에 페이지를 넘기고(`update:page` — 호스트가 적용) 창을 스크롤합니다. `update:page`를 무시하는 호스트에서는 선택이 대상 행으로 옮겨가지만 앵커가 렌더링되지 않아 이후 방향키가 표에 닿지 않습니다.

## 슬롯과 페이로드

소비자의 `header-<key>` 슬롯은 기본 정렬 컨트롤을 대체하고 `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }`를 받습니다 — 이것은 **이 표**의 라이브 정렬 상태입니다(여기서는 HkTable 자체 정렬을 켜지지 않습니다). `sortKey` / `sortDirection`은 그 컬럼 자체의 상태를 말하고, `sorts`는 전체 우선순위 스택이며 `sortIndex`는 0부터 시작하는 그 위치입니다(해당 컬럼이 비활성이면 -1). 소비자의 `cell-<key>` 슬롯은 HkTable의 `{ row, value, index }`를 받으며 `row`는 레코드의 cells에 내부 키 `__id`(행 식별)를 더한 것입니다. 따라서 `__id`라는 이름의 필드는 예약되어 덮어쓰여집니다. 레코드 id는 고유하고 비어 있지 않아야 합니다 — 그것들이 행 키입니다. `colIndex`는 `fields` 안의 인덱스입니다. 소비자의 `footer-<key>` 슬롯은 요약 셀 하나를 덮어씁니다(페이로드 `{ col, colIndex }`). HkTable과 마찬가지로 **어느** footer 슬롯이든 있으면 푸터 행이 렌더링됩니다(`summaries` 유무와 무관).

## 접근성

정렬 컨트롤의 이름은 현지화되고 상태를 반영합니다(오름차순 / 내림차순). 여러 컬럼이 정렬할 때는 활성 헤더마다 자기 방향을 밝히고, 우선순위 번호 글리프는 장식입니다. 참인 불리언 셀은 아이콘과 숨김 텍스트입니다. 편집 가능한 셀은 포커스 가능하고 키보드에서 편집기를 열 수 있으며 편집기에는 이름이 있습니다. 수식 오류는 경고 글리프로 표시되고 셀의 title에 `code: detail`이 들어갑니다(호버 전용).

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**속성** — `DataTable`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## 알려진 제한
- CSV helper는 도구 모음이 아니라 데이터 계층에 있습니다. 가져오기/내보내기는 호스트가 배선합니다. 단일 열 표의 «전부 빈 레코드»는 왕복할 수 없습니다(텍스트에서 빈 줄과 구분되지 않습니다).
