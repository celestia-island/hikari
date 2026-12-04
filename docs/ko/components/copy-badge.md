---
title: CopyBadge 복사 배지
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge 복사 배지

`HkCopyBadge`는 상호작용 태그의 사내 표준입니다: 텍스트를 절대 선택하지 않고 클릭하면 복사하며, “Click to copy” 툴팁을 보여 주는 배지입니다. 모든 배지에서 텍스트 선택이 꺼져 있으며, 이 배지는 계약의 나머지 절반 — 호버 힌트와 복사 자체 — 을 더합니다. 복사는 공유 클립보드-투-토스트 경로를 거치므로 모든 호스트가 같은 지역화 토스트로 확인합니다.

- 렌더링된 레이블이 기본 페이로드입니다. 복사할 가치가 있는 문자열이 표시되는 것과 다를 때(짧은 표시 id가 더 긴 id를 배경으로 하는 경우)는 `value`를 넘기세요.
- 레이블뿐인 태그는 [HkTag](./tag.md)이고, 상태 표시는 [HkStatusPill](./status-pill.md)입니다. 복사 배지는 *버튼*인 하나입니다.
- `action`은 클릭 동작을 통째로 바꿉니다(패널 열기, 레코드로 이동). 툴팁이 더 이상 복사라고 주장하지 않을 때만 정직한 동작이므로, `tooltip`을 함께 넘기세요.

## 임포트

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

Rust 임포트는 의도적으로 긴 형태입니다: `CopyBadge`는 `theme/copy_badge.rs`에 선언되어 있고 크레이트 루트가 이를 다시 내보내지 않습니다 — `theme/mod.rs`가 모듈의 항목을 다시 내보내지만, 루트 자체의 `pub use theme::{ … }`는 테마 API만 나열하므로 `use hikari_components::*`도 `use hikari_components::theme::CopyBadge`도 컴포넌트를 가져오지 못합니다. Rust 형태는 상태가 없고 클립보드도 소유하지 않습니다: `on_copy`가 해석된 페이로드를 받고, 쓰기와 확인 토스트는 호스트가 합니다.

## 복사 면

클릭은 먼저 전파를 멈추고 — 선택 가능한 행 안의 태그가 행을 선택하지 않고 복사합니다 — 그다음 복사합니다. 키보드 경로는 Enter 또는 Space이며, 스크롤을 막고 행에 도달하지 않게 한 뒤 같은 활성화를 수행합니다. `value`는 공백을 그대로 유지하고, 빈 `value`는 아무것도 복사하지 않으며, `value`가 없으면 트림한 레이블이 페이로드입니다.

상호작용을 실제로 보여 줄 수 있는 것은 TSX 펜스뿐입니다. 아래 배지를 클릭하면 페이로드가 공유 클립보드-투-토스트 경로를 통해 복사됩니다.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

Rust 펜스는 정적인 배지 면을 렌더링합니다: 스냅샷은 클릭을 실행할 수 없으므로 거기서 복사 경로는 `on_copy` 싱크입니다 — 호스트가 이를 연결하고 클립보드 쓰기와 토스트를 소유합니다.

## 배지 구조

`variant`와 `size`는 `HkBadge` 자체의 토큰(`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`, 그리고 `sm` / `md`)이므로 알약이 옆의 배지와 일치합니다. `mono`는 레이블을 고정 폭 서체로 바꾸고, `uppercase`는 대문자로 바꾸며, `pill`(기본적으로 켜짐)은 완전히 둥글게 하고, `dot`은 앞에 상태 점을 붙입니다 — 레이블이 없으면 점 하나만 있는 배지로 접힙니다. `color`, `bgColor`, `borderColor`는 배지의 CSS 변수를 통해 톤을 재정의합니다.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## 비활성 및 동작 면

`disabled`는 상호작용을 완전히 없앱니다: 툴팁도, 포인터 커서도, 버튼 의미론도 없이 — 평범한 정적 배지 면이 렌더링되고, 복사 전용 클래스가 제거되어 스타일시트의 커서와 포커스 규칙도 적용되지 않습니다. `action`은 복사를 콜백으로 대체하며 자신만의 `tooltip`과 함께 와야 합니다. 그렇지 않으면 호버 힌트가 계속 복사라고 주장하게 됩니다.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**속성** — `CopyBadge`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## 접근성

- 태그는 실제 버튼입니다: `role="button"`, `tabindex="0"`이 있고, Enter / Space는 활성화 전에 preventDefault와 stopPropagation을 모두 수행하므로 선택 가능한 행 안의 태그가 행을 선택하거나 스크롤하지 않습니다.
- 클릭은 복사 전에 전파를 멈추므로, 태그를 클릭 가능한 카드로 감싸도 안전합니다.
- 보이는 동안 Vue에서는 툴팁의 팝업이 `aria-describedby`로 배지에 연결되므로 포커스 시 힌트가 알려집니다. Rust 미러의 `Tooltip`은 그 연결을 대신 래퍼 수준에서 소유합니다.
- 비활성 면은 버튼 의미론도 툴팁도 유지하지 않으므로 동작 가능한 것으로 알려지지 않습니다 — 상태는 문구가 전달해야 합니다.
- `.hk-badge`는 기본 수준에서 텍스트 선택을 금지하므로, 복사 배지가 주변 산문에서 시작된 드래그에 절반만 선택되는 일은 있을 수 없습니다.

## 관련 컴포넌트

- [HkTag](./tag.md) — 복사 계약 없이 같은 알약이며, 사용자가 닫는 필터와 선택 항목용입니다.
- [HkStatusPill](./status-pill.md) — 점과 단어로 된 간결한 상태 표시입니다.
- [HkShareBar](./share-bar.md) — 비율 행이며, 그 Rust 미러는 같은 `on_copy` 접점을 받습니다.
- [Comment](./comment.md) — 작성자 옆에 복사 가능한 핸들이 보통 놓이는 댓글 블록입니다.
