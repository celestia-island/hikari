---
title: Spinner 스피너
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner 스피너

`HkSpinner`는 작게 회전하는 바쁨 표시기입니다: 다섯 가지 이름 붙은 크기 또는 명시적인 픽셀 지름, 원 옆의 선택 사항인 캡션, 그리고 이를 표준적인 “이 영역은 로딩 중” 블록으로 바꾸는 중앙 정렬 모드가 있습니다.

- 대기에 측정 가능한 분수가 있을 때는 그것을 보여 주십시오: [HkProgressBar](./progress-bar.md)나 [HkProgressRing](./progress-ring.md)은 무언가 돌고 있다는 사실만이 아니라 얼마나 남았는지를 알려 줍니다.
- 대기가 한 영역이 아니라 표면 전체를 막을 때는 [HkLoadingVeil](./loading-veil.md)이 자체 스피너와 함께 어두워진 상호작용 불가 배경을 칠합니다.
- 콘텐츠의 형태가 이미 알려져 있을 때는 [HkSkeleton](./skeleton.md)이 도는 대신 그 형태를 플레이스홀더로 둡니다.

## 임포트

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 크기

다섯 가지 이름 붙은 단계는 `xs`, `sm`, `md`(기본값), `lg`, `xl`입니다. 숫자는 픽셀 지름으로 읽히며 이름 붙은 클래스를 덮어씁니다 — 행 안의 글리프에 맞출 때 편리합니다 — 두 가지 중 하나만 내보내지므로 숫자가 클래스를 이깁니다.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## 캡션과 톤

`text`는 원 옆에 짧은 캡션을 둡니다 — 무슨 일이 일어나고 있는지의 동사로, 호출자가 이미 지역화한 것입니다. `tone="current"`는 스피너를 `currentcolor`로 칠하며, 채워진 버튼, 색이 있는 배너, 또는 스피너가 텍스트 잉크와 맞아야 하는 어떤 표면 안에서든 원하는 동작입니다. 기본값 `primary`는 테마의 primary 색을 유지합니다.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## 영역 안에서의 중앙 정렬

`center`는 래퍼를 공용 로딩 상태 배치로 바꿉니다: 최소 높이 하한이 있는 열 레이아웃이므로, 본문을 스피너로 바꾼 리스트나 패널이 무너지지 않습니다. `minHeight`는 좁은 컨테이너를 위해 그 하한을 덮어쓰며 — 문자열은 그대로 전달되고 숫자는 픽셀로 읽힙니다 — `center`와 함께일 때만 의미가 있습니다.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## 접근성

- 스피너는 장식입니다: 원 자체는 텍스트도, role도, 레이블도 지니지 않으므로 스스로 “바쁨”을 안내하는 일은 없습니다.
- 작업에 옆에서 이름을 붙이십시오 — `text`를 전달하거나, 이미 바쁨 영역으로 안내된 컨테이너 안에 스피너를 두고, 요청이 도는 동안 그 영역에 `aria-busy`를 설정하십시오.
- 느린 스피너에는 맨 애니메이션 대신 무슨 일이 일어나는지 말하는 캡션을 짝지으십시오. 움직임만으로는 원인을 전달하지 못합니다.
- reduced-motion 선호 아래에서 애니메이션은 호출자가 아니라 CSS 시트의 몫입니다: 이를 제어하려고 자체적인 두 번째 스피너를 만들지 마십시오.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**속성** — `Spinner`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 관련 컴포넌트

- [HkLoadingVeil](./loading-veil.md) — 자체 스피너를 갖춘 전체 화면 차단 대기입니다.
- [HkProgressBar](./progress-bar.md) — 분수가 알려진 대기입니다.
- [HkProgressRing](./progress-ring.md) — 같은 분수를 원호로 나타낸 것입니다.
- [HkSkeleton](./skeleton.md) — 레이아웃이 알려진 경우의 플레이스홀더 형태입니다.
- [HkEmptyState](./empty-state.md) — 로딩이 아무것도 없이 끝난 뒤 영역이 보여 주는 패널입니다.
- [Button](./button.md) — 커밋하는 동안 스피너를 품는 텍스트 버튼입니다.
