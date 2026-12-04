---
title: IconButton 아이콘 버튼
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton 아이콘 버튼

`HkIconButton`은 모든 크롬 행 — 툴바, 페이지 헤더, 목록 행, 다이얼로그 헤더 — 이 쓰는 정사각형 아이콘 전용 트리거입니다. 16px부터 40px까지 여섯 가지 박스 크기와 다섯 가지 잉크를 갖추며, 자체 상태 점을 담을 수도 있습니다.

- 하나의 컨트롤처럼 동작하는 관련 아이콘 버튼 여러 개 — 뷰 전환기, 토글 세트, 촘촘한 툴바 — 는 [HkIconButtonGroup](./icon-button-group.md)에 속하며, 이 그룹이 툴팁과 공유 트랙을 더합니다.
- 마침 글리프만 담고 있는 텍스트 버튼은 같은 정사각형으로 접힙니다. 캡션이 돌아올 수 있다면 [Button](./button.md)으로 유지하세요.

## 임포트

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 변형

변형은 잉크입니다: `ghost`(기본값)는 글리프만 그리고, `primary`, `secondary`, `danger`, `success`는 정사각형을 채웁니다. 아이콘 버튼에는 언제나 접근 가능한 이름이 필요합니다 — `aria-label`을 넘기세요.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Plus" aria-label="Add" />
    <HkIconButton icon="Plus" variant="primary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="secondary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="danger" aria-label="Remove" />
    <HkIconButton icon="Plus" variant="success" aria-label="Approve" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Plus), aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Primary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Secondary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Danger, aria_label: Some("Remove".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Success, aria_label: Some("Approve".to_string()) }
    }
}
```

## 크기

픽셀 단위의 여섯 가지 박스 단계: 16, 24, 28, 32(기본값), 36, 40. 28px 단계는 헤더 크롬에 맞고, 글리프는 박스에 맞춰 커집니다. Vue 형태에서 `icon`은 레지스트리 이름(`"Search"` 같은 lucide 내보내기 이름)이고, Rust 형태에서는 타입 지정된 `MdiIcon`입니다.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Search" size={16} aria-label="Search" />
    <HkIconButton icon="Search" size={24} aria-label="Search" />
    <HkIconButton icon="Search" size={28} aria-label="Search" />
    <HkIconButton icon="Search" size={32} aria-label="Search" />
    <HkIconButton icon="Search" size={36} aria-label="Search" />
    <HkIconButton icon="Search" size={40} aria-label="Search" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S16, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S24, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S28, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S32, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S36, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S40, aria_label: Some("Search".to_string()) }
    }
}
```

## 상태 점, 제목, 비활성 상태

`dot`은 버튼 자체의 박스 안 오른쪽 아래 모서리에 작은 상태 표식을 그리고, `dotVariant`가 그 톤을 고릅니다. 점은 `dotLabel`이 이름을 붙여 주지 않는 한 장식입니다. 네이티브 `title`은 호버 툴팁을 더합니다 — 접근 가능한 이름이 아니므로 `aria-label`을 대체하는 것이 아니라 보완합니다. Rust 형태에서 `title`은 명시적인 프로퍼티이고, Vue 형태에서는 컴포넌트가 선언한 프로퍼티 목록에 없으므로 TSX 예제에서도 이를 빼 놓았습니다.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Bell" aria-label="Notifications" dot dotLabel="3 unread" />
    <HkIconButton icon="Bell" aria-label="Alerts" dot dotVariant="error" />
    <HkIconButton icon="Pencil" aria-label="Rename" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Notifications".to_string()),
            dot: true,
            dot_label: Some("3 unread".to_string()),
        }
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Alerts".to_string()),
            dot: true,
            dot_variant: IconButtonDotVariant::Error,
        }
        IconButton { icon: Some(MdiIcon::Pencil), aria_label: Some("Rename".to_string()), disabled: true }
    }
}
```

## 직접 만든 글리프

기본 슬롯이 `icon` 프로퍼티보다 우선하므로, 렌더링 가능한 어떤 글리프든 정사각형에 놓을 수 있습니다 — 사용자 지정 SVG, 이미지 컴포넌트, 다른 세트의 아이콘 등입니다.

```hikari tsx
import { HkIcon, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <HkIconButton aria-label="Information">
    <HkIcon name="Info" size={20} />
  </HkIconButton>
);
```

```hikari rust
rsx! {
    IconButton {
        aria_label: Some("Information".to_string()),
        children: rsx! { Icon { icon: MdiIcon::Information, size: 20 } },
    }
}
```

## 상호작용

`click`은 네이티브 `MouseEvent`를 담습니다. 예제는 음소거 토글로, 글리프와 잉크, 접근 가능한 이름이 모두 하나의 상태를 따릅니다.

```hikari tsx
import { ref } from "vue";
import { HkIconButton } from "@celestia-island/hikari";

export default () => {
  const muted = ref(false);
  return (
    <HkIconButton
      icon={muted.value ? "VolumeX" : "Volume2"}
      variant={muted.value ? "primary" : "ghost"}
      aria-label={muted.value ? "Unmute" : "Mute"}
      onClick={() => {
        muted.value = !muted.value;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**속성** — `IconButton`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The glyph (Rust: a typed MDI icon — Vue passes a name string through `HIcon`). |
| `variant` | `IconButtonVariant` | `IconButtonVariant::Ghost` | Ink (`hk-icon-button-{variant}`). |
| `size` | `IconButtonSize` | `IconButtonSize::S32` | Box step (`hk-icon-button-{size}`). |
| `disabled` | `bool` | `false` | Native `disabled`. |
| `dot` | `bool` | `false` | Button-owned status dot (`.hk-icon-button-dot`), laid out INSIDE the button's own box so the mark and the control read as one silhouette. |
| `dot_variant` | `IconButtonDotVariant` | `IconButtonDotVariant::Success` | Tone of the status dot. |
| `dot_label` | `Option<String>` | `None` | Accessible name for the dot. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the button itself (Vue: `attrs['aria-label']`). |
| `title` | `Option<String>` | `None` | Native `title` (Vue: `attrs.title`). |
| `aria_expanded` | `Option<bool>` | `None` | Disclosure state (Vue: `attrs['aria-expanded']`). |
| `aria_describedby` | `Option<String>` | `None` | id of the element describing this button (Vue: `attrs['aria-describedby']`). |
| `icon_slot` | `Option<Element>` | `None` | Named `icon` slot: wins over the default slot and the `icon` prop (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | Default slot: a natural `<HIconButton><Icon/></HIconButton>` composition. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `class` | `String` | `""` | Extra class appended after the size/variant classes. |
| `style` | `String` | `""` | Host `style` attribute; omitted when empty. |
| `button_type` | `Option<String>` | `None` | `type` attribute passthrough. |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## 접근성

- 항상 `aria-label`을 넘기세요: 글리프만으로는 아무것도 이름 짓지 못하고, `title` 툴팁은 접근 가능한 이름으로 인정되지 않습니다.
- 버튼은 기본적으로 `type="button"`인 실제 `<button>`이므로 주변 폼을 실수로 제출하는 일이 없습니다.
- 상태 점은 `dotLabel`이 이름을 주지 않는 한 `aria-hidden` 장식입니다. 점이 뜻하는 상태를 그 레이블에 설명하세요.
- `aria-expanded`와 `aria-describedby` 같은 속성은 버튼 엘리먼트로 흘러 내려가며, Rust 형태에서는 명시적인 프로퍼티입니다.

## 관련 컴포넌트

- [HkIconButtonGroup](./icon-button-group.md) — 선택자나 아이콘 버튼의 동작 스트립입니다.
- [Button](./button.md) — 같은 계열의 텍스트 버튼입니다.
- [HkHoverRevealAction](./hover-reveal-action.md) — 행의 아이콘 버튼을 행을 호버할 때까지 숨겨 둡니다.
