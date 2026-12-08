---
title: 드래그 레이어
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer`(Vue)와 `DragLayer`(Rust)는 크레이트 경계의 양쪽에 있는 같은 컴포넌트입니다: 드래그가 진행 중일 때만 그려지는 고정 전체 뷰포트 오버레이로, 포인터를 중심으로 한 플로팅 미리보기 카드에 선택적인 가운데 정렬 "Drop here" 힌트가 더해진 것입니다. prop 표면은 양쪽 모두 같은 다섯 필드(`dragItem` / `drag_item`, `position`, `isDragging` / `is_dragging`, `showDropZones` / `show_drop_zones`, `class`)이며, 어느 쪽도 제스처를 소유하지 않습니다: 호스트가 좌표와 플래그를 계산해 넘기고, 레이어가 그것을 그립니다.

- 제자리에서 자체 드래그 피드백을 그리는 재정렬 가능한 리스트는 [HkDraggableList](./draggable-list.md)입니다 — 누름, 임계값, 유령, 삽입 마커를 스스로 소유하므로 플로팅 카드가 필요 없습니다.
- 드롭이 실제 셀 슬롯이나 추가 행에 떨어지는 그리드는 [HkDraggableGrid](./draggable-grid.md)입니다; 그 마커 계약이 이 레이어가 요구하는 좌표를 대체합니다.
- 드래그 시각화가 아니라 배치가 필요할 때는 [HkFloatingLayer](./floating-layer.md)가 포인터 투과·뷰포트 고정 띠입니다 — 미리보기 카드도, 드래그 플래그도 없는 같은 레이어링 개념입니다.

## 가져오기

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `DragLayer(DragLayerProps { … })`이며 모든 필드에 기본값이 있으므로 `rsx!` 안에서 모든 prop을 생략할 수 있습니다. Vue 형태는 같은 필드를 Vue 표기로 받습니다: `dragItem`, `isDragging`, `showDropZones`는 `drag_item`, `is_dragging`, `show_drop_zones`의 캐멀 형태이고, 아이템 자체의 필드는 Rust의 `id`, `label`, `item_type`에 대응하는 `id`, `label`, `itemType`입니다.

## 미리보기 카드와 위치

플래그가 켜지고 아이템이 주어지면, 그 아이템은 하나의 카드가 됩니다: 첫 줄에 `label`, 그 아래에 `itemType`이 오며 둘 다 14px과 12px의 평범한 텍스트입니다. 카드는 `position` 쌍으로 배치되어 노드에 `left: {x}px; top: {y}px`로, 그리고 자체적인 `translate(-50%, -50%)`와 함께 기록되므로, 그 쌍은 카드의 왼쪽 위 모서리가 아니라 카드가 매달리는 포인터 지점입니다. 양쪽 모두 좌표를 그대로 기록합니다 — 레이어는 포인터를 읽지도, 행을 측정하지도, 아무것도 변환하지도 않으므로, 뷰포트 픽셀을 계산하는 호스트는 뷰포트 픽셀을 넘깁니다.

`id`는 호스트의 장부 필드입니다; 아이템에 실려 다닐 뿐 결코 그려지지 않습니다. 카드에는 페이드 앤 스케일 진입 애니메이션(150ms)이 있는데, 아래 스냅숏은 그것을 보여 줄 수 없고 실제 제스처는 드래그 시작마다 한 번씩 그 비용을 치릅니다.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

카드는 정지 프레임입니다: 스냅숏은 플래그가 이미 켜진 상태로 레이어를 마운트하므로 좌표는 고정이고 아무것도 포인터를 따라가지 않습니다.

## 드롭 힌트

`showDropZones`는 같은 오버레이 안에 두 번째 블록을 더합니다: 점선 "Drop here" 박스 하나를 담은 전체 인셋 영역 컨테이너로, 자체 인라인 스타일로 가운데 정렬되고 기본 색의 점선 테두리와 옅은 틴트, 호버 규칙을 지닙니다. 그 박스는 **존재 힌트이지 드롭 대상이 아닙니다** — 오버레이 루트가 `pointer-events: none`이므로 박스는 포인터에 무력하고 시트 자체의 `:hover` 규칙은 결코 발동할 수 없습니다. 실제 드롭 대상이 필요한 호스트는 이 레이어 바깥에서 그것을 구현하고 연결합니다.

힌트의 문구는 prop이 아닌 유일한 문자열이며, 양쪽이 그것을 다르게 채웁니다: Vue는 카탈로그 키 `hikari::dragLayer.dropHere`를 읽으므로 힌트가 페이지의 로케일을 따르고, Rust는 리터럴 `"Drop here"`를 씁니다. Rust 쪽도 맞춰야 한다면 번역된 문장을 직접 복사본으로 넘기거나, 힌트를 끄고 유효한 대상을 직접 알리십시오.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## 스위치와 클래스 훅

컴포넌트 전체는 두 겹의 조건문입니다: `isDragging`이 오버레이를 게이트하고, `dragItem` / `showDropZones`가 그 안의 두 블록을 게이트합니다. 따라서 페이지는 레이어를 무조건 마운트해도 드래그가 실행되지 않는 동안 아무 비용도 치르지 않습니다 — Vue는 `null`을, Rust는 `VNode::empty()`를 반환하며 어느 쪽도 래퍼를 내보내지 않습니다. `class`는 고정 루트 자체의 클래스 목록(`hk-drag-layer`)에 덧붙으며 호스트 훅입니다: Vue 쪽은 빈 문자열일 때 덧붙이는 대신 버리고, Rust 쪽은 뒤따르는 공백과 함께 덧붙이지만, 어느 차이도 눈에 보이지 않습니다.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## 떨어진 미리보기와 표면 안 피드백

이 컴포넌트의 호출 지점 대부분을 대체한 한 쌍은 피드백을 소스 표면 **안에** 그립니다: 흐려진 행, 삽입 가장자리, 유령 행이 행 자체의 `data-dragging`과 `data-placeholder` 속성으로 구동됩니다. 그 컴포넌트들은 픽셀이 아니라 중간점을 측정하므로, 호스트는 좌표 쌍이 아니라 인덱스를 넘깁니다.

새로운 한 쌍이 페이지에 주지 않는 것은 리스트에서 떨어진 미리보기입니다. 페이지가 정말로 그것을 필요로 한다면 이것이 그에 대한 제공 형태입니다 — 그리고 카드는 의도적으로 얇습니다: 두 줄의 텍스트에 상호작용은 없는데, 제스처에 관한 흥미로운 모든 것이 호스트에 남기 때문입니다. 미러된 유령 클래스(`hk-draggable-list-ghost` 또는 `hk-draggable-grid-ghost`)를 옵트인한 호스트 제작 오버레이는 Vue 런타임과 같은 시트 규칙으로 그려지며, 그것이 다른 지원되는 답입니다.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## 접근성

- 오버레이는 아무것도 알리지 않습니다. role도, 라이브 영역도, 포커스도 없는 평범한 `div`와 텍스트의 고정 레이어이므로, 스크린 리더 사용자는 드래그가 시작될 때도, 끝날 때도 아무것도 배우지 못합니다.
- 힌트는 `pointer-events: none` 레이어 안의 장식 텍스트입니다: 버튼도 아니고, 포커스 가능하지도 않고, 대상으로 알려지지도 않습니다. 드롭이 유효하다는 것을 전달하는 데 그것에 의존하지 마십시오.
- 어느 쪽도 키보드로는 닿을 수 없고, 카드의 두 줄은 사용자가 레이어 안으로 탐색해야만 읽히는데 보통은 그렇게 할 수 없습니다.
- 제스처를 호스트가 소유하므로 접근 경로도 호스트가 소유합니다: 드래그 시작과 드롭 결과를 자체 라이브 영역에서 알리고, 순서가 중요한 곳마다 키보드 대안(이동 버튼, 재정렬 메뉴)을 제공하십시오.
- 같은 한계가 표면 안 한 쌍에도 적용됩니다 — 그들의 그립은 장식이고 재정렬은 포인터 전용입니다 — 따라서 그쪽으로 옮기는 것은 표면을 좁히지만 그 자체로 키보드 경로를 주지는 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**속성** — `DragLayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 관련 컴포넌트

- [HkDraggableList](./draggable-list.md) — 표면 내부 드래그 피드백을 갖춘, 현재의 재정렬 가능 리스트입니다.
- [HkDraggableGrid](./draggable-grid.md) — 추가 슬롯과 유령 행이 있는, 현재의 재정렬 가능 그리드입니다.
- [HkFloatingLayer](./floating-layer.md) — 미리보기 카드가 없는, 포인터 투과·뷰포트 고정 크롬입니다.
- [HkDragDropTree](./drag-drop-tree.md) — 실제 드롭 대상을 지닌 Rust 트리 재정렬 표면입니다.
