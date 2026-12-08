---
title: 드래그 앤 드롭 트리
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree`(Vue)와 `DragDropTree`(Rust)는 크레이트 경계의 양쪽에 있는 같은 레거시 트리 재정렬 표면입니다: 행들로 이루어진 `div.hk-drag-drop-tree`(`div.hk-drag-node`, 각각 `⋮⋮` 핸들, 제목, 한 단계 더 깊이 중첩된 자식들을 지님)과, 행 사이를 누르고 놓는 동작이 하나의 `DropEvent`로 바뀌는 것입니다. 양쪽 모두 **같은 마우스 기반 상태 기계**를 실행합니다 — 누름은 `mousedown`에서 기록되고, 5px 임계값을 지나면 준비되고, 포인터 아래에서 행별로 강조되며, 놓을 때 커밋됩니다 — 그리고 어느 쪽도 네이티브 HTML5 드래그 앤 드롭을 쓰지 않습니다. prop 표면은 같은 일곱 필드(`data`, `draggable`, `dropAllowed` / `drop_allowed`, `class`, 그리고 세 제스처 콜백 `allowDrag` / `allow_drag`, `allowDrop` / `allow_drop`, `onDrop` / `on_drop`)이며, 양쪽 모두 그 주변의 같은 어휘(`DropTarget`, `DropEvent`, `DropPosition`, `DRAG_ARM_PX`, 그리고 순수 규칙 `dragPressArmed` / `drag_press_armed`, `dragLeaveAction` / `drag_leave_action`, `dragDropMoves` / `drag_drop_moves`)를 내보냅니다.

- **이것은 마우스 제스처지 네이티브 HTML5 드래그가 아닙니다.** 어느 쪽의 행도 `draggable` 속성을 갖지 않습니다; 재정렬은 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup`에 묶여 있습니다("제스처" 참조). 네이티브 드래그 상호 운용, 브라우저의 드래그 이미지, 터치 재정렬은 사용할 수 없습니다 — Rust 쪽의 L88 재바인딩에서 문서화된 결과이며 미러가 충실히 지키고 있습니다.
- 이 트리는 **뷰에 재정렬 알림을 더한 것**이지 데이터 변경자가 아닙니다: 절대 `data`를 다시 쓰지 않습니다. 이동을 적용하고 다시 렌더링하는 것은 호스트입니다.
- 재정렬 없는 평범한 트리는 [Tree](./tree.md)를, 레거시 노드 마크업은 [TreeNode](./tree-node.md)를, 같은 문법의 평평한 리스트는 [HkDraggableList](./draggable-list.md)를 사용하십시오 — `DRAG_ARM_PX`가 따르는 것은 바로 그쪽의 준비 거리 규칙입니다.

## 가져오기

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `DragDropTree(DragDropTreeProps { … })`입니다. `rsx!` 안에서는 `data`를 제외한 모든 prop을 생략할 수 있습니다: `draggable`과 `drop_allowed`의 기본값은 `true`, 세 콜백의 기본값은 `None`입니다. `DragTreeNodeData`는 `#[define_props]` 구조체이며 기본값이 모두 비어 있어, `item_key`와 `title`만 필요하다면 `..Default::default()`가 동작합니다. 재귀적인 행 렌더러는 Rust 쪽에서 비공개입니다(`RenderDragNode`, 공개 표면의 일부가 아님); Vue 쪽도 같은 방식으로 내부 클로저를 통해 행을 렌더링하므로, 어느 쪽도 호스트에게 행 조립을 요구하지 않습니다.

## 제스처

재정렬은 **두 단계** 제스처며, 양쪽 모두 같은 두 개의 게이트를 실행합니다:

1. **준비** — 행 위의 `mousedown`은 누름을 *기록*할 뿐입니다(키, `clientX`, `clientY`). 포인터가 `DRAG_ARM_PX`(5px, 엄격히 5보다 큼 — `dragPressArmed` / `drag_press_armed`가 그 규칙이고, `HkDraggableList`가 실행하는 `Math.hypot(...) <= ARM_PX` 조기 반환과 같음)를 지나 움직이기 전에는 드래그가 공표되지 않습니다. 준비는 그 행의 `mousemove` **또는** `mouseenter`에서 발생합니다. 빠른 플릭은 move 이벤트가 소스 행에 닿기 전에 그 행을 떠나 버릴 수 있기 때문입니다. 소스 키는 언제나 대기 중인 누름에서 오며, 포인터가 들어간 행에서 오지 않습니다. 바로 그 순간에야 유령이 뜨고, 끌려가는 키가 기록되며, `allowDrag`가 `(key, true)`와 함께 한 번 발생합니다 — 거부권이 아니라 알림입니다.
2. **커밋** — 누름이 시작된 행 위에서 놓는 것은 CLICK이지 재정렬이 아닙니다(`dragDropMoves` / `drag_drop_moves`는 `from == to`를 거부합니다. 헤더 피커의 재정렬 규칙이 적용하는 것과 같은 거부입니다). 그리고 이때는 emit **없이** 제스처를 물러냅니다. 다른 행 위에서 놓으면 `allowDrop`을 발생시킨 뒤 `DropEvent`를 실어 `onDrop`을 발생시키며, 어느 쪽이든 제스처를 물러냅니다.

행 위의 `mouseenter`는 그 행을 강조하고(`hk-drag-node-drag-over`), `drop_allowed`가 켜져 있는 동안 그 아래에 `div.hk-drop-line`을 그립니다; `mouseleave`는 강조를 지웁니다. 커밋하는 것은 주 버튼뿐이고, 행은 전파를 멈추므로 중첩된 행이 두 번째 드롭을 커밋할 수 없습니다.

표면을 떠나는 것은 `window pointerup` 대역(`dragLeaveAction` / `drag_leave_action`)입니다: 대기 중인 누름은 그대로 물러나고(준비된 것은 없었음), 준비된 드래그는 drag-over 대상이 탈출을 넘겨 살아남지 않는 한 물러납니다 — 이것이 OS 크롬 위에서의 놓기가 남긴 유령을 지우는 장치입니다. 루트의 `mouseup`은 트리 여백에 떨어진 놓기를 물러냅니다.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

스냅숏은 정지 프레임입니다: 행과 핸들은 그려지고, 어떤 핸들러도 실행되지 않았으므로 제스처 상태는 존재하지 않습니다.

## 드롭 위치, 그리고 드롭이 실제로 보고하는 것

`DropPosition`에는 세 값(`Before`, `After`, `Inside`)이 있고 `DropTarget`은 `{ targetKey, position }` / `{ target_key, position }`을 실어 나릅니다 — 하지만 커밋 경로는 양쪽 모두에서 내보내는 모든 드롭에 **`Inside`를 하드코딩합니다**. 열거형의 나머지 두 변형은 결코 만들어지지 않으므로, 호스트는 `onDrop`만으로 "위 / 아래에 삽입"을 만들 수 없습니다; 보고되는 위치는 언제나 "대상 안"을 말합니다. `allowDrop`이 먼저 발생하고(이것도 알림입니다 — 그 핸들러에게 거부권은 없습니다), 그다음 `onDrop`이 발생합니다.

`allowDrag`도 같은 모양입니다: 그것은 권한 검사가 아니라 준비 시점의 알림입니다. 드래그를 시작해서는 안 되는 행은 콜백의 반환값이 아니라 트리의 `draggable: false`나 노드의 `disabled: true`로 거부됩니다(누름 핸들러는 무엇이든 기록하기 전에 둘 다 검사합니다). `drop_allowed: false` / `dropAllowed: false`가 걸어 잠그는 것은 **강조와 드롭 선뿐**입니다 — 놓기는 그래도 커밋됩니다.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

`draggable: false`이면 모든 핸들에서 `⋮⋮` 글리프가 사라집니다(`draggable`과 노드가 비활성이 아니라는 조건에 게이트되어 있습니다). 반면 행과 자식들은 계속 렌더링됩니다 — 그래서 두 번째 트리는 평범한 리스트로 읽히며, 바로 그 모양이 이 플래그의 존재 이유입니다.

## 행, 핸들, 깊이

각 노드는 `div.hk-drag-node`(거기에 `hk-drag-node-dragging` / `-drag-over` / `-disabled`가 더해짐)이며, 그 안에 `div.hk-drag-handle` → `⋮⋮` 글리프(`draggable`이고 `disabled`가 아닐 때만) → 제목을 지닌 `div.hk-node-content`가 들어 있고, 드래그 중에는 `div.hk-drag-ghost`도 들어 있습니다. 자식들은 `div.hk-node-children`으로 들어가며 시트의 `--hi-drag-indent`(24px)로 들여 써집니다. 이 크롬을 위해 양쪽이 싣는 것은 같은 시트입니다 — Rust 쪽은 벤더링된 미러 시트 그 자체(`vue-mirror/components/HkDragDropTree.scss`. 낡은 `styles/components/drag.scss`는 미러 물결에서 은퇴했습니다)를 컴파일하고, Vue 쪽이 들여오는 것은 바로 그것이 미러링하는 시트입니다 — 그래서 유령도, 드롭 선도, 비활성의 벽도 똑같이 그려집니다.

중첩은 `depth`가 실어 나르지만 눈에 보이는 것은 아무것도 그것을 소비하지 않습니다: 시트는 중첩된 `.hk-node-children` 래퍼를 통해 들여 쓰고, `depth` 자체는 재귀를 따라 아래로만 전달됩니다. `disabled` 노드는 흐려지고 `cursor: not-allowed`를 얻으며 — 시트의 규칙에 따라 — `pointer-events: none`이 됩니다. 이것은 노드만이 아니라 그 전체 서브트리를 포인터의 닿는 범위에서 빼냅니다.

이 트리는 평탄화되지도 접을 수도 없습니다: 모든 노드가 자식을 무조건 렌더링하므로, 큰 트리는 통째로 렌더링되며 접을 수 없습니다.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

### Rust

**속성** — `DragDropTree`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- **표면 전체가 양쪽 모두 포인터 전용입니다.** 행은 `div`입니다: `tabindex`도, role도, 키 바인딩도 없고, "위로 이동 / 아래로 이동"에 해당하는 것도 없습니다. 키보드나 스크린 리더 사용자는 아무것도 재정렬할 수 없고, 재정렬이 존재한다는 것조차 알 수 없습니다.
- **트리 시맨틱이 없습니다.** 루트 `div.hk-drag-drop-tree`에는 `role="tree"`가 없고, 행들에는 `role="treeitem"`과 `aria-level`이 없으며, `aria-grabbed` / `aria-dropeffect`도 없습니다(둘 다 폐기되었고 애초에 여기엔 없습니다). 중첩은 아무것도 아닌 것으로 알려집니다.
- **제스처의 라이브 알림이 없습니다.** 유령과 드롭 선과 강조는 클래스만 있는 `div`입니다 — 텍스트도, `aria-live` 영역도 없어서, 행이 포커스 가능했다 해도 드롭 대상의 변화는 스크린 리더에 보이지 않습니다.
- `⋮⋮` 핸들은 라벨 없는 `span` 안의 평범한 텍스트입니다: 설명 없는 두 개의 세로 줄임표로 읽히며, "이 행은 움직인다"고 말해 주는 유일한 단서입니다.
- `disabled` 노드는 흐려지고 포인터에 무력하지만 그 상태를 알리는 것은 없습니다; `hk-drag-node-disabled` 클래스가 유일한 운반체입니다.
- 제스처에는 피할 수 없는 **포인터 전용 시작**도 있습니다: 준비에는 5px을 지나는 `mousemove`가 필요한데 터치 스크린은 `mousemove`를 전혀 만들어 내지 않으므로, 재정렬은 터치 기기에서 쓸 수 없습니다. 터치 재정렬이 필요한 호스트에게는 다른 표면이 필요합니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 접기, 선택, 키보드 커서를 갖춘 지원되는 트리입니다.
- [TreeNode](./tree-node.md) — 재정렬 제스처가 없는 레거시 노드 마크업입니다.
- [VirtualTree](./virtual-tree.md) — 큰 트리를 위한 레거시 평탄화 뷰포트입니다.
- [HkDraggableList](./draggable-list.md) — 평평한 리스트를 위한 Vue 재정렬 표면입니다; `DRAG_ARM_PX`가 따르는 것은 바로 그쪽의 준비 거리 규칙입니다.
