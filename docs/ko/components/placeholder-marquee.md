---
title: PlaceholderMarquee 플레이스홀더 마키
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee 플레이스홀더 마키

`HkPlaceholderMarquee`는 입력 값에 들어가지 않는 플레이스홀더를 위한 넘침 전략입니다. `marquee` 모드에서는 텍스트가 들어갈 때 오버레이가 보이지 않는 측정 프로브로 DOM에 남아 있고 호스트 입력은 네이티브 플레이스홀더를 보여 줍니다. 텍스트가 넘치면 오버레이가 보이고, 텍스트를 세 번 나란히 배열해 클리핑 윈도우 안에 렌더링하고 스트립을 반복 이동시킵니다. `truncate` 모드는 대신 컨테이너 가장자리에서 텍스트를 잘라냅니다.

이 컴포넌트에는 Rust 미러가 없습니다. Vue 전용입니다.

- 단위 선택기가 붙은 토큰 예산은 [HkTokenInput](./token-input.md), 태그 필드는 [HkTagInput](./tag-input.md)입니다.
- 통화 금액은 [HkMoneyInput](./money-input.md)입니다.

## 임포트

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

이 컴포넌트는 오버레이만 렌더링합니다. 입력은 호스트가 소유하고, `overflowChange`를 듣는 다음 그 경계에서 네이티브 플레이스홀더를 이 오버레이로 교체합니다.

## 마키와 잘라내기

`variant="marquee"`(기본값)는 넘침을 스크롤하고 `variant="truncate"`는 말줄임표로 줄입니다. `text`는 플레이스홀더 문자열이며, 빈 `text`는 아무것도 렌더링하지 않습니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## 속도와 방향

`speed`는 스트립의 이동 속도(초당 픽셀)이고 기본값은 24입니다. 음수 속도는 오른쪽으로 스크롤하고(반복 재생이 거궁로 재생됩니다), 0 속도는 스트립을 정적 텍스트로 정지시킵니다 — 무한대가 아닌 속도도 마찬가지로, 그러면 기본 속도로 돌아갑니다. 모션은 순수 CSS입니다: 등록된 무한 keyframes 애니메이션 하나이며 반복 거리와 지속 시간은 인라인 사용자 속성에 살고, 프레임마다 아니라 기하학 변화마다 한 번 측정됩니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## 입력 안에 배치하기

오버레이는 타이핑이 아니라 기하학에 반응합니다: 호스트 엘리먼트의 `ResizeObserver`가 크기 변화마다 다시 측정하고 `text` 변경은 다음 페인트 이후에 다시 측정합니다. 오버레이의 가장자리는 호스트보다 0.5픽셀 더 밖에 있습니다 — 이 에프실론이 정확히 맞는 경우를 정적으로 유지합니다 — 그리고 호스트가 입력에 포커스가 있을 때 스트립을 정지시키는 `setActive(active)`와 강제로 한 번 측정하는 `measure()`를 노출합니다. 오버레이는 `aria-hidden`이므로 입력 자체의 접근 가능한 이름과 경쟁하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## 접근성

- 오버레이는 `aria-hidden="true"`입니다: 플레이스홀더 텍스트를 덮을 뿐이며 필드의 이름이나 설명이 되지 않습니다.
- 스크롤하는 스트립은 시각적 어포던스일 뿐입니다. 포인터나 키보드 사용자는 여전히 필드의 `placeholder` / `aria-label` 을 그대로 읽습니다.
- 애니메이션은 컴포지터 위에서 돌고 컴포넌트는 호스트 입력에 포커스가 있을 때 그것을 정지시키므로 활성 캐릿 아래에서는 돌지 않습니다. 애니메이션 컨텍스트 스위치(`html[data-css-animations="0"]`와 reduced motion)도 그것을 정지시킵니다.

## 관련 컴포넌트

- [HkMoneyInput](./money-input.md) — 표준 소수 텍스트 위의 통화 금액입니다.
- [HkTokenInput](./token-input.md) — 단위 선택기가 붙은 토큰 예산입니다.
- [HkTagInput](./tag-input.md) — 검색 가능한 카탈로그가 붙은 순서 태그 필드입니다.
- [HkTemplateField](./template-field.md) — `{{ token }}` 채움 템플릿을 위한 편집기입니다.
