---
title: DragDropTree (legacy) 드래그 앤 드롭 트리 (레거시)
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree (legacy) 드래그 앤 드롭 트리 (레거시)

`DragDropTree`는 레거시 마이그레이션 표면입니다: Rust 크레이트의 마우스 기반 트리 재정렬 표면입니다. 행들(`div.hk-drag-node`, 각각 `⋮⋮` 핸들, 제목, 한 단계 더 깊이 중첩된 자식들을 지님)의 `div.hk-drag-drop-tree`를 렌더링하고, 행 사이를 누르고 놓는 동작을 드롭 이벤트로 바꿉니다. `packages/vue/src`에는 대응물이 없습니다. Vue 라이브러리의 재정렬 표면은 트리가 아니라 평평한 드래그 가능 리스트입니다.

재귀적 노드 행인 `RenderDragNode`가 누름, 유령, 드롭 선을 지니지만 — 그것은 비공개 `#[component] fn`이지 공개 표면의 일부가 아닙니다: prop 구조체 `RenderDragNodeProps`는 재내보내지고 프렐류드에 있지만, 함수 자체는 크레이트 내부에서만 이름 댈 수 있어 호스트가 호출할 수도 감쌀 수도 없습니다.

- **이것은 마우스 제스처로, 네이티브 HTML5 드래그가 아닙니다.** 행들은 더는 `draggable`을 지니지 않습니다. 재정렬은 `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup`에 묶여 있습니다("제스처" 참고). 네이티브 드래그 상호운용, 브라우저의 드래그 이미지, 터치 재정렬은 모두 그것과 함께 사라졌습니다 — 배선이 빠진 것이 아니라 문서화된 결과입니다.
- 트리는 **뷰와 재정렬 알림**이지 데이터 변형자가 아닙니다: `data`를 결코 다시 쓰지 않습니다. 호스트가 이동을 적용하고 다시 렌더링합니다.
- 재정렬 없는 평범한 트리는 [Tree](./tree.md)를, 레거시 노드 마크업은 [TreeNode](./tree-node.md)을 사용하십시오.

## 임포트

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree`는 평범한 함수 `DragDropTree(DragDropTreeProps { … })`입니다. `rsx!` 안에서는 `data`를 제외한 모든 prop을 생략할 수 있습니다: `draggable`과 `drop_allowed`는 `true`, 세 콜백은 `None`이 기본값입니다. `DragTreeNodeData`는 기본값이 모두 비어 있는 `#[define_props]` 구조체이므로, `item_key`와 `title`만 필요할 때는 `..Default::default()`가 동작합니다.

## 제스처

재정렬은 **두 단계** 제스처이니다. 행에서의 `mousedown`은 누름(`item_key`, `client_x`, `client_y`)을 모듈 수준 `thread_local`에 *기록*할 뿐이고, 포인터가 `DRAG_ARM_PX`(5px, 엄격히 5 초과)를 넘어 이동해야 드래그가 공개됩니다 — `drag_press_armed`가 그 규칙이며, 행의 `mousemove` *또는* `mouseenter`에서 발생합니다. 빠른 튕김은 이동 이벤트가 도착하기 전에 소스 행을 떠날 수 있기 때문입니다. 그 순간에만 유령이 나타나고, 드래그 중인 키가 기록되며, `allow_drag`가 `(key, true)`로 발생합니다.

다른 행의 `mouseenter`는 그 행을 강조하고(`hk-drag-node-drag-over`) 아래에 `div.hk-drop-line`을 그립니다. `mouseleave`는 강조를 지웁니다. `mouseup`이 확정합니다: 행은 전파를 멈추고, 주 버튼이 아닌 것은 무시하며, `drag_commit_drop`을 호출합니다 — 대상이 **다른** 행이면(`drag_drop_moves`가 `from == to`를 거부하므로, 소스 행에서 놓는 것은 재정렬이 아니라 클릭입니다) `allow_drop`을 발생시키고 이어서 `DropEvent`와 함께 `on_drop`을 발생시키며, 어느 경우든 제스처를 종료합니다.

트리의 패딩이나 바깥에서 놓은 것은 루트의 `mouseup` / `mouseleave`로 종료됩니다. 이는 Vue의 문서 수준 `pointerup`에 가장 가까운, 컴포넌트가 소유한 경로이며, `drag_leave_action`이 떠나기 경로 뒤의 규칙입니다.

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

스냅샷은 정지 화면입니다: 행과 그 핸들이 그려지며, 핸들러가 실행되지 않았으므로 제스처 상태는 존재하지 않습니다.

## 드롭 위치, 그리고 드롭이 실제로 보고하는 것

`DropPosition`에는 세 값(`Before`, `After`, `Inside`, 첫 번째가 기본값)이 있고 `DropTarget`은 `{ target_key, position }`을 담지만, 확정 경로는 발생시키는 모든 드롭에 **`DropPosition::Inside`를 하드 코딩**합니다. 열거형의 다른 두 변형은 이 컴포넌트가 결코 만들어 내지 않으므로, 호스트는 `on_drop`만으로 "위/아래에 삽입"을 만들 수 없습니다. 보고되는 위치는 언제나 "대상 안"을 말합니다. `allow_drop`이 먼저 발생하고(알림 — 핸들러가 unit을 반환하므로 거부할 수 없습니다), 그다음 `on_drop`이 발생합니다.

`allow_drag`도 같은 형태입니다: 권한 검사가 아니라 무장 시점의 알림입니다. 드래그를 시작하면 안 되는 행은 콜백에서 반환하는 것이 아니라 트리의 `draggable: false` 또는 노드의 `disabled`로 거부됩니다(누름 핸들러가 아무것도 기록하기 전에 둘 다 검사합니다).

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

스냅샷은 정지 화면입니다: 제스처를 비활성화한 같은 행들을 보여 줍니다. `draggable: false`이면 `⋮⋮` 글리프가 모든 핸들에서 사라지고(`draggable`과 노드가 비활성화되지 않았음에 게이트됩니다), 행과 자식들은 계속 렌더링됩니다 — 그래서 두 번째 트리는 평범한 리스트처럼 읽히며, 그것이 바로 이 플래그의 용도입니다.

## 행, 핸들, 깊이

각 노드는 `div.hk-drag-node`(`hk-drag-node-dragging` / `-drag-over` / `-disabled` 추가)이며, `div.hk-drag-handle` → `⋮⋮` 글리프(`draggable`이고 `disabled`가 아닐 때만) → 제목이 있는 `div.hk-node-content`를 담고, 드래그 중에는 `div.hk-drag-ghost`도 담습니다. 자식들은 `div.hk-node-children`으로 들어가며 시트의 `--hi-drag-indent`(24px)만큼 들여 쓰입니다.

중첩은 `depth`로 전달되지만 보이는 것이 그것을 쓰지 않습니다: 시트는 중첩된 `.hk-node-children` 래퍼를 통해 들여 쓰고, `depth` 자체는 재귀를 따라 내려갈 뿐이며(마크업에 기록되지 않습니다). `disabled` 노드는 흐려지고 `cursor: not-allowed`가 되며 — 시트의 규칙에 따라 — `pointer-events: none`이 되는데, 이는 노드뿐 아니라 서브트리 전체를 포인터 사정권 밖으로 내보냅니다.

트리는 평탄화되지도 접히지도 않습니다: 모든 노드가 무조건 자식을 렌더링하므로, 큰 트리는 전부 렌더링되고 접을 수 없습니다.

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

- **표면 전체가 포인터 전용입니다.** 행은 `div`입니다: `tabindex`도, role도, 키 바인딩도, "위로 이동 / 아래로 이동"에 해당하는 것도 없습니다. 키보드나 스크린 리더 사용자는 아무것도 재정렬할 수 없고, 재정렬이라는 것이 존재한다는 사실조차 알 수 없습니다.
- **트리 시맨틱이 없습니다.** 루트 `div.hk-drag-drop-tree`에는 `role="tree"`가 없고, 행에는 `role="treeitem"`도 `aria-level`도 없으며, `aria-grabbed` / `aria-dropeffect`(둘 다 폐기되었고 여기서는 어차피 없습니다)도 없습니다. 중첩은 아무것으로도 알려지지 않습니다.
- **제스처에 대한 라이브 알림이 없습니다.** 유령, 드롭 선, 강조는 클래스만 있는 `div`입니다 — 텍스트도 `aria-live` 영역도 없어서, 행이 포커스 가능했다 해도 드롭 대상 변화는 스크린 리더에 보이지 않습니다.
- `⋮⋮` 핸들은 레이블 없는 `span` 안의 평범한 텍스트입니다: 설명 없이 세로 말줄임표 두 개로 읽히며, "이 행은 움직인다"고 말하는 유일한 표시입니다.
- `disabled` 노드는 흐려지고 포인터에 무력하지만, 상태를 알리는 것은 없습니다. `hk-drag-node-disabled` 클래스가 유일한 전달자입니다.
- 이 제스처에는 피할 수 없는 **포인터 전용 출구**도 있습니다: 무장하려면 5px을 넘는 `mousemove`가 필요하고 터치 화면은 `mousemove`를 전혀 만들지 않으므로, 터치 장치에서는 재정렬이 불가능합니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 접기, 선택, 키보드 커서를 갖춘 지원되는 트리입니다.
- [TreeNode](./tree-node.md) — 재정렬 제스처 없는 레거시 노드 마크업입니다.
- [VirtualTree](./virtual-tree.md) — 큰 트리를 위한 레거시 평탄화 뷰포트입니다.
- `HkDraggableList` — 평평한 리스트를 위한 Vue 재정렬 표면으로, 그 무장 거리 규칙이 `DRAG_ARM_PX`가 따르는 것입니다.
