---
title: VirtualTree (legacy) 가상 트리 (레거시)
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree (legacy) 가상 트리 (레거시)

`VirtualTree`는 레거시 마이그레이션 표면입니다. 크고 이미 펼쳐진 트리를 위한 Rust 전용 스크롤 뷰포트입니다. `data` 트리 전체를 `(node, depth)` 쌍의 리스트 하나로 평탄화하고, 스페이서 크기를 `rows × item_height`로 잡으며, 스크롤 창 안의 행과 그 위아래로 `overscan`개의 추가 행만 렌더링합니다. 각 행은 `top: index × item_height`에 고정되고 `padding-left: depth × 24px`를 가집니다. `packages/vue/src`는 이에 비할 것을 배포하지 않으며, 가장 가까운 Vue 리스트 가상화기는 다른 컴포넌트 가족입니다.

- **접히지 않습니다.** 모든 노드는 항상 펼쳐져 있습니다. `flatten`이 모든 자식으로 무조건 재귀하고, 컴포넌트는 열린 집합도, 셰브론도, `on_toggle`도 소유하지 않습니다. 이것은 윈도잉 장치이지 트리 컨트롤이 아닙니다.
- 접기, 선택, 키보드 커서가 있는 진짜 트리에는 [Tree](./tree.md)를, JSON 페이로드에는 [JsonTree](./json-tree.md)를, 레거시 노드별 마크업에는 [TreeNode](./tree-node.md)를 쓰십시오.

## 임포트

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree`는 일반 함수, `VirtualTree(VirtualTreeProps { … })`입니다. 데이터 타입인 `VirtualTreeNodeData`는 **프렐류드에 없으므로** 크레이트 루트에서 가져오십시오. `rsx!` 안에서는 `data`를 빼고 모든 prop을 생략할 수 있습니다. `height`는 `"400px"`, `item_height`는 `32`, `overscan`은 `5`, `on_scroll`은 `None`으로 기본값이 잡힙니다.

## 창과 창이 움직이는 방식

`height`는 숫자가 아니라 CSS 문자열입니다. 컴포넌트는 뷰포트에 그것을 그대로 유지하면서, 행이 몇 개 들어가는지 계산하기 위해 `parse::<f64>()`로 파싱하기도 합니다(`container_height / item_height`, 올림). **단위 없는** 문자열만 파싱되므로, 기본값인 `"400px"`는 `400.0`으로 폴백하고 `"60vh"`나 `"24rem"`을 쓴 호스트도 조용히 같은 400px 창 높이를 얻습니다. `"240px"` 창도 여전히 자기 키가 400px이라고 믿습니다. 스페이서는 평탄화된 행 개수로 크기가 잡히므로, DOM에는 행 창만 있어도 스크롤바는 트리 전체를 반영합니다.

스크롤이 흥미로운 부분입니다. 위치는 `use_signal(0.0)`이고 그것을 쓰는 `onscroll` 핸들러는 **`wasm32`에 대해서만** 컴파일됩니다(`#[cfg(target_arch = "wasm32")]`). `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` 플랫폼 헬퍼로 스크롤 오프셋을 읽기 때문입니다. 다른 대상에서는 핸들러 본문이 비어 있어서 시그널이 결코 움직이지 않고, 창이 결코 나아가지 않으며, 스냅샷은 언제나 첫 `overscan` 패딩 창을 보여 줍니다. `on_scroll`은 `f64`를 나르며 wasm 경로에서만 발생합니다.

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

스냅샷은 정지 화면입니다. wasm 스크롤 이벤트가 없으므로 창은 오프셋 0에 있고, 보이는 슬롯 아래의 두 행은 그냥 만들어지지 않습니다.

## 행, 깊이, 맞지 않는 스타일시트

행은 루트와 **같은** 클래스(`hk-virtual-tree`, `VirtualScrollClass::VirtualTree` 토큰)를 가진 `div`에 인라인 절대 위치와 노드 id를 담은 `data-key` 속성을 더한 것입니다. 그 안의 `span.hk-tree-node-content`가 제목을 담습니다. 그래서 루트와 행은 클래스 이름 하나를 공유하고, 루트의 인라인 `overflow: hidden; height: …`와 루트에는 `data-key`가 없다는 점으로만 구별됩니다. 깊이는 인라인 `padding-left`에만 도달하므로 중첩은 시각적입니다. `disabled`는 `hk-tree-node-disabled`를 더하는데(스타일시트가 모르는 클래스 이름입니다. 아래를 보십시오) 행이 렌더링되는 것을 막지는 **않습니다**. 행에는 클릭 핸들러가 아예 없으므로, 비활성 노드는 그 무효 클래스 말고는 활성 노드와 구별되지 않습니다.

행 조회는 이것을 큰 트리 앞에 두기 전에 알아 둘 만합니다. 보이는 행마다 컴포넌트가 노드 id로 평탄화 리스트 전체를 검색해(`position(|(n, _)| n.id == item.id)`) 인덱스를 되찾습니다. 렌더마다 보이는 행당 O(n) 스캔이므로 비용이 트리와 함께 커지는데, 그것이 바로 이 컴포넌트가 피하려는 일입니다.

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

**시트 불일치 (소스 결함, 스냅샷에서 보입니다).** 이 컴포넌트가 배포하는 스타일시트(`styles/components/virtual-scroll.scss`, `styles/index.scss`가 임포트합니다)는 `.hk-virtual-scroll`, `.hk-virtual-scroll-item`, `.hk-virtual-scroll-content`를 스타일링합니다. *다른* 컴포넌트가 쓰던 이름들입니다. 반면 이 컴포넌트는 `hk-virtual-tree` / `hk-virtual-tree-viewport`를 렌더링합니다. 시트의 규칙 중 맞는 것이 하나도 없고, 루트의 `hk-virtual-tree` 클래스 이름이 모든 행에도 내려앉습니다. 스페이서, 절대 위치, 모든 행 지오메트리는 인라인 스타일에서만 옵니다. 렌더링을 위의 시트가 아니라 최종 상태의 마크업으로 취급하십시오.

## 호출 지점이 대비해야 할 동작

- **모든 노드가 보입니다.** 가지를 필터링하거나 접거나 숨길 방법이 없습니다. 부분 트리를 보여 주려면 잘라 낸 `data`를 넘기십시오.
- **창의 크기는 데이터보다 먼저 정해집니다.** `container_height`는 memos 바깥에서 `height`로 한 번 계산되므로, 런타임에 `height`를 바꿔도 보이는 개수가 다시 도출되지 않습니다.
- **스크롤 시그널은 대상으로 게이트됩니다.** wasm이 아닌 호스트(서버에서 렌더링된 문서 스냅샷 포함)는 영원히 창 0을 렌더링합니다. 이 페이지에 상호작용 예제가 없는 이유입니다. 브라우저 밖에서는 상호작용할 것이 없습니다.
- **오프셋은 창별이 아니라 노드별입니다.** 보이는 행은 평탄화 리스트에서의 절대 인덱스로 렌더링되므로, 슬라이스는 스크롤 오프셋 부근에서 시작하는 **모든** 행의 창입니다. 시작 위의 `overscan` 행이 렌더마다 포함되는 것이 요점이지만, 창보다 짧은 트리는 통째로 렌더링된다는 뜻이기도 합니다(이 페이지의 모든 스냅샷이 그렇게 보여 줍니다).
- **로딩도 빈 상태도 없습니다.** 빈 `data`는 높이가 0인 스페이서와 함께 껍데기를 렌더링합니다. 시트의 `.hk-virtual-scroll-empty` / `-loading` 규칙은 다른 클래스 이름을 위한 것이며 결코 나타나지 않습니다.

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `VirtualTree`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## 접근성

- **루트는 이름 붙은 영역이 아닙니다.** 루트는 `role="tree"`도, `aria-label`도, `aria-multiselectable`도 없는 평범한 `div.hk-virtual-tree`이고, 행도 마찬가지로 `role="treeitem"`과 `aria-level`이 없습니다. 스크린 리더가 얻는 것은 텍스트를 담은 `div`의 연속이고, 중첩은 패딩으로만 표현됩니다. 행이 루트의 클래스 이름을 공유하므로 호스트 쪽 셀렉터조차 `data-key` 없이는 둘을 구별할 수 없습니다.
- **뷰포트는 들어갈 수 있는 스크롤 영역이 아닙니다.** 스크롤러는 `overflow-y: auto`에 `tabindex`가 없는 `div.hk-virtual-tree-viewport`이므로 포커스 정지점이 아닙니다. 키보드 사용자는 브라우저가 허락해야만 방향키로 스크롤할 수 있고, 창이 렌더링하지 않은 행은 접근성 트리에 아예 없습니다. 알려지는 내용은 포인터 사용자가 스크롤함에 따라 바뀝니다.
- **포커스를 받는 행도, 선택되거나 펼쳐진 것도 없습니다.** `aria-selected`, `aria-expanded`, `aria-disabled`가 어디에도 없고 `disabled`는 무효 클래스 이름으로 전달되므로, 비활성 노드는 활성 노드와 똑같이 알려집니다.
- 스페이서(`position:absolute; height: rows × item_height; pointer-events: none`)는 빈 `div`입니다. 리더에게 해롭지는 않지만 리스트가 얼마나 긴지 페이지에 알려 주는 유일한 엘리먼트이며, 노출되지 않습니다.
- 보이는 창만 DOM에 있으므로 **페이지 내 찾기와 스크린 리더의 "모두 읽기"는 리스트의 일부만 봅니다**. 접근 가능한 큰 리스트를 위해서는 호스트가 순수한 가상화기 대신 자체 컨트롤(필터, 페이저)을 가져야 합니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 접기, 선택, 키보드 커서를 갖춘 지원되는 트리입니다.
- [TreeNode](./tree-node.md) — 이 컴포넌트가 평탄화하는 레거시 노드 마크업입니다.
- [JsonTree](./json-tree.md) — 실제 `role="tree"` 루트를 가진 JSON 뷰어입니다.
- [DragDropTree](./drag-drop-tree.md) — 같은 트리 데이터 아이디어 위의 레거시 재정렬 표면입니다.
