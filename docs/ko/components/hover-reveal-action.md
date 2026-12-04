---
title: HoverRevealAction 호버 시 드러나는 동작
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction 호버 시 드러나는 동작

`HkHoverRevealAction`은 행의 보조 동작을 필요해질 때까지 숨겨 둡니다: 호스트 콘텐츠는 언제나처럼 기본 슬롯에 놓이고, 아이콘 버튼들의 인라인 클러스터인 확장 슬롯이 행을 호버하거나 누르거나 포커스하면 옆으로 밀려 나옵니다. 정지 상태에서는 확장 슬롯의 어떤 것도 보이거나 클릭되지 않습니다.

- 하나의 버튼 표면 안에서 주 컨트롤을 밀어내며 두 번째 컨트롤을 두는 것은 [HkSupplementInset](./supplement-inset.md)이며, 이 컴포넌트는 호스트 다음에 오는 것 위에 확장 슬롯을 겹칩니다.
- 항상 보이는 동작은 평범한 [HkIconButton](./icon-button.md)입니다.

## 임포트

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 호버로 드러내기

기본 슬롯이 호스트이고, `extension` 슬롯이 나타나는 클러스터입니다. `as`가 다른 태그를 지정하지 않으면 루트 엘리먼트는 `span`입니다. 행을 호버하거나 그 안으로 Tab해 들어가면 두 동작이 오른쪽에서 밀려 들어오고, 포인터를 떼면 잠시 후 사라집니다. Rust 형태는 정지 화면을 렌더링하므로, 확장 슬롯을 보여 주는 예제는 아래의 `forceRevealed`를 사용합니다.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## 배치

`placement`는 확장 슬롯이 밀려 나올 쪽을 고릅니다: `right`(기본값), `left`, `top`, `bottom`. `forceRevealed`는 확장 슬롯을 고정합니다: 설정되어 있는 동안에는 숨김 타이머가 실행되지 않으므로, 한 번 나타난 클러스터가 계속 남습니다. Rust 스냅샷은 렌더링 시에 이를 적용해 네 방향의 확장을 모두 열린 상태로 보여 주며, Vue 미리보기에서는 행을 호버해 방향을 볼 수 있습니다. Vue 형태에서는 `extension` 슬롯이 `{ revealed }`도 받으므로, 클러스터가 화면에 있는지 알아야 할 때 쓸 수 있습니다.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## 타이밍과 터치

`hideDelay`는 포인터가 떠난 뒤 확장 슬롯이 머무는 시간입니다(기본값 140ms). 터치 기기에는 호버가 없습니다: `touchRevealMode="tap"`이면 아무 터치나 확장을 드러내고 `touchHideDelay` 동안 남아 있으며, `"longpress"`이면 손가락이 먼저 `longPressDelay`만큼 머물러야 하므로 가벼운 탭과 스와이프가 동작을 번쩍이게 하지 않습니다.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**속성** — `HoverRevealAction`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## 노트

- `revealChange`는 클러스터가 언제 화면에 있는지 알아야 하는 호스트를 위해 각 전환을 새 상태와 함께 보고합니다.
- Vue 형태에서 `forceRevealed`는 변경될 때 적용되고, 그 프로퍼티를 가진 채 컴포넌트가 마운트될 때는 적용되지 않습니다: 고정된 채 마운트된 행은 첫 호버에 드러나고 그때부터 열린 채로 남습니다.
- Rust 미러는 상태를 프로퍼티가 아니라 DOM 노드에 보관하고 마우스 계열만 바인딩합니다: 터치 관련 설정은 내보낸 터치 머신을 직접 구동하는 호스트가 읽습니다.
- 확장 슬롯은 드러나기 전까지 `pointer-events: none`이므로, 클릭이 보이지 않는 동작 위에 떨어지는 일이 없습니다.

## 접근성

- 키보드 사용자는 `:focus-within`을 통해 확장 슬롯에 도달합니다: 호스트로 Tab해 들어가면, 포커스가 확장 슬롯 안으로 이동하기 전에 그것이 드러납니다.
- 어떤 동작에 도달하는 유일한 경로를 호버 뒤에 숨기지 마세요: 터치 화면에는 호버가 없으므로, 같은 동작을 메뉴에도 제공하거나 `touchRevealMode="tap"`을 유지하세요.

## 관련 컴포넌트

- [HkIconButton](./icon-button.md) — 확장 슬롯의 흔한 콘텐츠입니다.
- [HkSupplementInset](./supplement-inset.md) — 하나의 버튼 표면 안에 있는 보조 컨트롤입니다.
