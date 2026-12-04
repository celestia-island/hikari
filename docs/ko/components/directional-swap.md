---
title: DirectionalSwap 방향 전환
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap 방향 전환

`HkDirectionalSwap`은 방향을 인지하는 콘텐츠 교환입니다: 페인이 한쪽 가장자리에서 미끄러져 들어오고 다른 쪽으로 크로스페이드로 나가므로, 움직임이 독자가 **앞으로** 갔는지 **뒤로** 갔는지를 말해 줍니다. 단계 흐름, 마법사, 온보딩 캐러셀, 원본/미리보기 토글의 어휘입니다.

- 교환에 *방향*이 있을 때 사용하십시오. 콘텐츠 변화에 방향이 없다면 [Crossfade](./crossfade.md)가 맞는 기초 요소입니다 — 그리고 의도적으로 그렇습니다: 그 계약이 "순수한 불투명도, 결코 변형이 아님"이며 모든 기존 사용자가 그것에 의존하므로, 이동은 그쪽 prop이 아니라 이 두 번째 컴포넌트에 삽니다.
- 디졸브처럼 두 세대를 하나의 그리드 셀에 쌓으므로, 셀은 교환 내내 **더 높은** 세대의 높이를 유지하며 표면이 애니메이션 중에 오므라들 수 없습니다. 높이가 다른 페인 사이의 교환은 교환이 시작되고 끝나는 프레임에서 여전히 튀는데, 옵트인 `animateHeight`가 답이며 아래에 설명합니다.
- 이 컴포넌트는 **Vue 전용**입니다: `packages/components/src`에는 `DirectionalSwap`이 없으므로 Rust 호스트는 미러를 갖지 못합니다. 가장 가까운 Rust 대안은 [Crossfade](./crossfade.md)의 디졸브와 [TransitionContainer](./transition-container.md)의 측정된 모프입니다.

## 임포트

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap`은 컴포넌트이고, `resolveSwapDirection`과 `SwapDirection`은 그 옆의 이름 있는 내보내기입니다. `resolveSwapDirection(order, previous, next)`는 호스트 자체의 순서를 `"forward"` / `"back"`으로 바꿉니다: 두 키의 `order` 내 위치를 비교하고, 다음 것이 더 앞설 때만 뒤로 갑니다. 어느 쪽이든 알 수 없는 위치는 **앞으로**로 해석되므로, 단계가 아닌 교환(탭, 모드 토글)도 둘 사이에서 깜빡이지 않고 하나의 일관되고 반복 가능한 방향을 얻습니다.

## 방향, 축, 이동

`direction`은 호스트가 기억해야 하는 클래스가 아니라 데이터입니다: 앞으로는 끝 가장자리에서 들어와 시작 가장자리로 나가고, 뒤로는 그 반대이며, 선택은 호스트 루트의 `data-direction`으로 DOM에 닿습니다. `axis`(기본값 `horizontal`, 쌓인 표면에는 `vertical`)는 `data-axis`로 붙으며, 형상은 컴포넌트가 아니라 스타일시트가 소유합니다: 축마다 규칙 집합 하나라 수평과 수직이 커스텀 속성 한 쌍을 공유합니다.

RTL은 수평 어휘를 다시 반전합니다: `[dir="rtl"]` 아래에서 앞으로는 화면상 반대 방향으로 이동하며, 그것이 오른쪽에서 왼쪽인 레이아웃에서 "독자가 앞으로 갔다"는 뜻입니다.

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration`은 ms 단위 교환 길이(가족 기본값 300)이고 `travel`은 px 단위 거리(기본값 24 — 의도적으로 작습니다: 페이지 슬라이드가 아니라 위치의 변화입니다)입니다. 둘 다 인라인 커스텀 속성(`--hk-swap-duration`, `--hk-swap-travel`)으로 호스트에 기록되며, 스타일시트의 규칙과 높이 트윈이 같은 시계를 읽는 방식입니다. 위의 두 번째 교환은 `travel={12}`의 `axis="vertical"`, 다른 축의 `back` 교환, 더 짧은 이동을 보여 줍니다. 방향과 축 속성은 미리보기가 데이터로 보여 주는 것이며, 이동 자체는 미리보기가 정지시켜 둘 수 없는 애니메이션입니다.

## 높이, 옵트인 높이 트윈, 교환 이벤트

그리드는 한 가지를 보장하는데, 그것에는 비용이 따릅니다: 셀이 교환 내내 **더 높은** 세대를 유지하므로, 높이가 다른 페인 사이의 교환은 튑니다 — 교환이 시작되는 순간 더 높고, 끝나는 프레임에 더 낮습니다. `animateHeight`(옵트인, 기본값 꺼짐)가 바로 그것을 부드럽게 합니다: 래퍼는 들어오는 사본이 삽입되기 전에 가진 높이로 고정되고, 이동과 같은 시간과 이징으로 들어오는 세대의 **자체** 높이까지 트윈한 뒤, 등장이 정착하고 떠나가는 사본이 남지 않으면 `auto`로 풀립니다.

트윈이 호스트에 대해 가정하는 계약이 둘입니다: 호스트는 `.hk-dswap-item`에 `height` / `min-height`를 고정하지 않으며(읽기가 항목을 늘려 펴는데 고정이 그것을 무력화합니다 — 페인, 즉 항목의 자식에 크기를 주십시오), 호스트는 자체 패딩도 테두리도 없는 border-box입니다(읽기는 `getBoundingClientRect` 값이며 `height`에 기록됩니다). 메커니즘은 두 번의 쓰기를 감싼 강제 레이아웃 샌드위치이며, **애니메이션 프레임은 어디에도 없습니다** — 프레임에 묶인 대상 쓰기는 백그라운드 탭에서 굶어 죽습니다.

`swap`은 교환이 정착하면 `{ key, previous, direction }`과 함께 발생하므로, 호스트가 스크롤러와 포커스 관리에 같은 어휘를 건넬 수 있습니다.

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

예제는 방향을 의도적으로 호스트 쪽에 둡니다 — 그것이 계약입니다 — 현재 키 옆에 이전 키를 기억해 둘 다 `resolveSwapDirection`에 넘기는 방식으로요. 정착된 줄은 `swap` 페이로드가 무엇을 담는지 보여 줍니다. **이 페이지의 어느 예제에도 Rust 펜스가 없고**, 있을 수도 없습니다: `packages/components/src`에는 `DirectionalSwap`이 없으므로 렌더링할 Rust 형태도, 그릴 정지 프레임도 없습니다 — Rust 칼럼이 이 컴포넌트에 대해 내놓을 수 있는 답은 [Crossfade](./crossfade.md)의 디졸브와 [TransitionContainer](./transition-container.md)의 모프뿐입니다.

## 떠나가는 사본은 죽은 콘텐츠이며, 감속 모션은 페이드를 유지합니다

나가는 사본은 교환 동안 `inert` + `aria-hidden`으로 표시되므로(떠나기가 취소되면 복원됩니다), 얼어붙은 페인의 사본이 Tab이나 스크린 리더의 가상 커서로 닿을 수 있는 채로 남지 않으며, 스타일시트는 마우스를 위해 `pointer-events: none`으로 만듭니다. 스타일시트는 또 그리드가 표현할 수 없는 한 가지 — `overflow: clip` — 를 유지하므로, 줄어드는 박스보다 높은 페인은 넘치는 대신 그 틈으로 미끄러져 나갑니다.

`prefers-reduced-motion: reduce` 아래에서는 페이드가 유지되고 이동이 빠집니다: 컴포넌트가 교환을 위해 `--hk-swap-travel`을 0으로 만들고 미디어 쿼리가 두 `transform` 규칙을 `none`으로 설정하며, 높이 트윈은 완전히 건너뜁니다(0 길이는 고장 난 트윈이 아니라 "튐" 선호입니다). 읽기는 **교환마다** 일어나므로, 세션 중간에 바뀐 OS 설정도 다음 교환에서 존중됩니다. 호스트의 전역 `html[data-css-animations="0"]` 스위치도 같은 방식으로 동작합니다.

Vue의 rAF 게이트된 `<Transition>`은 [Crossfade](./crossfade.md) 주변에서와 같은 방식으로 멈출 수 있으므로, 이 컴포넌트도 같은 형태의 정체 워치독을 지닙니다: 윈도가 만료되고 떠나가는 항목이 얼어 있으면, 항목을 스윕하고, (트윈이 무장된 경우) 명시적 높이를 풀며, 래퍼를 버리므로 그때부터 키가 동기적으로 적용됩니다. `disabled`는 그 탈출구의 수동 버전입니다. 더 빠른 후속 교환이 실행 중인 트윈을 중단하지 않고 재시작하지 않으므로 그대로 중간 상태에 무장된 채 남고 다음 교환이 거기서 다시 고정해, 점프가 보이지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## 접근성

- 교환을 알리는 것은 없습니다: 독자가 닿는 것은 들어오는 페인의 콘텐츠지만, 라이브 영역이 발생하지도 이름이 바뀌지도 않습니다. 독자가 "3단계로 이동했습니다"를 알아야 한다면, 페인 자체의 헤딩이나 호스트의 상태 줄에서 말하십시오.
- 포커스는 **자동으로 옮겨지지 않고**, 떠나가는 사본은 inert이므로, 떠나는 페인 안에서 포커스된 컨트롤은 속성이 적용되는 순간 포커스를 잃습니다. `swapKey`를 바꾸기 전에 들어오는 페인으로 포커스를 옮기십시오. `swap` 이벤트는 교환이 정착한 순간이지, 포커스가 옮겨야 할 순간이 아닙니다.
- 감속 모션은 변위를 떨어뜨리되 페이드는 유지합니다. 변위가 바로 모션에 민감한 독자가 면제받기를 요청하는 부분이고, 페이드는 여전히 상태 변화를 운반하기 때문입니다. 높이 트윈도 같은 선호 아래에서 건너뜁니다: 거기서 튐 **이** 감속 모션 계약입니다.
- 호스트 요소는 `data-direction` / `data-axis`를 데이터로 지닙니다. 의미를 위해 그것들에 의존하는 것은 없습니다. 그것들은 스타일링 훅이지 접근 가능한 설명이 아닙니다.
- `disabled`는 전환 클래스 없는 맨 항목을 렌더링하므로 교환은 동기적이고, 실행되지 않을 애니메이션을 기다리며 불투명도 0에 세워진 콘텐츠는 결코 없습니다.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — 이동 없는 같은 위치 디졸브로, 이 컴포넌트 형상의 Rust 미러 대응물입니다.
- [TransitionContainer](./transition-container.md) — 측정된 박스 모프로, 교환이 콘텐츠뿐 아니라 컨테이너 크기를 바꿀 때 씁니다.
- [ListTransition](./list-transition.md) — 하나의 페인이 아니라 행을 위한 키 기반 목록 형제입니다.
- [PaneHolder](./pane-holder.md) — 다른 하나가 화면에 있는 동안 마운트된 채 남아야 하는 페인을 위한 것으로, 이 키 기반 교환으로는 할 수 없습니다.
