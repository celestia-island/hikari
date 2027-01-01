---
title: 트리
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree 트리

`HkTree`는 이 라이브러리의 중첩 행 뷰입니다. 노드의 배열(`{ id, label, children }`에 그리기 필드 넷)을 주면 보이는 노드마다 `div.hk-tree-row` 하나를 렌더링하고, 열려 있는 노드로만 재귀합니다. 각 행은 셰브론 토글, 선택적인 선행 아이콘, 레이블로 이루어지거나, `tag` / `tagLabel`이 있으면 그 레이블 옆에(또는 대신에) 톤이 있는 칩이 붙습니다. **같은 스타일시트**가 양쪽에 배포되므로(`HkTree.scss`, Rust 크레이트에 벤더링되고 드리프트 가드가 있습니다) 두 형태가 똑같이 그려집니다.

- 콘텐츠가 **JSON**인 노드(타입 힌트와 클릭 복사로 객체나 배열을 보여 주는 것)는 [JsonTree](./json-tree.md)입니다. 이 페이지는 일반 행 트리입니다.
- 레거시 트리 표면([TreeNode](./tree-node.md), [VirtualTree](./virtual-tree.md), [DragDropTree](./drag-drop-tree.md))은 자체 데이터 타입을 가진 별도 컴포넌트이며, 이제 각각 레거시 패리티 미러로서 **양쪽 반쪽**에 모두 배포됩니다(`HkTreeNode` / `TreeNode`, `HkVirtualTree` / `VirtualTree`, `HkDragDropTree` / `DragDropTree`) — Rust 페이지와 Vue 페이지가 같은 행을 그릴 수 있도록 존재하는 것이지, 새 표면의 첫 선택이 아닙니다.
- 행 문법은 [NavItem](./nav-item.md)이 사이드바 링크에 쓰는 것과 같습니다(셰브론 셀, `data-size` 단계로 크기가 정해지는 아이콘 셀(14/16/18px), 말줄임 레이블). 다만 내비게이션 행은 이동하고 트리 행은 엽니다.

## 임포트

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

Rust 형태는 일반 함수, `Tree(TreeProps { … })`이며 **제어형** 컴포넌트입니다. Vue는 열린 집합을 로컬 `ref<Set>`에 두고, 미러는 그것을 `expanded_keys` prop으로 받아 모든 전이를 `on_toggle`로 보고합니다. `TreeItem`(행 데이터)과 `tree_*` 헬퍼들은 크레이트 루트에서만 게시되며 **프렐류드에 없으므로** 위의 임포트 블록이 중요합니다. `rsx!` 안에서는 `nodes`를 포함해 모든 prop을 생략할 수 있고, 빈 트리는 루트만 렌더링합니다.

## 펼치기와 접기

Vue에서 열린 집합은 비공개입니다. `expanded`는 setup에서 만든 `ref<Set<string>>`이고, 셰브론 누름이 그것을 뒤집으며 노드 페이로드와 함께 `toggle`을 발생시키고, `defaultExpandAll`을 빼고는 어느 prop도 그것을 읽거나 시드하지 못합니다. 이 prop은 **모든 부모**를 한 번 시드하며, 걷기는 마운트 시 그리고 `nodes`가 바뀔 때마다 다시 돌지만, `ensureExpanded`는 집합이 비어 있지 않으면 바로 빠져나갑니다(`if (expanded.value.size > 0) return;`). 모두 손으로 접어 둔 상태에서 다음 `nodes` 갱신이 오면 트리 전체가 다시 펼쳐지고, 배열을 제자리에서 변형하면 `watch`가 아예 발생하지 않습니다.

미러도 그 집합을 유지할 수 없으므로(`use_signal`은 렌더마다 새 시그널을 할당합니다) `expanded_keys`가 상태이고 `on_toggle`이 누른 행의 **id**를 넘겨 줍니다. 접기 자체는 **네이티브**입니다(W289): 펼칠 수 있는 노드는 `<details class="hk-tree-node" [open]>`로 렌더링되고 행 전체가 `<summary class="hk-tree-row">`에, 자식은 `div.hk-tree-children`에 놓이므로, 정적 `render_to_html()` 임베드(문서 페이지 포함)는 런타임 없이 키보드까지 포함해 접을 수 있습니다. `summary` 자체의 `onclick`은 네이티브 토글과 나란히 가며 그것을 결코 막지 않습니다: 런타임 호스트는 그 행의 `on_select` + `on_active_change`를 받고, `expand_on_click` 아래에서는 토글(또는 지연 `on_load`) 요청도 받아 제어된 프레임을 다시 렌더링합니다. 정적 임베드는 핸들러를 버리고 브라우저가 접게 합니다. Vue의 상태별 트리와의 의도적인 DOM 차이가 하나 있습니다: 닫힌 노드의 자식은 **항상 DOM에 있습니다**(닫힌 `<details>`가 네이티브로 숨김). 이것이 정적 페이지를 접을 수 있게 만드는 것입니다. Vue의 `defaultExpandAll`에는 대응하는 prop이 없습니다. 제어형 컴포넌트는 스스로 시드할 수 없기 때문입니다. 그래서 `tree_expandable_keys(&nodes)`를 한 번 호출해 결과를 `expanded_keys`로 넘기십시오. Vue가 도는 것과 같은 문서 순서 걷기이며, 아직 아무것도 로드되지 않은 지연 부모도 포함합니다.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

위의 스냅샷은 정지 화면입니다. Rust 형태는 넘겨받은 열림 상태를 그리고 *핸들러*를 아무것도 실행하지 않습니다. 접기가 네이티브 `<details>`이므로 브라우저에서 컨테이너의 summary를 누르면 실제로 열립니다. 정적 독자가 둘 다 보도록 두 상태는 여전히 두 프레임으로 표시됩니다.

## 클릭 동작과 선택

행을 누르면 노드 페이로드와 함께 `select`가 발생합니다. `expandOnClick`이 있으면 **또한** 부모를 토글하므로, 같은 누름이 선택과 열기를 함께 합니다. 셰브론 누름은 별개이고 전파를 멈추므로(행 핸들러는 결코 그것을 보지 못합니다) 셰브론 누름은 선택 없이 토글합니다.

미러는 두 이름을 유지하지만 페이로드를 행 **id**로 바꾸며(`on_select` / `on_toggle`, 둘 다 `EventHandler<String>`), Vue에 없는 선택 상태를 더합니다. Vue는 발생시킬 뿐 그리지도 않고 집합을 유지하지도 않습니다. `selected_keys`는 제어형 prop이고, 선택된 행은 `data-selected`와 `aria-selected="true"`를 보고하며, 부모는 `tree_selection_state`로 서브트리를 `data-selection="all|partial"`로 말아 올립니다. 두 표식은 그리기에 무효인데(표준 시트에는 선택 행이나 체크박스 규칙이 없습니다) 행에 체크박스 마크업이 없기 때문입니다. 상태를 직접 그리려면 서브클래스를 쓰십시오.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## 상태, 칩, 크기

`status`는 행에 `data-status`로 내려앉는 자유 형식의 그리기 토큰입니다. 시트는 여섯 개를 압니다. `completed`(흐려지고 취소선이 그어진 레이블), `failed`(위험 텍스트), `in_progress` / `running`(중간 굵기), `warning`(경고 텍스트), `muted`(흐려짐)이며, 그 밖의 문자열은 그냥 무효입니다. `tag`는 레이블 자체를 칩으로 바꾸고, `tagLabel`은 일반 레이블을 유지하고 칩을 앞에 붙입니다. 둘 다 설정되면 `tagLabel`이 이깁니다. `size`는 `xs` / `sm` / `md`이며 양쪽 모두 기본값이 **`sm`**입니다(행 높이 22 / 28 / 34px, 레이블 0.75 / 0.75 / 0.875rem).

Rust 쪽에서는 동작이 아니라 타입이 다릅니다. `icon`은 컴포넌트가 아니라 Vue의 `size: 13`으로 그려지는 타입 있는 `MdiIcon`이고, `TreeItem`은 선택적인 배열이 아니라 자식의 `Vec<TreeItem>`이며, 레거시 `TreeNodeData::disabled` 필드는 없어졌습니다. Vue는 "비활성"을 `status`로 표현하며, 시트가 실제로 그리는 것은 그것입니다.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## 상호작용: 셰브론, 그리고 미러가 더하는 커서

Vue에는 키보드 지원이 전혀 없습니다. 트리 루트는 포커스를 받지 않고, 행은 평범한 `div`이며, 노드를 여는 유일한 방법은 그 셰브론입니다. 미러는 포커스를 받는 루트에 표준 트리 커서를 더합니다(`role="tree"`, `tabindex="0"`, 호스트 접두사가 붙은 행 id를 가리키는 `aria-activedescendant`). ArrowDown / ArrowUp은 평평하게 만든 리스트를 순환 없이 걷고, ArrowRight는 닫힌 부모를 열고 그 밖에는 열린 부모 안으로 들어가며, ArrowLeft는 열린 부모를 닫고 그 밖에는 그리로 나가며, Home / End는 양 끝으로 점프하고, Enter나 Space는 선택합니다. 해석은 `tree_keydown_action`에 있고 `on_active_change`로 보고되며, `id_prefix`는 여러 트리가 한 페이지를 공유할 때 행 id를 고유하게 유지합니다.

행 클릭도 활성 행을 보고하므로 커서가 포인터를 따라가고, 호스트가 둘을 따로 배선할 필요가 없습니다. Rust 형태에서 이 두 보고(`on_select`, 그다음 `on_active_change`)는 컨테이너 행에서는 summary의 `onclick`에, 잎 행에서는 행 `div`의 `onclick`에 놓입니다. `expand_on_click` 아래에서 컨테이너 클릭은 추가로 토글(`on_toggle`)을, 아직 아무것도 로드되지 않은 부모에 대해서는 지연 로드(`on_load`)를 요청합니다.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

Rust 형태는 선언적일 뿐이라(스냅샷은 핸들러를 실행하지 않습니다) 같은 상태는 호스트가 저장했을 prop을 넘겨서 도달합니다. 네이티브 `<details>` 접기는 정적 스냅샷이 브라우저 안에서 *실제로* 응답하는 유일한 상호작용입니다. 나머지 전부(선택, 활성화, 제어된 토글)는 런타임 호스트가 필요합니다.

## 지연 로딩과 보이는 리스트

지연 로딩은 미러의 확장입니다. Vue는 언제나 트리 전체를 받습니다. `.expandable()`로 만든 노드는 아직 아무것도 로드되지 않은 부모로 선언되고 부모 셰브론을 렌더링하며, 그 노드에 대한 **펼침 요청**은 `lazy`가 켜져 있는 동안 한 번 `on_load`를 발생시킵니다. 유일한 페치 방아쇠입니다. `loading_keys`는 페치 중인 행을 `data-loading`으로 표시하며, 이것은 그리기에 무효입니다(시트에 스피너가 없습니다). 컴포넌트 안에는 아무것도 할당되거나 기억되지 않습니다. 호스트가 `children`을 채우고 키를 버립니다. `tree_ancestor_path`는 노드의 조상들을 주어 호스트가 그리로 가는 사슬을 열 수 있게 하고, `tree_subtree_keys`는 노드의 서브트리 전체를 주며 선택 말아 올리기가 소비하는 것이 이것입니다.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**속성** — `Tree`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## 접근성

- 루트는 `tabindex="0"`을 가진 `role="tree"`이고 자체 접근 가능한 이름이 없습니다(`aria-label` prop이 없으므로 트리는 이름 없는 트리로 알려집니다). 주변 제목에서 이름을 붙이거나 레이블을 그 위의 호스트 마크업에 두십시오.
- 각 행은 `aria-level`을 가진 `role="treeitem"`입니다. 열린 노드의 자식은 `div.hk-tree-children`에 살며 `role="group"`으로 **감싸집니다**(ARIA 트리 구조 `treeitem > group > treeitem`). 따라서 보조 기술은 레벨 번호와 선언된 그룹 경계를 모두 얻습니다. 안내선은 장식용 CSS입니다.
- 셰브론 `span`은 두 형태 모두에서 `aria-expanded`도 레이블도 없습니다. 열림 상태는 `data-open` 속성과 회전된 글리프이며, 이것은 시각적일 뿐입니다. **Rust에서 컨테이너 행은 네이티브 `<summary aria-expanded>`입니다**: 포커스 가능하고 Enter / Space로 접히며 `<details>` 요소 자체의 시맨틱에서 알려집니다(정적 임베드는 사용자가 접을 때 `aria-expanded` 속성을 다시 동기화하지 않습니다. 네이티브 disclosure 알림이 권위입니다). 트리 커서(ArrowRight / ArrowLeft)도 추가로 있습니다. Vue에서 행은 평범한 `div`이고 키보드 경로가 전혀 없습니다. Rust 미러는 여기서 Vue 쪽보다 앞서 있습니다.
- Vue에서는 트리 안의 어떤 것도 포커스를 받을 수 없으므로(루트가 Tab 정지점을 갖지 않고 행은 컨트롤이 아닙니다) Vue 트리는 포인터 전용입니다. 미러의 포커스를 받는 루트, `aria-activedescendant`, 커서가 접근 가능한 경로이고, `aria-selected` / `data-selected`가 유일하게 알려지는 선택 사실입니다.
- 아이콘 셀은 레이블이 없는 장식용 글리프이고, 상태가 있는 행은 레이블 텍스트로만 알려집니다. `completed` / `failed` / `muted`는 결코 말이 되지 않으므로, 상태가 읽혀야 하는 호스트는 그것을 레이블이나 형제 텍스트에 두어야 합니다.

## 관련 컴포넌트

- [JsonTree](./json-tree.md) — 같은 행 문법을 JSON 페이로드에 적용한 것으로, 컨테이너, 타입 힌트, 클릭 복사를 가집니다.
- [NavItem](./nav-item.md) — 사이드바 행으로, 트리 의미 대신 링크와 아코디언 분기를 가집니다.
- [TreeNode](./tree-node.md) — 자체 화살표 / 콘텐츠 / 레이블 부분을 가지고 양쪽 반쪽에 미러되는(`HkTreeNode` / `TreeNode`) 레거시 노드입니다.
- [DragDropTree](./drag-drop-tree.md) — 양쪽 반쪽에 미러되는(`HkDragDropTree` / `DragDropTree`) 레거시 재정렬 표면으로, 행을 여는 것뿐 아니라 옮겨야 할 때 씁니다.
