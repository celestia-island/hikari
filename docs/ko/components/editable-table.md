---
title: 편집 가능 테이블
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# Editable Table 편집 가능 테이블

`HkEditableTable`은 [HkTable](./table.md) **위에 구성된** 인라인 편집 셸입니다: 그리드, 헤더 리듬, 행 호버, 섹션 밴드, 스크롤 등록, 그리고 모든 구조적 / 접근성 결정은 그 한 컴포넌트에 머물고, 이 셸은 그 위에 편집 레이어를 더합니다 — 어느 슬롯이 셀을 렌더링하는지, 제거 편의 기능이 어디로 가는지, 잘못된 행마다 검증 줄 하나, 그리드 아래의 행 추가 밴드입니다. 따라서 `HkTable` 내부가 바뀌면 editable 그리드도 그것을 포크하는 대신 그냥 받습니다.

이것은 **Vue 전용**입니다 — Rust 쌍둥이가 없으므로 이 페이지에는 `hikari rust` 펜스가 없습니다. 미러 가족은 그리드의 두 번째 구현을 갖지 않으며, 편집 가능한 Rust 호스트는 에디터를 자체 셀에 구성하거나 [Table](./table.md)를 읽기 전용으로 씁니다.

완전히 **제어형**입니다: 셸은 `rows`를 변형하지도, 행 객체를 변형하지도 않습니다. 의도(`add`, `remove(row, index)`)를 발생시키고 호스트가 자기 반응형 배열에 적용하며, 검증은 셸이 렌더링마다 호출하는 순수 함수입니다. 이것이 실행 취소 스택, 서버 드래프트, 저장하지 않은 변경 가드를 가능하게 하고, 셀 편집이 *당신의* 데이터로 *당신의* 에디터가 발생시키는 것이 되어 셸이 자리와 접근성 배선만 공급하는 이유입니다.

- 행이 읽기 전용이고 작업이 탐색이나 일괄 선택이라면 [HkTable](./table.md)을 직접 쓰십시오 — 이 셸이 의도적으로 다시 노출하지 않는 기능(정렬, 드래그, 선택)도 그것이 지닙니다.
- 각 레코드가 칼럼 그리드보다 제목 / 부제 / 끝 컨트롤의 행으로 읽는 편이 나을 때는 [HkCardList](./card-list.md)를 쓰십시오.
- 여기의 추가 / 제거 편의 기능은 맨 아이콘 버튼입니다. 페이지 수준의 "create" 동작은 페이지 크롬의 [HkButton](./button.md)에 속합니다.

## 임포트

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## 칼럼, 행, 슬롯 계약

칼럼 형태는 `HkTable`의 축약 사본입니다: `key`, `title`, 그리고 선택적으로 `width`, `align`, `headerLabel`(글리프 칼럼을 위한 스크린 리더 전용 이름)입니다. 정렬, 드래그, 선택 플래그는 다시 노출되지 않습니다 — 셸이 그것들을 전달하지 않습니다.

그리드의 셀은 **슬롯 쌍**에서 옵니다. 칼럼 키마다 한 쌍입니다:

- `cell-<key>` — 그 칼럼의 **표시**입니다. 생략하면 셸이 `HkTable`이 `row[key]`를 텍스트로 렌더링하게 둡니다.
- `edit-<key>` — **에디터**입니다: 호스트가 소유한 어떤 요소든(자체 input, 자체 select, 평범한 `contenteditable`) 됩니다. 에디터는 **테이블이 활성일 때** 표시 슬롯보다 우선합니다. `disabled`가 설정되면 셸이 표시 슬롯으로 대체하므로, `disabled` 플래그 하나로 호스트가 아무것도 다시 슬롯하지 않고도 그리드 전체를 읽을 수 있는 읽기 전용 그리드로 바뀝니다.
- `row-error` — 잘못된 행을 위한 메시지 줄 하나입니다.

두 셀 슬롯은 같은 페이로드 `{ row, value, index, error, errorId, disabled }`를 받습니다. `index`는 0 기준 **표시** 위치(셸이 자체 행 조회에 쓰는 것과 같은 인덱스)이고, `error`는 그 행의 메시지 또는 `null`, `errorId`는 렌더링된 오류 줄의 id이며 — 행이 정상이면 `null`이라, 에디터는 읽을 것이 있을 때만 `aria-describedby`에 바인딩합니다.

`rowKey`는 필수입니다: 그리드의 키와 오류 줄을 위한 행 정체성입니다. `rowKey` 필드가 없는 행은 `HkTable`과 정확히 같이 표시 인덱스로 대체됩니다.

셀은 슬롯으로 주어지고, 슬롯 함수는 칼럼을 객체 키로 받으므로 이름은 따옴표 키로 씁니다: `v-slots={{ "edit-name": … }}`. 칼럼에 `cell-<key>`도 `edit-<key>`도 없으면 그 칼럼은 `HkTable` 자체의 텍스트 셀로 남습니다.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

그 카드에서 읽어 낼 만한 세부 사항이 둘입니다. 둘째 행은 빈 이름으로 시작하므로 아무도 건드리기 **전에** 그 메시지 줄이 그리드 아래에 있습니다 — 이미 존재하는 행의 필수 필드는 첫 페인트부터 잘못된 것이고, 그래서 기본 줄이 행을 이름 댑니다("Row 2: …"). 그리고 행이 하나 남으면 `canRemove`가 `false`를 반환하므로, 마지막 행의 휴지통 버튼은 사라지는 대신 비활성화된 채로 렌더링됩니다.

## 검증 줄과 읽기 전용 스위치

`validate(row, rows)`는 **렌더링마다 행별로** 호출되며, 변경 사이에 결코 캐시되지 않습니다: 중첩 필드를 제자리에서 변형하는 호스트(`row.email`의 `v-model`)도 새 메시지를 받습니다. 배열의 정체성이 진실이기 때문입니다. `null`, 빈 문자열, 문자열이 아닌 반환은 정상으로 치고, 그 밖의 것은 잘못입니다.

셸은 메시지가 *어디로 가는지*와 *어떤 id를 지니는지*를 소유하고, 문구는 소유하지 않습니다. 잘못된 행마다 그리드 아래 정중한 라이브 영역에 `<li>` 하나가 생기며, 행 정체성으로 키가 정해지고 셀에 `errorId`로 건넨 id로 태그됩니다. 기본 텍스트는 지역화된 "Row N: message"(1 기준이라 첫 행은 "Row 1"입니다)이고, `row-error` 슬롯이 그것을 호스트 자체의 문구로 대체합니다. 제거 버튼의 래퍼도 그 행에 대해 `data-row-invalid`를 지니므로 스타일시트가 끝 셀을 틴트할 수 있습니다 — 그리드 자체에는 잘못된 행 페인트가 없습니다.

`disabled`는 그리드 전체를 위한 스위치 하나입니다: 모든 에디터 슬롯이 표시 슬롯으로 대체되고, 제거 버튼과 행 추가 밴드는 무력해지며, 루트는 `data-disabled`를 지닙니다. 다시 슬롯할 필요는 없습니다.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

그 그리드는 처음부터 끝까지 비활성화되어 있으면서도 독자가 필요한 모든 것을 보여 줍니다: 에디터는 비활성 상태로 렌더링되고, `DATABASE_URL`은 자체 검증 줄(`row-error` 슬롯이 고쳐 씁니다)을 알리며, 행 추가 밴드와 제거 버튼은 존재하되 무력합니다. 여기서 행의 모양에 유의하십시오 — `value`는 호스트가 보통 편집할 셀이므로, 에디터 옆에 표시 슬롯을 두십시오. `cell-value`가 없는 그리드는 **언제든** 평범한 HkTable 텍스트로 `row[key]`로 대체되며, 그 대체는 표시 슬롯이 더한 서식을 모두 버립니다.

## 추가, 제거, 끝 칼럼

`canAdd`는 그리드 아래에 표준 추가 동사를 렌더링합니다 — 24px ghost 플러스 아이콘 버튼(접근 가능한 이름은 addLabel에서 온다), 누르면 페이로드 없이 `add`가 발생하고 호스트가 자체 드래프트 행을 덧붙입니다. `canRemove`는 **행별 게이트**입니다: 그것을 제공하기만 하면 합성 끝 칼럼(너비 48px, 오른쪽 정렬, 스크린 리더 전용 "Row actions" 레이블로 머리말이 붙음)이 렌더링되고, 게이트가 그 행에 `false`를 반환하지 않는 한 행마다 ghost 휴지통 버튼이 생깁니다. 제거 버튼은 테이블 전체가 비활성화되어 있는 동안 비활성화되고, 전파를 멈춰 `HkTable`의 복사 레이어와 행 핸들러가 누름을 결코 보지 못하게 하며, 그것이 렌더링된 그 행과 함께 `remove(row, index)`를 발생시킵니다 — 호스트는 인덱스를 믿는 대신 정체성으로 거를 수 있습니다.

`addLabel`, `emptyText`, `caption`과 기본 문자열은 라이브러리의 i18n 표(`hikari::editableTable.*`)를 통해 지역화됩니다. `emptyText`를 넘기는 것이 그리드가 "No rows yet"보다 더 구체적인 말을 하는 방법입니다.

세 번째 샘플은 셸 자체의 생애 주기도 보여 줍니다: 빈 그리드는 헤더를 유지하므로 빈 상태는 빈 표면이 아니라 셀입니다.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

빈 카드에도 여전히 헤더와 캡션이 있습니다. 행 추가 밴드를 누르면 드래프트 행이 떨어지고 그 빈 레이블이 즉시 검증 줄을 띄우며, `canRemove` 게이트가 없으면 그리드에 끝 칼럼이 아예 없습니다 — 제거 편의 기능은 기본이 아니라 옵트인입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## 접근성

- 그리드는 `HkTable`이므로 시맨틱은 테이블의 것입니다: 하나의 `<thead>`, 칼럼별 헤더, 테이블 이름인 스크린 리더 전용 `caption`을 지닌 실제 `<table>`입니다. 빈 그리드도 헤더 행과 "no rows" 셀을 렌더링하며, 셸은 그 셀을 HkTable 자체 기본값이 아니라 `emptyText`로 채웁니다.
- 잘못된 행의 메시지마다 그리드 아래 `aria-live="polite"` 영역 안의 `<li>`가 있고, 각각 셀 슬롯에 `errorId`로 건넨 생성된 id를 지닙니다. 그 id를 에디터의 `aria-describedby`에 바인딩하면 스크린 리더 사용자는 필드를 떠난 뒤에만이 아니라 필드와 함께 메시지를 듣습니다. 정상 행에서는 id가 `null`이므로 조건부로 바인딩하십시오.
- 끝 제거 버튼의 접근 가능한 이름은 "`Remove row` + 1 기준 행 번호"이고, 끝 칼럼의 헤더 셀은 "Row actions"를 `aria-label`로 지닙니다(보이는 텍스트는 없습니다) — 제거 편의 기능이 양방향으로 이름 붙어 있습니다.
- 추가 동사는 표준 24px ghost 플러스 아이콘 버튼이며 `addLabel`(기본값은 지역화된 "Add row")로 레이블됩니다. 따라서 그리드 뒤의 자연스러운 Tab 순서에서 닿을 수 있고 자신이 추가하는 행을 알립니다.
- `disabled`는 시각적인 상태만이 아닙니다: 에디터가 사라지고(표시 슬롯이 넘겨받습니다), 제거 버튼은 네이티브 `disabled` 속성을 지녀 Tab 순서에서 빠지며, 추가 버튼도 마찬가지입니다. 한 행의 "아직 편집 불가"를 표현하려고 그리드를 비활성화하지 마십시오 — 그 행 자체의 에디터 상태를 쓰십시오.

## 관련 컴포넌트

- [HkTable](./table.md) — 이 셸이 구성하는 그리드로, 정렬, 드래그, 선택, 행 동작이 거기 있습니다.
- [HkInput](./input.md) — 대부분의 셀이 쓰는 에디터로, 자체 레이블 / 힌트 / 오류 배선을 갖습니다.
- [HkButton](./button.md) — 행 추가 밴드가 아닌 페이지 수준의 만들기 동작입니다.
- [HkCardList](./card-list.md) — 칼럼보다 줄로 읽는 편이 나은 레코드를 위한 행 모양 대안입니다.
