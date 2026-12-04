---
title: StatusRow 상태 행
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow 상태 행

`HkStatusRow`는 이 가족의 표준적인 “무엇과 그 상태” 행입니다: 왼쪽 가장자리의 3px 상태 레일, 아이콘 칩, 그 아래에 선택 사항인 상태 줄이 쌓인 제목, 그리고 선택 사항인 뒤쪽 동작이 있습니다. 하나의 구성이 구성원, 서비스, 설치 체크리스트 항목의 모든 목록에 쓰이므로, 등록 마법사의 구성원 목록과 데스크톱 서비스 패널이 같은 방식으로 읽힙니다.

- `tone`은 이 행의 유일한 상태 축입니다 — `neutral`, `info`, `success`, `warning`, `error`. 호스트가 자기 도메인의 상태를 톤에 대응시키며, 이 행은 톤을 추측하지 않습니다.
- `absent`는 조용한 변형입니다: 기대되었지만 존재하지 않는 항목을 위한 점선 가장자리와 감소된 불투명도입니다.
- 서비스의 생존 상태만 필요할 때는 [HkStatusPill](./status-pill.md)입니다. 이 행은 이름과 어구, 그리고 어쩌면 버튼까지 필요한 경우를 위한 것입니다.

## 임포트

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 톤

다섯 가지 톤이 있으며 기본값은 `neutral`입니다. 레일, 테두리, 칩 워시가 모두 톤 클래스에서 선택자 기반으로 파생되므로 세 채널이 어긋나는 일이 없습니다. Vue의 `HkStatusRow`는 정확히 이 다섯 문자열로 톤을 검증하고, Rust 열거형은 그 외의 값을 강제 변환하는 대신 거부합니다.

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## 본문, extra 슬롯, 동작

`title`은 제목 줄이며 항상 렌더링되고, `status`는 그 아래의 어구 줄이며 비어 있지 않을 때만 렌더링됩니다(공백만 있는 문자열도 Vue의 truthy 검사와 똑같이 콘텐츠로 칩니다). `extra` 슬롯은 본문 안에서 상태 줄 뒤에 놓이고, `action` 슬롯은 자체 뒤쪽 박스를 받는데 — 이 박스는 실제로 무엇인가를 전달했을 때만 나타납니다.

Rust 미러는 세 슬롯 모두를 `Option<Element>` prop으로 받습니다: Vue는 `action` 슬롯이 노드를 산출했는지로 동작 래퍼를 조건부로 렌더링하고, 미러는 해당 prop이 존재하는지로 조건을 겁니다 — 호스트에게 같은 질문을 던지는 것입니다.

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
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
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**속성** — `StatusRow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 접근성

- 이 행은 그룹 role이 없는 `div`입니다: 시각적 카드이며, 읽기 순서는 DOM 순서입니다 — 아이콘, 제목, 상태, extra, 동작. 그 안에서 제목으로 안내되는 것은 없으므로, 행을 많이 나열하는 호스트는 목록 위에 실제 제목을 두어야 합니다.
- 아이콘 칩은 장식(`aria-hidden`)이므로 항목의 이름은 제목이 됩니다. `action` 슬롯은 기본적으로 행에서 유일하게 포커스 가능한 부분입니다 — 자체 접근 가능한 이름을 가진 컨트롤을 전달하십시오.
- 톤은 색일 뿐입니다: 스크린 리더 사용자가 상태를 알아내려고 읽는 것은 `status`의 단어입니다. “실패”나 “경고”를 톤만이 전달하게 두지 마십시오.
- `absent`는 시각적인 차분함(점선 가장자리, 감소된 불투명도)입니다. 이는 행을 보조 기술에서 숨기지 않으므로, 항목이 없는 이유에 대해 `status` 줄을 정직하게 유지하십시오.

## 관련 컴포넌트

- [HkStatusPill](./status-pill.md) — 단일 서비스를 위한 한 줄 건강 판독값입니다.
- [HkIconChip](./icon-chip.md) — 이 행의 선행 슬롯에 장착되는 칩입니다.
- [HkIconButton](./icon-button.md) — 뒤쪽 `action` 슬롯의 흔한 내용입니다.
