---
title: 스크롤 컨테이너
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer 스크롤 컨테이너

`HkScrollContainer`는 라이브러리의 스크롤 호스트입니다. 기본 슬롯을 표면의 유일한 스크롤 영역으로 바꾸고, 네이티브 스크롤바를 오버레이 크롬으로 대체하며, 실시간 스크롤 지오메트리를 감지해 가장자리 둘레에 호스트가 다는 것(페이드, 글로우, 도크, 위로 가기 신호)이 그것에 반응할 수 있게 합니다. 콘텐츠가 상자를 넘치고 둘레 레이아웃이 움직이면 안 될 때마다 쓰십시오.

- 본문이 자체 크롬 안에서 스크롤되는 카드에는 `scrollable`과 함께 [HkCard](./card.md)를 쓰십시오. 거기서 스크롤은 카드가 소유합니다.
- 콘텐츠가 아래로 스크롤되는 동안 툴바나 단계 헤더를 가장자리에 고정하려면, 절대 위치 래퍼가 아니라 이 컨테이너 안의 [HkScrollPin](./scroll-pin.md)에 넣으십시오.
- 스크롤 중인 리스트의 보이는 행 띠에 이름을 붙이려면 콘텐츠를 [HkScrollProgressDock](./scroll-progress-dock.md)으로 감싸십시오.
- 가장자리 페이드와 글로우는 [HkEdgeGlow](./edge-glow.md)가 칠합니다. `fade`나 `overflowGlow`가 켜져 있는 동안 이 컨테이너가 대신 마운트합니다.

## 임포트

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

이 페이지는 Vue 구현만 문서화합니다. `packages/components/src`는 Rust 스크롤 컨테이너를 배포하지 않으므로 아래 예제는 모두 TSX입니다.

## 축, 오버플로, 페이드

`axis`는 스크롤 방향을 고릅니다. `vertical`(기본값), `horizontal`, `both`입니다. 컨테이너는 감지한 축별 오버플로를 루트에 `data-h-overflow` / `data-v-overflow`로 쓰며, 각각 `none` / `start` / `end` / `both` 중 하나이므로 호스트가 순수 CSS로 가장자리 어포던스에 스타일을 줄 수 있습니다. 감지는 1px 데드밴드를 쓰므로 서브픽셀 레이아웃이 오버플로를 보고하는 일은 없습니다.

`fade`는 콘텐츠가 여전히 숨어 있는 쪽의 뷰포트를 마스킹합니다. `fadeDistance`(기본 96)는 켜진 띠가 딱 잘린 모양에서 완전한 띠까지 깊어지는 숨은 거리(픽셀)이므로, 스트립을 당기면 뒤쪽 페이드가 자라고 되돌아 스크롤하면 물러납니다. `0`이나 음수는 켜진 가장자리가 곧바로 완전한 띠로 뛰는 이분법적 모양으로 퇴화합니다.

컨테이너는 문맥에서 경계 있는 상자를 받아야 합니다(그리드 늘림, 최대 높이, flex 부모). 그렇지 않으면 스크롤할 것이 없습니다.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

가로 예제는 오버레이 스크롤바와 인라인 축 페이드가 존재하는 경우입니다. 상자보다 넓은 스트립입니다. 거기서도 `align="center"`는 유효하며, 들어가는 콘텐츠는 가운데 두고 넘치는 콘텐츠는 인라인 시작으로 되돌아갑니다. `justify-content: center`가 줄 수 없는 안전한 가운데 정렬인데, 그쪽은 스크롤하는 대신 잘라 내기 때문입니다.

## 도크, 선택 힌트, 오버플로 글로우

세 가지 옵트인이 감지에 얹힙니다. `overflowGlow`는 콘텐츠를 여전히 숨기는 물리적 가장자리를 켜고 숨쉬게 하며, 네이티브 바를 없앴지만 "더 있다"를 여전히 말해야 하는 표면을 위한 것입니다. `selectionHint`는 `selectionSelector`(기본적으로 `aria-current`, `aria-selected="true"`, `.is-active`)에 맞는 하위 요소가 보이는 띠 밖에 있을 때 상단이나 하단 가장자리를 켭니다. 둘 다 공유 [HkEdgeGlow](./edge-glow.md) 페인터를 루트의 비스크롤 자식으로 마운트하며, 그래서 띠가 콘텐츠와 함께 스크롤되어 사라지지 않습니다.

`dockTop` / `dockBottom` 슬롯은 콘텐츠가 스크롤되는 동안 고정된 채 남는 도크를 담습니다. 기본 `dockMode="pin"`에서 도크는 뷰포트의 비스크롤 flex 형제이므로, 뷰포트가 그 높이만큼 줄고 남은 창 높이는 짧은 콘텐츠 아래로 드러납니다. 반면 `dockMode="ride"`는 바닥 도크를 흐름 안, 콘텐츠 뒤에, 정확히 측정된 도크 높이의 블록 스페이서 뒤에 마운트합니다. 짧은 콘텐츠는 자기 바로 아래에 도크를 남기고, 긴 콘텐츠는 스크롤 끝에서 같은 여백을 얻습니다. ride는 `axis="horizontal"`에서 무시되며, `autoFollow`와 함께 지원되지 않는 것으로 문서화되어 있습니다.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

고정된 도크는 flex 형제입니다. 컨테이너에 주는 상자가 표면 전체이고, 도크가 자체 높이를 거기서 가져가며, 콘텐츠는 남은 곳에서 스크롤합니다. `dockFade`는 기본으로 켜져 있고 고정된 도크에 적용됩니다. 스크롤 중에는 도크 아래에서 바닥 가장자리가 디졸브되고, 마지막 행이 맞닿으면 띠가 물러나므로, 멈춰 있는 리스트가 영구적으로 그늘이 지지 않습니다.

## 키보드, 이름 붙이기, 노출된 API

`keyboardScroll`(기본으로 켜짐)은 뷰포트를 `tabindex="0"`으로 포커스 가능하게 하고 화살표, PageUp / PageDown, Home, End를 처리합니다. 단 뷰포트 자체가 포커스를 쥐고 있을 때만이므로 내부 입력 필드나 버튼은 자체 키를 유지합니다. 조합 키가 눌려 있으면 빠져나가므로 IME와 브라우저 확대가 영향받지 않습니다. `scrollRole`과 `scrollLabel`은 뷰포트에 이름을 붙입니다. 스트리밍 콘텐츠에는 `region` 같은 비라이브 역할을 쓰십시오. `log`와 `feed`는 덧붙는 모든 줄을 알립니다.

컴포넌트는 명령형 표면을 노출합니다. `scrollTo`, `scrollToElement`, `scrollToEnd`, `scrollToStart`, `getScrollElement`, `getScrollTop`, `refresh`, `getOverflow`, `isNearEnd`, `recheck`와 `backTopVisible` ref입니다. `approachEnd`와 `approachDistance`는 뷰포트가 세로 끝의 임계거리 안에 들어오면 `approachEnd`를 발생시킵니다. 무한 로딩 훅입니다. 둘 다 상호작용 기능이므로 여기 정적 예제는 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## 접근성

- 뷰포트는 기본으로 포커스 가능합니다(`keyboardScroll`). 키보드 사용자가 스크롤 영역에 애초에 도달할 수 있게 하는 것이 이것입니다. 끄면 탭 정지점 하나를 덜 쓰는 대신 준수를 내줍니다.
- `scrollRole`과 `scrollLabel`이 뷰포트의 aria 표면입니다. 둘 다 없는 스크롤 가능 영역은 이름이 없습니다. 구별되는 콘텐츠를 담은 스크롤 영역에는 `scrollRole="region"`과 `scrollLabel`을 주어 스크린 리더의 랜드마크 목록에 나타나게 하십시오.
- 계속 자라는 콘텐츠에는 비라이브 역할을 선호하십시오. `log`와 `feed`는 암묵적 라이브 의미를 지녀 도착하는 모든 줄을 읽어 낼 것입니다.
- Home과 End는 포커스를 바꾸지 않고 뷰포트의 시작과 끝으로 점프하므로, 키보드 포커스는 그대로인데 스크롤 위치가 움직일 수 있습니다.
- 오버레이 스크롤바는 크롬입니다. 영역의 스크롤은 여전히 브라우저 자체의 것이므로, 키보드나 스크린 리더 사용자가 칠해진 바에 막히는 일은 없습니다.

## 관련 컴포넌트

- [HkScrollPin](./scroll-pin.md) — 이 컨테이너 뷰포트 안의 끈적한 콘텐츠로, 공백 계약을 갖습니다.
- [HkScrollProgressDock](./scroll-progress-dock.md) — 뷰포트 안 리스트의 보이는 행 띠에 이름을 붙이는 필입니다.
- [HkEdgeGlow](./edge-glow.md) — 이 컨테이너가 `fade`와 `overflowGlow`를 위해 마운트하는 공유 가장자리 페인터입니다.
- [HkCard](./card.md) — 자체 본문을 스크롤하는 더 작은 표면입니다.
