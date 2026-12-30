---
title: 레이트 태그
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag`는 전송 속도 표시 부품입니다. 한 줄의 가로 행에 밝은 `formatBytes` 수치(IEC 바이트 단위 — B / KiB / MiB / GiB, tabular-nums)를 표시하고, 옅은 "/s" 단위 세그먼트를 뒤에 붙여 `1.2 MiB/s`처럼 읽습니다. 폼 필드가 아니라 범용 비즈니스 파트입니다. 호스트는 테이블·독·상태 행에서 행별 속도를 컴팩트하게 렌더링하며, 수치는 prop에 따라 실시간으로 바뀝니다.

- 값은 해당 크기의 순수한 `formatBytes` 결과입니다. "매초"는 옅은 `/s` 단위 세그먼트가 전달합니다.
- 비유한 또는 음수 입력은 결정적인 `0 B` 값을 렌더링합니다. `0 B/s` 세 세그먼트는 그대로 그려지며, 빈 상태는 호출자가 소유합니다.
- 이 표시는 셸이 없습니다. 여백·배경·모서리는 감싸는 칩이 소유합니다. 로딩 독에서는 `HkTag size="sm"`입니다.

## 가져오기

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**속성** — `RateTag`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## 사용법——로딩 독의 속도 칩

첫 번째 소비자는 워크스페이스 로딩 독입니다. 다운로드 행은 표시를 행의 오른쪽 끝, `HkTag size="sm"` 칩 안에 배치합니다. 레이블 문장이 말줄임으로 줄어들어도 모든 행에서 속도가 같은 시각적 자리에 읽힙니다.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```