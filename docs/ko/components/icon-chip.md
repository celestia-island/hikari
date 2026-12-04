---
title: IconChip 아이콘 칩
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip 아이콘 칩

`HkIconChip`은 표준 선행 아이콘 칩입니다: 톤 색의 12% 틴트로 칠해진 작은 둥근 사각형이며, 같은 톤이 글리프의 잉크가 됩니다. 이전에는 로스터 행, 카드 헤더, 통계 스트립에서 인라인 스타일로 복사붙여넣기도 했던 구성이지만, 이제는 하나의 컴포넌트, 하나의 팔레트입니다. 칩은 계약상 순수한 장식입니다: 루트가 `aria-hidden="true"`이므로 글리프의 의미는 옆의 텍스트가 전달해야 합니다.

- 톤 팔레트는 통계 카드가 소유한 것(`primary` / `info` / `success` / `warning` / `error` / `muted`)과 같으므로, 통계 카드 안의 칩은 항상 그 카드 자체의 건강 색과 일치합니다.
- 글리프 자체가 동작일 때 컨트롤은 [HkIconButton](./icon-button.md)입니다. 칩은 절대 포커스를 받지 않고 이벤트도 발생시키지 않습니다.
- 자체 접근 가능한 이름이 필요한 글리프는 칩이 아니라 레이블 달린 컨트롤에 속합니다. 칩은 의도적으로 보조 기술에서 건너뜁니다.

## 임포트

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 톤

여섯 가지 톤이 있으며 기본값은 `primary`입니다. 톤은 두 채널을 동시에 지배합니다: 배경은 톤 색의 12% 워시이고 글리프는 그 색으로 칠해지므로, 칩이 회색 박스에 색상 마크만 있는 것처럼 보이는 일은 없습니다. Vue의 `icon` prop은 컴포넌트(lucide 내보냄)를 받고, Rust prop은 타입화된 `MdiIcon`입니다.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## 크기

두 가지 박스 단계가 있습니다: `md`(기본값)는 15px 글리프를 가진 28px 정사각형이고, `sm`은 13px 글리프를 가진 24px 정사각형으로, 빽빽한 테이블 행 안에 들어가는 단계입니다. 글리프는 호출 지점이 아니라 컴포넌트가 크기를 조절하므로 두 단계가 비례를 유지합니다.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**속성** — `IconChip`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## 접근성

- 칩의 루트는 `aria-hidden="true"`를 가지므로, 글리프는 이름 없는 이미지로 접근성 트리에 도달하지 않습니다. 옆의 텍스트 — 행 제목, 카드 레이블 — 가 그 대상을 이름붙입니다.
- 칩 내부에는 포커스 대상이 없고 칩은 이벤트도 발생시키지 않으므로, Tab 순서에 정지점을 더하지 않고 자신의 행에서 클릭을 가로채가지도 않습니다.
- 톤은 색상 채널일 뿐입니다: 보조 기술을 위한 텍스트를 인코딩하지 않습니다. 상태를 알려야 할 때는 칩의 잉크가 아니라 인접 텍스트에 말을 넣으십시오.

## 관련 컴포넌트

- [HkIconButton](./icon-button.md) — 글리프 자체가 동작일 때의 클릭 가능대응품입니다.
- [HkStatusRow](./status-row.md) — 선행 슬롯에 칩을 마운트하고 행 자체의 톤으로 색을 입히는 행입니다.
- [HkStatusPill](./status-pill.md) — 상태에 아이콘 대신 점과 말이 필요할 때 쓰는 간결한 건강 표시입니다.
