---
title: DraggableGrid 드래그 가능 그리드
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid 드래그 가능 그리드

`HkDraggableGrid`는 재정렬 가능한 그리드입니다: 셀들의 행으로, 각 셀은 그립과 본문이며, 누르고 움직이면 셀이 실제 셀 슬롯, 행의 추가 슬롯, 또는 마지막 너머의 유령 행으로 떨어집니다. 목록 형제처럼 제스처와 마크업을 소유하며 호스트가 배열을 소유합니다 — `reorder(from, to)`는 변형된 그리드가 아니라 주소를 보고합니다.

- 객체가 사용자가 재배치할 수 있는 모자이크에 있을 때 사용하십시오 — 대시보드 타일, 갤러리 프레임, 고정 보드입니다. 한 칼럼이면 리스트인 [DraggableList](./draggable-list.md)를, 재정렬이 없는 그리드면 [Masonry](./masonry.md) 또는 [Table](./table.md)를 쓰십시오.
- 행은 들쭉날쭉합니다: `rows`는 `GridItem[][]`이며 행마다 다른 개수를 지닐 수 있습니다. 셀은 `{ key, … }`이고 `key`는 패치와 드래그 페이로드 모두에서 셀의 정체성입니다.
- **추가 슬롯은 계약의 일부입니다.** 드롭은 행의 마지막 셀 바로 다음에 떨어지거나(행이 추가합니다), 마지막 실제 행 뒤의 유령 행에 떨어질 수 있습니다(호스트가 놓기로 한 곳에 새 행이 나타납니다).

## 임포트

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

Rust 형태는 `DraggableGrid(DraggableGridProps { … })`이며, `DraggableGridItem::new(key, content)`로 만들어 `Vec<Vec<…>>`에 넣어 공급합니다. `rsx!` 안에서 선택적인 플래그는 두 드래그 prop뿐이며 — `rows`, `locked_keys`, `class`도 생략할 수 있습니다.

## 셀, 주소, 드롭 공간

주소는 `{ row, col }`입니다. **실제 셀**은 `col < row_len`이고, 행의 **추가 슬롯**은 `col == row_len`, **유령 행**은 `row == len(rows) && col == 0`입니다. 처음 둘은 포인터가 만들 수 있는 것이고, 셋째는 가득 찬 행이 플레이스홀더를 우회시킨 뒤에만 나타납니다 — 정원(`MAX_COLS = 3`)에 차 있고 소스를 담지 않은 행은 플레이스홀더를 다음 행의 첫 슬롯으로 밀어냅니다.

마커: 소스 셀은 `data-dragging="true"`가 되고 루트는 `data-dragging=""`을 지닙니다. 플레이스홀더 셀은 왼쪽 가장자리를(`data-placeholder="before"`), 그것이 떨어지는 다음 행은 오른쪽 가장자리를(`data-placeholder-row="after"`) 그리고, 유령은 단일 대상 셀과 함께 `.hk-draggable-grid-row-phantom`으로 렌더링됩니다. 각 행은 `data-cols`와 `--hk-grid-cols` 커스텀 속성(최소 1이므로 빈 행도 읽힙니다)을 지닙니다.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**드래그는 스냅샷에서 실행될 수 없습니다.** 마우스로 TSX 셀을 움직여 보십시오: 플레이스홀더가 포인터를 따르고, 행 끝의 추가 슬롯에 도달할 수 있으며, 드롭이 `reorder`에 닿습니다. Rust 카드는 같은 그리드를 정착된 상태로 렌더링하며, 그 prop은 대신 드래그 중간 프레임을 설명하고(다음 절), `rsx!`에서 제스처를 시작하는 것은 없습니다.

## Rust 형태: 키에서 주소로, prop에서 상태로

미러의 드래그는 `dragging_key`(셀 키로, 행 우선 첫 주소로 해석됩니다)와 `placeholder`(`DraggableGridAddress`)입니다. `placeholder`를 생략하면 소스 주소가 유지되며, 이는 Vue가 누름 시점에 갖는 값입니다. `on_drag_start`는 셀의 누름에서 발생해 `DraggableGridDrag { from, key }`를 보고하고, `on_drag_over`는 포인터가 들어간 셀을, `on_drop`은 `DraggableGridDrop { from, to }` — Vue의 `reorder`가 발생시키는 것과 같은 쌍 — 를 보고하며, `on_drag_end`가 제스처를 닫습니다.

Vue가 측정하는 모든 것이 여기서는 산술입니다: `draggable_grid_row_for`는 행 중간점을 따라가고, `draggable_grid_col_for`는 행의 셀 중간점을 따라가다 추가 슬롯(`cell_mids.len()`)으로 대체되며, `draggable_grid_full_row_redirect`가 정원 규칙을 옮기고, `draggable_grid_address_in_bounds`가 호스트가 공급한 플레이스홀더가 드롭 대상이 되기 전에 게이트합니다. 유령, 포인터 캡처, 줌 나눗셈, 프레임 스케줄링은 호스트의 것입니다. 미러는 `div.hk-draggable-grid-ghost`의 시트 규칙은 렌더링하지만 그 노드는 렌더링하지 않습니다.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

두 번째 Rust 그리드는 펼쳐진 상태의 유령 행입니다: 플레이스홀더가 두 실제 행 너머인 `(2, 0)`에 있어 `.hk-draggable-grid-row-phantom`이 그리드 아래에 렌더링됩니다. TSX prop으로는 그 프레임을 요청할 수 없고, TSX 카드는 마지막 행 너머로 드래그해야만 거기에 닿습니다.

## 채움, 추가 슬롯, 형상 헬퍼

행은 셀 수대로 채워집니다: 셋, 둘, 하나의 행 — 들쭉날쭉한 모양은 직접 만드는 것이며, 시트의 `--hk-grid-cols`가 각 행의 늘어남을 정직하게 유지합니다. 추가 슬롯은 합법적인 드롭 대상이지만 **셀이 아니므로**, 선형 API를 위해 그리드를 평탄화하는 호스트는 간격(stride)을 추측하는 대신 `draggable_grid_linear_index`(슬롯에는 `None`을 반환합니다)와 `draggable_grid_address_at`(같은 들쭉날쭉한 행에 대한 역함수)을 써야 합니다.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

빈 행도 칼럼 하나는 차지하고(`draggable_grid_col_count`) 따라서 삽입 마커와 `flex-basis`가 행을 읽히게 유지합니다. 빈 행은 선형 인덱스도 소유하지 않으므로 `draggable_grid_address_at(&[[], [a]], 0)`은 `(1, 0)`입니다. `handle` 슬롯은 모든 셀에서 그립을 대체하고, `class`는 루트에 덧붙습니다. 여기에는 축 선택이 없습니다 — 그리드에는 축이 둘이니까요.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**속성** — `DraggableGrid`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## 접근성

- 그리드는 **순수한 시각적 레이아웃**입니다: `role`도, `aria-label`도 없고, 셀은 그립으로 그림을 지닌 평범한 `div`입니다. 스크린 리더는 DOM 순서로 셀 내용만 보고 다른 것은 보지 않습니다. 따라서 셀 순서가 의미를 담는다면 이 컴포넌트에 의존하지 말고 자체 마크업(중첩 리스트, 레이블 붙은 컨트롤)으로 반영하십시오.
- 그립은 role도 tabindex도 없는 장식이고 재정렬 제스처는 포인터 전용입니다. 재정렬이 편의가 아니라 요구 사항이라면, 셀 콘텐츠에 키보드 경로를 제공하십시오 — 위/왼쪽/오른쪽/아래 버튼, "move" 메뉴, 또는 순서 지정 select 같은 것입니다.
- 잠긴 셀(`lockedKeys`)은 `data-locked`와 숨겨진 그립으로만 표시되며, 상태는 보조 기술에 닿지 않습니다. 셀 자체의 콘텐츠에서 말하거나, 셀의 키보드 이동 컨트롤도 함께 비활성화하십시오.
- 드래그는 아무 알림도 만들지 않습니다 — 흐림, 가장자리, 유령은 시각적입니다. 재정렬이 작업의 일부라면 라이브 영역에서 드롭을 알리고, 포커스는 이동된 셀 안의 컨트롤에 유지하십시오.
- 행 정원을 3으로 고정하는 것은 의미론이 아니라 레이아웃 관례입니다: `MAX_COLS`보다 많은 셀을 담은 행은 다음 행 추가로 넘길 수 없고, 유령 우회는 그 행에서는 결코 발생하지 않습니다.

## 관련 컴포넌트

- [DraggableList](./draggable-list.md) — 한 칼럼 형제로, 리스트가 접힌 그립 레인으로 바꾸는 잠금 표시를 지닙니다.
- [Masonry](./masonry.md) — 타일이 결코 움직이지 않을 때의 정적 모자이크입니다.
- [Table](./table.md) — 표 형식 데이터를 위한 행 컨테이너입니다.
- [FilterBar](./filter-bar.md) — 보드나 명단 위의 스트립입니다.
