---
title: SkeletonList 스켈레톤 리스트
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList 스켈레톤 리스트

`HkSkeletonList`는 쌓인 로딩 플레이스홀더입니다: 모두 같은 높이이고 하나의 간격으로 구분된 행들로 이루어진 리스트 모양 블록으로, 실제 행이 아직 오는 동안 그려집니다. [HkSkeleton](./skeleton.md)으로 만든 Vue 측 편의 컴포넌트이므로, 리스트 페이지는 원자를 반복하는 대신 하나의 컴포넌트만 필요로 합니다.

- 막대 하나, 아바타, 또는 임의 크기의 플레이스홀더는 [HkSkeleton](./skeleton.md)입니다: 이 컴포넌트는 항상 전체 폭 행만 그립니다.
- 형태가 리스트가 아닌 대기 — 차트, 카드, 페이지 전체 — 는 [HkSpinner](./spinner.md)나 손으로 배치한 스켈레톤 블록 묶음에 속합니다.
- 요청이 행 하나 없이 끝나면 플레이스홀더는 [HkEmptyState](./empty-state.md)에 자리를 내줍니다.

## 임포트

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

이 컴포넌트에는 Rust 대응물이 없습니다: 미러 크레이트는 [HkSkeleton](./skeleton.md) 원자만 배포하며, Rust 쪽에서 같은 사례는 그 `rows` prop이 커버합니다.

## 개수, 높이, 간격

`count`는 그릴 행 수(기본값 `3`), `itemHeight`는 각 행의 높이(기본값 `"40px"`, 전형적인 리스트 행의 높이), `gap`은 행 사이의 여백(기본값 `"8px"`)입니다. `count`는 페이지 크기가 아니라 접힌 선 위에 들어가는 행 수에 맞추십시오: 뷰포트보다 긴 플레이스홀더 리스트는 끝나지 않은 채로 스크롤되며, 그것은 결코 바람직한 인상이 아닙니다.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## 톤

`tone`은 원자로 그대로 전달됩니다: `primary`(기본값) 또는 `muted`로, 틴트가 깔린 패널 위에 놓이는 리스트를 위한 더 차분한 회색입니다. 한 리스트의 모든 행은 같은 톤을 공유합니다. 어떤 행은 밝고 어떤 행은 어두운 리스트는 플레이스홀더가 아니라 데이터처럼 읽히기 때문입니다.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## 접근성

- 리스트는 `aria-hidden`이고 그 안의 모든 행도 그렇습니다: 여기에는 콘텐츠가 없으며, 스크린 리더가 빈 행의 열을 훑어서는 안 됩니다.
- 로딩 상태는 리스트를 소유한 영역에 속합니다 — 행을 가져오는 동안 그 영역에 `aria-busy="true"`를 설정하고, 도착하면 해제하십시오.
- 플레이스홀더의 기하 구조(높이와 간격)를 실제 행에 가깝게 유지하십시오: 요점은 레이아웃을 미리 확보하는 것이며, 어긋나면 스켈레톤이 막으려던 바로 그 튐이 생깁니다.
- 행에 이름이 없으므로, 영역에도 자체적인 바쁨 텍스트나 제목이 필요합니다. 플레이스홀더만으로는 보조 기술에 아무것도 말하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## 관련 컴포넌트

- [HkSkeleton](./skeleton.md) — 이 리스트를 이루는 단일 플레이스홀더 원자입니다.
- [HkEmptyState](./empty-state.md) — 로딩이 아무것도 반환하지 않았을 때 보여 줄 패널입니다.
- [HkSpinner](./spinner.md) — 레이아웃이 리스트가 아닌 대기를 위한 바쁨 표시기입니다.
- [HkLoadingVeil](./loading-veil.md) — 표면 전체가 기다리는 중일 때의 차단 오버레이입니다.
