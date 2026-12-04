---
title: PhaseTransition 단계 전환
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition 단계 전환

`HkPhaseTransition`은 상태 기계 교체입니다. `type`을 가진 `state` 객체를 주면, 그 type 이름의 슬롯을 `mode="out-in"` 전환 안에서 그 type과 상태의 나머지로 키를 잡아 렌더링합니다. "이 표면에는 이름 있는 단계가 있고 각 단계에 자체 마크업이 있다"(로딩, 비어 있음, 오류, 완료)를 위한 작고 오래된 기본 요소입니다.

- 단계가 이미 닫힌 슬롯 집합이고 각 단계의 마크업이 따로 쓰여 있을 때 쓰십시오. 변화는 슬라이드가 있는 짧은 페이드(`out-in`: 새 단계가 오기 전에 옛 단계가 나감)이고, 한 번에 한 단계입니다.
- [Crossfade](./crossfade.md)와 같은 도구가 **아닙니다**. 그쪽은 두 세대를 한 셀에 두고 순수한 불투명도로 디졸브하며, 이쪽은 슬롯에 키를 잡아 두 단계 사이에 이탈 박자가 있는 페이드와 `translateY`를 돌립니다. 잘라야 할 것이 없고 빈 박자를 원하지 않는다면 Crossfade가 현대적인 선택입니다.
- 자체 크기 안무가 없습니다. 상자는 단계 자체의 콘텐츠를 따릅니다. 상자가 모프해야 하는 교체는 [TransitionContainer](./transition-container.md)입니다.

## 임포트

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition`은 평범한 함수 `PhaseTransition(PhaseTransitionProps { … })`이고, `rsx!` 안에서 모든 prop을 생략할 수 있습니다. 단계 이름과 다이제스트의 기본값은 빈 문자열이고, `content`도 마찬가지여서 아무것도 없는 둘레에 래퍼를 렌더링합니다. `phase_transition_key`는 전환 키를 만드는 공개 헬퍼로, 호스트가 컴포넌트 밖에서 같은 키 도출을 고정할 수 있습니다.

## 단계, 슬롯, 키

`state`는 `{ type, ... }`입니다. 컴포넌트는 `state.type`이라는 슬롯을 찾아 전체 상태를 인자로 렌더링하고, 슬롯이 없으면 `null`을 렌더링합니다. 래퍼도, 오류도 없습니다. 렌더링된 콘텐츠는 `div.hk-phase-content`로 감싸지고, 래퍼의 키는 `state.type`에 나머지 필드의 JSON 다이제스트를 더한 것이므로, 단계가 바뀌면 노드의 키가 다시 잡히고 같은 단계 안에서 무관한 필드가 바뀌어도 키가 다시 잡힙니다.

트리가 `<Transition name="hk-phase" mode="out-in" appear>`이므로, 첫 단계는 마운트 시 페이드 인하고(여기서 `appear`는 무조건), 변화는 들어오는 단계의 엔터 전에 나가는 단계의 리브를 실행하며, 시트의 커브는 의도적으로 비대칭입니다. 양방향 모두 빠르고(0.15초) `hk-phase-enter-from`은 `translateY(8px)`, `hk-phase-leave-to`는 `translateY(-8px)`입니다.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**스냅숏은 정지 프레임이므로 페이드와 슬라이드는 그 안에 없습니다.** Rust 카드는 들어오는 단계를 두 박자 사이의 모습으로 그립니다. `hk-phase-content` 래퍼가 존재하고, `key`를 지니며, 단계 자체 콘텐츠를 담습니다. `hk-phase-*` 클래스와 그 사이의 `translateY`는 전환을 실행 중인 런타임에 속하며, 스냅숏은 그것을 하지 않습니다. 버튼 행이 스냅숏에서 무효한 장식인 것도 같은 이유입니다. 스냅숏은 클릭을 결코 실행하지 않습니다.

## Rust 미러가 지니는 것과 지니지 않는 것

미러는 **적응**이며, 그 파일 헤더가 그렇게 말합니다. 구조상 다른 점이 셋 있습니다.

- **이름 있는 슬롯이 없습니다.** tairitsu rsx에는 슬롯 레지스트리가 없으므로, 호출자는 활성 단계의 콘텐츠를 여러 슬롯 중 하나가 아니라 `content`(요소)로 넘깁니다. 단계 자체 이름은 여전히 `phase` prop을 받는데, 키의 일부이기 때문입니다.
- **키 다이제스트는 호출자의 것입니다.** Vue는 내부에서 `type + JSON.stringify(entries)`를 계산합니다. 미러에는 런타임 JSON 리플렉션이 없으므로, 호스트가 같은 비-`type` 필드의 자체 다이제스트인 `detail`을 넘기고, 미러는 `phase + ":" + detail`로, `detail`이 비어 있으면 `phase`만으로 키를 잡습니다. `phase_transition_key`가 하는 일이 그것이며, 두 형태의 DOM이 같아도 키가 **바이트 동일하지 않은** 이유도 그것입니다.
- **전환 드라이버가 없습니다.** `tairitsu`에는 `<Transition>` 장치가 없으므로, 시트의 `.hk-phase-enter-active` / `-leave-active` 클래스는 Rust에서 자동 드라이버가 없습니다. 키가 바뀌면 래퍼는 그저 **다시 마운트**하고, 페이드를 원하는 호스트는 그 클래스를 직접 적용해야 합니다. CSS는 두 형태 모두에서 여전히 컴파일되어 배포되므로, 동작은 다르더라도 스타일시트는 일치합니다.

또한 이 컴포넌트는 어느 형태에서도 콘텐츠를 결코 막지 않습니다. 단계는 구조상 배타적이므로 겹침도 죽은 사본도 없습니다. 이 오래된 기본 요소가 디졸브 계열보다 *단순한* 유일한 지점이며, 그 대가로 이탈 박자를 치릅니다.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

위의 두 카드가 키 다이제스트의 요점입니다. `type`은 같고 다른 필드가 다르므로 **키가 둘**이고, 하나의 단계가 조용히 수정되는 것이 아니라 두 번의 별도 교체입니다. Vue 예제는 같은 것을 반대편에서 보여 줍니다. `attempt` 필드가 상태의 일부이므로, 실패할 때마다 오류 단계에 다시 들어가 페이드를 다시 재생합니다. 정지 프레임에서는 두 Rust 카드가 구별되지 않습니다. 차이는 픽셀이 아니라 `div.hk-phase-content` 안의 키가 지닙니다.

## reduced motion과 시트

시트는 `prefers-reduced-motion: reduce`에서 불투명도 크로스페이드를 유지하고 양쪽의 `translateY` 슬라이드를 버리며, 두 트랙을 `--duration-fast`로 줄입니다. 호스트의 전역 `html[data-css-animations="0"]` 스위치는 호스트 자체 테마 시트가 처리하며, 그 시트는 다른 모든 전환처럼 이것들도 고정합니다. 미디어 블록은 스위치를 연결하지 않은 호스트를 위한 것입니다. Rust 형태에서는 호스트가 클래스를 적용하지 않는 한 이 중 아무것도 실행되지 않으므로, reduced-motion Rust 호스트는 모션 없이 그저 다시 마운트합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**속성** — `PhaseTransition`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## 접근성

- 단계는 배타적이고 교체는 `out-in`이므로, 어느 순간에도 두 단계가 트리에 함께 있고 도달 가능한 일은 없습니다. 읽을 낡은 사본도, 유령 안의 포커스 트랩도 없습니다. 대가는 이탈과 엔터 사이의 박자이며, 그동안 영역은 잠깐 비어 있습니다.
- 아무것도 알려지지 않습니다. `div.hk-phase-content`에는 역할도 라이브 영역 동작도 없으므로, 오류 단계 자체 마크업이 메시지를 담고 호스트가 그 옆에 라이브 영역을 두지 않는 한 `loading`에서 `error`로의 단계 변화는 스크린 리더에 보이지 않습니다.
- 포커스는 관리되지 않습니다. 나가는 단계 안에서 포커스된 컨트롤은 그것과 함께 언마운트되고 포커스는 `body`로 떨어집니다. 독자가 옛 단계 안에서 작업 중이었다면 먼저 들어오는 단계로 포커스를 옮기십시오.
- **없는 슬롯은 아무것도 렌더링하지 않습니다.** 래퍼도, 폴백도 없습니다. Vue에서 그것은 조용한 빈 영역이므로, 상태 기계가 낼 수 있는 모든 `type`에 슬롯을 두거나 알 수 없는 단계가 의도된 공백이 되게 하십시오. Rust에는 놓칠 슬롯이 없습니다. `content`는 호스트가 넘긴 그대로이고, 생략하면 같은 공백입니다.
- reduced motion에서는 교체가 이동 없는 축약된 페이드입니다. 콘텐츠는 여전히 상태가 바뀌고, 다시 마운트만 하는 Rust 형태는 즉시 바뀝니다.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — 이탈 박자가 없는, 같은 위치의 순수 불투명도 디졸브로, 이 컴포넌트의 대부분 용도에 대한 현대적 대체물입니다.
- [TransitionContainer](./transition-container.md) — 상자가 측정되고 모프되는 콘텐츠 교체입니다.
- [ListTransition](./list-transition.md) — "단계"가 정말로 구성원이 바뀌는 리스트일 때의 키 기반 행입니다.
- [PaneHolder](./pane-holder.md) — 단계가 교체되지 않고 마운트된 채 남아야 할 때입니다.
