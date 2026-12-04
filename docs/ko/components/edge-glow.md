---
title: EdgeGlow 가장자리 글로우
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow 가장자리 글로우

`HkEdgeGlow`는 라이브러리의 단일 가장자리 글로우 페인터입니다: 위치 지정된 부모의 하나 이상의 가장자리를 따라 놓이는, 부드러워진 그라디언트 밴드입니다. 스크롤 표면은 가장자리 너머에 콘텐츠가 더 숨어 있음을 알리는 데 이것을 쓰고, 클리핑하는 다른 것 — 차트, 캐러셀, 고정 헤더 — 은 같은 의사 요소 레시피를 다시 쓰는 대신 직접 마운트할 수 있습니다.

- 스크롤 영역 안의 밴드는 보통 알아서 마운트됩니다: [HkScrollContainer](./scroll-container.md)가 `fade`와 `overflowGlow`를 위해 그것을 그립니다.
- 이것은 스크림이 아닙니다: 밴드는 가장자리에 붙어 안쪽으로 흐려질 뿐, 표면 전체를 어둡게 하거나 흐리게 하지 않으므로, 모든 것 앞의 오버레이는 다른 컴포넌트입니다.
- 가장자리를 용해하는 것이 아니라 두 블록을 나누는 헤어라인은 밴드가 아니라 선입니다 — [HkDivider](./divider.md)를 쓰십시오.

## 임포트

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

이 페이지는 Vue 구현만 문서화합니다: `packages/components/src`에는 Rust 가장자리 글로우가 없으므로 아래 모든 예제는 TSX입니다.

## 가장자리

`edges`는 물리적 측면 — `top`, `bottom`, `left`, `right` — 을 받으며, 논리적 인라인/블록은 결코 받지 않습니다. 이는 의도적입니다: 페인터가 필요한 사용자는 스크롤 편의 기능이고, 스크롤 컨테이너는 이미 쓰기 방향을 스스로 해석해 감지된 인라인 시작과 끝을 밴드를 도출하는 같은 패스에서 물리적 측면에 매핑하므로, 여기서 논리적 가장자리를 쓰면 컴포넌트가 그리는 형상과 어긋나게 됩니다.

기본값은 읽기 흐름의 두 가로 가장자리(`top`과 `bottom`)를 밝힙니다. 밴드는 호출 지점이 나열한 순서와 무관하게 표준 `top`, `bottom`, `left`, `right` 순서로 렌더링되므로 DOM이 렌더링마다 안정적입니다. 빈 배열은 밴드 없이 무해한 루트를 마운트하며, 이것이 기능이 페인터를 마운트하고 언마운트하지 않고도 밴드를 끌 수 있게 합니다.

루트는 `position: absolute; inset: 0`이므로 호스트가 위치 지정되어 있어야 합니다. 위치 지정된 조상의 마지막 자식으로 — 보통 스크롤 뷰포트 뒤에 — 마운트해 콘텐츠 위에 그려지게 하십시오.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## 크기, 페더, 색

`size`는 가장자리에서 안쪽으로 잰 밴드의 두께이고, `feather`는 밴드의 두 인라인 끝이 흐려지는 거리입니다. 둘 다 공유 `--space-24` 토큰이 기본값이며, `feather: "0"`은 딱딱한 밴드 끝을 되살립니다. `color`는 가장자리에서 그라디언트의 잉크이며(안쪽으로 투명해집니다) 기본값은 32%의 기본 토큰으로, 설정 레일이 출시하는 무게입니다.

모든 손잡이는 CSS 값 공간의 평범한 문자열이므로, 흔한 형태는 라이브러리 값을 대체값으로 지닌 사용자 자체 변수입니다: 호스트가 `var(--my-glow-size, var(--space-24))`를 설정하면 트리 위 어디서든 밴드를 테마화할 수 있습니다. 끝 페더는 두 번째 그라디언트가 아니라 마스크라서, 마스크 합성이 없는 엔진에서도 형상이 정확하게 유지됩니다.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## 애니메이션과 쌓임

`animate`는 공유 숨쉬기를 더합니다 — 불투명도가 0.62와 1 사이를 2.6초에 걸쳐 왕복하는 무한 CSS 루프입니다. 의도적으로 기본은 꺼져 있습니다: 정적인 밴드는 상태 힌트("선택된 행이 이 가장자리 너머에 있습니다")이고, 맥동하는 힌트는 엉뚱한 곳에 시선을 끕니다. 애니메이션되는 밴드는 앰비언트 크롬("스트립이 스크롤되는 동안 이 가장자리 너머에 콘텐츠가 더 있습니다")입니다.

페인터는 장식일 뿐입니다: `aria-hidden`이고, `pointer-events: none`이며, 포커스 가능한 콘텐츠를 담지 않고, 자체 레이아웃도 없습니다. `z-index: 2`는 상호작용을 유지해야 하는 오버레이 스크롤바 크롬(10)과 맨 위로 버튼(11) 아래에 그것을 둡니다. 루프는 호스트의 애니메이션 버스에 등록되어 전역 애니메이션 스위치가, 그리고 `prefers-reduced-motion: reduce`도 그것을 일시정지합니다.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## 접근성

- 페인터는 자체 마크업에서 `aria-hidden="true"`이므로 접근성 트리에 아무것도 기여하지 않습니다: 이름도, role도, 알림도 없습니다. 스크린 리더 사용자는 가장자리 너머에 콘텐츠가 숨어 있다는 말을 결코 듣지 못합니다.
- 즉, 글로우가 시각적으로 전달하는 정보에는 접근 가능한 쌍둥이가 없습니다. "더 있습니다"가 키보드 사용자나 스크린 리더 사용자에게 중요하다면, 스크롤 영역 자체의 aria 표면이 그것을 담을 자리입니다 — [HkScrollContainer](./scroll-container.md)의 이름 붙은 영역, 또는 호스트가 렌더링하는 상태 줄입니다.
- `pointer-events: none`이 밴드가 겹치는 무엇이든 클릭을 삼키지 않게 하므로, 가장자리 밴드가 그 아래 콘텐츠의 사각지대가 되는 일은 없습니다.
- 숨쉬기 루프는 `prefers-reduced-motion: reduce`와 호스트의 전역 애니메이션 스위치 아래에서 비활성화되며, 정적 기본값은 결코 움직이지 않습니다.

## 관련 컴포넌트

- [HkScrollContainer](./scroll-container.md) — 페이드, 선택 힌트, 오버플로 글로우를 위해 이 페인터를 마운트합니다.
- [HkScrollPin](./scroll-pin.md) — 다른 가장자리 편의 기능으로, 용해되는 대신 머무는 콘텐츠입니다.
- [HkDivider](./divider.md) — 단단한 구분을 위한 헤어라인 선입니다.
- [HkCard](./card.md) — 클리핑되는 프레임이 보통 놓이는 테두리 있는 표면입니다.
