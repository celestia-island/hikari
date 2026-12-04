---
title: FilterTrigger 필터 트리거
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger 필터 트리거

`HkFilterTrigger`는 헤더 필터 어포던스입니다. 크롬 동작 사다리 위의 고스트 아이콘 버튼(넓은 화면에서 ghost/32, 좁은 화면에서 ghost/28)으로, 데스크톱의 팝오버와 모바일의 바텀 시트에 [FilterPanel](./filter-panel.md)을 고정시키고, 어떤 조건이든 값을 지니면 오른쪽 아래에 초록 점을 답니다. [FilterBar](./filter-bar.md)의 접힌 형제로, 같은 패널, 같은 상태지만 누군가 요청하기 전까지 페이지는 표시된 버튼 하나만 보여 줍니다.

- 필터가 페이지의 띠를 점유해서는 안 될 때 — 헤더 동작 행에서 검색 어포던스 옆 — 사용하십시오. 필드가 페이지의 주 상호작용일 때는 [FilterBar](./filter-bar.md)를 사용하십시오.
- 그 쌍둥이는 [SearchTrigger](./search-trigger.md)입니다. 같은 크롬 단계, 같은 모서리 점, 같은 단일 패널 상호작용에 글리프만 다릅니다. 페이지는 보통 둘 다 헤더 동작 행에 나란히 두며, 필터가 검색보다 앞입니다.
- 적용 의미론은 의도적입니다. **데스크톱에는 확인 버튼이 없고**(편집은 즉시 커밋되며 패널은 바깥 클릭으로 닫힙니다), **모바일에는 시트를 닫는 확인 버튼이 정확히 하나** 있습니다. 취소는 없으며, 조건을 지우려면 패널을 다시 열어 그 값을 비워야 합니다.

## 임포트

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

Rust 형태는 `FilterTrigger(FilterTriggerProps { … })`입니다. 패널의 prop(`fields`, `model_value`, `disabled`, `label`)에 자체 prop(`placement`, `narrow`, `open`)을 더해 받고, 패널의 세 제어 상태 쌍(`add_menu_open` / `add_highlight` / `open_row`와 그 핸들러)을 그대로 통과시킵니다. `rsx!` 안에서는 두 패널 입력(기본값은 비어 있음)을 제외한 모든 prop을 생략할 수 있습니다.

## 활성 점, 크롬 사다리 그리고 패널

점은 적어도 하나의 조건이 비어 있지 않은 값을 지닐 때 정확히 켜집니다. 페이지가 더 이상 선언하지 않는 필드의 조건도 포함되므로, 낡은 상태도 여전히 "이 페이지는 필터링되어 있다"로 읽힙니다. 이것은 동사가 아니라 표시입니다. 모서리 배지의 점 형태(`success` 톤, 오른쪽 아래, 1px 오프셋)에 있고, `aria-hidden`이며, 아무것도 가로채지 않습니다.

버튼의 단계는 공유 크롬 사다리(넓게 `ghost/32`, 좁게 `ghost/28` — 검색 및 설정 버튼과 같은 단계)이므로 헤더 묶음이 한 행으로 읽힙니다. Rust `narrow` prop이 자기 쪽에서 바꾸는 것은 그 단계뿐입니다. 미러는 `narrow`를 크롬 단계 **그리고** 모바일 확인 푸터에 씁니다. Vue는 후자를 `useBreakpoint()`에서 도출합니다.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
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
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

두 카드 모두 점이 켜진 닫힌 트리거를 보여 줍니다. TSX 카드는 클릭하면 실제 팝오버를 엽니다. Rust 카드는 `open` prop이 말하는 것만 렌더링합니다. 여기서 팝오버/패널은 상호작용이 아니라 상태입니다.

## 하나의 제어 `open`, 두 가지 발자국

Vue는 `open`을 로컬 ref에 두고 같은 boolean을 팝오버에 넘깁니다. Rust 형태는 `open`을 prop으로 받고 `on_open_change`를 발생시키므로, 호스트는 boolean 하나를 트리거와 레이어 양쪽에 배선합니다. 패널 자체의 제어 상태는 그대로 따라갑니다(`on_value_change`가 상태 쓰기이며, 데스크톱에서처럼 즉시 발생합니다).

`open` 프레임은 폼 팩터에 따라 다릅니다. 좁은 발자국에서는 레이어가 단일 기본 "Apply" 버튼이 달린 푸터를 지니고, 적용이 시트를 닫습니다. 편집은 이미 커밋되어 있습니다. 넓은 발자국에는 푸터가 전혀 없습니다.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

두 Rust 트리거는 각 발자국에서 열린 같은 패널입니다. 왼쪽은 넓은 쪽(푸터 없음)이고, 오른쪽은 `narrow`(ghost/28 버튼과 적용 푸터)이며 열린 패널이 프레임 안에 남도록 기준점 위에 배치되었습니다. TSX 카드는 닫힌 채로 시작합니다. 깔때기를 눌러 넓은 열린 프레임을 보십시오. 발자국이 언제 좁아지는지는 Vue 런타임만 알기 때문에, 모바일 푸터는 prop 없이 그쪽에 나타납니다. 그것이 TSX 카드가 데스크톱 미리 보기에서 보여 줄 수 없는 유일한 형태입니다.

`aboveChrome`은 Vue 전용 prop입니다(`isNative()` 호스트가 전달합니다). 패널을 창 캡션 띠 위로 들어 올립니다. Rust 레이어는 `filter_popup_layer_style`이 트리거 자체의 `position: relative`에 대해 배치하는 절대 위치 body이므로 캡션 띠를 인지하지 못하고 그런 prop도 받지 않습니다.

## 비활성화, 배치 그리고 호스트가 소유하는 것

`disabled`는 트리거 버튼, 적용 푸터 버튼, 그리고 패널 안의 모든 컨트롤(패널 자체도 `disabled`입니다)에 닿습니다. 상태가 여전히 활성이면 트리거는 점을 유지합니다. 필터링된 페이지의 비활성 필터 버튼도 페이지가 필터링되어 있음을 여전히 말해야 하기 때문입니다.

`placement`는 기준점 관계입니다(양쪽 모두 기본값 `bottom-end`). Rust 레이어는 인라인 기하입니다. 측정도, 자동 뒤집기도, 뷰포트 클램프도, 외부 클릭 닫기도 없습니다. 호스트가 해제를 소유하고(바깥 클릭, Escape, 라우트 변경) 트리거가 하단 띠에 있으면 `Top*` 배치를 넘깁니다. Vue는 이 모두를 팝오버 런타임에서 얻습니다.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

비활성화된 트리거: 버튼이 `disabled`를 지니고, 그 안의 패널은 무반응이며, 활성 상태는 여전히 점을 켭니다. Rust 카드가 정확히 그것을 보여 줍니다(비활성, 점 켜짐). TSX 카드는 아직 아무것도 활성이 아닌 비활성 상태입니다. TSX 카드에서 눌러도 아무것도 열리지 않으며, 그것이 비활성 계약의 전부입니다.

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
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**속성** — `FilterTrigger`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## 접근성

- 트리거는 `label`("Filters")로 레이블이 붙은 실제 버튼이며, `aria-haspopup="dialog"`와 살아 있는 `aria-expanded`를 지닙니다. 페이지에 필터 표면이 둘 이상 있다면 무엇을 필터하는지 말하는 이름을 넘기십시오.
- 활성 점은 `aria-hidden` 장식입니다. 페이지가 다른 곳에서 말하지 않는 한 접근성 트리 어디에도 "필터가 활성이다"라고 말하는 것이 없습니다. 트리거 레이블의 활성 개수 힌트나 리스트 자체의 "showing N of M" 줄이 그것을 대신합니다.
- 헤더 동작 행은 고정된 순서를 유지합니다. 생성 동작, 그다음 필터 버튼, 그다음 검색 어포던스입니다. 그래서 두 진입점이 페이지 사이에서 자리를 바꾸지 않습니다. 그 순서는 이 컴포넌트가 아니라 페이지 크롬에 속합니다.
- 데스크톱에서는 패널이 바깥 클릭으로 닫히고 즉시 커밋되므로 알릴 확인 버튼이 없습니다. 모바일에서는 단일 적용 버튼이 닫는 동사입니다. 취소 버튼을 추가하지 마십시오. 그것이 없는 것이 설계입니다.
- 패널 자체는 [FilterPanel](./filter-panel.md)이며 그 페이지의 접근성 계약(레이블이 붙은 연산자 그룹, 눌림 상태, 선택기의 메뉴 패턴)을 따릅니다.
- Rust 레이어에는 포커스 관리가 없습니다. 호스트가 열릴 때 포커스를 패널 안으로 옮기고, 닫힐 때 트리거로 돌려놓아야 하며, Escape에서 닫아야 합니다.

## 관련 컴포넌트

- [SearchTrigger](./search-trigger.md) — 쌍둥이 어포던스: 같은 크롬 단계, 같은 점, 조건 대신 키워드 패널입니다.
- [FilterPanel](./filter-panel.md) — 이 트리거가 보여 주는 조건 행입니다.
- [FilterBar](./filter-bar.md) — 필터가 자기 행을 가질 만할 때의, 항상 보이는 띠입니다.
- [FilterChip](./filter-chip.md) — 헤더 동작 옆 패싯 띠를 위한, 단일 패싯의 칩 트리거입니다.
