---
title: 제목 표시줄
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar 제목 표시줄

`HkTitleBar`는 하이브리드 셸 창의 캡션 바입니다. Tauri 사용자 지정 타이틀바나 Electron 프레임리스 프레임이 여기에 해당합니다. 왼쪽에 앱 아이콘, 제목, 부제목을, 가운데에 스페이서를, 오른쪽에 캡션 버튼 묶음(선택 사항인 사용자 지정 동작, 그다음 최소화, 최대화/복원, 닫기)을 렌더링하며, 셸 API를 건드리는 대신 세 가지 의도를 **발생시킵니다**. Hikari는 의존성 없이 유지되므로 `minimize` / `toggle-maximize` / `close`를 자기 창에 연결하는 것은 호스트의 몫입니다.

드래그는 순수 CSS(바의 `app-region: drag`)에 Tauri가 주입한 핸들러가 찾는 `data-tauri-drag-region` 속성을 더한 것입니다. 바는 hikari의 딥 드래그 영역으로 스스로를 표시하므로 표면 전체가 드래그되고 더블클릭하면 최대화되며, 상호작용 자식들은 자체 포인터 의미를 유지합니다.

- 제목 없이 세 버튼만 있는 묶음은 [WindowControls](./window-controls.md)입니다. 둘은 형제이며 합성물이 아닙니다. 이 컴포넌트는 자체 버튼을 그리고 그 컴포넌트를 마운트하지 않습니다.
- 페이지 안의 인앱 머리는 `AdminHeader` / `PageHeader`입니다. 제목 표시줄은 창 크롬이며 호스트가 프레임을 소유하는 경우에만 적용됩니다.
- Rust 형태인 `TitleBar`는 같은 DOM과 같은 세 캡션을 미러링하며, 문서화된 델타는 마지막 절의 주제입니다.

## 임포트

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar`는 배럴의 기본 내보내기입니다(레거시 별칭 `HTitleBar`가 같은 모듈을 가리킵니다). 캡션 문자열은 prop이 아니라 라이브러리 i18n 컨텍스트로 해석됩니다. `TitleBar`는 크레이트 루트의 일반 함수 `TitleBar(TitleBarProps { … })`이고, 사용자 지정 동작 레코드인 `TitleBarAction`도 크레이트 루트에 있으며 **프렐류드에는 없습니다**. `TitleBarProps`는 프렐류드에 있습니다.

## 제목, 부제목, 아이콘과 슬롯

`title`과 `subtitle`은 왼쪽 블록의 텍스트 span 두 개이고, `subtitle`은 진릿값이 있을 때만 렌더링됩니다. `icon`은 노드가 아니라 **`<img src>` URL**입니다. `.hk-titlebar-icon`을 `alt=""`와 함께 렌더링하며, 아이콘은 장식이고 이름은 옆의 텍스트에서 옵니다. `icon`이 비어 있으면 `<img>`를 아예 렌더링하지 않습니다.

`left` 슬롯은 기본 제목 블록을 보강하는 것이 아니라 **통째로 대체**합니다. 캡션에 브레드크럼이나 상태 표시등을 원하는 호스트를 위한 탈출구입니다. `actions` 슬롯은 `.hk-titlebar-actions` 안에서 사용자 지정 동작 버튼과 캡션 *앞에* 렌더링되므로, 호스트가 제공한 컨트롤은 세 창 버튼의 왼쪽에 앉습니다.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

두 카드는 같은 세 개의 바이며, 스냅샷은 마크업 계약이 약속하는 것을 그대로 보여 줍니다. 두 번째 바는 `data-maximized="true"`를 지니고 그 두 번째 버튼은 겹친 사각형 글리프와 함께 `aria-label="Restore"`로 읽힙니다. 세 번째 바는 최소화와 닫기만 지닙니다. **최대화 버튼의 레이블이 두 형태 모두에서 `maximized`를 따릅니다**. 상태는 각 쪽에서 제어 prop이므로, 셸이 리사이즈를 보고할 때 호스트가 그것을 뒤집습니다.

## 캡션 버튼과 사용자 지정 동작

`showMinimize` / `showMaximize` / `showClose`는 독립된 세 개의 불리언이고 모두 `true`가 기본값입니다. 렌더링 순서는 사용자 지정 동작, 최소화, 최대화/복원, 닫기이며 결코 재정렬되지 않습니다. 시트의 `:last-child` 모서리 반경이 닫기가 마지막일 것에 의존하기 때문입니다. 추가 `hk-titlebar-btn-close` 클래스(각진 창 모서리)를 지니는 것은 닫기 버튼뿐입니다.

`customActions`는 `{ id, label, icon? }`의 배열입니다. 각 항목은 **최소화 왼쪽**에 `button.hk-titlebar-btn`을 렌더링하고 `label`을 `title`과 `aria-label` 양쪽으로 쓰며, 누르면 그 `id`와 함께 `action`을 발생시킵니다. 아이콘은 노드로 렌더링되므로 호스트가 원하는 글리프를 넘깁니다. 모든 버튼은 발생 전에 `stopPropagation`을 호출하므로 캡션 누름이 바의 자체 제스처에 도달하지 않습니다.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

사용자 지정 동작은 두 형태가 눈에 띄게 다른 곳입니다. Vue는 `a.icon`을 버튼 안의 노드로 렌더링하고, 미러는 `Option<Element>`를 받는데 여기서는 `None`을 넘기므로 Rust 버튼은 `aria-label` 말고는 비어 있습니다. 두 구현 모두 사용자 지정 동작에 기본 글리프를 제공하지 않습니다. 직접 넣지 않으면 그 버튼은 툴팁만 있는, 이름이 없는 것처럼 보이는 사각형이 됩니다.

**[D] 의도된 델타 두 가지.** 첫째, 캡션 툴팁입니다. Vue는 프리셋 번들의 `hikari::titleBar.*` 키를 읽고, 미러는 `hikari_i18n::t`를 통해 `components.hk.titleBar.{minimize,maximize,restore,close}`를 읽으며 Vue의 영어 단어를 대체값으로 씁니다. 어떤 로케일 번들이 그 네 키를 지닐 때까지 모든 로케일이 영어 캡션을 렌더링하는데, 그 단어는 Vue가 보여 주는 단어입니다. 따라서 영어 DOM은 동일하고, 키를 추가한 번들은 미러를 지역화합니다. 둘째, 호스트 `class`는 미러에서 `hk-titlebar` 뒤에 덧붙여지고, Vue는 폴스루 클래스를 직접 병합합니다. 렌더링된 클래스 목록은 같은 결과가 됩니다.

스냅샷에서 버그처럼 보이기에 분명히 밝힐 델타가 하나 더 있습니다. **콜백이 없는 캡션은 두 형태 모두에서 활성 상태로 렌더링되고 아무 일도 하지 않습니다.** Vue의 리스너 없는 `emit`이며 미러는 그것을 의도적으로 복사합니다. 숨기는 것은 `show_*` props의 몫입니다. 형제 컴포넌트인 [WindowControls](./window-controls.md)는 반대 결정을 내려 연결할 수 없는 것은 비활성화합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**속성** — `TitleBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## 접근성

- 모든 캡션은 실제 `<button type="button">`이며 같은 문자열의 `title`과 `aria-label`을 함께 지니므로, 툴팁과 접근 가능한 이름이 어긋나지 않습니다. "Minimize", "Maximize" 또는 "Restore", "Close"입니다. 레이블은 제어되는 `maximized` prop을 따르므로 최대화된 창의 가운데 버튼은 "Restore"로 낭독됩니다.
- 글리프는 장식입니다. `style="display:contents"` 호스트에 신뢰된 정적 마크업으로 주입되고 `<svg>`에 `aria-hidden="true"`가 붙으므로, 이름에 아무것도 더하지 않고 레이아웃에서 공간도 차지하지 않습니다.
- 앱 아이콘은 `<img alt="">`이며 명시적으로 장식용입니다. 아이콘만이 정체성인 창은 `title` prop이나 실제 텍스트가 있는 `left` 슬롯이 필요합니다.
- 사용자 지정 동작의 이름은 `label`이며 `title`과 `aria-label` 양쪽으로 쓰입니다. `label`이 비면 버튼은 이름이 없어지고, 미러의 `icon: None` 경우에는 보이는 콘텐츠도 남지 않습니다.
- 바 루트는 역할 없는 `<div>`이며 툴바가 아니고 포커스를 관리하지도 않습니다. Tab 순서는 렌더링 순서대로 버튼을 지납니다(사용자 지정 동작, 최소화, 최대화, 닫기). 닫기 버튼은 페이지의 다음 영역 직전 마지막 정지점이며, 오른쪽 위 모서리에서 사용자가 기대하는 바입니다.
- 바의 소스 주석은 표면 전체에서 텍스트 선택이 비활성화된다고 밝힙니다(캡션은 콘텐츠가 아니라 크롬입니다). 그러므로 캡션 텍스트 선택에 의존하지 마십시오. 미러는 공유 시트를 통해 같은 규칙을 복사합니다.
- 드래그는 포인터 제스처로 키보드 등가물이 없습니다. 호스트 자체의 셸 단축키(와 세 버튼)가 키보드 경로입니다. 미러는 같은 `data-drag-region` 표시를 렌더링하지만 JS 드래그 로직을 더하지 않습니다. 양쪽 모두 플랫폼의 CSS 드래그 영역이 전부입니다.

## 관련 컴포넌트

- [WindowControls](./window-controls.md) — 이미 자체 캡션 행을 가진 호스트를 위한 독립 최소화 / 최대화 / 닫기 묶음입니다.
