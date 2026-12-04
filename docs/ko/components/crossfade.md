---
title: Crossfade 크로스페이드
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade 크로스페이드

`HkCrossfade`는 같은 위치의 디졸브입니다: 이전 콘텐츠가 흐려져 사라지는 동안 새 콘텐츠가 제자리에서 흐려져 나타납니다. 모든 세대가 같은 셀을 차지하는 1셀 그리드를 렌더링하므로 교환 시간 동안 둘이 같은 형상으로 겹쳐 쌓입니다 — 사이에 빈 박자도, 나란히 재배치도 없고, 콘텐츠에 맞춰 크기를 정하는 호스트는 떠나기가 끝날 때까지 둘 중 더 높은 쪽의 높이를 유지합니다.

- 키가 "무대에 무엇이 있는가"를 뜻하고 변화가 디졸브처럼 읽혀야 할 때마다 사용하십시오: 뷰나 모드 전환, 화면 사이를 넘어가는 인증 카드, 설정 팬 같은 것입니다. `swapKey`를 바꾸면 교환이 실행되고, 같은 값을 렌더링하면 아무 일도 일어나지 않습니다.
- 교환은 **순수한 불투명도이며, 결코 변형이 아닙니다**. 그것이 사용자들이 의존하는 계약이고, 그래서 [DirectionalSwap](./directional-swap.md)이 이곳의 prop이 아니라 별도 컴포넌트로 존재하는 이유이며, 높이가 바뀌는 교환에 [TransitionContainer](./transition-container.md)가 필요한 이유이기도 합니다 — 그것은 이 컴포넌트를 감싸고 그 둘레로 박스 모프를 순서 짓습니다.
- 페인이 다른 하나가 화면에 있는 동안 **마운트된 채** 남아야 한다면(드래프트 스토어, 캔버스, 소켓), 디졸브는 맞는 도구가 아닙니다: 대신 [PaneHolder](./pane-holder.md)를 쓰십시오.

## 임포트

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade`는 평범한 함수 `Crossfade(CrossfadeProps { … })`입니다. `rsx!` 안에서 요소 형태는 `Crossfade { … }`이며 모든 prop을 생략할 수 있습니다. Vue 형태의 기본 슬롯은 Rust의 필수 `children` 필드이고, 미러에 필요하지만 Vue에는 없는 필드가 하나 있습니다 — `previous`로, 고정된 떠나가는 세대입니다. 스냅샷은 Vue의 `<Transition>`이 자기 자식을 붙잡을 수 있는 방식으로 서브트리를 붙잡을 수 없기 때문입니다.

## 디졸브, 그리고 스냅샷이 그것을 보여 줄 수 있는 것

교환은 `swapKey`라는 하나의 항목 정체성을 기본 모드 `<Transition>` 안에서 다른 것으로 바꾸는 것입니다. **`mode`가 없습니다** — 그 생략이 곧 컴포넌트 전부입니다: `out-in`은 세대 사이에 떠나기 빈 박자를 되돌려 놓을 것이고, `in-out`은 완전 불투명 사본 둘을 겹쳐 쌓을 것입니다. 항목 래퍼는 `data-crossfade-key`를 지닌 평범한 `div.hk-crossfade-item`이고, 양쪽 모두 ease-out 곡선의 `--duration-normal`으로 실행되며, 떠나가는 사본은 교환 동안 포인터 이벤트도 잃고 `inert` / `aria-hidden`으로 표시됩니다.

`appear`는 마운트 시 присут한 항목을 디졸브합니다. 기본값은 꺼져 있습니다 — 첫 페인트(셸, 복원된 뷰)는 결코 애니메이션되어서는 안 되기 때문입니다. `tag`는 호스트 요소(기본값 `div`)를 고르고 Vue에서는 그대로 적용됩니다. 미러는 빈 문자열을 `div`로 대체하므로 망가진 요소 이름이 렌더링될 수 없습니다.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**스냅샷은 정지 프레임이며, 디졸브 자체는 그 안에 없습니다.** 위의 Rust 펜스는 교환의 한 순간 — 같은 셀에 있는 두 세대, 들어오는 것 아래의 고정된 것 — 을 그리며, 두 정지를 불투명도 1→0, 0→1로 옮길 애니메이션은 호스트 런타임이 구동하고 스냅샷은 결코 구동하지 않습니다: 스냅샷은 마크업을 렌더링하지, 전환을 실행하지 않습니다. `appear`의 마운트 디졸브와 아래에 설명하는 등장 순서에도 마찬가지입니다. Rust 칼럼이 고정할 수 있는 것은 한 단계에서 DOM에 관찰 가능한 것 정확히 그만큼입니다. 위의 카드에서 첫 크로스페이드의 두 번째 세대는 `enter-from`(불투명도 0)에, 유지된 세대는 `leave-from`에 놓이고, 두 번째 크로스페이드는 `disabled` 경로입니다: 유령 없이 맨 항목 하나입니다.

## 제어된 단계(Rust) 대 Transition 훅(Vue)

Vue는 rAF 게이트된 `<Transition>` 엔진으로 이 컴포넌트를 구동합니다: `beforeEnter` / `beforeLeave`가 보고된 전환 윈도와 교환 정체 워치독을 무장하고, `afterLeave`가 그것들을 정리하며, 떠나가는 사본은 나가는 길에 inert로 표시됩니다. tairitsu에는 전환 훅이 없으므로, 미러는 그 생애 주기를 **제어형 `phase` prop**으로 바꾸고 호스트를 시계로 삼습니다:

- `enter` — 교환이 방금 무장됨: 두 세대 모두 `*-from` 상태에 놓입니다.
- `entering` — 동시 디졸브가 실행 중: 들어오는 것은 `*-enter-to`에, 유지된 떠나가는 것은 `*-leave-to`에 있습니다.
- `leaving` — 교환의 꼬리: 떠나가는 세대만 여전히 애니메이션됩니다.
- `idle` — 진행 중인 것이 없음: 전환 클래스가 전혀 없습니다.

이 상태들에 대한 미러의 클래스 표는 Vue의 Transition이 쓰는 것과 같은 `hk-crossfade-*` 클래스 집합이라 시트에 두 번째 방언이 필요 없습니다. Vue가 스스로 타는 경로를 재현하는 prop이 둘 더 있습니다: `suppressed`는 호스트의 워치독 판정(Vue의 내부 `suppress`)이고, `disabled` / `suppressed`는 둘 다 들어오는 세대를 **맨몸으로** 렌더링합니다 — 전환 클래스도, 유령도 없이 — 이는 Vue의 저하 렌더 경로와 정확히 같습니다.

**호스트가 `previous`를 구동하며, 그것이 이 컴포넌트의 가장 큰 차이입니다.** Vue의 `<Transition>`은 `afterLeave`까지 이전 렌더 서브트리를 마운트된 채 유지합니다. 미러는 서브트리를 스냅샷할 수 없으므로 호스트가 고정된 세대를 `previous`와 `previous_key`로 넘기고 떠나기가 정리될 때 둘 다 지웁니다. 유령은 단계가 `idle`이 아니고 두 키가 다를 때만 존재하며(같은 키로 되돌리거나, 이전 키가 비었거나 없으면 아무것도 남지 않습니다), 없는 `previous` 요소도 여전히 **빈 박스**로 렌더링되므로 키만 유지한 호스트에서도 디졸브 형상은 살아남습니다.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

두 카드 모두 같은 컴포넌트의 한 상태 차이 정지 화면입니다: 첫 번째는 정착된 세대, 두 번째는 교환의 사전 프레임입니다. Vue 쪽의 `appear`와 Rust 쪽 마운트 시의 `phase: Idle`은 같은 진술입니다 — "지금 여기 있는 콘텐츠는 애니메이션으로 들어와 도착한 것이 아닙니다". 미러에는 `appear`가 아예 없습니다: 제어형 호스트는 `Idle` 대신 `Enter`에서 시작해 마운트 디졸브를 표현하며, 그래서 이 prop이 무시되는 것이 아니라 표에서 빠져 있습니다.

## 등장 순서와 정체 워치독

`enterDelay`(ms, 기본값 `0`)는 **등장** 쪽을 페이드가 시작되기 전 박자 동안 불투명도 0으로 유지하므로, 높이가 바뀌는 교환은 이전 콘텐츠를 먼저 흐려 사라지게 하고 박스가 준비된 뒤에야 새 콘텐츠를 흐려 나타나게 할 수 있습니다. 적용되는 지연은 런타임 스타일이 아닙니다: 호스트의 `--hk-crossfade-enter-delay` 커스텀 속성으로 이동하며, 시트의 등장 규칙이 단축 표기 `transition` 뒤에 그것을 읽습니다. prop 자체는 **컴포넌트 자체의 예산**(워치독과 보고된 전환 윈도)을 최악의 유지 시간까지 넓힐 뿐입니다. 실제로 그것을 구동하는 컴포넌트는 [TransitionContainer](./transition-container.md)입니다.

안전 이야기의 다른 절반은 교환 정체 워치독입니다: 예산은 `450ms`(`CROSSFADE_WATCHDOG_MS`)에 음수가 아닌 `enterDelay`를 더한 것으로, 디졸브의 정상 완료보다 위에 있습니다. 엔진이 멈추면(rAF가 얼어 떠나가는 항목이 결코 언마운트될 수 없으면), 스윕이 고정된 클래스를 벗기고, 낡은 항목을 제거하고, 다음 `swapKey`가 Transition을 다시 무장할 때까지 동기 렌더링으로 전환합니다.

호스트를 이식하기 전에 알아 둘 비대칭 두 가지입니다:

- **지연 속성의 설정 방식이 다릅니다.** Vue는 `--hk-crossfade-enter-delay`를 외부에서 **조상**에 설정하고, 교환마다 `0ms`로 되돌려야 합니다. 그렇지 않으면 슬롯 안의 중첩 크로스페이드가 낡은 박자 전체를 물려받습니다. 미러는 속성을 **자기 루트에, `enter_delay`에서** 선언합니다 — 그러면 중첩 크로스페이드는 자기 유지 시간을 스코프하고, 호스트의 바깥 값만 상속으로 그것에 닿습니다.
- **워치독은 타이머가 아니라 데이터입니다.** Rust에서 `crossfade_watchdog_budget_ms`, `crossfade_watchdog_should_remove`(고정된 떠나기 클래스 **이면서** 더는 활성 키가 아닌 항목 키), `crossfade_retains_previous`가 각각 예산, 스윕 술어, 유지 규칙이며, 호스트가 그것들을 실행하는 시계를 소유합니다.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0`은 `--hk-crossfade-enter-delay:300ms`를 미러 자체 루트에 쓰고 예산을 `750ms`로 넓힙니다 — 정지 프레임은 **사전 프레임**입니다: 들어오는 콘텐츠가 셀 안에서 `-enter-from`에 의해 투명하게 칠해진 채 유지 시간이 만료되기를 기다립니다. 유한하지 않은 값의 클램프는 의도적입니다: `NaN` / 무한대는 유지 없음으로 읽히므로, 망가진 숫자가 콘텐츠를 화면 밖에 세워 둘 수 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**속성** — `Crossfade`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 떠나가는 세대는 죽은 콘텐츠이며 **탭 순서와 접근성 트리** 모두에서 빠집니다: 디졸브되는 동안 `inert`와 `aria-hidden="true"`입니다. 그렇지 않으면 스크린 리더가 교환 시간 내내 페인의 낡은 사본을 훑게 되고, Tab 키가 곧 사라질 사본 안에 떨어질 수 있습니다.
- **트레이드오프는 포커스입니다.** 떠나가는 항목 안에서 포커스된 컨트롤은 `inert`가 적용되는 순간 브라우저에 의해 포커스를 잃는데, 언마운트 때보다 `--duration`만큼 이릅니다. 사용자가 작업 중인 영역을 교환하는 호스트는 포커스를 **먼저** 옮기고, 그다음 `swapKey`를 바꿔야 합니다.
- **감속 모션은 디졸브를 유지하되 짧게 만듭니다**: `prefers-reduced-motion: reduce` 아래에서 두 전환 규칙 모두 `--duration-fast`(0.15s)로 대체됩니다. 페이드는 움직임을 운반하지 않으므로, 교환을 제거하지 않고 유지합니다. 전역 `html[data-css-animations="0"]` 스위치를 쓰는 호스트는 테마 시트에서 모든 전환을 고정하며, 이 컴포넌트는 그에 대한 변형을 추가하지 않습니다.
- 호스트 요소는 기본적으로 평범한 `<div>`이며 role도, 이름도, 라이브 시맨틱도 없습니다 — 독자가 "뷰가 바뀌었다"를 듣는 데 의존한다면 직접 알리십시오. 컴포넌트 안에서 포커스 가능한 것은 없습니다: Tab 정지는 전적으로 슬롯 콘텐츠의 것입니다.
- `disabled`와 워치독의 `suppressed` 경로는 전환 클래스 없는 맨 항목을 렌더링하므로, 애니메이션을 기다리며 콘텐츠가 보이지 않는 상태는 없습니다.

## 관련 컴포넌트

- [DirectionalSwap](./directional-swap.md) — 같은 1셀 형상에 방향을 인지하는 이동을 더한 것으로, Vue 전용입니다.
- [TransitionContainer](./transition-container.md) — 측정된 너비/높이 모프로 감싼 이 디졸브로, 박스가 바뀌는 교환에 씁니다.
- [ListTransition](./list-transition.md) — 키 기반 목록 형제로, 행이 들어오고 떠나며 빈틈을 닫습니다.
- [PhaseTransition](./phase-transition.md) — 상태별 슬롯을 쓰는 더 오래된 교환으로, `out-in` 박자와 고정 페이드를 지닙니다.
- [PaneHolder](./pane-holder.md) — 교환 대신 페인이 마운트된 채 남아야 할 때의 대안입니다.
- [Glow](./glow.md)와 [Background](./background.md) — Rust 전용 앰비언트 효과로, 콘텐츠 교환 밖에 사는 움직임입니다.
