---
title: 관리자 테이블 페이지
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage 관리자 테이블 페이지

`HkAdminTablePage`는 admin 명부가 매달리는 CRUD 테이블 페이지 스캐폴드입니다. [PageHeader](./page-header.md)와 선택적 필터 크롬, 로딩 스피너, 오류 알림, 빈 상태, 그리고 [Table](./table.md)로 이루어지며, 본문의 세 상태는 크로스페이드로 교환되고 전체가 페이지 자체의 스크롤 진행 도크로 감싸집니다. **스타일시트를 배포하지 않습니다**. 순수한 조합이고, 옷은 배열한 원시 컴포넌트에서 옵니다.

- 페이지가 "만들고, 편집하고, 페이지를 넘길 수 있는 목록"일 때 쓰십시오. 스캐폴드가 다루지 않는 모든 것(필터 위젯, 생성 및 편집 대화 상자, 셀별 렌더러)은 슬롯으로 도착합니다.
- 오류 모델이 배울 가치가 있는 부분입니다. `error`는 **하드** 실패로 테이블을 대체합니다. `staleError`는 새로 고침이 실패한 뒤 **화면에 여전히 남아 있는 행 위의 배너**이므로, 실패한 재로드는 사용자가 이미 갖고 있던 데이터를 결코 가리지 않습니다. 둘은 구조상 상호 배타적입니다.
- 페이지가 아니라 편집 가능한 그리드는 [EditableTable](./editable-table.md)이고, 열보다 행으로 읽는 편이 나은 명부는 [MasterDetail](./master-detail.md)입니다.

## 임포트

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn`은 `HkAdminTablePage.tsx`에 사는 인터페이스로 배럴의 일부입니다. Rust 쪽은 미러링된 테이블 자체의 `TableColumn` / `TableRow`를 받습니다. `rsx!` 안에서는 아무 prop도 빠뜨릴 수 없습니다. 빈 `rows` / `columns` 쌍은 빈 상태를 렌더링하며, 그것이 "아직 데이터 없음"의 문서화된 형태입니다.

## 헤더 밴드, 필터와 개수 표시

`title`은 `subtitle`, `icon`, `dense`를 전달한 [PageHeader](./page-header.md)를 렌더링합니다. `title`이 비어 있는데 `actions` 슬롯이 채워져 있으면 헤더는 오른쪽 정렬 액션 행으로 격하되므로, 헤더가 없는 스캐폴드에도 생성 버튼 자리가 생깁니다. 둘 다 없으면 밴드는 전혀 렌더링되지 않습니다.

`countReadout`(기본값 true)은 헤더 액션 행의 **맨 오른쪽** 끝, 페이지 자체 액션 뒤에 "N in total" 표시를 둡니다. `total`(페이지 매김 목록 뒤의 서버 개수)을 선호하고, 없으면 전달된 행 수로 대체하며, **0에서는 숨겨져** 새 목록이 자체 빈 상태 옆에 "0 in total"을 번쩍이지 않습니다. 개수를 다른 곳에 렌더링하는 페이지는 이를 `false`로 설정합니다.

`filter` 슬롯은 헤더와 본문 사이, `div.hk-admin-table-page-filter` 안에 있습니다. 컴포넌트 클래스가 아니라 호스트 범위 클래스이므로 호스트가 자체 간격을 스타일링합니다.

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

Rust 형태에는 **`total`이** 없고 개수 표시도 없습니다. 헤더 밴드는 미러링된 `PageHeader`와 액션으로 끝입니다. 미러를 쓸 때 개수는 호스트가 렌더링할 몫입니다.

## 본문의 세 세대와 stale 배너

본문은 다섯 갈래 중 하나를 고르고, 크로스페이드 키가 이를 세 세대(`error` / `placeholder` / `content`)로 접습니다. 스피너 → 비어 있음은 슬롯 정체성의 변화가 아니라 데이터 도착이므로 애니메이션할 가치가 없기 때문입니다:

| 조건 | 렌더링되는 것 | 크로스페이드 키 |
| --- | --- | --- |
| `error` 설정 | 메시지가 들어간 `Alert` | `error` |
| `loading`이고 행이 **없음** | 중앙 정렬된 `Spinner` | `placeholder` |
| 행 없음 | 빈 상태(`emptyTitle` / `emptyDescription` / `empty-action` 슬롯) | `placeholder` |
| `body` 슬롯 | `div.hk-admin-table-page-body` 안의 호스트 자체 합성물 | `content` |
| 그 밖 | 패딩 없는 `Card`가 감싼 `Table` | `content` |

`loading`은 **행이 없을 때만** 주도권을 가져갑니다. 화면에 데이터가 있는 상태의 새로 고침은 테이블을 유지하고 그 위에 `staleError`를 표시합니다. 이 단일 규칙이 폴링할 때마다 비어 버리는 콘솔과 계속 읽을 수 있는 콘솔을 가릅니다.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## 행, 키, 재정렬과 행 액션 열

`rowKey`(기본값 `"id"`)는 테이블이 행 정체성으로 쓰는 필드 이름을 지정합니다. 미러링된 테이블에는 그런 prop이 없습니다. Rust 행은 키를 스스로 지니기 때문입니다(`TableRow::key`). 그 차이 아래에서 두 쪽은 그 밖에는 같은 세 동작을 테이블로 전달합니다:

- `draggable`은 왼쪽 그립 열을 더하고 `reorder(from, to)`( `rows`에 대한 평면 인덱스)를 발생시키며, 스캐폴드는 이를 그대로 다시 발생시킵니다.
- `manageable`은 끝의 ⋯ 열을 더합니다. Vue는 불리언 **또는** 행별 게이트 함수(`HkRowManageGate`)를 받고, Rust는 불리언을 받으며 행별 판정은 `TableRow::manage`로 전달됩니다. 함수 prop은 `PartialEq` props 필드가 될 수 없기 때문입니다. 이벤트도 다릅니다. Vue는 `(row, opener)`를, Rust는 해석된 행 키를 넘깁니다.
- `cell-<key>` 슬롯은 Vue에서만 테이블로 갑니다. 미러링된 테이블은 **텍스트 셀**을 렌더링하므로 Rust 페이지에는 셀별 슬롯이 없고, `body` 슬롯이 사용자 정의 복합물을 위한 탈출구입니다.

### 진행 도크

`progressDock`(기본값 true)은 페이지 자체의 `HkScrollProgressDock`을 본문 크로스페이드 주위에 마운트해 테이블이 그에 자체 등록하고 필이 스크롤되는 뷰포트 위로 떠오르게 합니다. 여느 도크 게이트처럼 설정 시 **한 번** 해석되므로 정적으로 설정하고, 다시 마운트해야만 뒤집으십시오. Rust 미러에는 도크가 전혀 없습니다.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**속성** — `AdminTablePage`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## 접근성

- 페이지 헤더는 미러링/인스턴스화된 [PageHeader](./page-header.md)를 통한 `h1`이므로 스캐폴드는 페이지에 최상위 제목을 정확히 하나 줍니다. 제목 없는 스캐폴드가 기본 형태가 아니라 액션 행만을 위해 존재하는 이유가 그것입니다.
- 본문의 세 세대는 크로스페이드로 교환되며 어느 것도 라이브 영역이 아닙니다. 포커스가 다른 곳에 있을 때 끝나는 로드는 **낭독되지 않습니다**. 도착을 알려야 하는 호스트는 옆에 자체 `role="status"` 콘텐츠를 둡니다.
- 오류 및 stale 알림은 `HkAlert` / `Alert`를 통해 렌더링됩니다. 보이는 텍스트를 지니며, 그것이 이들을 닿을 수 있게 하는 채널입니다. 배너로의 포커스 이동은 없습니다.
- 빈 상태(`HkEmptyState`, `boxed`)는 해석된 `emptyTitle`(현지화된 "No data"로 대체)과 `emptyDescription`을 지닙니다. `empty-action` 슬롯의 액션이 그것을 빠져나오는 유일한 길이므로, 진짜 버튼(Retry, Create)을 주십시오.
- 테이블 자체는 [Table](./table.md)입니다. 열 헤더 의미론, 클릭 정렬 토글, 행 액션 트리거 모두 그 컴포넌트의 계약이며, 스캐폴드는 그것을 더하지도 덮어쓰지도 않습니다.

## 관련 컴포넌트

- [Table](./table.md) — 기본 본문이 감싸는 그리드이며, 열, 선택, 정렬 동작을 볼 곳입니다.
