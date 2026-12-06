---
title: 스타 시스템
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem 스타 시스템

`HkStarSystem`은 바로 쓸 수 있는 3D 비즈니스 장면입니다. 허브들이 원점과 황금각 고리에 항성으로 놓이고, 노드들이 행성처럼 그 주위를 공전하며, 각 천체는 이름, 상태, 상세를 담은 레이블 칩을 지닙니다. 이 컴포넌트는 [Board3D](./board-3d.md)만 렌더링하고 그 밖에는 아무것도 렌더링하지 않으므로 board-3d 합성물에 속합니다. 루트, 캔버스 슬롯, 레이블 레이어, 오버레이는 모두 보드의 것입니다.

호스트가 로스터와 선택을 소유하고, 컴포넌트는 결정론적 **레이아웃**, 즉 행성이 어떤 항성에 속하는지, 궤도 반지름, 주기, 자전을 소유합니다. 이 분업이 핵심입니다. 레이아웃은 토폴로지를 추측하지 않으며 id의 안정적인 해시로 위치를 도출하므로, 같은 로스터는 항상 같은 장면을 그립니다.

### 사용 시점

- 함대, 클러스터, 또는 그래프보다 태양계로 읽는 편이 나은 허브-스포크 토폴로지를 페이지에 보여 줄 때 사용하십시오.
- 페이지 자체의 객체로 구성된 보드만 필요하면 [Board3D](./board-3d.md)이고, 그것이 도킹하는 구석 미니맵은 [Minimap3D](./minimap-3d.md)입니다.
- 2D 토폴로지는 [Board](./board.md)입니다. 이 컴포넌트는 그래프 편집기가 아니라 장면입니다.

## 임포트

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies`는 양쪽 모두 필수이며 레이아웃에 필요한 유일한 입력입니다. Vue 쪽에서 각 바디는 `{ id, label, role, status, online, endpointCount?, detail? }`이고 `role`은 `"star"` 또는 `"planet"`입니다. Rust 쪽에서는 `StarSystemBodyInput`이고 `role: StarSystemRole`과 같은 필드를 가지며, `endpoint_count: u32`와 `detail: String`이 위치 인자로 들어갑니다. id를 제외한 모든 필드는 레이아웃이 칩에 그대로 복사하는 데이터일 뿐 해석하지 않습니다. 예외는 항성/행성을 결정하는 `role`과 위성계를 그리는 `endpoint_count`입니다.

`minimap_slot`은 Rust 미러에서 필수이며 호스트의 [Minimap3D](./minimap-3d.md)를 마운트합니다. `children`은 오버레이 레이어입니다.

## 레이아웃 문법

허브가 하나면 원점에 계의 항성으로 놓입니다. 허브가 여러 개면 황금각 고리를 따르며, 두 항성이 겹치지 않을 만큼 간격이 벌어집니다. 행성은 자기 id의 안정적인 해시로 항성에 배정되며, 이는 레이아웃일 뿐 토폴로지가 아닙니다. 궤도 반지름은 그 항성의 무리 안에서의 순서에서 나오므로 한 계 안에서 반지름이 겹치지 않습니다. 주기는 케플러식(`T ∝ r^1.5`)이고 자전은 tier에 비례하므로, 바깥 행성이 안쪽 행성보다 눈에 띄게 더 오래 걸립니다.

해시는 Vue 소스에서 바이트 단위로 옮겼으며, 마지막 곱셈이 JavaScript의 배정밀도 곱셈이라 그 반올림된 곱이 하위 비트를 결정한다는 세부 사항까지 포함합니다. 이것은 중요합니다. "더 깔끔한" 정수 해시는 행성을 Vue 장면과 다른 항성에 배정하게 되어, 같은 로스터에 대해 두 프리뷰가 서로 다른 결과를 보이게 됩니다.

위성 수는 천체마다 상한이 있습니다. 스테이션이 예순 개인 허브가 장면을 자갈밭으로 덮어 버리면 안 되기 때문입니다. 반면 레이블 칩은 실제 개수를 그대로 보고합니다.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 레이블, 선택과 카메라

각 천체의 칩은 `label · status · detail`을 가운뎃점으로 이어 보여 주며 빈 부분은 건너뜁니다. 로스터의 코어 칩은 기본값이 "Core"입니다. 칩은 보드의 CSS2D 레이블에 대응하는 DOM 요소이므로 페이지의 접근성 트리에 텍스트로 존재하고 클릭해서 선택할 수 있습니다. 선택하면 `update:selectedId`가 발생합니다. 이미 선택된 천체를 다시 클릭하면 카메라는 여전히 중앙으로 이동하며, **선택 해제**만 멱등입니다. 로스터에서 빠진 천체의 선택은 해제되고 `null`로 발생합니다.

카메라는 보드의 것이며 이 컴포넌트가 고정합니다. `fov` 45, 거리 범위 3 … 420, 투명 배경, 초기 시점 `[22, -19, 34]`입니다. 선택이 명시적일 때 장면이 이동하지만, **재마운트는 이동 없이 커서를 복원**합니다. 장면 → 리스트 → 장면 왕복이 카메라를 가로채면 안 되기 때문입니다. Vue는 호스트가 이런 이동을 직접 구동하려는 경우를 위해 `focusBody(id)`와 `frameFleet(ms)`도 노출합니다.

`[D]` 두 쪽은 장면을 서로 다른 방식으로 담당합니다. Vue는 보드의 엔진 위에 `holographicFleetScene`(다면체, 코로나, 위성, 궤도 고리, 조명)을 구성하고 모든 GPU 리소스를 스스로 해제합니다. Rust 미러는 미러링된 보드 표면을 구성하고 함대가 사용할 카메라와 투영된 칩을 넘깁니다. 호스트가 천체를 그리는 데 필요한 모든 것이 내보내집니다(`star_system_build_spec`, `star_system_body_position_at`, `star_system_satellite_orbit`, `star_system_fleet_enclosure`, `star_system_focus_flight_pose`, `star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 시계, 칩 포매터와 호스트의 몫

Vue의 장면은 보드의 애니메이션 루프에서 돌아가며 모든 천체를 `elapsed` 시점으로 배치합니다. 프레임은 렌더러에서 오므로 호스트의 몫은 로스터뿐입니다. `makeLabel`과 `makeCoreLabel`을 사용하면 호스트가 자기 칩 요소를 만들 수 있습니다. 지역화하고, 내용을 덧붙이고, 자체 클릭 동작을 넣을 수 있습니다. 기본 동작은 이어 붙인 텍스트로 `div.hk-star-system-chip`을 만듭니다.

`[D]` Rust 미러는 이 셋 모두를 대체합니다. `t`는 **제어 prop**(장면 시작 이후 초)이므로 투영, 앵커, 프레이밍이 `(bodies, t)`의 순수 함수가 됩니다. 그리고 `label_formatter`는 body → string 콜백입니다. WASI 렌더러는 DOM 노드를 만들 수 없기 때문입니다. 칩의 겉모양(`.hk-star-system-chip[.is-core]`)은 양쪽 모두 시트의 것이고 동일합니다.

`[D]` 사라진 선택을 감시하던 로직은 Rust 쪽에서 순수 술어(`star_system_selected_still_exists`)가 되므로, 호스트의 자체 리듀서가 감시자 없이 적용할 수 있습니다. `[D]` Rust의 `bodies` 리스트는 렌더링할 때마다 다시 레이아웃합니다. 결정론적 레이아웃 덕분에 그 비용이 저렴하기 때문이며, Vue는 로스터 참조가 바뀔 때만 장면을 다시 구성합니다.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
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
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**속성** — `StarSystem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## 접근성

- 장면은 보드의 접근성을 그대로 물려받습니다. 루트에 **역할도 이름도 tabindex도 없고**, 모든 카메라 상호작용은 포인터 전용입니다. 스크린 리더가 도달할 수 있는 콘텐츠는 칩뿐입니다.
- 칩은 실제 DOM 텍스트(`label · status · detail`)이므로, 천체 자체는 3D 메시여도 리더는 각 천체의 정체와 상태를 듣습니다. Vue의 `makeLabel`은 호스트가 그 자리에 더 강한 형태(제목, 버튼)를 넣게 해 주지만, Rust의 `label_formatter`는 텍스트만 반환하므로 그 칩은 자체 역할을 지닐 수 없습니다.
- 칩은 클릭해서 선택할 수 있으므로 키보드 경로가 없는 포인터 어포던스입니다. 키보드로 선택해야 하는 호스트는 오버레이 슬롯에 자체 로스터를 렌더링하고 그것으로 `selectedId`를 구동해야 합니다.
- 선택 변경이나 천체의 오프라인 전환을 알리는 라이브 영역이 없습니다. `online`은 그림만 바꿉니다. 상태 전환을 알려야 하는 호스트는 오버레이 안의 자체 크롬에서 해야 합니다.
- 보드가 도킹하는 미니맵은 모든 버튼에 자체 이름을 담습니다. [Minimap3D](./minimap-3d.md)를 참조하십시오.
- `failed` 상태에서는 보드가 호스트가 제공하는 대체 슬롯으로 바뀝니다. 전환을 알리는 것이 없으므로, 그 슬롯을 빈 요소가 아니라 실제 메시지로 만드십시오.

## 관련 컴포넌트

- [Board3D](./board-3d.md) — 이 장면이 렌더링되는 3D 표면이며, 카메라, 레이블 레이어, 피킹 계약을 설명하는 페이지입니다.
