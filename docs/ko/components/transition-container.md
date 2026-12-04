---
title: TransitionContainer 전환 컨테이너
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer 전환 컨테이너

`HkTransitionContainer`는 키 붙은 **모프** 컨테이너입니다. 묶인 키가 바뀌면 옛 콘텐츠가 페이드 아웃하고, 컨테이너의 폭과/또는 높이가 들어오는 콘텐츠의 자연 크기로 애니메이션하며, 새 콘텐츠가 페이드 인합니다. 그 안의 디졸브는 [Crossfade](./crossfade.md)이며, 이 컴포넌트는 그 스테이지를 감싸고 측정된 크기 변화와 그 주변의 순서 맞추기를 더합니다.

- 스왑이 콘텐츠뿐 아니라 **박스**까지 바꿀 때 쓰십시오. 패널 높이가 다른 탭, 모드를 바꾸는 에디터, 한 줄과 세 줄을 오가는 상태의 카드가 그런 경우입니다. 같은 박스를 유지하는 스왑에는 순수한 디졸브로 충분하고 비용도 적습니다.
- `swapKey`는 무대에 있는 것의 정체성이고, [Crossfade](./crossfade.md)가 소유하는 같은 계약입니다. 같은 값이면 아무것도 바뀌지 않습니다.
- 스크롤러는 결코 직접 건드리지 않습니다. 정착된 스왑마다 `{ key, previous, durationMs }`와 함께 `swap`이 발생하고, 호스트는 그것을 자기 스크롤 컨테이너의 `scrollTo`로 넘겨 스크롤바가 적응하고 캐럿이나 앵커가 순간이동이 아니라 미끄러지게 합니다.

## 임포트

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer`는 일반 함수, `TransitionContainer(TransitionContainerProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고, Vue 형태의 기본 슬롯은 필수인 `children` 필드입니다. `swap_key`는 Vue 쪽에서 `required`로 적혀 있고 Rust에서는 빈 문자열로 기본값이 잡힙니다. 그곳에서 빈 키는 적법한 "무대에 아무것도 없음" 상태이므로 미러는 강제하지 않습니다. `MorphAxis`와 `CrossfadePhase`는 `hikari_components`에 있습니다(프렐류드에는 없습니다). 다만 `rsx!` 안에 쓴 enum 값은 임포트가 필요 없습니다.

## 모프와 그 순서

안쪽 스테이지의 ResizeObserver가 컨테이너의 인라인 폭/높이를 먹이고, 그 속성에 걸린 CSS 전환이 실제 모프를 수행합니다. 쓰레드 밖에서 처리되고 취소할 수 있습니다. 관찰자를 쓸 수 없을 때(구형 웹뷰, SSR, 테스트 DOM) 컨테이너는 평범한 auto 크기로 약화됩니다. 모프 없는 디졸브이고 결코 망가진 레이아웃이 아닙니다.

순서 맞추기는 결정 하나입니다. 들어오는 콘텐츠가 나가는 콘텐츠와 다른 박스를 필요로 할 때마다 **진입** 쪽이 디졸브 한 박자만큼 늦춰지며, 1픽셀의 엡실론으로 서브픽셀 노이즈가 박자를 얻지 못하게 합니다. 커질 때는 옛 콘텐츠가 페이드 아웃하는 동안 박스가 커지고 박스가 도착하면 새 콘텐츠가 페이드 인합니다. 줄어들 때는 옛 콘텐츠가 옛 전체 높이에서 먼저 페이드하고 박스는 그 뒤에 접힙니다. 같은 박스에서는 순수한 동시 디졸브가 유지됩니다. 측정값이 null인 경우(레이아웃이 없어 모두 0으로 읽힘)는 "같은 박스"로 읽히므로, 안무는 망가진 디졸브가 아니라 디졸브로 약화됩니다. 구현된 규칙은 Vue의 `resolveEnterDelay`와 Rust의 `transition_container_resolve_enter_delay`입니다.

`axis`는 어느 축이 모프할지 고르며(`height`(기본값), 가로 모프의 `width`, 자유롭게 떠 있는 카드의 `both`), `tag`는 호스트 엘리먼트를 정합니다.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**스냅샷은 정지 프레임입니다. 모프는 그 안에 없습니다.** Rust 펜스는 컨테이너를 모프 중간에 고정하며(`transition-property:height`, `transition-duration:300ms`, 인라인으로 고정된 높이), 그 고정된 박스가 옛 크기에서 새 크기로 가는 길에 ResizeObserver가 썼을 바로 그 값입니다. 스냅샷에서는 아무것도 애니메이션하지 않습니다. 트윈은 호스트 런타임이 살아 있는 레이아웃에 스타일 변경을 적용할 때 일어납니다.

## 측정된 구간은 호스트의 몫입니다 (Rust)

Vue는 스스로 측정하고 예약합니다. `watch(swapKey)`에서 나가는 크기를 고정하고, 플러시 후 들어오는 세대를 측정하며, 정착 타이머를 무장하고 고정을 풉니다. tairitsu에는 DOM 라이프사이클 훅이 없으므로, 미러는 측정을 **prop**으로, 결정을 호스트가 호출할 수 있는 **순수 함수**로 받습니다:

- `pinned_width` / `pinned_height` — 고정할 박스로, `axis`가 모프하는 축에만 적용되고(다른 축은 auto로 남습니다) 모프가 정착하면 비워집니다.
- `enter_delay` — 이 스왑에 대해 **해석된** 유지 시간, 곧 `transition_container_resolve_enter_delay`가 반환한 값입니다. `--hk-crossfade-enter-delay`로 기록되고 안쪽 스테이지로 전달됩니다.
- `reduced_motion` / `animations_off` — 호스트의 사실입니다. 모프는 인라인 `transition-duration`으로 돌며, 어떤 스타일시트 미디어 쿼리도 이를 덮어쓸 수 없으므로 게이트는 컴포넌트 안에 있어야 합니다. 어느 사실이든 지속 시간을 0으로 만듭니다. Vue는 스왑마다 같은 두 사실을 스스로 읽습니다.
- `phase` — 안쪽 크로스페이드의 제어형 상태로, [Crossfade](./crossfade.md)가 문서화한 대로 디졸브 클래스가 호스트의 시계를 정확히 따르게 합니다.
- `previous` / `previous_key` — 얼어붙은 나가는 세대로, 디졸브에서와 같은 이유입니다.

정착 산술도 고정되어 있습니다. `transition_container_settle_delay_ms`는 Vue의 `max(choreoEndsAt - now, 0) + 40`(40ms 여유)이고, `transition_container_choreo_ms`는 모프 더하기 지연된 진입이며, `transition_container_swap_payload`는 Vue의 `swap` 이벤트가 나르는 `TransitionContainerSwap`을 만듭니다. 미러는 아무것도 발생시키지 않습니다. 타이머가 없으니 이벤트도 없고, 호스트 자신의 정착이 방아쇠이며 페이로드도 호스트가 직접 만듭니다.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both`는 `transition-property:width, height`를 쓰고, `enter_delay: 300.0`은 박스가 바뀌었을 때 호스트가 결정 함수에서 받았을 해석된 유지 시간입니다. 정지 프레임은 박스가 고정되고 두 세대가 스테이지의 셀에 있으며 들어오는 쪽이 한 박자 동안 불투명도 0에 묶여 있는 것입니다. `phase: CrossfadePhase::Entering`이 디졸브 클래스를 고정된 박스 안에 넣으므로, 같은 정지 프레임이 각 세대가 어느 쪽으로 옮겨지는지도 보여 줍니다. Vue 이벤트의 `durationMs`는 지연된 진입까지 포함한 **전체** 안무이며, 스크롤 활공이 덮어야 할 구간입니다.

## 모션 감소, 미러가 시트에 맡기는 것

모션 감소 게이트는 시트가 아니라 컴포넌트에 있습니다. 인라인 지속 시간이 미디어 쿼리를 이기기 때문입니다. `prefers-reduced-motion: reduce`이나 호스트의 `html[data-css-animations="0"]` 스위치 아래에서 모프 지속 시간은 0입니다(박스가 즉시 바뀝니다). 반면 디졸브 쪽은 여전히 [Crossfade](./crossfade.md) 자체의 미디어 쿼리가 처리합니다. `duration`은 가족의 정상 300ms로 기본값이 잡히며, 가족의 `--duration-normal` 토큰과 일치합니다.

호스트를 이식할 때 기억할 비대칭이 하나 있습니다. **유지 속성이 사는 곳**입니다. Vue는 `--hk-crossfade-enter-delay`를 자기 호스트에 설정하고 스왑마다 `0ms`로 되돌려야 합니다. 그렇지 않으면 슬롯 안의 중첩된 크로스페이드가 낡은 박자를 물려받습니다. 미러도 그 속성을 자기 호스트에 두지만 **같은 해석값**을 안쪽 크로스페이드의 `enter_delay`로 넘기며, 이것이 안쪽 루트에서 다시 선언하므로 상속된 속성과 prop이 결코 어긋날 수 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**속성** — `TransitionContainer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## 접근성

- 나가는 세대는 그것이 감싸는 디졸브에서와 똑같이 무효입니다(`inert` + `aria-hidden`). 스크린 리더는 패널의 낡은 복사본을 결코 걷지 않고, Tab도 그 안에 결코 떨어지지 않습니다.
- 나가는 복사본 안의 포커스는 그 표식이 적용될 때 사라집니다. `swapKey`를 바꾸기 **전에** 들어오는 콘텐츠로 포커스를 옮기시고, `swap` 이벤트는 "이제 알리십시오"가 아니라 "새 박스가 최종 박스"로 취급하십시오.
- 컨테이너는 스스로 아무것도 알리지 않습니다. 라이브 영역도, 리더가 소리 내 읽을 상태 속성도 없습니다. 크기 변화는 순전히 시각적입니다.
- 모션 감소에서 박스는 한 프레임에 바뀌고 크로스페이드는 제거되지 않고 짧아지므로, 애니메이션을 기다리는 동안 콘텐츠가 보이지 않게 되는 일은 없습니다.
- 호스트 엘리먼트는 기본적으로 역할도 이름도 없는 평범한 `<div>`입니다. Tab 정지점은 슬롯 자체의 컨트롤입니다.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — 이 컨테이너가 감싸는 스테이지입니다. 디졸브와 정지 감시자는 이 컴포넌트가 아니라 그 컴포넌트의 것입니다.
- [DirectionalSwap](./directional-swap.md) — 변화의 방향이 크기보다 중요할 때 쓰는, 방향성을 가진 같은 단일 셀 쌓기입니다.
- [ListTransition](./list-transition.md) — 키 붙은 리스트 형제로, 하나의 박스가 모프하는 것이 아니라 많은 행이 들어오고 나가는 것입니다.
- [PaneHolder](./pane-holder.md) — 패널을 바꾸고 다시 측정하는 대신 마운트된 채로 유지해야 할 때 씁니다.
