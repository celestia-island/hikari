---
title: 색 구성표 편집기
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor 색 구성표 편집기

`HkColorSchemeEditor`는 사용자 정의 색 구성표 폼의 편집 가능한 본문입니다. 로케일별 번역이 있는 이름 필드, 어느 팔레트를 편집 중인지 고르는 Dark / Light 스트립, 일곱 가지 강조 견본, 그리고 on-brand 콘텐츠 색과 앱이 등록한 확장 토큰 그룹을 담는 "Extended colors" 섹션이 있습니다. 테마 토글 복합물에 속하며 [ColorSchemeDialog](./color-scheme-dialog.md) 안의 폼입니다.

편집기는 모드마다 일곱 가지 강조 토큰(`primary`, `secondary`, `accent`, `success`, `error`, `warning`, `info`)을 편집하고, 다른 모든 표면 토큰은 그것들에서 **유도**됩니다. 그 분리가 핵심입니다. 구성표는 마흔 가지 독립된 색이 아니라 팔레트로 저작됩니다.

### 언제 쓰는가

- 호스트가 자체 창(설정 탭, 서랍, 옆 패널)을 소유하지 않는 한 [ColorSchemeDialog](./color-scheme-dialog.md) 안에 마운트하십시오. 그런 경우에는 이 컴포넌트가 폼 전체입니다.
- 창의 크롬, 열기 → 다시 심기 → 저장 생명주기, 그리고 `confirm` 페이로드는 이곳이 아니라 그 대화 상자의 것입니다.
- 견본 컨트롤 자체는 [ColorPicker](./color-picker.md)이고, 모드 스트립은 라이브러리의 세그먼트 `HkTabs`입니다.

## 임포트

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })`는 `hikari_components::theme`에 선언되어 있습니다. 크레이트 루트는 테마 제공자 이름만 재내보내고 prelude는 props 타입만 가져옵니다. `rsx!` 안에서는 블록 수준 `use`가 유일하게 동작하는 표기입니다. 맨 태그는 다음을 보고합니다:

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

그리고 `theme::ColorSchemeEditor { … }` 같은 경로 형태는 `error: unexpected token`을 보고합니다. 값 타입도 같은 규칙을 따릅니다. 토큰 표를 만드는 호스트는 `SchemeTokens`, `SchemeRgb`, `SchemeMode`를 자체 `use` 목록에 넣어야 하는데, 셋 다 prelude에서 오지 않기 때문입니다. 임포트하지 않고 `mode: SchemeMode::Light`라고 이름 붙이면 `error[E0433]: cannot find type` `SchemeMode` `in this scope`입니다.

## 이름, 로케일 번역과 모드 스트립

`showName`(기본값 true)은 "Theme name"으로 레이블이 붙은 내장 이름 입력과 "Custom theme" 플레이스홀더를 렌더링합니다. 이름 필드를 다른 곳 — 편집기 위의 "basic" 탭 — 에서 소유하는 호스트는 `showName: false`를 넘기고 값을 노출된 `setThemeName()`으로 밀어 넣습니다. 초안은 여전히 그것을 담습니다.

로케일별 이름 맵은 별도의 필드입니다. 사용자가 타이핑하는 대로 커밋되고 현지화된 입력 컴포넌트가 다시 미러링하는 `Record<locale, string>`입니다. 기본 이름은 언어에 구애받지 않는 대체값으로 남고, 맵은 번역만 더하며, 빈 항목은 초안이 떠나기 전에 잘려 나갑니다. 언어 목록은 기본적으로 hikari 자체의 카탈로그(`HK_LOCALE_CATALOG`)이고, 앱 수준 언어 전환기가 있는 호스트는 거기서 쓰는 같은 목록을 넘깁니다.

모드 스트립은 Dark / Light의 세그먼트 `radiogroup`이고 앱의 테마를 바꾸지 **않습니다**. 이 폼이 어느 팔레트를 편집하는지 고를 뿐입니다. 혼동을 부르기 쉬워서 스트립 아래 힌트에 이를 명시합니다.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## 강조 토큰과 유도된 표면

일곱 강조 견본이 한 그리드에 앉습니다. 어느 것이든 편집하면 현재 모드의 표면 토큰이 다시 유도됩니다. `background`, `surface`, `text`, `muted`, `border`, `focusedBorder`, `selectedBackground`, `selectedText`, `statusBarBackground`입니다. 유도는 결정적이고 컴포넌트 바깥에 살아서, 같은 팔레트는 언제나 같은 구성표를 만듭니다.

두 on-brand 콘텐츠 색 — `onSolidText`(브랜드 채움 위의 텍스트)와 `onSolidIcon`(스위치 손잡이 같은 아이콘과 도형) — 은 사용자가 고를 수 있고 결코 유도되지 않습니다. 강조 행이 아니라 "Extended colors" 섹션의 **첫 번째 그룹**으로 렌더링되며, 이는 의도된 배치입니다. 드물게 조정되는 틈새 색이라 다른 확장 팔레트와 함께 있는 것이 맞습니다.

톤별 잉크(`onDanger`, `onSuccess`, `onWarning`, `onInfo`)는 하우스 규칙을 따릅니다. 기본은 흰색이고, 채움이 밝아서 필요할 때만 검은색이며, `solidInk`가 한 번 결정하고 "WCAG 비율에서 이기는 쪽"이 결정하지 않습니다. 저장된 잉크는 채움 위에서 여전히 읽히는 한 살아남고, 대비가 4.5 아래로 떨어지면 하우스 규칙 잉크로 대체됩니다. 읽을 수 없는 레이블은 디자인 선택이 아니기 때문입니다.

`[D]` 색 수학은 쪽마다 다릅니다. Vue는 반올림 없이 채널을 곱하고(`p.r * 0.27`이 cssvar 텍스트까지 분수로 남습니다), Rust 미러는 같은 이유로 `f64` 채널을 유지하며 선택기 경계인 `SchemeRgb::as_rgb8`에서만 반올림합니다.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## 확장 그룹

앱이 확장 토큰 그룹(`registerTokenGroup` / `registerTokenGroupConfig`)을 등록하면, 섹션이 그룹마다 확장 패널 하나를 — 하위 섹션이 있는 그룹은 섹션마다 하나씩 — 렌더링하고, 슬롯은 2–3열 그리드에 배치됩니다. 컨트롤은 슬롯의 종류를 따릅니다. 색상은 색조로 클램프된 선택기로 완전한 현지화 색 이름을 보여 주고, 숫자 슬롯은 단위가 포맷된 슬라이더, 열거형 슬롯은 세그먼트 탭 스트립입니다. 레지스트리는 반응형이라, 편집기가 처음 렌더링된 뒤에 등록된 그룹도 다시 마운트 없이 나타납니다.

`[D]` Rust 미러는 그룹 패널을 렌더링하지 않습니다. 숫자 슬라이더, 열거형 스트립, 확장 셸에 아직 미러가 없어서, 호스트가 on-brand 그리드 뒤에 `children` 슬롯을 통해 확장 패널을 직접 렌더링합니다. Vue가 컴포넌트 안에서 계산하는 색 수학 헬퍼는 Rust 쪽에서 순수 함수로 추출됩니다. 다시 심기의 `scheme_editor_reset`과 초안 id의 `custom_theme_id`로, 호스트가 두 번째 사본을 쓰는 대신 정확한 유도를 재사용합니다.

`[D]` 선택기 공개는 Rust 쪽에서 단일 채널입니다. `open_picker`가 `Option<SchemeEditKey>`이고 누름은 `on_picker_open_change`로 나가므로 한 번에 한 패널만 열려 있습니다. Vue의 선택기는 인스턴스마다 열림 플래그 하나를 소유해서 여러 개가 동시에 열려 있을 수 있습니다.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**속성** — `ColorSchemeEditor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## 접근성

- 모든 견본은 레이블이 붙은 버튼입니다. 접근 가능한 이름은 토큰의 현지화 이름과 그 값을 결합하고(예: "Primary #000000"), 버튼은 `aria-haspopup="dialog"`와 선택기 패널을 추적하는 `aria-expanded`를 지닙니다. 자체 선택기 그리드(Rust `children` 슬롯)를 렌더링하는 호스트는 같은 이름을 지녀야 합니다.
- Dark / Light 스트립은 `aria-checked`와 로빙 tabindex를 가진 `role="radio"` 트리거를 지닌 `radiogroup`입니다. 활성 단계가 그룹의 Tab 정지점이고, 나머지는 화살표 키로 닿습니다. Rust 미러는 그룹 이름을 **"Editing palette"** 로 붙입니다. 이름이 이 스트립은 편집한다는 것, 즉 앱을 전환하지 않는다는 것을 밝힙니다.
- 이름 필드는 실제 `<label>` + `<input>` 쌍이라 추가 `aria-label`이 필요 없습니다. 현지화된 이름 필드도 언어별 칩 메뉴를 가진 레이블 붙은 입력입니다.
- 스트립 아래 모드 힌트는 툴팁이 아니라 보이는 산문이라, "이 탭은 편집 중인 팔레트를 고른다"는 설명이 호버할 때만이 아니라 모든 사용자에게 닿습니다.
- 확장 그룹의 숫자와 열거형 슬롯은 Rust 쪽에서 컨트롤을 감싼 필드 래퍼로 레이블이 붙습니다. Vue의 `HSlider`는 슬롯 레이블을 `ariaLabel`로 받습니다. 어느 쪽도 보이는 캡션 하나에만 의존하지 않습니다.
- Vue의 선택기 패널은 자체 처리를 통해 바깥 누름과 Escape에서 닫힙니다. Rust 미러는 `open_picker`를 prop으로 받고 누름을 보고하므로 닫기는 호스트가 연결할 일입니다(미니맵과 영속 토스트 미러가 문서화하는 것과 같은 격하입니다).

## 관련 컴포넌트

- [ColorSchemeDialog](./color-scheme-dialog.md) — 이 폼을 감싸고 저장 생명주기를 소유하는 "Edit scheme" 창입니다.
