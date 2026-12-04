---
title: Button 버튼
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button 버튼

`HkButton`은 디자인 시스템의 표준 버튼입니다: 다섯 가지 의미 변형, 네 단계 크기, 선택적인 앞뒤 글리프, 키보드 단축키 칩, 처리 중 상태, 접근 가능한 이름을 갖춘 네이티브 `<button>` 엘리먼트입니다. 사용자가 동작을 일으키는 곳 — 폼 제출, 다이얼로그 푸터, 툴바 명령 — 이면 어디든 이것을 쓰세요.

- 빽빽한 크롬 행에 들어가는 아이콘 전용 트리거에는 [HkIconButton](./icon-button.md)을 쓰세요: 같은 계열의 정사각형 형태입니다.
- 페이지의 단일한 부유형 주요 동작에는 [HkFab](./fab.md)을 쓰세요.
- 점선으로 된 “하나 더 추가” 어포던스에는 [HkAddTile](./add-tile.md)을 쓰세요.

## 임포트

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 형태는 평범한 함수 `Button(ButtonProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고 — 생략한 프로퍼티는 기본값을 취합니다 — 컴포넌트의 자식이 기본 슬롯을 채웁니다. 아래 예제들은 이 페이지에서 방금 보여 준 임포트를 생략합니다.

## 변형

변형은 잉크와 채움을 결정합니다: 표면의 단 하나의 주요 동작에는 `primary`(기본값), 주요 동작의 보조에는 `secondary`, 더 조용한 테두리 동작에는 `outline`, 다른 콘텐츠 안에 놓이는 동작에는 `ghost`, 파괴적 동작에는 `danger`입니다.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## 크기

네 단계 `xs` / `sm` / `md` / `lg`가 있고 `md`가 기본값입니다. 단계는 패딩, 최소 높이, 글자 크기를 설정하며, 글리프는 어느 단계에서든 16px을 유지합니다.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## 글리프, 레이블, 단축키

`icon`과 `suffix`는 캡션 앞뒤에 16px 글리프를 두고, `shortcut`은 끝에 `kbd` 칩을 렌더링합니다. 글리프는 있지만 텍스트는 없는 버튼은 아이콘 버튼과 같은 정사각형으로 접힙니다. 캡션이 접근 가능한 이름 역할도 해야 할 때는 기본 슬롯 대신 `label`을 넘기세요 — 아래에서 보이는 레이블이 사라지는 중단점인 `collapseLabel`과 함께라면 반드시 그렇게 해야 합니다.

Vue 형태에서 `icon`과 `suffix`는 레지스트리 이름(`"Plus"` 같은 lucide 내보내기 이름)이고, Rust 형태에서는 엘리먼트 슬롯이므로 예제는 크레이트 자체의 `Icon`을 넘깁니다.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## 상태

`loading`은 글리프를 링으로 바꾸고 `aria-busy`를 설정하며 버튼을 마운트된 채로 비활성화합니다. `disabled`는 네이티브 비활성 상태이고, `block`은 버튼을 컨테이너의 전체 너비로 늘립니다.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## 상호작용

`click` 이벤트는 네이티브 `MouseEvent`를 담습니다. 예제는 누른 횟수를 셉니다. 여기에는 Rust 형태의 스냅샷이 없는데, 스냅샷은 정지 화면이라 이벤트 핸들러를 절대 실행하지 않기 때문입니다. 같은 이벤트를 받는 Rust 프로퍼티는 `onclick`입니다.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**속성** — `Button`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## 접근성

- 버튼은 실제 `<button>`입니다: 포커스를 받고 Enter와 Space에 반응합니다. 접근 가능한 이름은 `ariaLabel` 프로퍼티, 없으면 `label` 프로퍼티, 그것도 없으면 기본 슬롯의 텍스트입니다.
- 아이콘 전용 버튼에는 명시적인 `ariaLabel`이 필요합니다 — 글리프만으로는 아무것도 이름 짓지 못합니다.
- `loading`인 동안 버튼은 `aria-busy="true"`와 네이티브 `disabled` 속성을 게시하므로, 보조 기술이 사라지는 컨트롤이 아니라 처리 중 상태를 알립니다.
- `collapseLabel`이 있으면 보이는 레이블은 중단점 아래에서 사라지지만 `label`은 접근 가능한 이름으로 남습니다.

## 관련 컴포넌트

- [HkIconButton](./icon-button.md) — 같은 계열의 정사각형 아이콘 전용 구성원입니다.
- [HkFab](./fab.md) — 선택적인 속도 다이얼이 있는 부유형 동작 버튼입니다.
- [HkAuthSubmitButton](./auth-submit-button.md) — 로그인 챌린지 수명 주기를 실행하는 블록 버튼입니다.
- [HkSupplementInset](./supplement-inset.md) — 호버 시 드러나는 보조 컨트롤이 있는 버튼 표면입니다.
