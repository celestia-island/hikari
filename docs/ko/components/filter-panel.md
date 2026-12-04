---
title: FilterPanel 필터 패널
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel 필터 패널

`HkFilterPanel`은 필터 어포던스 안의 조건 행 리스트이며, 라이브러리가 **필터 조건 모델**을 정의하는 유일한 장소입니다. 조건은 `{ key, op, value }` — 어느 필드, 어느 연산자, 어떤 텍스트 — 이고, 필드는 `{ key, label, kind, options?, operators?, placeholder? }`입니다. 패널은 조건마다 행 하나(`[field label | operator toggles | value control | remove]`)와, 선언된 필드를 고르는 선택기를 여는 추가 동사 "Add condition" 하나를 보여 줍니다.

- 이것은 [FilterBar](./filter-bar.md)의 팝오버와 [FilterTrigger](./filter-trigger.md)의 헤더 버튼의 짝을 이루는 절반입니다. 저 컴포넌트들이 *표면*을, 이것이 *조건*을 소유합니다. 모음의 필드 슬롯에 넣거나 트리거 뒤에 두는 것이 전부이자 구성입니다.
- 선택지가 미리 알려진 단일 패싯(제공자 목록, 상태 집합)은 행이 전혀 필요 없습니다. 그것은 [FilterChip](./filter-chip.md)입니다. 키워드는 [SearchTrigger](./search-trigger.md)입니다.
- 의미론은 순수 함수(`hkFieldMatches`, `hkConditionMatches`, `sanitizeNumberInput`)로도 내보내집니다. 페이지는 패널이 기술하는 것과 정확히 같은 규칙으로 자기 행을 필터링할 수 있고, 서버도 규칙을 새로 발명하는 대신 같은 규칙에 맞출 수 있습니다.

## 임포트

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

Rust 형태는 `FilterPanel(FilterPanelProps { … })`이고, 상태 타입은 양쪽 모두 `FilterState = Vec<FilterCondition>`입니다. `rsx!` 안에서는 `fields`와 `model_value`만 중요하며, `disabled`, `label`, 세 제어 상태 prop, 세 핸들러는 모두 "닫힘 / 없음"이 기본값입니다.

## 조건 모델: 종류별 연산자와 결합 방식

각 필드 종류는 고정된 연산자 집합을 제공합니다. `text` → `approx` / `napprox`(포함 / 포함하지 않음), `number` → `lt` / `lte` / `eq` / `gte` / `gt`, `select` → `eq` / `ne`, `date` → `gte` / `lte`입니다. 필드의 `operators`는 집합을 덮어쓰며, `[]`로 덮어쓰면 빈 채로 남습니다(`??`는 `undefined`에서만 넘어가기 때문입니다). 따라서 아무 연산자도 제공하지 않는 필드가 나올 수 있습니다.

같은 필드가 **여러** 조건을 담을 수 있습니다. 상태는 맵이 아니라 순서 있는 배열입니다. 조건은 두 부류로 결합됩니다. *일치* 부류(`approx`, 그리고 `select`의 `eq`)는 OR로 결합되므로 `≈banana`와 `≈apple`은 둘 중 하나를 포함하는 행에 일치합니다. 그 밖의 조건은 각각 개별적으로 성립해야 하며(AND), `≥10`과 `≤50`은 구간을 이루고 `≉draft`는 제외합니다. 빈 값은 완전히 건너뛰며, 빈 리스트는 모든 것에 일치합니다.

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

두 카드 모두 같은 네 행을 보여 주고, TSX 카드는 추가로 각 필드의 표본 행 하나씩에 대해 `field_matches`를 출력합니다("Apple juice"는 텍스트 부류에 걸리고, "24"는 구간 안에 있습니다). TSX 카드에서 값을 편집하면 즉시 반영됩니다. 컨트롤이 진짜이기 때문입니다. Rust 행은 주어진 상태를 그려 냅니다.

## 고정 행, 선택기 그리고 선언되지 않은 키

패널은 **두 가지 조건 부류**를 가집니다. `pinned`로 선언된 필드는 맨 위에 영구 행으로 렌더링됩니다. 필드마다 한 행, 항상 보이고, 절대 제거할 수 없으며, 그 값 컨트롤 자체의 "All" 항목이 초기화입니다. 고정 필드는 선택기에 절대 나타나지 않습니다. 나머지 필드는 "Add condition" 뒤에서 요청 시에만 나타나고, 그 메뉴가 추가 가능한 필드를 나열합니다. 패널이 이미 똑같은 빈 조건으로 가진 필드를 다시 고르면 아무것도 더해지지 않습니다.

키가 더 이상 선언된 필드와 일치하지 않는 상태 항목(페이지가 라이브 상태 아래에서 필드 이름을 바꾼 경우)은 여전히 렌더링됩니다. 원시 키를 이름으로 단 맨 행으로, 제거할 수는 있지만 편집할 수는 없습니다. 그래서 레거시 상태가 조용히 사라지는 일은 없습니다.

> **Rust 격차.** `FilterFieldDef`에는 `pinned` 필드가 없고, Rust 패널은 모든 상태 항목을 평범한 제거 가능 행으로 렌더링합니다. 고정 띠는 Vue 전용 형태입니다. Rust 쪽에서는 상시 필드를 그 "All" 항목이 하는 방식으로 표현하십시오. 값이 빈 select 조건으로, 고르기 전까지는 아무것도 필터링하지 않습니다.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

TSX 카드는 두 개의 요청 시 행 위에 고정 띠를 보여 줍니다. Rust 카드는 같은 두 조건 행을 재현하되, 범위를 빈 값이 지역화된 "All" 항목으로 렌더링되는 평범한 행으로 둡니다. 눈에 보이는 차이는 고정 행에 없는 제거 동사와 그 고정된 위치입니다. Vue 전용 형태입니다.

## 제어 상태: Vue가 ref에 두는 것, Rust가 prop으로 받는 것

Vue는 세 가지 일시 상태를 로컬 ref에 둡니다. 선택기(`addMenuOpen`, `addHighlight`)와 각 행의 팝업 컨트롤(`open`)입니다. Rust 미러는 셋 다를 prop으로 받습니다. `add_menu_open`, `add_highlight: i32`(`-1` = 없음), `open_row: Option<u32>`이고, `on_add_menu_change`, `on_open_row_change`, `on_value_change`를 밖으로 냅니다. 하나의 호스트 배선이 패널 전체를 구동하며, 미러는 아무것도 저장하지 않습니다. Vue의 `watch(fields)` 조정은 순수 함수 `add_menu_reconciled`(빈 메뉴에서는 선택기를 닫고, 범위를 벗어난 하이라이트를 클램프)가 되고, 키보드 모델은 `add_menu_key`(화살표는 래핑하며 하이라이트를 옮기고, Enter/Space는 확인, Escape는 한 레이어를 닫고 버블을 멈춤)입니다.

**스냅숏은 팝오버 레이어를 실행할 수 없습니다.** Rust 선택기는 패널의 절대 위치 지정 *형제*로 렌더링됩니다. Vue는 자체 것을 텔레포트하며, 정적 미리 보기에서는 어느 쪽도 실행되지 않습니다. 그래서 아래 예제는 열린 선택기를 정적으로 그리기 위해 `add_menu_open: true`와 `add_highlight: 1`을 넘깁니다. TSX 쪽의 선택기는 실제 팝오버입니다. "Add condition"을 눌러 같은 프레임을 보십시오.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

Rust 카드는 빈 패널을 선택기가 열린 채로, 두 번째 필드가 강조된 채로 그립니다. TSX 카드는 선택기가 닫힌 빈 상태로 시작하고, 클릭하면 엽니다. Rust 전용 상태가 하나 더 있습니다. 한 번에 하나의 행 팝업만이며, `open_row: Some(0)`이 첫 행의 값 컨트롤을 엽니다. Vue는 각 행이 자기 ref를 가지도록 허용합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**속성** — `FilterPanel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## 접근성

- 패널 루트는 `label`(`aria-label`)로 이름이 붙고("Ledger filters"), 시트가 읽는 `data-active` / `data-empty` 표시자를 지닙니다. 어느 것도 알려지지 않습니다.
- 각 행의 연산자 열은 "`<field label> — <panel label>`"로 이름이 붙는 `role="group"`이므로, 연산자 글리프는 해당 필드와 함께 읽힙니다. 각 연산자는 선택된 것에 `aria-pressed`를 지닌 실제 버튼이며, `aria-label`과 그에 맞는 `title`을 가집니다. 레이블은 글리프 이름이 아니라 실제 동작("contains", "at least")입니다.
- `[D]` Rust 쪽에서 `select` 필드의 정확 일치 쌍은 **equals / not equals**(= / ≠)로 그려지고 이름이 붙는데, Vue는 퍼지 쌍의 글리프와 단어(≈ "fuzzy match")를 끼워 넣습니다. `condition_matches`와 일치하는 쪽은 tairitsu 형태이므로, Vue의 문구를 기준이 아니라 편차로 다루십시오.
- 제거 동사는 `aria-label` / `title`이 "Remove condition"인 버튼입니다. 같은 필드에 여러 조건을 렌더링한다면 행 맥락에 필드 이름을 더하십시오("Remove condition: Name, contains banana"). 기본 레이블은 형제들을 구별하지 못합니다.
- 추가 동사는 살아 있는 `aria-expanded`와 `data-state`를 가진 `aria-haspopup="menu"`이고, 그 선택기는 "Choose a field to add"로 이름이 붙은 `role="menuitem"` 버튼들의 `role="menu"`입니다. 포커스는 트리거에 머물고 화살표가 하이라이트를 옮깁니다. 자체 선택기를 렌더링하는 호스트는 이 로빙 패턴을 미러링해야 합니다.
- 고정 행에는 제거 동사가 없으므로 사용자가 그 필드를 뺄 수 없습니다. 행의 값 컨트롤이 유일한 동사입니다. 상태가 분명하지 않다면 레이블이나 힌트로 밝히십시오.
- 선언되지 않은 키의 행은 무반응입니다. 편집할 대상이 선언되어 있지 않으므로 연산자 버튼과 컨트롤이 `disabled`입니다. 다만 제거할 수는 있습니다.

## 관련 컴포넌트

- [FilterBar](./filter-bar.md) — 이 패널을 인라인으로 또는 팝오버 안에 담는 띠입니다.
- [FilterTrigger](./filter-trigger.md) — 이 패널을 대화 상자로 담는 헤더 버튼입니다.
- [FilterChip](./filter-chip.md) — 알려진 옵션 집합 하나를 위한 패싯 대안입니다.
- [SearchTrigger](./search-trigger.md) — 필터 버튼 옆에 놓이는 키워드 쌍둥이입니다.
