---
title: 스크롤 진행 도크
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock 스크롤 진행 도크

`HkScrollProgressDock`은 스크롤하는 리스트 위에 작은 필을 띄워 독자가 볼 수 있는 행에 이름을 붙이고("Rows 11 → 20 of 340") 그 필을 점프 컨트롤로 바꿉니다. 기본으로 켜져 있고 독립적입니다. 스크롤 영역과 리스트 사이에 앉아 영역을 감지하고, 등록된 리스트 중 화면에 있는 것을 그 리스트가 도크의 존재를 몰라도 서술합니다.

- 리스트 아래의 스크롤 영역에는 [HkScrollContainer](./scroll-container.md)를 쓰십시오. 필을 원하는 리스트는 도크의 하위 트리 안에서 그저 렌더링하면 됩니다.
- 같은 뷰포트에 툴바를 고정하려면 [HkScrollPin](./scroll-pin.md)을 쓰십시오. 필의 두 번째 버전이 아니라 다른 어포던스입니다.
- 가장자리 너머로 더 많은 콘텐츠가 숨어 있다고 말하는 것은 [HkEdgeGlow](./edge-glow.md)입니다.

## 임포트

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

이 페이지는 Vue 구현만 문서화합니다. `packages/components/src`는 Rust 스크롤 진행 도크를 배포하지 않으므로 아래 예제는 모두 TSX입니다.

## 필이 사는 자리

`HkScrollContainer`는 뷰포트와 호스트 요소를 조건 없이 제공하므로, 컨테이너 안의 도크는 그 뷰포트를 감지하고 필을 호스트로 텔레포트합니다. 절대 위치, 하단 가운데이고, 콘텐츠와 함께 스크롤되어 사라지지 않습니다. 독립적일 때, 즉 어떤 컨테이너 밖에 있으면 도크는 감지할 것이 없어 `viewport`를 받을 때까지 지연됩니다. null이 아닌 요소가 제공된 것보다 이기고, 생략하거나 명시적으로 `null`을 주면 위의 컨테이너를 따릅니다. 도크 자체 스코프에는 상자가 아예 없으므로 독립 사용자는 필을 직접 배치하고, 그래서 아래 예제들은 도크를 컨테이너 안에 두어야 텔레포트가 상대 위치 호스트에 떨어집니다.

필은 세 전제가 모두 성립할 때만 나타납니다. 도크에 무언가 등록되어 있고, 뷰포트가 실제로 세로로 넘치고, 활성 리스트에 행이 적어도 하나 있을 때입니다. 띠는 부분적으로 보이는 행도 센 보이는 행 범위이고, 분모는 등록된 총계이며, 선언된 총계가 없거나 유한하지 않거나 1보다 작거나 실제로 있는 행보다 작을 때는 실시간 DOM 행 수입니다. 그래서 선언한 것보다 많은 행을 로드한 리스트도 자체 끝을 넘는 띠를 결코 보여 줄 수 없습니다.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

그 예제의 필은 첫 렌더에서 숨은 채로 남습니다. 필은 등록된 리스트가 필요한데 맨 슬롯은 아무것도 등록하지 않기 때문입니다. 리스트가 등록되어도 처음에는 숨어 있다가 스크롤 오프셋이 바뀌는 동안에만 켜지고, 그 뒤 유휴 창에 걸쳐 사라집니다. 유휴일 때도 호버할 수 있으므로, 먼저 스크롤하지 않고도 점프 표면에 도달할 수 있습니다.

그래서 아래 예제는 도크의 `selector`로 행을 서술합니다. 어떤 리스트 컴포넌트든 더 풍부한 배선을 배포하는데(도크가 제공하는 등록자를 주입받아 루트 요소와 권위 있는 총계를 가진 핸들을 넘김), `HkTable`이 바로 그렇게 합니다. 맨 슬롯에는 그런 기반이 없지만, 손으로 만든 명단에는 선택자 문법으로 충분합니다.

## 행, 총계, 선택자

행이 무엇인지 정하는 손잡이는 둘입니다. `selector`(기본 `tbody tr`)는 띠와 폴백 총계에 셀 하위 요소를 고릅니다. 기본값은 의도적으로 본문 행만 맞추는데, 평범한 `tr`은 헤더 행을 첫 행으로 세어 모든 인덱스를 왜곡할 것이기 때문입니다. 행 문법을 소유한 리스트는 대신 `getRows()`가 있는 핸들을 도크에 넘기며, 그것이 선택자보다 이기고 `undefined`를 받아 선택자로 폴백합니다. 섹션 띠가 본문 `<tr>`이지만 데이터 행은 아닌 테이블이 정직하게 유지되는 방식입니다. 등록과 해제도 즉시 적용되므로, 넘치는 뷰포트에 마운트되는 리스트는 스크롤을 기다리지 않고 서술 가능해집니다.

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

맨 슬롯의 옵트인 전체가 `selector`입니다. 한 행인 요소를 가리키면 도크가 그 요소들을 세고, 띠를 그리고, 그 위로 점프합니다. 필은 여전히 리스트가 등록되어야 나타나므로, 이것은 등록하는 리스트 컴포넌트나 자체 핸들과 짝지으십시오.

도크는 또 다른 도크와 경쟁하지 않고 물러섭니다. `disabled`는 도크를 끄고, 허용된 스위치를 닫은 껍데기는 면의 모든 도크를 끄며, 켜진 도크 아래의 중첩 도크는 슬롯을 맨 프래그먼트로 렌더링하고 아무것도 제공하지 않으며 리스너를 설치하지 않습니다. 도크 사슬 중 바깥의 켜진 것이 하위 트리를 맡으므로 기본적으로 필은 정확히 하나만 존재합니다. 손으로 조합할 때도 같은 이유로 하위 트리마다 도크를 하나만 둡니다.

`takeover`는 **경계가 있는 안쪽 스크롤 영역**을 위한 유일한 공인 예외입니다. `takeover: true`이면 바깥 도크가 켜져 있어도 자기 하위 트리를 맡습니다. 문서 껍데기의 폴백 도크는 페이지를 계속 설명하고, 이 도크는 자기가 감싼 고정 높이 영역을 설명하며, 각자 자기 필을 그립니다. 명시적이고 범위가 한정된 지정이며([`HkDataTable`](./data-table.md)이 `scrollDock` 뷰포트에 이것을 붙입니다), 껍데기의 허용 스위치나 `disabled`를 결코 우회하지 않습니다. 도크를 끈 면에서는 하나도 표시되지 않습니다.

## 점프 표면

필은 장식이 아니라 실제 컨트롤입니다. `role="button"`, 지역화된 접근 가능한 이름, 팝오버 배선을 지닙니다. 호버 가능한 포인터는 지연 없이 호버로 패널을 열고, 클릭이나 탭은 고정된 채로 열어 포인터가 떠나도 유지됩니다. `Esc`, 바깥 클릭, 필 두 번째 누름, 확정된 점프가 그것을 닫습니다. 모바일 뷰포트에서는 같은 표면이 필 위에 앵커되는 대신 바닥 가장자리에서 시트로 올라옵니다.

패널은 현재 띠, 모든 눈금에서 실시간으로 점프하는 스크럽 슬라이더, Go 버튼이 있는 행 필드를 보여 줍니다. 점프는 N행을 뷰포트 띠의 맨 위에 둡니다. 점프는 로드된 행으로 클램프되고(선언된 총계가 전달된 행보다 크면 그 행이 존재하기 전에는 스크롤할 수 없음), 스크럽이 눈금마다 발생하고 부드러운 스크롤은 제스처를 뒤처지게 할 것이므로 부드럽지 않고 즉시입니다.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## 접근성

- 띠 숫자는 필 안의 장식 span입니다. 트리거의 접근 가능한 이름은 숫자가 아니라 지역화된 "Jump to row" 레이블이므로, 스크린 리더는 숫자 나열이 아니라 버튼을 알립니다.
- 필은 포커스 가능한 버튼입니다. `Enter`와 `Space`가 키보드에서 패널을 토글하고 `Esc`가 닫습니다. 패널은 트리거의 `aria-haspopup`과 `aria-expanded`로 자체 상태를 보고합니다.
- 점프 패널은 현재 띠를 정중한 라이브 영역으로 보고하므로, 스크럽이나 점프가 사용자를 어디에 착륙했는지 추측하게 두지 않고 새 범위를 읽어 줍니다.
- 슬라이더는 자체 접근 가능한 레이블을, 숫자 필드는 필드 레이블을 지니므로 패널의 두 컨트롤 모두 이름이 있습니다.
- 필의 점프는 포커스를 옮기지 않고 스크롤 오프셋을 옮기므로, 점프한 키보드 사용자는 조작하던 컨트롤을 유지합니다.

## 관련 컴포넌트

- [HkScrollContainer](./scroll-container.md) — 도크가 감지하고 텔레포트할 뷰포트와 호스트를 제공합니다.
- [HkScrollPin](./scroll-pin.md) — 콘텐츠가 서술되는 대신 남아야 할 때, 같은 뷰포트 가장자리의 끈적한 콘텐츠입니다.
- `HkTable` — 자체 행 문법을 도크에 등록하는 대형 리스트 컴포넌트입니다.
