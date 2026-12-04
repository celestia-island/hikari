---
title: DateTag 날짜 태그
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag 날짜 태그

`HkDateTag`는 로케일을 인식하는 날짜 알약입니다: 달력 숫자가 *활성* 로케일이 날짜를 쓰는 순서대로 읽히는 한 줄로 — 중국어에서는 연도가 앞서는 `2024/10/06`, 영어에서는 연도가 뒤에 오는 `10/06/2024`, 독일어와 러시아어에서는 일이 앞서는 `06.10.2024` — 그 로케일 자체의 리터럴 구분자로 이어집니다. 이 알약은 폼 필드가 아니라 일반적인 비즈니스 부품입니다: 호스트는 표와 카드에서 행마다 간결한 날짜를 렌더링하고, 로케일이 바뀌면 줄 순서가 실시간으로 바뀝니다.

- `time`이 있으면 네 번째, 흐린 색상의 구획이 빈 구분자 뒤에 시계를 담습니다.
- 비었거나 파싱할 수 없는 `value`는 자식 없는 알약 껍데기를 렌더링합니다 — 빈 상태는 호출자가 소유합니다.
- 사용자가 날짜를 *고르는* 흐름이라면 이 컨트롤이 아닙니다: 그 흐름은 날짜 입력이 소유하며, 알약은 저장된 것만 표시합니다.

## 임포트

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## 로케일 순서와 구분자

구획 순서와 두 구분자는 `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })`가 만들어 내는 것입니다. Vue는 렌더링할 때마다 플랫폼 포매터에 묻기 때문에 호스트의 `setLocale`이 줄 순서를 바꾸고, Rust 미러는 같은 아홉 개 언어의 배치를 표로 담고 렌더링할 때마다 i18n 컨텍스트에서 활성 언어를 읽습니다.

월과 일은 0을 채워 두 자리로 쓰고, 연도는 절대 채우지 않습니다. 연도 구획과 선택적인 시각 구획은 흐린 문맥 잉크로 읽히고, 월과 일 숫자는 본문 잉크를 씁니다.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

Rust의 `value`는 문자열 형태만 받습니다: 평범한 `YYYY-M-D`, 선택적인 `THH:MM[:SS]`(`T` 대신 공백도 가능), 또는 십진 에포크 **밀리**초 문자열입니다 — 초 단위는 절대 아닙니다. 에포크 값은 UTC로 읽히는데, 이 크레이트에는 시간대 데이터베이스가 없기 때문입니다. Vue는 같은 시점을 호스트의 로컬 시간대에서 렌더링합니다. 미러는 0을 채우지 않은 `2024-1-6`도 허용하지만, Vue의 `Date` 파서는 이를 거부해 빈 알약이 됩니다. 범위를 벗어난 날짜(`2026-02-31`)는 두 형태 모두에서 아무것도 파싱하지 않습니다 — 미러는 정규화 생성자가 3월로 굴러가게 두지 않고 달력을 검증합니다.

## 시각 구획

`time`은 흐린 시계 구획을 덧붙입니다: 시와 분, 두 자리로. Vue에서 `seconds`는 같은 구획을 `hour:minute:second`로 넓히고 `time`이 꺼져 있으면 아무 일도 하지 않습니다. Rust 미러에는 `HH:mm` 형태만 있습니다.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**속성** — `DateTag`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## 접근성

- 알약은 하나의 인라인 텍스트 엘리먼트이므로, 스크린 리더는 숫자와 구분자를 나타나는 순서대로 읽습니다 — 눈으로 보는 독자가 보는 것과 같은 순서입니다.
- 구분자는 숨은 글리프가 아니라 흐린 잉크입니다: 텍스트에 남아 그 로케일의 구두점으로 계속 읽힙니다.
- 시각 구획은 의도적으로 흐리게 해서 행을 훑을 때 날짜에 먼저 시선이 가게 하지만, 여전히 텍스트이므로 여전히 알려집니다.
- 빈 알약은 텍스트를 전혀 렌더링하지 않습니다. 날짜 누락이 중요한 의미를 가진다면, 아무것도 알리지 않는 빈 알약을 남기는 대신 호출자 자신의 플레이스홀더([HkEmptyState](./empty-state.md) 줄이나 “—”)를 렌더링하세요.

## 관련 컴포넌트

- [HkStatusPill](./status-pill.md) — 날짜 대신 상태를 보여 주는 또 다른 간결한 인라인 판독값입니다.
- [HkCountdownDigit](./countdown-digit.md) — 시점이 아니라 남은 초를 위한, 움직이는 시계입니다.
- [HkEmptyState](./empty-state.md) — 날짜가 없을 때 호출자가 소유하는 빈 상태 처리입니다.
