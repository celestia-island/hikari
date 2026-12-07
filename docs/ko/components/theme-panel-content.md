---
title: 테마 패널 콘텐츠
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent 테마 패널 콘텐츠

`HkThemePanelContent`는 [ThemeToggle](./theme-toggle.md)의 팝오버에서 분리해 낸 테마 메뉴의 본문입니다. 색 모드 스트립, 호스트 슬롯이 붙은 프리셋 및 사용자 지정 테마 행, 사용자 지정 항목, 그리고 그 뒤의 여분 슬롯으로 구성됩니다. 토글의 팝오버와 모든 호스트 설정 표면이 이 하나의 구현을 렌더링하므로 theme-toggle 합성물에 속합니다.

Vue에서는 테마 엔진 자체와 대화합니다. `useTheme()`이 싱글턴이기 때문입니다. 그래서 소유 표면은 슬롯만 제공하고 두 이벤트에 반응합니다. `request-close`(테마가 적용되었거나 사용자 지정 항목이 눌렸을 때이며, 팝오버 호스트는 레이어를 닫고 인라인 호스트는 무시합니다)와 `open-customize`(`externalCustomize`가 설정된 상태에서 눌렸을 때)입니다.

### 사용 시점

- 호스트가 자체 설정 페이지를 소유하고 테마 컨트롤을 버튼 뒤가 아니라 인라인으로 원하면 직접 마운트하십시오. 머리 버튼 하나로 충분하면 [ThemeToggle](./theme-toggle.md)을 마운트하십시오.
- 이 패널이 여는 두 모달에는 각자의 페이지가 있습니다. [ColorSchemeDialog](./color-scheme-dialog.md)(안에 [ColorSchemeEditor](./color-scheme-editor.md)가 있습니다)와 [SolarLocationEditor](./solar-location-editor.md)입니다. 예전에는 패널에 있던 일광 카드는 [SolarLocationSetting](./solar-location-setting.md)입니다.
- 대화 상자가 텔레포트되므로 서랍, 설정 탭, 팝오버 등 어떤 표면 안에 두어도 안전합니다.

## 임포트

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

Rust 컴포넌트는 `hikari_components::theme` 아래에 있습니다. 크레이트 루트는 테마 제공자 이름만 재내보내므로 크레이트 글롭도 프렐류드도 이 컴포넌트와 그 값 타입을 범위로 가져오지 않습니다. 프렐류드에 있는 것은 `ThemePanelContentProps`뿐입니다. 위의 블록 수준 `use`가 `rsx!` 안에서 컴파일되는 **유일한** 표기입니다.

- 엔진의 기본 임포트 아래에서 맨 `ThemePanelContent { … }`를 쓰면 `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`입니다.
- `hikari_components::theme::ThemePanelContent { … }`와 `theme::ThemePanelContent { … }`는 모두 `error: unexpected token`입니다. `rsx!`의 컴포넌트 태그는 맨 식별자여야 하기 때문입니다.
- 이름 있는 임포트는 동작하며, **값 타입**도 함께 이름을 붙여야 합니다. `use` 목록에 `ThemeMode`가없는 `current_mode: ThemeMode`은 `error[E0425]: ... not found in this scope`입니다.

## 색 모드 스트립

모드 그룹은 라이브러리의 `HkTabs`를 세그먼트 모드로 쓴 것이며, "Auto", "Light", "Dark"의 `radiogroup`입니다. 하나를 누르면 `setMode`를 호출합니다. **auto** 모드에서는 Light와 Dark 절반이 그룹의 병합 셀로 접힙니다. 해나 달 글리프와 `+32.5°` 형식의 현재 고도를 보여 주는, 수동처럼 보이는 태양 고도 스트립입니다. 그 스트립을 누르면 auto가 현재 해석하는 쪽(낮 → 라이트, 밤 → 다크)으로 수동 전환되므로 별도의 "해석" 단계가 없습니다. auto 모드에서도 Light와 Dark 옵션이 계속 활성 상태로 남는 것은 의도적입니다. 병합 셀이 렌더링될 수 없는 성능 저하 경로에서도 눌러서 auto를 벗어날 수 있어야 하기 때문입니다.

꼬리 리드아웃은 Rust 쪽에서 순수 함수입니다. `altitude_deg`가 prop으로 도착하고 `format_solar_altitude`가 ECMAScript `toFixed(1)` 반올림을 수행합니다. 가장 가까운 10분의 1로, 동점은 더 큰 쪽으로 가며, 이는 명시적으로 Rust 자체의 `{:.1}`이 아닙니다. 60초 재틱 타이머와 700ms 누름 디바운스는 호스트 런타임의 관심사이며, 상태 없는 미러는 둘 다 소유하지 않습니다.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## 테마 행, 사용자 지정 항목과 여분

각 테마는 버튼이 아니라 표준 리스트 행입니다(`role="listitem"`, `tabindex="0"`, 활성 행에 `aria-current`). 선택은 행의 배경 워시와 클릭/Enter 계약으로 표현됩니다. 사용자 지정 행은 표준 동작 레인에 내장 삭제를 지닙니다. `rows` 목록은 `role="list"` 컨테이너로 감싸므로 행 구조가 보조 기술에 올바르게 읽힙니다. 사용자 지정 항목은 목록 끝의 표준 컴팩트 추가 타일이고, `menu-extra`는 패널 뒤에 렌더링됩니다.

세 개의 범위 지정 슬롯이 행의 구조를 바꿉니다. `item-leading`은 모든 행의 고정 아이콘 셀에, `item-name-suffix`는 (카탈로그에서 해석된) 이름 바로 뒤에 인라인으로, `item-trailing`은 조용한 꼬리 콘텐츠를 렌더링합니다. 표시 이름은 테마 자체의 `nameI18n` 맵으로 먼저 해석하고 그다음 `t()`로 해석하며, 메시지 키가 아닌 문자열은 그대로 대체됩니다.

`[D]` 슬롯 페이로드가 한 필드만큼 다릅니다. Vue의 `ThemeItemScope`는 `preset`(해석된 프리셋 또는 사용자 지정 스킴)을 담지만, Rust의 `ThemeItemScope`는 `id` / `name` / `is_custom`만 담습니다. 렌더링마다 행마다 스킴 전체를 복제하는 데 소비자가 없었기 때문입니다. `itemActions`는 양쪽 모두 슬롯이 아니라 콜백 prop입니다. 슬롯 반환값은 vnode로 정규화되어 평범한 동작 객체가 전달 과정에서 파괴되기 때문입니다.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## 패널이 여는 두 모달

`externalCustomize`는 사용자 지정 항목을 내장 [ColorSchemeDialog](./color-scheme-dialog.md)와 호스트 자체 표면 사이에서 바꿉니다. 설정하면 그 항목이 `request-close`를 발생시킨 뒤 `open-customize`를 발생시키고 내부 대화 상자는 아예 렌더링되지 않습니다. 해제하면 항목을 눌렀을 때 대화 상자가 열리고, 확인 시 Vue에서는 `addCustomTheme`과 `setTheme`을 호출하고 Rust에서는 `update:scheme`(`on_scheme_update`)을 발생시킵니다. 테마 적용은 호스트의 몫으로 남습니다.

`solarEditor`는 태양 시계 항목의 배터리 포함 형태입니다. **auto** 옵션에 호버 시 드러나는 "⋯" 동작과 우클릭 메뉴 항목이 추가되고, 둘 다 [SolarLocationEditor](./solar-location-editor.md)를 엽니다. 그리고 편집기가 전략을 적용한 뒤 패널이 `solar-applied`를 발생시킵니다. auto 모드가 아니면 이 항목은 회색 처리되는 대신 아예 숨겨집니다. 태양 시계는 auto에서만 테마를 구동하므로, 영원히 죽어 있는 어포던스는 없는 것보다 나쁩니다.

`[D]` Vue는 두 열림 플래그를 로컬 ref(`schemeDialogOpen`, `solarEditorOpen`)로 두고 열 때마다 엔진에서 초안을 다시 채웁니다. 미러는 제어되므로 대화 상자의 열림 상태, 초안, 편집 중인 모드, 다크 및 라이트 토큰 표, 이름, 펼침 피커가 모두 `scheme_*` props로 도착하고 대응하는 `on_scheme_*` 채널로 나갑니다. 따라서 초안 재주입은 그 props를 소유한 호스트의 몫입니다.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**속성** — `ThemePanelContent`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## 접근성

- 모드 그룹은 `aria-checked`를 지닌 `role="radio"` 트리거를 가진 `radiogroup`입니다. Rust 미러는 접근 가능한 이름(**"Color mode"**)을 추가로 붙이며 Vue는 이를 생략합니다. 이름 없는 radiogroup이 바로 탭 계약이 막으려는 것이라는 논리입니다. Vue DOM과 바이트 단위로 같아야 하는 호스트는 그 이름을 잃게 됩니다.
- 스트립은 로빙 tabindex를 씁니다. 활성 트리거가 그룹의 유일한 Tab 정지점이고 나머지는 `-1`이며 화살표 키로 도달합니다. 병합된 고도 셀은 `aria-label`과 `title`("Auto follows the sun altitude. Press to switch to manual")이 있는 실제 `<button>`이므로, 숫자 외에 보이는 레이블이 없어도 도달 가능하고 스스로를 설명합니다.
- 테마 행은 `role="list"` 안의 `role="listitem"`이며 적용된 테마에 `aria-current="true"`가 붙고 모든 행이 Tab 정지점입니다. 이들은 **버튼이 아닙니다**. Enter/Space 동등성은 Vue의 리스트 행 keydown 핸들러에 살아 있고, `[D]` Rust 미러는 그 키보드 연결 없이 클릭 가능한 div를 렌더링합니다. 그래서 Rust 전용 호스트는 Enter를 직접 연결해야 합니다.
- 동작 레인은 이름 있는 툴바(Vue: `hikari::theme.rowActionsLabel`, Rust: "Row actions")이고 각 버튼이 자체 `aria-label`과 `title`을 지닙니다. 레인은 호버 또는 focus-within에서 드러납니다. `[D]` Rust 미러에는 `matchMedia`가 없으므로 Vue 버전의 터치 "⋯" 메뉴가 미러링되지 않고, 터치 셸은 자체 포커스 연결을 통해 레인을 드러냅니다.
- 사용자 지정 테마의 삭제는 `data-danger`로 표시됩니다. Rust 미러의 호스트 동작은 크레이트에 아직 툴팁 미러가 없어 title/aria 전용 버튼으로 렌더링되고, 그 쪽의 내장 삭제 버튼은 빈 채로 렌더링됩니다.
- 사용자 지정 항목은 텍스트가 접근 가능한 이름인 실제 `<button>`(추가 타일)이고, 그것이 여는 두 모달은 이름 있는 대화 상자입니다. [ColorSchemeDialog](./color-scheme-dialog.md)와 [SolarLocationEditor](./solar-location-editor.md)를 참조하십시오.

## 관련 컴포넌트

- [ThemeToggle](./theme-toggle.md) — 기본적으로 이 콘텐츠를 마운트하는 머리 트리거와 팝오버 크롬입니다.
