---
title: 가상 트리
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree`(Vue)와 `VirtualTree`(Rust)는 크레이트 경계의 양쪽에 놓인 같은 레거시 윈도잉 장치입니다. 크고 이미 펼쳐진 트리를 위한 스크롤 뷰포트입니다. 두 반쪽 모두 `data` 트리 전체를 `(node, depth)` 쌍의 리스트 하나로 평탄화하고, 스페이서 크기를 `rows × item_height`로 잡으며, 스크롤 창 안의 행과 그 위아래로 `overscan`개의 추가 행만 렌더링합니다. 각 행은 `top: index × item_height`에 고정되고 `padding-left: depth × 24px`를 가집니다. prop 표면은 같은 여섯 필드입니다(`data`, `height`, `itemHeight` / `item_height`, `overscan`, `class`, 그리고 스크롤 보고: Vue의 `onScroll` prop과 Rust의 `on_scroll`). 이것은 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 창을 그릴 수 있도록 존재하는 것이지, 새 표면이 이것을 골라야 해서 있는 것이 아닙니다.

- **접히지 않습니다.** 모든 노드는 항상 펼쳐져 있습니다. 평탄화 걷기는 모든 자식으로 무조건 재귀하고, 컴포넌트는 열린 집합도, 셰브론도, 토글도 소유하지 않습니다. 이것은 윈도잉 장치이지 트리 컨트롤이 아닙니다.
- 접기, 선택, 키보드 커서가 있는 진짜 트리에는 [Tree](./tree.md)를, JSON 페이로드에는 [JsonTree](./json-tree.md)를, 레거시 노드별 마크업에는 [TreeNode](./tree-node.md)를 쓰십시오.

## 임포트

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

Rust 형태는 일반 함수, `VirtualTree(VirtualTreeProps { … })`입니다. 데이터 타입인 `VirtualTreeNodeData`는 **프렐류드에 없으므로** 크레이트 루트에서 가져오십시오. `rsx!` 안에서는 `data`를 빼고 모든 prop을 생략할 수 있습니다. `height`는 `"400px"`, `item_height`는 `32`, `overscan`은 `5`, `on_scroll`은 `None`으로 기본값이 잡힙니다. Vue 형태는 같은 필드를 Vue의 철자로 받으며 `data`는 필수입니다.

## 창과 창이 움직이는 방식

`height`는 숫자가 아니라 CSS 문자열입니다. 두 반쪽 모두 뷰포트 인라인 스타일에 그것을 그대로 유지하면서, 행이 몇 개 들어가는지 계산하기 위해 파싱하기도 합니다(`container_height / item_height`, 올림). 파싱은 Rust 형태의 `height.parse::<f64>().unwrap_or(400.0)`이며, Vue 반쪽은 **완전한 `f64` 문법**을 미러링합니다. **단위 없는** 십진수(지수도 가능)는 파싱되고, `inf` / `infinity` / `nan`(대소문자 무관, 부호 가능)도 파싱됩니다 — `"NaN"`은 NaN으로, `"inf"`는 ±Infinity로 파싱됩니다. 그 밖의 모든 것 — 기본값인 `"400px"`, 단위를 지닌 모든 문자열(`"60vh"`, `"24rem"`), 빈 문자열 — 은 파싱에 실패해 `400.0`으로 폴백합니다. 이후의 계산은 Rust의 `as usize` 포화를 미러링합니다. NaN/±Inf에서 나온 개수는 포화되므로, `"NaN"` 높이에서는 `overscan` 패드 행만 보이고 `"inf"` 높이에서는 창이 트리 전체로 넓어집니다. Vue 반쪽은 같은 문법과 같은 포화를 실행하므로 이런 특이한 값에서도 두 창은 똑같이 움직입니다. 스페이서는 평탄화된 행 개수로 크기가 잡히므로, DOM에는 행 창만 있어도 스크롤바는 트리 전체를 반영합니다.

스크롤은 두 반쪽이 다른 배선으로 같은 수에 도달하는 부분입니다. 위치는 시그널/ref이고 그것을 쓰는 핸들러는 뷰포트의 스크롤 이벤트입니다. Rust 핸들러는 **`wasm32`에 대해서만** 컴파일됩니다(플랫폼 헬퍼 `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`로 오프셋을 읽기 때문입니다). 그래서 다른 대상에서는 창이 결코 나아가지 않습니다. Vue 반쪽은 네이티브 `scroll` 이벤트를 묶고 `scrollTop`을 직접 읽으므로, 같은 콜백(`onScroll` / `on_scroll`, 오프셋을 나름)이 어떤 브라우저에서도 작동하고 서버에서는 그저 한 번도 발생하지 않습니다. 두 창 계산은 같은 세 줄입니다: `start = floor(scrollTop / item_height)`, 가시 개수 `ceil(window / item_height)`, 그리고 양 끝에 더해지는 `overscan` 행입니다.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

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

스냅샷은 정지 화면입니다. 스크롤이 없으면 창은 오프셋 0에 있고, 보이는 슬롯 아래의 행은 그냥 만들어지지 않습니다.

## 행, 깊이, 그리고 마침내 맞는 스타일시트

행은 루트와 **같은** 클래스 `hk-virtual-tree`를 가진 `div`에 인라인 절대 위치와 노드 id를 담은 `data-key` 속성을 더한 것입니다. 그 안의 `span.hk-tree-node-content`가 제목을 담습니다. 그래서 루트와 행은 클래스 이름 하나를 공유하고, 루트의 인라인 `overflow: hidden; height: …`와 루트에는 `data-key`가 없다는 점으로만 구별됩니다. 깊이는 인라인 `padding-left`에만 도달하므로 중첩은 시각적입니다. `disabled`는 `hk-tree-node-disabled`를 더하지만 행이 렌더링되는 것을 막지는 **않습니다**. 행에는 클릭 핸들러가 아예 없으므로, 비활성 노드는 활성 노드와 그리기로만 구별됩니다.

행 조회는 이것을 큰 트리 앞에 두기 전에 알아 둘 만합니다. 보이는 행마다 컴포넌트가 노드 id로 평탄화 리스트 전체를 검색해 인덱스를 되찾습니다. 렌더마다 보이는 행당 O(n) 스캔이므로 비용이 트리와 함께 커지는데, 그것이 바로 이 컴포넌트가 피하려는 일입니다. 중복된 id는 두 반쪽 모두에서 첫 출현의 슬롯으로 뭉칩니다.

**시트의 역사:** 크레이트 자신의 스타일시트(`styles/components/virtual-scroll.scss`)는 이 컴포넌트가 결코 내보내지 않는 `hk-virtual-scroll-*` 이름들을 스타일링했습니다. Rust 행을 그리지 못하게 남겨 둔 불일치입니다. 그 낡은 스타일시트는 미러 물결에서 은퇴했고, Rust 반쪽은 이제 레지스트리에서 벤더링된 미러 스타일시트(`vue-mirror/components/HkVirtualTree.scss`)를 직접 컴파일합니다. 런타임 마크업에 일치하는 그 스타일시트가 이 가족의 유일한 그리기 근원이며, 두 반쪽 모두 거기서 렌더링합니다.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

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

## 호출 지점이 대비해야 할 동작

- **모든 노드가 보입니다.** 가지를 필터링하거나 접거나 숨길 방법이 없습니다. 부분 트리를 보여 주려면 잘라 낸 `data`를 넘기십시오.
- **창의 크기는 데이터보다 먼저 정해지고, 높이가 바뀌면 반쪽이 갈립니다.** Rust 반쪽은 `container_height`를 한 번 고정하고(메모는 `height`를 다시 읽지 않음), 런타임에 `height`를 바꿔도 보이는 개수가 다시 도출되지 않습니다. Vue 반쪽은 `height`를 반응형으로 다시 파싱하며(`computed`), 같은 변경이 창을 움직입니다.
- **스크롤 보고는 환경으로 게이트됩니다.** Rust 반쪽은 wasm 아래에서만 보고하고, Vue 반쪽은 진짜 스크롤 이벤트마다 보고합니다. 정적 스냅샷은 양쪽 모두 창 0을 렌더링합니다. 이 페이지에 상호작용 예제가 없는 이유입니다.
- **오프셋은 창별이 아니라 노드별입니다.** 보이는 행은 평탄화 리스트에서의 절대 인덱스로 렌더링되므로, 슬라이스는 스크롤 오프셋 부근에서 시작하는 **모든** 행의 창입니다. 시작 위의 `overscan` 행이 렌더마다 포함되고, 창보다 짧은 트리는 통째로 렌더링됩니다.
- **로딩도 빈 상태도 없습니다.** 빈 `data`는 높이가 0인 스페이서와 함께 껍데기를 두 반쪽 모두에서 렌더링합니다.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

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

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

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

- **루트는 이름 붙은 영역이 아닙니다.** 루트는 `role="tree"`도, `aria-label`도 없는 평범한 `div.hk-virtual-tree`이고, 행도 마찬가지로 `role="treeitem"`과 `aria-level`이 없습니다. 스크린 리더가 얻는 것은 텍스트를 담은 `div`의 연속이고, 중첩은 패딩으로만 표현됩니다. 행이 루트의 클래스 이름을 공유하므로 호스트 쪽 셀렉터조차 `data-key` 없이는 둘을 구별할 수 없습니다.
- **뷰포트는 키보드 사용자가 들어갈 수 있는 스크롤 영역이 아닙니다.** 스크롤러는 `overflow-y: auto`에 `tabindex`가 없는 `div.hk-virtual-tree-viewport`이므로 포커스 정지점이 아닙니다. 창이 렌더링하지 않은 행은 접근성 트리에 아예 없습니다. 알려지는 내용은 포인터 사용자가 스크롤함에 따라 바뀝니다.
- **포커스를 받는 행도, 선택되거나 펼쳐진 것도 없습니다.** `aria-selected`, `aria-expanded`, `aria-disabled`가 어디에도 없고 `disabled`는 무효 클래스 이름으로 전달되므로, 비활성 노드는 활성 노드와 똑같이 알려집니다.
- 스페이서(`position:absolute; height: rows × item_height; pointer-events: none`)는 빈 `div`입니다. 리더에게 해롭지는 않지만 리스트가 얼마나 긴지 페이지에 알려 주는 유일한 엘리먼트이며, 노출되지 않습니다.
- 보이는 창만 DOM에 있으므로 **페이지 내 찾기와 스크린 리더의 "모두 읽기"는 리스트의 일부만 봅니다**. 접근 가능한 큰 리스트를 위해서는 호스트가 순수한 가상화기 대신 자체 컨트롤(필터, 페이저)을 가져야 합니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 접기, 선택, 키보드 커서를 갖춘 지원되는 트리입니다.
- [TreeNode](./tree-node.md) — 이 컴포넌트가 평탄화하는 레거시 노드 마크업입니다.
- [JsonTree](./json-tree.md) — 실제 `role="tree"` 루트를 가진 JSON 뷰어입니다.
- [DragDropTree](./drag-drop-tree.md) — 같은 트리 데이터 아이디어 위의 레거시 재정렬 표면입니다.
