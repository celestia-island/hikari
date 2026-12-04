---
title: ScrollPin 스크롤 핀
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin 스크롤 핀

`HkScrollPin`은 공백 계약이 있는 끈적한 콘텐츠입니다. 슬롯이 가장 가까운 표시된 스크롤 호스트의 한 가장자리에 타고 결코 스크롤되어 사라지지 않고, 호스트의 패딩이 함께 움직이므로, 고정된 툴바나 단계 헤더가 위의 헤더에 맞닿지 않고 여유 공간을 유지합니다. 평범한 `position: sticky` 래퍼이고, 그것이 렌더링하는 전부에 더해 공백이 어디서 오는지 정하는 계약이 있습니다.

- 스크롤 영역 자체에는 [HkScrollContainer](./scroll-container.md)를 쓰십시오. 이 컴포넌트는 그 안에 넣는 것입니다.
- 스크롤하는 리스트 위에 필이나 도크를 띄우는 것은 핀이 아니라 [HkScrollProgressDock](./scroll-progress-dock.md)입니다.
- 스크롤 영역이 아니라 카드에 속한 헤더는 카드 자체의 헤더 슬롯이 맞는 자리입니다.

## 임포트

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

이 페이지는 Vue 구현만 문서화합니다. `packages/components/src`는 Rust 스크롤 핀을 배포하지 않으므로 아래 예제는 모두 TSX입니다.

## 면

`side`는 고정할 스크롤 호스트의 가장자리입니다. `top`(기본값), `bottom`, `left`, `right`입니다. 세로 스크롤러는 위아래를, 가로 스크롤러는 좌우를 고정합니다. 호스트가 선언한 축과 어긋나는 면은 런타임 오류가 아니라 개발 경고를 그리므로, 불일치가 만드는 도중에도 보입니다.

핀은 호스트의 스크롤 흐름 안에 있어야 합니다. `position: absolute`나 `position: fixed` 조상 안에 두면 안 되고, 그것과 호스트 사이에 `overflow: hidden` 조상을 두어도 안 되며, 그러면 끈적임이 깨집니다. 쌓임은 알아서 처리됩니다. 핀은 스크롤 콘텐츠 위에 뜨고, 호스트는 `--hk-scroll-pin-z`나 `z` prop으로 레이어를 다시 조정할 수 있습니다.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## 전략

`strategy`는 호스트가 콘텐츠를 위해 비워 두는 공백을 누가 소유하는지 정합니다.

- `auto`(기본값)는 호스트를 읽습니다. 자체 거터를 칠하는 호스트(`data-pad-cover` 속성을 지니고 대응하는 `--hk-scroll-pad-*` 값을 선언함)는 `offset`으로 해석되고, 그 밖의 호스트는 `bleed`로 해석됩니다.
- `offset`은 호스트가 선언한 거터 선에서 멈추고 호스트가 핀 위나 아래의 영역을 칠하게 하므로, 스크롤된 콘텐츠가 틈으로 비치는 대신 공백 아래로 사라집니다.
- `bleed`는 호스트의 흐름 안 패딩을 핀 자체에 흡수합니다(패딩 더하기 음수 여백). 그래서 핀 자체 배경이 패딩 영역 위에 칠해지고 공백이 고정된 콘텐츠와 함께 움직입니다. 이것은 경계 핀에만 안전한데(위쪽 bleed 핀은 스크롤 콘텐츠의 첫 요소, 아래쪽 bleed 핀은 마지막 요소여야 함), 그렇지 않으면 음수 여백이 앞의 형제와 겹칠 것이기 때문입니다.
- `none`은 가장자리에 꼭 붙은 평범한 끈적 요소로, 선언된 패딩이 없는 호스트나 계약을 옵트아웃하는 사용자를 위한 것입니다.

해석된 전략은 루트에 `data-strategy`로 쓰이므로, 스타일시트가 키를 걸 스위치가 하나입니다. 해석은 마운트 시 한 번 실행되며, 호스트를 바꾸는 핀은 사용자가 다시 키를 잡아 주어야 합니다.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

위의 두 핀은 스크롤 콘텐츠의 경계에 있으므로, `auto`가 자체 거터를 칠하지 않는 호스트에서 해석하는 전략인 `bleed`가 둘에게 정당합니다. 흐름 중간의 툴바는 `strategy="none"`을 주어야 합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## 접근성

- 핀은 역할도, 이름도, 자체 탭 정지점도 더하지 않습니다. 래퍼이기 때문입니다. 안에 들어가는 것은 자체 의미를 유지하므로, 핀 안의 툴바는 여전히 툴바이고 고정된 콘텐츠는 읽기 순서로 여전히 도달 가능합니다.
- 끈적한 콘텐츠는 레이아웃이 두는 자리에 남으므로 DOM 순서가 읽기 순서입니다. 스크롤 콘텐츠의 첫 자식인 핀은 화면에서뿐 아니라 접근성 트리에서도 자신이 떠 있는 모든 것보다 앞섭니다.
- 붙을 때 콘텐츠를 덮는 고정 행은 시각적 오버레이일 뿐입니다. 그 아래의 실제 콘텐츠는 트리에 여전히 있으므로, 스크린 리더 사용자는 스크롤하지 않고 전체 리스트를 읽습니다.
- 호스트가 표시되지 않았거나 면이 호스트의 축과 어긋날 때 컴포넌트는 개발에서 경고합니다. 두 경고 모두 실제 사용성 실패를 가리킵니다. 공백 계약 없는 핀은 꼭 붙어 앉고, 세로 스크롤러의 가로 핀은 결코 붙지 않습니다.
- 여기서는 아무것도 리스너를 들지 않으므로, 언마운트에 정리가 필요 없고 핀은 상태를 남기지 않습니다.

## 관련 컴포넌트

- [HkScrollContainer](./scroll-container.md) — 이 핀이 뷰포트 안에 붙는, 표시된 스크롤 호스트입니다.
- [HkScrollProgressDock](./scroll-progress-dock.md) — 뷰포트 가장자리에 도킹된 행 띠 필입니다.
- [HkEdgeGlow](./edge-glow.md) — 고정되는 대신 숨는 콘텐츠를 위한, 칠해지는 가장자리 띠입니다.
- [HkCard](./card.md) — 자체 헤더가 스크롤 가능한 본문 위의 고정 행인 카드입니다.
