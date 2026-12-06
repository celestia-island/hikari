---
title: 색 구성표 대화 상자
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog 색 구성표 대화 상자

`HColorSchemeDialog`는 "Edit scheme" 모달입니다. 창 크롬 — 제목, Decline / Save 푸터, 그리고 열기 → 다시 심기 → 저장 생명주기 — 만 소유하는 얇은 래퍼가 토큰 폼 자체인 [ColorSchemeEditor](./color-scheme-editor.md)를 감쌉니다. 패널이 customize 항목에서 이것을 열기 때문에 테마 토글 복합물에 속합니다.

확인하면 `HCustomTheme`(구조상 `CustomThemePreset`)과 함께 `confirm`을 발생시키고, 호출자가 `useTheme().addCustomTheme()`으로 저장하고 `setTheme()`으로 적용합니다. 대화 상자는 결코 테마를 스스로 적용하지 않습니다.

### 언제 쓰는가

- [ThemePanelContent](./theme-panel-content.md)의 customize 항목이 정상적인 진입 경로입니다. 호스트에 자체 "새 구성표" 편의가 있을 때만 이것을 직접 마운트하십시오.
- 폼을 자체 서랍이나 탭 안에 두려는 호스트는 이 래퍼를 건너뛰고 [ColorSchemeEditor](./color-scheme-editor.md)를 마운트합니다.
- 창 뒤의 프레임은 라이브러리의 공유 모달 — [Modal](./modal.md) — 이므로, 포커스 트랩, Escape 처리, 창 스택은 이 페이지가 아니라 그 계약입니다.

## 임포트

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Rust 컴포넌트는 `hikari_components::theme`에 선언된 `ColorSchemeDialog(ColorSchemeDialogProps { … })`입니다. 크레이트 루트는 테마 제공자 이름만 재내보내고 prelude는 props 타입만 담으므로, `rsx!` 안에서 컴파일되는 표기는 다시 블록 수준 `use` 하나뿐입니다. 맨 태그는 `error[E0425]: cannot find function, tuple struct or tuple variant`이고, `theme::ColorSchemeDialog { … }`와 `hikari_components::theme::ColorSchemeDialog { … }`는 모두 `error: unexpected token`입니다. 컴포넌트 태그는 베어 식별자여야 하기 때문입니다. `ColorSchemeDialogProps`는 prelude에 있고, 페이로드 타입 `CustomTheme`은 Vue가 `HCustomTheme`을 재내보내는 것과 정확히 같은 방식으로 대화 상자가 재내보냅니다.

## 생명주기: 열기, 다시 심기, 저장

열기는 `modelValue`로 제어됩니다(Vue 쪽에서는 필수). 닫힘에서 열림으로 바뀔 때마다 Vue는 편집기의 `reset()`을 호출하므로, 폼은 현재 유효 모드와 현재 prefills — `initialDark`, `initialLight`, `initialGroups`로, 각각 기본 프리셋의 구성표와 레지스트리의 그룹 기본값으로 대체됩니다 — 를 반영합니다. 닫기는 리셋하지 **않습니다**. 다음 열기가 리셋합니다.

저장은 편집기에 초안(`getDraft()`)을 묻고, 그것을 `confirm`으로 발생시킨 뒤, 그 순서대로 스스로 닫습니다(`update:modelValue(false)`). 편집기의 ref가 없으면 `handleConfirm`은 발생시키지도 닫지도 않고 반환합니다. 편집기가 마운트되지 못했을 때만 생기는 실제 경계 사례입니다.

`[D]` Rust 미러는 끝에서 끝까지 제어됩니다. 읽을 내부 초안이 없으므로, Save 페이로드는 `draft` **prop** — 호스트가 편집기의 변경 스트림에서 조립한 스냅샷 — 이고, 모든 편집기 의도(`on_token_change`, `on_mode_change`, `on_name_change`, `on_picker_open_change`)는 그대로 전달됩니다. 열 때 다시 심는 watch는 호스트의 것이고, 순수한 절반은 `color_scheme_editor::scheme_editor_reset`이며, id 표기 헬퍼는 `color_scheme_editor::custom_theme_id`입니다.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## 프레임, 제목과 푸터

창은 제목 "Edit scheme"과 폭 `36rem`을 가진 공유 모달 프레임을 씁니다. 휴대폰에서는 다른 모든 모달처럼 그 프레임이 바텀 시트로 도킹합니다. 푸터는 정확히 두 가지 액션 — **Decline**(secondary)과 **Save**(primary), 그 순서 — 입니다. Vue에서는 둘 다 i18n 키 `hikari::protocol.decline`과 `hikari::theme.save`로 인라인에서 만들어지고, Rust 미러에서는 그 쌍이 순수 함수 `color_scheme_dialog_footer_spec`에서 와서, 테스트가 렌더 트리에 손을 대지 않고도 순서와 변형을 고정할 수 있습니다.

`[D]` 두 가지 이름 변경도 같은 패턴을 따릅니다. Vue의 Prop은 `modelValue`인데 Rust는 `open`을 받습니다. 그리고 닫기는 Rust 쪽에서 하나의 채널 — `on_open_change(bool)` — 이며, Decline, Save, ✕, 오버레이 누름, Escape가 모두 여기로 모이는 반면, Vue는 그 모두에서 `update:modelValue`를 발생시키고 별도의 `confirm`도 발생시킵니다.

Rust 프레임은 텔레포트하지 않고 제자리에서 렌더링하므로, 잘린 컨테이너 안에 마운트한 호스트는 창을 잘라 버립니다. Vue는 body로 텔레포트합니다. [Modal](./modal.md)이 문서화하는 것과 같은 델타입니다.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## Prefills와 초안이 담는 것

prefills는 평범한 토큰 표(Vue는 `ThemeSchemeTokens`, Rust는 `SchemeTokens`)와 확장 그룹 맵입니다. 두 종류의 슬롯은 일부러 선택 사항이고 양쪽 모두에서 그렇게 취급됩니다. on-solid 콘텐츠 색(`onSolidText`, `onSolidIcon`)과 톤별 잉크(`onDanger`, `onSuccess`, `onWarning`, `onInfo`)입니다. 이것들을 빠뜨린 prefill은 편집기 안에 낡은 값을 남기는 대신 흰색(콘텐츠)이나 채움 자체의 판단(잉크)으로 돌아갑니다.

Save가 만드는 초안은 `id`, `name`, 선택적 로케일별 `nameI18n` 맵, 다크와 라이트 토큰 표를 담고, — 확장 그룹이 등록되었을 때만 — 각 그룹의 슬롯을 담은 `groups` 표를 담습니다. Vue의 편집기는 id를 `custom-theme-${Date.now()}`로 발급하므로, 안정적인 id가 필요한 호스트는 확인 후에 덮어써야 합니다.

`[D]` 그 `initial*` prop들에는 Rust 대응물이 없습니다. 미러는 대신 **살아 있는** `dark`, `light`, `theme_name`과 `show_name`, 공개된 선택기를 받습니다. Vue의 "열 때마다 빈 캔버스"를 원하는 호스트는 `open`을 뒤집을 때 새 props를 넘깁니다.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**속성** — `ColorSchemeDialog`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## 접근성

- 모달은 `aria-modal="true"`를 가진 `role="dialog"`이고, 이름은 제목에서 가져온 **"Edit scheme"** 입니다. 따라서 스크린 리더 사용자는 폼을 읽지 않고도 어느 표면에 왔는지 듣습니다.
- 포커스 트랩, Escape 키, 닫을 때의 포커스 복귀는 공유 모달 프레임의 계약입니다([Modal](./modal.md) 참고). Rust 프레임은 속성과 `tabindex="-1"`을 제공하지만 **트랩도 포커스 관리도 없으므로**, Rust 전용 호스트가 포커스를 직접 두고 복원합니다.
- 두 푸터 액션은 보이는 텍스트("Decline", "Save")를 가진 실제 버튼이라 어느 것도 아이콘 이름에 의존하지 않습니다. Save는 primary 변형이며, 그것이 시각적 순서 단서도 됩니다.
- 본문은 프레임 안의 스크롤 영역으로, 긴 확장 그룹 폼도 뷰포트를 넘어 자라지 않고 창 안에서 스크롤합니다. Rust 미러는 프레임을 공유하므로 같은 점이 성립하지만, 편집기 안의 공개 컨트롤은 그쪽에서 호스트 자체의 것입니다.
- 안의 색 위젯은 레이블이 붙은 선택기입니다. 각 견본은 토큰 이름과 그 값을 결합한 `aria-label`(예: "Primary #000000")을 지니고, 모드 스트립은 이름이 붙은 `radiogroup`("Editing palette")입니다. 컨트롤별 사실은 [ColorSchemeEditor](./color-scheme-editor.md)을 보십시오.

## 관련 컴포넌트

- [ColorSchemeEditor](./color-scheme-editor.md) — 이 대화 상자가 감싸는 토큰 폼으로, 호스트가 창을 소유할 때 마운트할 컴포넌트입니다.
