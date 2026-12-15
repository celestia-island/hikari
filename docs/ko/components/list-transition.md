---
title: 리스트 전환
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition 리스트 전환

`HkListTransition`은 키가 지정된 리스트의 안무입니다. 행이 페이드와 스케일로 들어오고, 제거될 때 점유하던 공간을 접으며, 형제들이 새 자리로 미끄러져 갑니다. 라이브러리에서 "리스트 항목이 바뀌었다"의 기본 컨테이너로, 행, 카드, 워터폴 모두 직접 만든 트윈 대신 이걸 통해 추가 / 제거 / 재정렬을 돌리므로, 안무, 애니메이션 보고, 동작 줄이기 접기가 한 번만 작성됩니다.

- 렌더링하는 어떤 키 지정 리스트 주위에서나 사용하십시오. 각 행에 안정적인 키를 주고 리스트를 감싸기만 하면 추가 / 제거 / 이동이 패밀리의 모션을 공짜로 얻습니다. 조용히 나타나야 하는 일괄 렌더링 리스트는 기본값인 `appear`를 끈 채로 두십시오.
- [Crossfade](./crossfade.md)의 리스트 형제입니다. 그쪽은 **한** 세대의 콘텐츠를 제자리에서 교환하고, 이쪽은 **여러** 행을 한꺼번에 애니메이션하며 행들이 비운 공간도 소유합니다.
- 인스턴스를 살려 둬야 하는 단일 패널에는 [PaneHolder](./pane-holder.md)를, 상자가 변하는 콘텐츠 교환 하나에는 [TransitionContainer](./transition-container.md)를 사용하십시오.

## 임포트

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition`은 평범한 함수 `ListTransition(ListTransitionProps { … })`이고, `rsx!` 안에서 모든 prop을 생략할 수 있습니다. 빈 `items`와 `leaving` 행이 없는 것은 행을 렌더링하지 않고 패닉하지도 않는 정상적인 빈 리스트입니다. Vue 형태는 행을 키가 지정된 기본 슬롯 자식으로 받고, 미러는 `ListTransitionItem { key, content }`의 `items` 벡터와, 호스트가 아직 붙들고 있는 행을 위한 `leaving` 벡터로 받습니다.

## 변형, 지속 시간 그리고 이동 트랙

다섯 가지 등장/퇴장 변형이 있으며, DOM에서는 모두 `hk-list-{variant}`로 이름이 붙습니다.

- `pop`(기본값), `slide`, `fade` — 표준 등장/퇴장 페이드입니다. 퇴장하는 행은 흐름에서 들어 올려지므로(`position: absolute`) 공간이 즉시 수축합니다.
- `grow` — 한 박자 시차가 있는 스케일 등장입니다. 퇴장은 제자리에서 접히고 형제들이 그 뒤에 생긴 틈을 메웁니다.
- `reveal` — 높이를 인지하는 압착입니다. 들어오는 행은 자연 높이의 80%에서 확장되고 퇴장하는 행은 되물러나므로, 컨테이너 자체의 높이가 애니메이션됩니다.
- `surface` — 창 안무입니다. 행이 97% 스케일에서 자리를 잡으며 페이드 인으로 10px 솟아오르고, 나갈 때는 되가라앉으며 나갑니다. 형제들은 비워진 공간으로 미끄러져 갑니다.

세 가지 사용자 지정 속성이 시계를 담습니다. 이동(FLIP) 트랙은 `--hk-list-duration`(0.3s)으로 돌고, 등장과 퇴장 트랙은 그 절반(0.15s)으로 돌며 이동과 **동시에** 시작합니다. 옛 행이 줄어드는 동안 이웃이 미끄러지고, 아무것도 기다리지 않습니다. 호스트는 인스턴스마다 `duration` / `enterDuration` / `leaveDuration`(CSS 시간, 호스트 요소에 세 속성으로 게시됨)으로 덮어쓰거나, 사용자 지정 속성이 상속되므로 어떤 조상에서든 그 속성을 설정할 수 있습니다.

`move`는 형제들의 FLIP 패스에 옵트인합니다. 끄면 호스트 요소가 대신 `hk-list-move-disabled`를 지닙니다. Vue 전용입니다. Rust 미러도 그 클래스를 씁니다(`move_enabled` prop) 하지만 tairitsu는 FLIP 패스 없이 패치하므로, 그쪽에서는 어느 쪽이든 미끄러지는 것이 없습니다.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**스냅숏은 정지 프레임이고, 안무는 그 안에 없습니다.** Rust 카드는 한 배치를 그립니다. `items` 순서대로 세 개의 활성 행과, 그 뒤에 남겨진 고스트 하나입니다. 단계는 기본값 `Idle`이므로 어느 행도 전환 클래스를 지니지 않고, 고스트는 꼬리에 덧붙은 여분의 행일 뿐이며, 정착한 배치의 그림입니다. 그것을 움직이게 할 모든 단계(`-enter-from`에 준비 중인 행, FLIP하는 형제들, 줄어들며 나가는 고스트)는 호스트 런타임이 구동하고, 스냅숏은 그중 아무것도 실행하지 않고 마크업을 렌더링합니다.

## 제어 배치(Rust) 대 TransitionGroup(Vue)

Vue의 `TransitionGroup`은 배치를 자식별 훅으로 돌립니다. `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave`가 보고된 전환 윈도 하나를 참조 계수하고, `beforeLeave`는 퇴장 행을 패치 전 기하에 고정해 절대 위치 고스트가 사용자가 마지막으로 본 자리에 정확히 머물게 합니다. tairitsu에는 전환 훅이 없으므로 미러는 배치를 **제어 `phase`** 로 바꿉니다.

- `enter` — 배치가 막 준비된 상태: 들어오는 행은 `*-enter-from`, 나가는 행은 `*-leave-from`입니다.
- `entering` — 진행 중: 들어오는 행은 `*-enter-to`, 나가는 행은 `*-leave-to`입니다.
- `leaving` — 꼬리: 활성 행은 정착했고 나가는 행만 여전히 애니메이션합니다.
- `idle` — 진행 중인 것이 없고, 클래스가 전혀 없습니다.

`list_transition_row_classes`가 완전한 표이고, `list_transition_name`은 `disabled`일 때 `hk-list-none`을 주며(그때도 단계 매핑은 그대로이고 접두사만 바뀝니다), `list_transition_ghost_keys`는 보존 규칙입니다. 다시 `items`에 들어온 키는 결코 고스트되지 않고, 중복은 합쳐지며, 빈 키는 결코 행의 키가 되지 않습니다. `list_transition_uses_absolute_leave`는 퇴장 규칙이 호스트의 기하 고정을 필요로 하는 변형들의 집합이고, `list_transition_enter_ms`는 변형이 필요로 하는 예산이며, 그래서 모든 변형이 320ms 보고 윈도 안에 머뭅니다.

정지 프레임에서도 보이는 두 가지 구조적 차이가 있습니다. 미러는 **모든 행을, 클래스가 `list_transition_row_classes()`의 반환값 그 자체인 평범한 `div`로 감쌉니다** — `hk-list-{variant}-enter-active`와 `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`, 또는 `hk-list-{variant}-leave-active`와 `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`를 싣고(`disabled`이면 접두사가 `hk-list-none`로 바뀝니다), 패치 키와 `data-list-key`를 담습니다. tairitsu가 호출자가 공급한 요소에 클래스를 주입할 수 없기 때문입니다. 여분의 상자에 민감한 레이아웃을 가진 호스트는 `[data-list-key]`로 자기 행을 가리키거나 행 내용에 직접 스타일을 줄 수 있습니다. 이미 정착한(`Idle`) 행은 클래스를 전혀 갖지 않고, 두 번째 고정 래퍼 클래스도 없습니다. `.hk-list-item`이라는 상자는 은퇴한 markdown 시트가 그리던 것이고, 이제 이 트리에는 그것을 내보내는 행도, 시트에 그것을 그리는 규칙도 남아 있지 않습니다. 그리고 미러는 변형이 여섯이 아니라 다섯입니다. Vue의 `surface` 변형(창 안무)에는 대응물이 없어 `ListTransitionVariant`는 `pop` / `slide` / `fade` / `grow` / `reveal`을 제공하며, surface 모션을 원하는 Rust 호스트는 이를 직접 만들거나 Vue 컴포넌트를 써야 합니다.

Rust에서 행 지속 시간은 prop이 아니라 시트의 사용자 지정 속성이므로, 보고 예산은 Vue의 인스턴스별 확장이 아니라 상수 `LIST_TRANSITION_REPORT_MS`(320 ms)입니다.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

그 펜스는 흥미로운 정지를 고정합니다. `phase: Entering`은 살아남은 두 행에 `hk-list-slide-enter-to`를, 남겨진 `one`에 `hk-list-slide-leave-to`를 붙이는데, 그 고스트는 배치 뒤를 따라갑니다. 고스트가 나가는 도중이고 살아남은 행들은 이미 자리를 잡은 프레임입니다. `appear`는 Vue 전용입니다. 제어 호스트는 `Enter`에서 시작해 마운트 시 등장을 표현하고, 미러에는 그런 prop이 아예 없습니다.

## 동작 줄이기, 그리고 호스트가 빚진 기하

시트는 `prefers-reduced-motion: reduce`에서 그리고 호스트의 `html[data-css-animations="0"]` 스위치에서 모션을 끕니다. 리스트는 접기나 필터가 한꺼번에 열 행을 지울 수 있는 바로 그 장소이고, 그 접기가 움직이지 말라고 요청한 독자에게 슬라이드쇼가 되어서는 안 됩니다. 옵트아웃이 인라인 지속 시간이 아니라 시트에 쓰여 있으므로, 미디어 쿼리가 두 형태 모두에 닿습니다.

Rust 호스트가 미러에 빚진 유일한 것은 고정입니다. 퇴장 규칙이 행을 흐름 밖으로 들어 올리는 변형(`pop` / `slide` / `fade` / `grow`)에서는 고스트가 호스트의 패딩 상자를 기준으로 배치되고, 내용에 맞춰 줄어드는 호스트는 고스트가 흐름을 떠나는 순간 원점을 다시 맞춥니다. Vue는 `beforeLeave`에서 패치 전 기하로 행을 고정하고 같은 패치 패스에서 보정하며, 미러는 그 측정을 호스트에 맡깁니다. `list_transition_uses_absolute_leave`가 이를 필요로 하는 변형 부류를 이름 짓고, 호스트가 남겨진 행의 크기와 위치를 스스로 정합니다.

애니메이션 보고는 두 형태 모두에서 배치 전체에 걸쳐 참조 계수됩니다. N개 행의 배치가 공유 트랙에 N개의 청구를 준비하고, 마지막 행이 정착할 때까지 트랙이 준비된 채로 남습니다. 그래서 CSS 작업보다 오래 살아야 하는 JS 안무(행이 사라진 뒤의 시트 재배치)가 중간에 끊기지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**속성** — `ListTransition`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## 접근성

- 죽어 가는 행은 Vue에서 죽은 콘텐츠입니다. 퇴장 행은 흐름 밖으로 고정되기 전에 `inert`로 설정되므로 클릭을 받지 않고, 더 중요하게는 Tab 포커스를 받지 않습니다. `pointer-events: none`만으로는 그렇게 되지 않습니다. 퇴장 도중의 Tab은 운명이 정해진 컨트롤에 포커스를 주고, 그것이 언마운트될 때 포커스를 `body`로 떨어뜨립니다. 미러는 호스트를 위해 행을 inert로 표시할 수 없고(그 행들은 평범한 상자입니다), 고스트를 붙들고 있는 호스트도 같은 일을 해야 합니다.
- 행이 아니라 배치를 알리십시오. `TransitionGroup`은 라이브 영역도 리스트 역할도 더하지 않으며, 미러도 마찬가지입니다. 사용자의 동작 없이(필터, 새로 고침) 행이 나타나거나 사라진다면, 개수는 호스트 자체의 상태 줄에 속합니다.
- 키는 레이블이 아니라 정체성입니다. 모션은 행의 `data-list-key`를 따라갑니다. 다른 콘텐츠에 키를 재사용하면 옮겨진 행이 편집처럼 보이고, 같은 행에 키를 바꾸면 제거 더하기 삽입처럼 보입니다.
- 동작 줄이기 아래에서는 행이 그냥 나타나고 사라집니다. 시트 자체의 접기이고 덮어쓸 인라인 지속 시간도 없으므로, 콘텐츠가 전환 중간에 멈춰 서는 일은 없습니다.
- 호스트 요소는 역할이 없는 평범한 컨테이너입니다. 리스트 의미론(`ul` / `li`, 또는 ARIA 리스트)은 호스트가 제공할 것이고, 이 컴포넌트는 그것을 더하지도 빼지도 않습니다. 리스트가 문서 의미의 리스트일 때는 `tag="ul"`과 키가 지정된 `<li>` 행을 넘기십시오.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — 한 세대의 콘텐츠를 제자리에서 교환하는, 이 컴포넌트의 여러 행 형제입니다.
- [TransitionContainer](./transition-container.md) — "리스트"가 실제로는 단일 패널일 때, 상자가 변형되는 콘텐츠 교환 하나입니다.
- [DirectionalSwap](./directional-swap.md) — 방향을 인지하는 패널 교환으로, 이 페이지의 나머지 Vue 쪽 차이들과 마찬가지로 Vue 전용입니다.
- [PaneHolder](./pane-holder.md) — 행을 다시 만들면 안 될 때의 마운트 유지 대안입니다.
