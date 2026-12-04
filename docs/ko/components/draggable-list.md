---
title: DraggableList 드래그 가능 리스트
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList 드래그 가능 리스트

`HkDraggableList`는 재정렬 가능한 리스트입니다: `role="list"` 행 칼럼으로, 각 행은 앞쪽 가장자리의 그립 핸들과 끝쪽 액션 레인을 지니며, 누르고 움직이면 스스로 순서를 애니메이션하는 대신 호스트에 새 순서를 건넵니다. 제스처(임계값, 유령, 플레이스홀더 마커, 클릭 가드)와 마크업을 소유하고, 행 순서는 호스트의 배열로 남습니다.

- 사용자가 바꿀 수 있는 순서를 객체가 지닐 때 사용하십시오 — 팩터 사다리, 저장된 뷰의 칼럼 순서, 작업 큐입니다. 아무도 재정렬하지 않는 리스트에는 [ListRow](./list-row.md)나 [Table](./table.md)가 더 단순하고, 2차원으로 재정렬되는 타일 그리드에는 [DraggableGrid](./draggable-grid.md)를 쓰십시오.
- 컴포넌트는 **자기 prop을 결코 재정렬하지 않습니다**. `reorder(fromIndex, toIndex)`는 요청입니다: 호스트가 자기 배열에 적용해 새 배열을 되돌려 넘기므로, 모든 재정렬이 하나의 되돌릴 수 있는 쓰기입니다.
- 리스트 위의 필터는 [FilterBar](./filter-bar.md)나 [FilterTrigger](./filter-trigger.md)에 속하며, 이 페이지는 리스트만 다룹니다.

## 임포트

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `DraggableList(DraggableListProps { … })`이며, `DraggableListItem::new(key, content)`(에 `.with_actions(…)`)로 만들어 공급합니다. `rsx!` 안에서 `items`, `locked_keys`, `class`는 생략할 수 있고, 두 드래그 prop은 `Option`이며 기본은 "정착"입니다.

## 행, 키, 드래그 생애 주기

항목은 `{ key, locked?, … }`입니다: `key`는 행의 정체성(패치 키이자 이벤트 핸들러가 보고하는 것)이고, `locked`는 받아들여지지만 결코 읽히지 않습니다 — 잠금은 오직 `lockedKeys`로만 표현됩니다. 행 본문과 액션 레인은 `item`과 `actions` 슬롯(각각 `{ item, index, locked }`)에서 옵니다. 행은 `role="list"` 안의 `role="listitem"`이고, 리스트의 접근 가능한 이름은 `label`(`aria-label`)입니다. 그것이 없어도 리스트는 여전히 리스트이며, 다만 이름이 없을 뿐입니다.

드래그는 세 가지 보이는 것을 고정합니다. **소스 행**은 `data-dragging="true"`(흐려짐), 루트는 제스처가 살아 있는 동안 `data-dragging=""`, **플레이스홀더 아래의 행**은 소스 위에 있으면 `data-placeholder="before"`, 아래에 있으면 `after`를 지닙니다 — 그 가장자리가 행이 옮겨질 틈입니다. 잠긴 행은 `data-locked="true"`가 되고 그립을 숨기며(`data-hidden`), 레인은 예약된 채로 남겨 콘텐츠 칼럼이 정렬을 유지합니다. 모든 행이 잠기면 루트가 `data-all-locked="true"`를 지니고 시트가 레인을 접습니다 — 재정렬할 수 없는 리스트는 아무것도 하지 않는 그립을 보여 주지 않아야 합니다.

순서는 호스트의 쓰기에서만 바뀝니다: `reorder(from, to)`는 놓을 때 발생하며, 플레이스홀더가 소스 행에서 벗어났을 때만입니다.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**드래그 자체는 Rust 카드에 보여 줄 수 없습니다.** 미러에는 포인터 엔진이 없습니다: TSX 행을 드래그하면 호스트가 `reorder`를 적용했기 때문에 리스트가 재정렬됩니다. Rust 카드는 같은 리스트의 정착된 스냅샷이며, 그 `rsx!`는 제스처를 결코 실행하지 않습니다. Rust 쪽은 prop에서 드래그의 *상태*를 그리므로(아래) 정적 미리보기가 전부입니다.

## Rust 형태: 엔진이 아니라 상태 미러

`DraggableList`는 `HkDraggableList`가 드래그 중간에 렌더링하는 것과 같은 DOM을 렌더링하지만, 제스처가 아니라 prop에서 렌더링합니다. `dragging_index`는 Vue의 `drag.fromIndex`, `placeholder_index`는 `drag.placeholderIndex`이고, `placeholder_index`를 설정하지 않으면 Vue의 기본값이 유지됩니다: 플레이스홀더는 소스 행에서 시작합니다. Vue가 DOM 측정으로 관찰하는 모든 지점이 여기서는 콜백이거나 순수 함수입니다 — `on_drag_start`는 행의 누름에서, `on_drag_over`는 포인터가 들어간 행에서(브라우저 자체의 히트 테스트), `draggable_list_placeholder_for`는 호스트가 공급한 측정된 중간점에서 Vue의 중간점 탐색을 다시 실행합니다. 포인터 캡처, 복제된 유령(`div.hk-draggable-list-ghost`는 렌더링되지 않습니다 — 시트 규칙이 등록되어 있어, 그 클래스를 옵트인한 호스트 오버레이는 똑같이 그려집니다), 5px 무장 히스테리시스(`draggable_list_armed`), 300ms 클릭 삼킴(`draggable_list_swallow_click`, 호스트가 유지하는 타임스탬프와 함께)은 호스트의 것입니다. 아무것도 저장하지 않는 미러에는 그 어느 것도 살 수 없기 때문입니다.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

두 번째 Rust 리스트는 TSX 카드가 드래그로만 닿을 수 있는 상태입니다: 행 0은 흐려진 소스이고 행 2는 `data-placeholder="after"`를 씁니다. 두 카드 모두 **같은 정착된 리스트를 먼저** 보여 주고, Rust 쪽에서는 동등한 스냅샷이 전부이므로, 둘을 비교하는 독자는 첫 번째 TSX 리스트를 드래그해 두 번째 Rust 리스트를 관찰해야 합니다.

## 잠금, 핸들 레인, 호스트 맞춤 행

행이 무엇을 보여 줄 수 있는지 결정하는 세 가지입니다. `lockedKeys`는 유일한 잠금 채널이고(키로 일치합니다), 한 번에 세 표면을 바꿉니다: 행의 `data-locked`, 숨겨진 핸들, 전부 잠김 루트 마커입니다. `handle` 슬롯은 모든 행에서 기본 그립을 대체합니다 — 다른 글리프를 그리기 위해 넘기십시오, 핸들을 옮기기 위해서가 아닙니다. 핸들의 레인은 고정되어 행이 계속 정렬되기 때문입니다. `actions` 슬롯은 콘텐츠 옆의 레인에 렌더링되므로(절대 안이 아닙니다) 어떤 버튼을 지니든 행은 전체 폭 본문 하나를 유지하고, 잠긴 행도 여전히 액션을 지닐 수 있습니다.

`axis="horizontal"`은 행을 절대 줄바꿈 없는 하나의 행에 늘어놓고 오직 포인터 형상만 바꿉니다 — 무장이 빗변 대신 `|dx|`를 읽고, 유령이 두 축을 모두 따르며, 플레이스홀더가 가로 중간점을 비교합니다. role, 슬롯, 예약된 레인, 놓을 때 확정 계약은 두 축에서 동일합니다. `class`는 컴포넌트 자체 루트 클래스 뒤에 덧붙고, 콘텐츠 레인은 호스트가 스타일링합니다.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

끝 레인의 단위가 Rust에서는 항목별이고(`DraggableListItem::actions`) Vue에서는 컴포넌트 수준 슬롯 하나입니다. 모든 항목을 채우면 DOM은 바이트 단위로 동일하고, 하나도 채우지 않으면 Vue의 슬롯 없음 출력과 같으며, 섞인 경우 — Vue에서는 불가능합니다 — 는 주어진 곳에만 레인을 렌더링합니다. `axis`에는 Rust 대응물이 없습니다: 미러는 세로 리스트이고, 그 `handle` 슬롯이 모든 행의 단일 그립입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**속성** — `DraggableList`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## 접근성

- 루트는 `role="list"`, 모든 행은 `role="listitem"`입니다: 구조는 `label`이 이름을 붙이든 말든 알려지므로, `label`(예: "Panel order")을 넘기고 행 자체의 텍스트를 의미 있게 유지하십시오.
- 그립은 컨트롤이 아니라 그림입니다: role도, 이름도, tabindex도 없고 `aria-hidden` 장식입니다. 재정렬 제스처는 포인터 전용이므로 키보드 사용자는 이 컴포넌트에서 대응 수단이 없습니다. 순서가 중요할 때는 같은 순서 변경을 자체 컨트롤로 노출하십시오(`actions` 슬롯의 위로 / 아래로 버튼, 또는 다른 위젯의 드래그 핸들).
- 잠금 상태는 `aria-disabled`가 아니라 `data-locked`와 숨겨진 그립으로 표현됩니다. 잠금이 보조 기술에 닿아야 한다면 행 콘텐츠나 행 자체 컨트롤의 `aria-label`에서 말하십시오.
- 드래그에 대해 알려지는 것은 없습니다: 유령, 플레이스홀더 가장자리, 소스 흐림은 시각적 상태입니다. 재정렬이 조용히 완료되므로, 호스트가 결과를 알려야 합니다(정중한 라이브 영역, 또는 이동된 행 자체 컨트롤에 남는 포커스).

## 관련 컴포넌트

- [DraggableGrid](./draggable-grid.md) — 셀 행에 같은 제스처를 적용한 것으로, 추가 슬롯과 유령 행이 있습니다.
- [ListRow](./list-row.md) — 재정렬이 없을 때의 정적 행입니다.
- [Table](./table.md) — 이 리스트들이 공급하는 표 형식 컨테이너입니다.
- [FilterBar](./filter-bar.md) — 재정렬 가능한 리스트가 보통 아래에 놓이는 필터 행입니다.
