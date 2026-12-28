---
title: 테마 토글
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle 테마 토글

`HkThemeToggle`은 머리의 테마 컨트롤입니다. 테마 메뉴를 여는 팔레트 버튼 하나입니다. 메뉴 본문은 공유 [ThemePanelContent](./theme-panel-content.md)이며, 호스트가 자기 설정 표면에 인라인으로 렌더링하는 것과 같은 컴포넌트입니다. 이 페이지는 그 주변의 트리거와 팝오버 크롬만 소유합니다.

이 토글은 **합성물**입니다. 다섯 자식이 각자 페이지를 가집니다.

- [ThemePanelContent](./theme-panel-content.md) — 메뉴 본문으로, 색 모드 스트립, 테마 행, 사용자 지정 항목입니다.
- [ColorSchemeDialog](./color-scheme-dialog.md) — 패널이 여는 "새 사용자 지정 스킴" 모달입니다.
- [ColorSchemeEditor](./color-scheme-editor.md) — 그 모달 안의 토큰 폼입니다.
- [SolarLocationSetting](./solar-location-setting.md) — auto 모드를 위한 일광 위치 카드입니다.
- [SolarLocationEditor](./solar-location-editor.md) — 카드와 패널의 auto 옵션이 여는 전략 모달입니다.

### 사용 시점

- 페이지에 모든 테마 결정에 닿는 버튼 하나가 필요할 때 사용하십시오. 라이트/다크/auto 모드, 프리셋 및 사용자 지정 테마, 새 스킴 생성이 여기에 해당합니다.
- 이미 설정 페이지를 가진 호스트는 [ThemePanelContent](./theme-panel-content.md)를 직접 받아 이 크롬을 건너뛰십시오. 패널은 두 곳에서 같은 컴포넌트이므로 팝오버와 인라인 마운트가 서로 어긋나는 일이 없습니다.
- 테마 목록 없이 라이트/다크만 뒤집는 것은 이 컴포넌트가 아닙니다. 이 컴포넌트 뒤에는 테마 엔진 전체가 있습니다.

## 임포트

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

Rust 컴포넌트는 일반 함수 `ThemeToggle(ThemeToggleProps { … })`이고 props 타입 `ThemeToggleProps`는 프렐류드에 **있습니다**. 닿을 수 없는 것은 컴포넌트 자체입니다. `ThemeToggle`은 `hikari_components::theme`에 선언되어 있고, 크레이트 루트는 테마 *제공자* 이름(`ThemeProvider`, `use_theme`, …)만 재내보낼 뿐 테마 컴포넌트는 재내보내지 않습니다. 크레이트 글롭도 프렐류드도 이를 범위로 가져오지 않습니다. 그곳에서 동작하지 않는 두 표기가 있고, 둘 다 경고가 아니라 오류입니다.

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

엔진 자체 임포트 아래의 맨 `ThemeToggle { … }`에 대해, 그리고

```text
error: unexpected token
```

`hikari_components::theme::ThemeToggle { … }`와 `theme::ThemeToggle { … }`에 대해 그렇습니다. `rsx!` 매크로는 컴포넌트 태그로 맨 식별자만 받고 경로는 결코 받지 않습니다. 컴파일되는 유일한 표기는 **펜스 안의 블록 수준 `use`**이며, 아래의 모든 Rust 예제가 그것을 담고 있습니다.

## 트리거 하나, 그리고 그것이 여는 것

트리거는 표준 고스트 아이콘 버튼(`HkIconButton`, 크기는 크롬 사다리에서)에 팔레트 글리프를 붙인 것이며, 메뉴를 여는 것이 유일한 역할입니다. 모드 전환은 메뉴 안에 있습니다. `aria-haspopup="menu"`, 메뉴 상태를 반영하는 `aria-expanded`, i18n 키 `hikari::theme.themes`("Themes")에서 온 접근 가능한 이름, 그리고 같은 문자열의 네이티브 `title`을 지닙니다. `s-theme-toggle-btn` 클래스는 소비자/테스트용 안정 훅이며 자체 CSS는 갖지 않습니다.

메뉴는 트리거에 앵커된 `HPopover`입니다. `popoverPlacement`의 기본값은 `bottom-end`이고, `sheetOnMobile`은 모바일 브레이크포인트 아래에서 같은 제목의 바텀 시트로 바꿉니다. 그 안에 `HkThemePanelContent`가 있고 `externalCustomize`와 `itemActions`가 전달되며, 패널의 `mode-extra`, `item-leading`, `item-name-suffix`, `item-trailing`, `menu-extra` 슬롯이 그대로 통과합니다. 토글은 자체 테마 행을 렌더링하지 않습니다.

`[D]` 두 쪽은 열림 상태가 사는 곳이 다릅니다. Vue는 비공개 `menuOpen` ref를 두고 `closeMenu()`를 노출합니다. Rust 미러는 **제어식**입니다. `open`은 prop이고 모든 의도(트리거 누름, 팝오버 자체의 배경/Escape 닫기, 패널의 `request-close`(테마가 적용되었거나 Customize가 눌렸을 때))가 `on_open_change(bool)`로 모입니다. 또한 Rust 쪽은 트리거에서 `aria-haspopup` / `aria-expanded` / `title`을 잃습니다. 미러링된 `IconButton`에 속성 패스스루가 없고 `aria-label`만 살아남기 때문입니다. 이는 설계 선택이 아니라 Vue 접근성 계약에 대한 결함이며, 접근성 절에서 다시 적었습니다.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## 제어되는 메뉴와 호스트의 채널

Rust의 열림 상태가 prop이므로 스냅샷은 양방향으로 정직합니다. `open: false`이면 트리거만 렌더링되고 메뉴 본문은 트리에 없습니다. `open: true`이면 팝오버, 패널, 내장 스킴 대화 상자가 모두 렌더링됩니다. `is_desktop`은 트리거의 크롬 사다리 단을 고릅니다(넓은 화면에서 `ghost/32`, 그 아래에서 `ghost/28`). 크레이트에는 실시간 브레이크포인트가 없으므로 어느 값을 넘길지는 호스트가 정합니다.

`anchor`는 트리거의 측정된 사각형을 `PopoverAnchorRect`로 준 것입니다. Vue는 살아 있는 요소 ref를 `HPopover`에 넘기지만, 미러는 그럴 수 없습니다. 미러링된 `IconButton`에 요소 id 채널이 없기 때문입니다. 그래서 호스트가 측정해 `feedback::popover::anchor_rect_from_element_id`로 넘깁니다. 앵커가 없으면 팝오버는 가리킬 곳이 없습니다.

모든 패널 의도는 더 평평한 이름으로 재발생합니다. `on_mode_change`, `on_select_theme`, `on_delete_theme`, `on_scheme_update`(Vue의 `update:scheme`이며, 대화 상자 자체의 Save가 이미 닫기를 요청한 뒤 발생합니다), `on_open_customize`, 그리고 네 개의 대화 상자-편집기 채널(`on_scheme_dialog_open_change`, `on_scheme_token_change`, `on_scheme_mode_change`, `on_scheme_name_change`, `on_scheme_picker_open_change`)입니다. 테마 적용, 즉 Vue의 `addCustomTheme` + `setTheme`은 양쪽 모두 호스트의 단계입니다.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## 자체 사용자 지정 표면 호스팅

`externalCustomize`는 탈출구입니다. 이것이 설정되면 "Customize" 항목이 내장 [ColorSchemeDialog](./color-scheme-dialog.md)를 여는 대신 `open-customize`를 발생시키고 메뉴를 닫으며(그 순서대로), 내부 대화 상자는 전혀 렌더링되지 않습니다. 또한 Vue 컴포넌트는 `closeMenu()`를 노출하므로, 메뉴 *안에* 사는 호스트 콘텐츠(2단 창을 여는 행 어포던스)가 메뉴가 취한 형태(데스크톱 팝오버이든 모바일 시트이든)를 닫을 수 있습니다.

행별 세 슬롯은 호스트가 계속 사용자 지정할 수 있습니다. `item-leading`은 이름이 정렬되도록 모든 행의 고정 아이콘 셀에, `item-name-suffix`는 해석된 이름 바로 뒤에 인라인으로, `item-trailing`은 조용한 꼬리 콘텐츠(배지, 표시)를 렌더링합니다. 행 어포던스 자체는 표준 동작 레인에 있으며, `itemActions`는 슬롯이 아니라 콜백 **prop**입니다. Vue는 슬롯 반환값을 vnode로 정규화하여 평범한 동작 객체를 파괴하기 때문입니다.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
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
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**속성** — `ThemeToggle`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 접근성

- 트리거는 `hikari::theme.themes`("Themes")에서 접근 가능한 이름을 받고 실제 `<button>`이므로 Tab 정지점 하나이며 Enter와 Space로 활성화됩니다.
- Vue는 트리거에 `aria-haspopup="menu"`를 표시하고 `aria-expanded`를 열림 상태에 맞추며 이름을 네이티브 `title`에 미러링합니다. `[D]` Rust 미러는 그 세 속성을 모두 잃습니다. 미러링된 `IconButton`에 속성 패스스루가 없어 `aria-label`만 DOM에 도달하기 때문입니다. Rust 쪽에서 메뉴는 상태가 결코 바뀌지 않는 평범한 버튼으로 낭독됩니다. `theme_toggle.rs`의 헤더는 이를, `IconButton`이 속성 채널을 갖게 되면 다시 볼 델타로 기록합니다.
- 메뉴 본문은 토글의 계약이 아니라 패널 자체의 계약입니다. 모드 스트립은 이름 있는 radiogroup이고, 테마 행은 활성 행에 `aria-current`가 붙은 `role="listitem"` 요소이며, 동작 레인은 이름 있는 툴바입니다. [ThemePanelContent](./theme-panel-content.md)를 참조하십시오.
- 휴대폰에서는 팝오버가 같은 제목의 바텀 시트가 되므로 표면은 폼 팩터에 걸쳐 이름 하나를 유지합니다. 이름을 따로 붙일 모바일 전용 트리거는 없습니다.
- Vue의 `closeMenu()`는 프로그램 방식 어포던스이며 알림되는 컨트롤이 아닙니다. 메뉴 안에서 메뉴를 닫는 호스트는 포커스를 직접 옮겨야 합니다. 토글은 포커스 복귀를 연결하지 않습니다.

## 관련 컴포넌트

- [ThemePanelContent](./theme-panel-content.md) — 이 크롬이 감싸는 메뉴 본문이며, 호스트가 자체 설정 표면을 가질 때 인라인으로 마운트할 컴포넌트입니다.
