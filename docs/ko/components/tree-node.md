---
title: 트리 노드
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

Vue의 `HkTreeNode`와 Rust의 `TreeNode`는 크레이트 경계의 양쪽에 놓인 같은 레거시 트리 행입니다: 손으로 조립한 `<li class="hk-tree-node">` — 화살표 셀, 들여쓴 콘텐츠 스트립, 레이블 — 와, 열려 있는 동안에는 자체 데이터 타입으로 만들어진 자식 행의 중첩된 `<ul class="hk-tree-node-children">`입니다. prop 표면은 양쪽 반쪽에서 같은 열 개 필드입니다(`nodeKey` / `node_key`, `label`, `nodeChildren` / `node_children`, `icon`, `disabled`, `expanded`, `selected`, `level`, `class`, 그리고 클릭 보고: Rust의 `onclick`에 맞서는 Vue의 `click` emit). 그리고 열림 플래그는 양쪽 모두 내부입니다 — `expanded`가 한 번 씨를 뿌리고 그 이후의 prop 변경은 읽어 돌려지지 않습니다. 이것은 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 행을 그릴 수 있도록 존재하는 것이지, 새 표면이 이것을 골라야 해서 있는 것이 아닙니다.

- 새 표면이 손을 뻗어야 할 트리는 [Tree](./tree.md)입니다: `role="tree"`, 접기, 선택, 키보드 커서를 갖춘 제어형 데이터 주도 컴포넌트입니다. `TreeNode`은 그 기계 장치를 하나도 나르지 않습니다.
- 트리로 렌더링되는 JSON 페이로드는 [JsonTree](./json-tree.md)이고, 먼저 평평하다가 중첩되는 아주 큰 리스트는 [VirtualTree](./virtual-tree.md)이며, 포인터로 행을 재정렬하는 것은 [DragDropTree](./drag-drop-tree.md)입니다.

## 임포트

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Rust 형태는 네 개의 평범한 함수입니다 — `TreeNode(TreeNodeProps { … })`와 세 내부 조각으로, 각각 자신의 props 구조체를 받습니다. 네 구조체는 모두 프렐류드에 있지만 데이터 타입 `TreeNodeData`는 없으므로, 그것을 만드는 호스트는 크레이트 루트에서 임포트합니다. `TreeNodeProps`의 모든 필드에 기본값이 있고 `node_key`와 `label`만 예외이므로, `rsx!` 안에서는 그 둘만 필수 prop입니다. Vue 형태는 하나의 컴포넌트로 같은 필드를 Vue 표기로 가지며, `nodeChildren`은 `TreeNodeData[] | null`을 받습니다 — `null`은 Rust의 `None`이고, *빈 배열*도 여전히 부모 행을 만듭니다.

## 행, 그리고 행이 스스로 유지하는 상태

양쪽 반쪽 모두 같은 골격을 렌더링합니다: 행은 `role="treeitem"`, `data-node-key`, `data-level`, `node_children`을 넘겨받았을 때 더해지는 `hk-tree-node-parent`, 그리고 플래그에서 오는 `hk-tree-node-selected` / `hk-tree-node-disabled`를 가진 `li`(Vue) / `li`(Rust)입니다. 그 안의 콘텐츠 스트립(`div.hk-tree-node-content`)이 누름을 소유합니다: 부모에서는 열림 시그널을 뒤집고 클릭을 보고하며(`click` / `onclick`), 그 안의 화살표 셀은 `stop_propagation`으로 같은 시그널을 뒤집으므로, 셰브론 누름이 결코 행 누름이 되지 않습니다. 비활성 행은 둘 다 삼키고 그 화살표는 빈 `span.hk-tree-node-arrow-placeholder`로 렌더링됩니다.

상태 속성은 이제도 반쪽들이 눈에 보이게 갈리는 유일한 곳입니다 — Rust 반쪽이 지니고 Vue 반쪽이 재현하지 않는 결함입니다: Rust는 **snake_case**로 남는 `rsx!` 키를 통해 세 속성을 쓰므로 마크업이 `aria_expanded` / `aria_selected` / `aria_disabled`를 나르고, 보조 기술은 그것을 읽지 않습니다. 셰브론의 `aria_hidden`은 한때 같은 문제를 지녔지만 [#1833](https://github.com/celestia-island/hikari/pull/1833)에서 **수정되었습니다**. 이제 셰브론은 Vue 반쪽과 똑같이 보조 기술에게 숨겨집니다. `data-level`은 결함의 일부였던 적이 없습니다: 속성 라이터는 정수 경로로 `usize`를 그대로 **실제** 깊이로 내보내고, 자식 행은 `data-level="1"`을 나릅니다 — Vue 반쪽이 `data-level`에 쓰는 실제 깊이와 같습니다(렌더링 스냅샷으로 확인). 따라서 깊이 통로와 들여쓰기는 양쪽이 공유합니다: `data-level`과 콘텐츠 스트립의 인라인 `padding-left: level * 24px`. 세 개의 밑줄 표기는 그 컴포넌트에서 고칠 버그로 취급하시고 계약으로 취급하지 마십시오.

열림 플래그는 **내부**입니다: `expanded`가 그것을 시드하고(Rust에서는 `use_signal(|| props.expanded)`, Vue에서는 `ref(props.expanded)`) 화살표와 콘텐츠 스트립이 각각 그 같은 셀을 뒤집습니다 — 그래서 호스트는 초기 상태를 설정할 수 있지만 되읽을 수는 없고, 접힘을 보고하는 이벤트도 없습니다. 자식은 `node_children`에서 `level + 1`에서 만들어지고, 재귀는 데이터 필드만 나릅니다: 부모의 `icon`, `expanded`, `selected`, 클릭 보고는 버려지므로, 중첩된 행은 누군가 클릭할 때까지 항상 닫혀 있습니다.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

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

스냅샷은 정지 화면입니다: `expanded: true`가 열린 상태를 그리고 누름은 실행되지 않습니다.

## 아이콘, 레이블, 세 내부 조각

`icon`은 Rust에서는 렌더링된 엘리먼트(`Option<Element>`), Vue에서는 컴포넌트(`PropType<Component>`)를 받습니다. 어느 쪽이든 레이블 앞의 `span.hk-tree-node-icon` 안에 착지합니다. `TreeNodeLabel` — 레이블 반쪽 — 은 두 span의 **프래그먼트**입니다: 아이콘 셀(아이콘이 넘어왔을 때만)과 텍스트를 담은 `span.hk-tree-node-label`. 자체 래퍼를 기여하지 않고 어느 반쪽도 그것을 발명하지 않습니다.

`TreeNodeArrow`는 셰브론 셀입니다: 활성일 때 `span.hk-tree-node-arrow`(열려 있는 동안 `hk-tree-node-arrow-expanded` 추가)를 렌더링하고 14px 셰브론을 담으며 — 열려 있으면 **아래**, 닫혀 있으면 **오른쪽**을 가리킵니다. Vue 시트는 같은 글리프의 회전으로 그것을 그립니다 — span에 `"aria-hidden": "true"`를 설정하고(이 밑줄 표기는 [#1833](https://github.com/celestia-island/hikari/pull/1833)에서 **수정되었습니다**) 토글하기 전에 전파를 멈춥니다. 비활성이면 양쪽 반쪽 모두 플레이스홀더 span을 렌더링하고 핸들러를 전혀 배선하지 않으며, 그래서 비활성 행에는 클릭할 셰브론이 없습니다. `TreeNodeContent`는 행 스트립입니다: `div.hk-tree-node-content`, `padding-left: {level * 24}px`, 비활성일 때 `hi-tree-node-disabled`(`hi-` 접두사는 소스 자신의 표기이며 여기 오타가 아닙니다 — Vue 미러가 스트립에 같은 문자 그대로의 클래스를 나릅니다).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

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

## 조각을 따로 쓰기 (Rust 반쪽)

세 내부 컴포넌트는 공개되어 있고 Rust에서 따로 빌드할 수 있습니다 — 다른 행 문법(더 무거운 들여쓰기, 셰브론 없는 레이블)을 원하는 호스트는 `TreeNodeContent` + `TreeNodeLabel`을 직접 조립할 수 있습니다. Vue 미러는 이들을 인라인으로 렌더링하고 별개 조각을 내보내지 않으므로, 이것은 Rust 전용 통로입니다. 그 전에 알아 둘 두 가지가 있습니다:

- `TreeNodeContent.onclick`과 `TreeNodeArrow.onclick`은 **선택 사항이 아닙니다**: `Option` 없는 `EventHandler<MouseEvent>`이므로, `rsx!` 호출은 핸들러를 **그대로** 넘겨야 합니다 — `onclick: noop.clone()`, `Some(…)`이 아닙니다. 각 타입에는 빈 핸들러를 설치하는 손으로 쓴 `Default`도 있어서 `..Default::default()`가 이들을 채웁니다.
- `TreeNodeContent.children`은 선택 사항이고, `TreeNodeLabel.label`은 **필수**입니다 — 그것 없이 만든 레이블 행은 컴파일되지 않습니다.

결과는 더 이상 `TreeNode`가 아닙니다: 부모 클래스, `data-node-key`, `data-level`, 세 ARIA 속성은 바깥 `<li>`에서 오므로, 손으로 만든 행은 이들을 모두 잃고 그와 함께 컴포넌트가 가졌던 적은 의미도 잃습니다.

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

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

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

- `li`는 `role="treeitem"`이지만 그 컨테이너는 호스트의 마크업입니다: 어느 반쪽도 자체 `role="tree"`를 내보내지 않고, 자식 `ul`은 열려 있는 동안에만 `role="group"`입니다. 최상위는 직접 감싸고 그 래퍼에 `aria-label`을 두십시오. 컴포넌트 안의 어떤 것도 트리에 이름을 붙이지 않으므로.
- **스크린 리더가 보는 것은 반쪽마다 다릅니다.** Vue 반쪽은 올바른 `aria-expanded` / `aria-selected` / `aria-disabled`를 쓰고, Rust 반쪽의 속성 키는 `aria_expanded` / `aria_selected` / `aria_disabled`로 떨어지므로, 어떤 보조 기술도 그 상태를 전혀 읽지 않습니다. 셰브론의 `aria_hidden`은 [#1833](https://github.com/celestia-island/hikari/pull/1833)에서 **수정되었고**, 이 글리프는 더 이상 라벨 없는 요소로 새어 나오지 않습니다. `data-level`은 **양쪽 반쪽 모두** 실제 깊이를 씁니다(Rust는 `usize`를 그대로 렌더링하며 — 중첩 행은 `data-level="1"`로 읽힙니다). `aria-level`은 어느 반쪽도 쓰지 않습니다.
- `data-node-key`는 호스트가 행에 대해 가진 유일한 안정된 손잡이입니다. 어느 반쪽도 `id`를 쓰지 않기 때문입니다. 같은 이유로 `aria-activedescendant` 방식의 배선은 불가능합니다.
- **어느 반쪽에도 키보드 경로가 존재하지 않습니다.** `li`는 포커스를 받지 않고 콘텐츠 스트립은 클릭 핸들러가 붙은 평범한 `div`입니다: `tabindex`도, 키 바인딩도, 로빙 커서도 없습니다. `Tree`가 정확히 이것을 더합니다(`role="tree"`, `tabindex="0"`, `aria-activedescendant`, 방향키); 마이그레이션이 키보드 접근을 얻는 방법입니다.
- 비활성은 어디에서도 알려지지 않습니다: 행은 DOM 의미에서 여전히 클릭 가능합니다 — 핸들러는 브라우저가 아니라 플래그를 확인합니다 — 그리고 Vue 시트가 스트립에 두는 `pointer-events: none`은 그리기이지 의미가 아닙니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 지원되는 두 언어 공용 트리로, 이 컴포넌트의 마이그레이션 대상입니다.
- [JsonTree](./json-tree.md) — JSON 페이로드를 펼칠 수 있는 트리로 보여 주는 것.
- [VirtualTree](./virtual-tree.md) — 큰 데이터 집합을 위한 레거시 평탄화 트리.
- [DragDropTree](./drag-drop-tree.md) — 트리 행을 위한 레거시 포인터 재정렬 표면.
