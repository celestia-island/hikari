---
title: Fab 부유형 동작 버튼
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab 부유형 동작 버튼

`HkFab`은 부유형 동작 버튼입니다: 표면의 단일한 주요 동작을 위한, 고정된 위치의 둥근 트리거이며, 레이블이 붙은 작은 동작들이 부채꼴로 펼쳐지는 선택적인 속도 다이얼을 가집니다. 위치는 CSS만으로 정해집니다 — `positioning`과 `corner`가 가장 가까운 위치 지정된 조상(또는 뷰포트)의 모서리를 고르고, `offsetX` / `offsetY`가 안쪽 여백을 미세 조정합니다.

- 페이지의 일상적인 동작은 툴바나 푸터에 [Button](./button.md)으로 두며, fab은 표면 어디서든 접근할 수 있는 단 하나의 동작을 위해 남겨 둡니다.
- 행 안의 아이콘 전용 동작은 [HkIconButton](./icon-button.md)이며, 위치가 고정되지 않고 다이얼도 없습니다.

## 임포트

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 크기와 변형

세 가지 크기 — `sm`, `md`(기본값), `lg` — 와 두 가지 잉크: 반투명 표면인 기본값 `glass`와 기본 색으로 채운 `primary`가 있습니다. 아래의 각 무대는 위치 지정된 박스이므로 fab이 페이지가 아니라 무대에 고정됩니다.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px" };
const stage: CSSProperties = {
  position: "relative",
  height: "180px",
  flex: "1 1 0",
  minWidth: "140px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="sm" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="lg" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" variant="primary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px",
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Sm }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string() }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Lg }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), variant: FabVariant::Primary }
        }
    }
}
```

## 모서리와 오프셋

`corner`는 `bottom-right`(기본값), `bottom-left`, `top-right`, `top-left` 중 하나이고, `offsetX`와 `offsetY`는 모서리의 안쪽 여백에 더해지는 CSS 길이입니다. `positioning="fixed"`이면 기준이 조상이 아니라 뷰포트입니다 — 앱 전역 fab의 흔한 선택이지만, 무대 밖으로 나가 버리므로 여기서는 보여 주지 않습니다.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Add" corner="bottom-left" />
    <HkFab icon="Pencil" aria-label="Compose" corner="top-right" offsetX="24px" offsetY="24px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), corner: FabCorner::BottomLeft }
        Fab {
            icon: Some(MdiIcon::Pencil),
            aria_label: "Compose".to_string(),
            corner: FabCorner::TopRight,
            offset_x: Some("24px".to_string()),
            offset_y: Some("24px".to_string()),
        }
    }
}
```

## 속도 다이얼

`actions`가 있으면 주 버튼이 다이얼을 토글합니다: 각 동작은 글리프와 보이는 레이블을 가진 미니 버튼이고, `expandDirection`은 이들이 펼쳐지는 방향을 지정합니다(기본값 `up`). 주 버튼을 누르면 `click`, 이어서 요청한 열림 상태와 함께 `toggle`이 발생합니다. 동작을 누르면 그 `onClick`이 실행되고 다이얼이 닫힙니다. Escape와 바깥 포인터 다운도 이를 닫습니다. Vue 예제에서는 버튼을 누르면 다이얼이 열립니다.

Rust 미러는 자체 상태를 보관하지 않습니다: `open`은 호스트가 `on_open_change`로부터 뒤집는 프로퍼티이므로, 아래 스냅샷은 열린 다이얼을 보여 줍니다.

```hikari tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const actions: HFabAction[] = [
  { key: "doc", label: "New document", icon: "FileText" },
  { key: "upload", label: "Upload", icon: "Upload" },
];
const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Create" actions={actions} corner="bottom-right" expandDirection="up" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab {
            icon: Some(MdiIcon::Plus),
            aria_label: "Create".to_string(),
            corner: FabCorner::BottomRight,
            expand_direction: FabExpandDirection::Up,
            open: true,
            actions: Some(vec![
                FabAction {
                    key: "doc".to_string(),
                    label: Some("New document".to_string()),
                    icon: Some(MdiIcon::FileEdit),
                    ..Default::default()
                },
                FabAction {
                    key: "upload".to_string(),
                    label: Some("Upload".to_string()),
                    icon: Some(MdiIcon::Upload),
                    ..Default::default()
                },
            ]),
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
| `icon` | `String` | `""` | — |
| `ariaLabel` | `String` | `""` | — |
| `positioning` | `String as PropType<FabPositioning>` | `"absolute"` | — |
| `corner` | `String as PropType<FabCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `size` | `String as PropType<FabSize>` | `"md"` | — |
| `variant` | `String as PropType<FabVariant>` | `"glass"` | — |
| `disabled` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HFabAction[]>` | `undefined` | — |
| `expandDirection` | `String as PropType<FabExpandDirection>` | `"up"` | — |
| `layer` | `String as PropType<FabLayer>` | `"host"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**속성** — `Fab`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The main glyph (Vue: a registry name string; the Rust primitive is typed). |
| `aria_label` | `String` | `""` | Accessible label for the main button (Vue: `ariaLabel`). |
| `positioning` | `FabPositioning` | `FabPositioning::Absolute` | — |
| `corner` | `FabCorner` | `FabCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-fab-offset-x` override (Vue: `offsetX`). |
| `offset_y` | `Option<String>` | `None` | `--hk-fab-offset-y` override (Vue: `offsetY`). |
| `size` | `FabSize` | `FabSize::Md` | — |
| `variant` | `FabVariant` | `FabVariant::Glass` | — |
| `disabled` | `bool` | `false` | — |
| `actions` | `Option<Vec<FabAction>>` | `None` | Speed-dial entries; empty = a plain round icon button. |
| `expand_direction` | `FabExpandDirection` | `FabExpandDirection::Up` | — |
| `open` | `bool` | `false` | The dial's open flag (Vue owns this internally; the mirror is controlled — see the header delta). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a main-button press (before any toggle request). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (main press with actions, or an action press closing the dial). |
| `on_action` | `Option<EventHandler<String>>` | `None` | Fired for an activated speed-dial entry (with the entry key). |

<!-- api:end -->

## 노트

- `layer="top"`은 부유 레이어를 통해 fab을 모든 창 위로 띄우므로, 모달이나 시트가 열려 있어도 다이얼에 도달할 수 있습니다. 이때 모서리와 오프셋은 레이어가 소유합니다. Rust 형태에는 그런 레이어가 없어 트리 안에 렌더링됩니다.
- 항상 `aria-label`을 넘기세요: 주 버튼은 아이콘 전용입니다. 다이얼이 있으면 `aria-expanded`도 함께 게시합니다.
- 미니 동작은 다이얼이 열려 있는 동안에만 키보드로 도달할 수 있고, 각각의 이름은 `label`(레이블이 없으면 `key`)입니다.

## 관련 컴포넌트

- [Button](./button.md) — 툴바나 푸터에 놓이는 동작들입니다.
- [HkIconButton](./icon-button.md) — 행 안의 아이콘 전용 동작입니다.
- [HkAddTile](./add-tile.md) — 페이지보다는 목록을 위한, 콘텐츠 내 점선 “추가” 어포던스입니다.
