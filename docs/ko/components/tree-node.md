---
title: 트리 노드 (레거시)
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode (legacy) 트리 노드 (레거시)

`TreeNode`는 레거시 마이그레이션 표면입니다. Rust 크레이트의 **손으로 조립하는 트리 행**입니다. 한 번 호출하면 `<li class="hk-tree-node">`(화살표 셀, 들여쓴 콘텐츠 행, 레이블)를 그리고, 열려 있는 동안에는 자체 데이터 타입으로 만든 자식 `TreeNode`의 중첩된 `<ul class="hk-tree-node-children">`도 그립니다. 세 개의 내부 조각도 별도 컴포넌트입니다. `TreeNodeArrow`는 열기/닫기 셰브론, `TreeNodeContent`는 들여쓴 클릭 가능한 스트립, `TreeNodeLabel`은 아이콘과 텍스트의 쌍입니다.

`packages/vue/src`는 대응물을 배포하지 않습니다. 가장 가까운 Vue 표현은 [HkTree](./tree.md)이며, 중첩 컴포넌트 호출 대신 데이터 배열로 같은 중첩 행 아이디어를 소유합니다. 새 Rust 코드는 [Tree](./tree.md)를 써야 합니다. 이 페이지는 기존 페이지가 계속 빌드되게 유지하고, 네 조각이 실제로 무엇을 하는지 문서화합니다.

- **`Tree`의 미러가 아닙니다.** `TreeNode`는 자체 데이터 타입(`TreeNodeData`: `key` / `label` / `children` / `disabled`)을 나르고, 열림 상태를 스스로 소유하며, 선택 상태도, 상태 그리기도, 아이콘 타입도, 키보드 지원도 없습니다. `Tree`가 제어형이며 Vue를 미러하는 대체물입니다. 차이는 [Tree](./tree.md)에서 보십시오.
- 세 내부 조각에는 자체 페이지가 없으므로, 이들을 배치하는 컴포넌트와 함께 여기서 문서화합니다.
- 트리로 렌더링되는 JSON 페이로드는 [JsonTree](./json-tree.md)이고, 먼저 평평하다가 중첩되는 아주 큰 리스트는 [VirtualTree](./virtual-tree.md)이며, 포인터로 행을 재정렬하는 것은 [DragDropTree](./drag-drop-tree.md)입니다.

## 임포트

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

각각은 props 구조체를 받는 평범한 함수입니다: `TreeNode(TreeNodeProps { … })`, `TreeNodeArrow(TreeNodeArrowProps { … })`, `TreeNodeContent(TreeNodeContentProps { … })`, `TreeNodeLabel(TreeNodeLabelProps { … })`. 네 props 구조체는 모두 프렐류드에 있지만 데이터 타입 `TreeNodeData`는 **없으므로**, 그것을 만드는 호스트는 크레이트 루트에서 임포트합니다. `TreeNodeProps`의 모든 필드에 기본값이 있고 `node_key`와 `label`만 예외입니다. 따라서 `rsx!` 안에서는 그 둘만 필수 prop입니다.

## 행, 그리고 행이 스스로 유지하는 상태

`TreeNode`는 `role="treeitem"`, `data-node-key`, `data-level`(항상 `"0"`입니다. 아래 결함 노트를 보십시오), 그리고 렌더러가 대시가 아니라 **밑줄**로 내보내는 세 ARIA 문자열을 속성으로 쓴 `li`를 렌더링합니다. `aria_expanded`(열림 플래그, 리프는 `"false"`), `aria_selected`, `aria_disabled`이며, 그래서 어떤 보조 기술도 이들을 ARIA로 보지 않습니다(아래 결함 노트를 보십시오). `node_children`을 받았을 때는 `hk-tree-node-parent`를, 플래그에 따라 `hk-tree-node-selected` / `hk-tree-node-disabled`도 더합니다.

**소스 결함 둘, 스냅샷에도 재현됩니다.** 세 속성이 **밑줄**로 기록됩니다. `rsx!`의 속성 위치는 snake_case 키를 대시 형태로 변환하지 않으므로 마크업이 `aria_expanded` / `aria_selected` / `aria_disabled`를 나르고, 보조 기술은 이를 읽지 않아서 컴포넌트가 어떤 상태도 알리지 않습니다. `TreeNodeArrow`도 `aria_hidden`에서 같은 문제를 가졌으나, 이것은 [#1833](https://github.com/celestia-island/hikari/pull/1833)에서 **수정되었습니다**. 별개로, `data-level`은 `"data-level": level`을 통해 `usize`에서 기록되는데, 속성 기록기가 모든 값에 대해 **문자열 인덱스** `"0"`으로 내보냅니다. 실제 깊이는 여전히 들여쓰기에 도달합니다. `level`이 정수로서 `TreeNodeContent`에도 넘겨지기 때문입니다. 어느 것도 이 페이지가 약속할 수 있는 동작이 아닙니다. 둘 다 컴포넌트에서 고칠 버그로 취급하시고, 계약으로 취급하지 마십시오.

열림 플래그는 **내부**입니다. `expanded`가 시그널을 시드하고(`use_signal(() => props.expanded)`) 화살표와 콘텐츠 행이 각각 그 같은 시그널을 뒤집으므로, 호스트는 초기 상태를 설정할 수 있지만 되읽을 수는 없고, 뒤집기를 보고하는 이벤트도 없습니다. `level`은 `data-level`에만 기록됩니다. 들여쓰기는 내부 `TreeNodeContent`의 일로, `level`에 24px를 곱합니다.

자식은 `Vec<TreeNodeData>`인 `node_children`으로부터 `level + 1`에서 만들어집니다. 자식의 `key`, `label`, `children`, `disabled`로 재귀 호출하는 것입니다. 재귀가 **나르지 않는** 것에 주목하십시오. 부모의 `icon`, `expanded`, `selected`, `onclick`은 버려지므로, 중첩된 행은 누군가 클릭할 때까지 항상 닫혀 있고 부모의 누름 핸들러를 결코 물려받지 않습니다.

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

스냅샷은 정지 화면입니다. `expanded: true`가 열린 상태를 그리고 누름 핸들러는 결코 실행되지 않습니다.

## 세 내부 조각

`TreeNodeArrow`는 셰브론 셀입니다. 활성일 때 `span.hk-tree-node-arrow`(열려 있는 동안 `hk-tree-node-arrow-expanded` 추가)를 렌더링하고 14px `Arrow`(크레이트 자체의 화살표 글리프로, 열려 있으면 **아래**, 닫혀 있으면 **오른쪽**을 가리킵니다)를 담으며, span에 `"aria-hidden": "true"`를 설정하고([#1833](https://github.com/celestia-island/hikari/pull/1833)에서 수정됨), 자체 `onclick`을 호출하기 전에 전파를 멈추므로 행 핸들러는 셰브론 누름을 결코 보지 못합니다. 비활성이면 대신 빈 `span.hk-tree-node-arrow-placeholder`를 렌더링하고 핸들러를 전혀 배선하지 않으며, 그래서 비활성 행에는 클릭할 셰브론이 없습니다.

`TreeNodeContent`는 행 스트립입니다. `div.hk-tree-node-content`, `padding-left: {level * 24}px`, 비활성일 때 `hi-tree-node-disabled`( `hi-` 접두사는 여기 오타가 아니라 소스 자신의 표기입니다), 그리고 같은 플래그로 게이트된 `onclick`입니다. `TreeNodeLabel`은 두 span의 **프래그먼트**로(`icon` 엘리먼트가 넘어왔을 때만 `span.hk-tree-node-icon`과 텍스트를 담은 `span.hk-tree-node-label`), 자체 래퍼를 기여하지 않습니다.

셋을 함께 읽으면 `TreeNode`의 prop 배선이 설명됩니다. 바깥 노드는 `TreeNodeContent`에 열림 시그널을 토글하고(부모일 때만) 호스트의 `onclick`을 호출하는 `onclick`을 넘기고, `TreeNodeArrow`에 토글하고 전파를 멈추는 자체 핸들러를 넘깁니다. 따라서 비활성 노드는 둘 다 삼킵니다. 콘텐츠 행은 무엇이든 호출하기 전에 `!disabled`를 확인하고, 화살표는 플레이스홀더로 렌더링됩니다.

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## 조각을 따로 쓰기

세 내부 컴포넌트는 공개되어 있고 따로 빌드할 수 있습니다. 크레이트가 금지하지 않으며, 다른 행 문법(더 무거운 들여쓰기, 셰브론 없는 레이블)을 원하는 호스트는 `TreeNodeContent` + `TreeNodeLabel`을 직접 조립할 수 있습니다. 그 전에 알아 둘 두 가지가 있습니다:

- `TreeNodeContent.onclick`과 `TreeNodeArrow.onclick`은 **선택 사항이 아닙니다**. `Option` 없는 `EventHandler<MouseEvent>`이므로, `rsx!` 호출은 핸들러를 **그대로** 넘겨야 합니다(`onclick: noop.clone()`, `Some(…)`이 아닙니다). `TreeNode` 자체가 이들을 그렇게 넘깁니다. 각 타입에는 빈 핸들러를 설치하는 손으로 쓴 `Default`도 있어서 `..Default::default()`가 이들을 채우며, 핸들러 값은 복제 가능하므로 클로저 하나가 여러 호출을 섬길 수 있습니다(아래 예제가 정확히 그렇게 합니다).
- `TreeNodeContent.children`은 선택 사항이고, `TreeNodeLabel.label`은 **필수**입니다. 그것 없이 만든 레이블 행은 컴파일되지 않습니다.

결과는 더 이상 `TreeNode`가 아닙니다. 부모 클래스, `data-node-key`, `data-level`, 세 ARIA 속성은 바깥 `<li>`에서 오므로, 손으로 만든 행은 이들을 모두 잃고 그와 함께 컴포넌트가 가졌던 적은 의미도 잃습니다.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `TreeNode`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**속성** — `TreeNodeArrow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**속성** — `TreeNodeContent`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**속성** — `TreeNodeLabel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- `li`는 `role="treeitem"`이지만 그 컨테이너는 호스트의 마크업입니다. 컴포넌트는 자체 `role="tree"`를 내보내지 않으며, 자식 `ul`은 열려 있는 동안에만 `role="group"`입니다. `role="tree"` 조상 없이 노드를 중첩하는 호스트는 고아 항목 역할을 만듭니다. 최상위를 감싸고(`TreeNode`의 어떤 것도 트리에 이름을 붙이지 않으므로 그 래퍼에 `aria-label`도 두십시오) 해결하십시오.
- **상태 속성을 보조 기술이 읽지 않습니다.** `aria-expanded` / `aria-selected` / `aria-disabled`는 DOM에 `aria_expanded` / `aria_selected` / `aria_disabled`로 도달하고(렌더링된 스냅샷으로 확인했습니다). 셰브론의 `aria-hidden`은 [#1833](https://github.com/celestia-island/hikari/pull/1833)에서 **수정되었습니다**. 그래서 스크린 리더는 펼침, 선택, 비활성 상태가 없는 `treeitem`을 보고, 셰브론 글리프는 레이블 없는 인라인 엘리먼트로 노출됩니다. 속성 키를 고치는 것은 호스트 설정이 아니라 컴포넌트 변경입니다.
- `aria-level`은 전혀 기록되지 않고, 그 대역인 `data-level`은 모든 행에서 `"0"`으로 렌더링되므로(위의 결함 노트를 보십시오) 알려지는 구조도 데이터 속성도 깊이를 나르지 않습니다. 행이 어디 있는지 말해 주는 것은 중첩과 단계당 24px 패딩뿐입니다.
- 컴포넌트가 `id`를 쓰지 않으므로 `data-node-key`가 행에 대한 호스트의 유일한 안정된 손잡이이고, 같은 이유로 `aria-activedescendant` 방식의 배선은 불가능합니다.
- **키보드 경로가 존재하지 않습니다.** `li`는 포커스를 받지 않고 콘텐츠 행은 클릭 핸들러가 붙은 평범한 `div`입니다: `tabindex`도, 키 바인딩도, 로빙 커서도 없습니다. `TreeNode` 트리는 포인터로만 열 수 있습니다. `Tree`가 정확히 이것(`role="tree"`, `tabindex="0"`, `aria-activedescendant`, 방향키)을 더하며, 키보드 접근을 얻는 방법은 마이그레이션하는 것입니다.
- 비활성은 어디에서도 알려지지 않고(`aria-disabled` 속성이 밑줄을 넘지 못합니다) 행은 DOM 의미에서 여전히 클릭 가능합니다. 핸들러는 브라우저가 아니라 플래그를 확인하며, `disabled` 속성도 Tab 순서에서의 제거도 없습니다(어차피 들어 있는 것이 없습니다).

## 관련 컴포넌트

- [Tree](./tree.md) — 지원되는 두 언어 공용 트리로, 이 컴포넌트의 마이그레이션 대상입니다.
- [JsonTree](./json-tree.md) — JSON 페이로드를 펼칠 수 있는 트리로 보여 줍니다.
- [VirtualTree](./virtual-tree.md) — 큰 데이터 집합을 위한 레거시 평탄화 트리입니다.
- [DragDropTree](./drag-drop-tree.md) — 트리 행을 위한 레거시 포인터 재정렬 표면입니다.
