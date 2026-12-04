---
title: Localized Input 다국어 입력 필드
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input 다국어 입력 필드

`HkLocalizedInput`은 단일 필드 다국어 텍스트 편집기입니다. **한 번에 한 언어**를 편집하는 입력 하나에, 오른쪽 끝에 붙어 카탈로그가 제공하는 모든 언어의 선택기를 여는 언어 칩이 있습니다. 선택기의 태그는 이미 번역을 지닌 언어이고, 검색 가능한 추가 행은 그렇지 않은 언어입니다.

- 문자열에 로케일별 변형이 있는 콘텐츠 편집기 — 페이지 제목, 레이블, 긴 설명 — 에서, 언어마다 열을 두는 대신 필드 하나가 모두를 대신해야 할 때 사용하십시오.
- `modelValue`는 항상 **편집 중인 언어의 텍스트**이고, `translations`는 전체 맵입니다. 둘은 함께 움직입니다. 키 입력마다 `modelValue`를 쓰고 그 언어의 값이 합쳐진 `update:translations`도 발생시키므로, 부모는 blur를 감시하지 않고도 초안을 저장할 수 있습니다.
- 단일 로케일 텍스트 상자에는 [HkInput](./input.md)을 사용하십시오. 언어 선택기만 필요하다면 그것은 이 컴포넌트가 아니라 평범한 select입니다.

## 임포트

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `LocalizedInput(LocalizedInputProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있습니다. `[D]` 두 가지 구조적 차이가 있습니다. `translations`는 JS 객체가 아니라 **삽입 순서** 가 유지되는 `Vec<(String, String)>`이고(`HashMap`은 태그 목록과 삭제 시 폴백을 모두 어지럽힐 것입니다), Vue의 로컬 `editLang` ref는 제어 prop `edit_lang`입니다. 미러는 상태를 보관하지 않으므로 언어 전환마다 `on_language_change`를 타고 호스트가 `edit_lang`을 되돌려 씁니다.

## 하나의 필드, 여러 언어

필드 자체는 미러링된 `HkInput`입니다. `Languages` 글리프가 앞서고, 텍스트는 가운데 정렬이며, 오른쪽 끝에 칩(언어의 자칭과 캐럿이 달린 기본 `Badge`)이 있습니다. 칩은 레이블만 보여 주고, 로케일 코드는 열린 메뉴 안에서 각 태그의 차분한 접미사로 나타나므로, 필드 폭이 코드 값을 치르는 일은 없습니다.

선택기는 다중/태그 모드의 `HkAffixPicker`입니다. 채워진 번역마다 태그, 편집 중인 언어의 태그에는 활성 점(아직 비어 있으면 이탤릭체 "Not set"), 그리고 아직 없는 언어의 검색 가능한 목록입니다. 언어를 고르면 현재 텍스트가 커밋되고, 필드가 그 언어의 저장된 텍스트로 바뀌며, 입력에 다시 포커스됩니다. 칩은 할 일이 남지 않으면 스스로 비활성화됩니다. 채워진 것도, 추가할 것도, 전환할 다른 태그도 없을 때입니다.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
];

const text = ref("Publish changes");
const translations = ref<Record<string, string>>({ en: "Publish changes", "zh-Hans": "发布更改" });
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLocalizedInput
      label="Action label"
      modelValue={text.value}
      sourceLang="en"
      translations={translations.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { translations.value = value; }}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Footnote"
      modelValue=""
      sourceLang="en"
      translations={{}}
      localeOptions={locales}
      placeholder="Add the footnote used under the summary"
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), ..Default::default() },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), ..Default::default() },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), ..Default::default() },
];
let translations = vec![
    ("en".to_string(), "Publish changes".to_string()),
    ("zh-Hans".to_string(), "发布更改".to_string()),
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "Publish changes".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            translations: translations,
            locale_options: locales.clone(),
            label: Some("Action label".to_string()),
        }
        LocalizedInput {
            model_value: String::new(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            locale_options: locales,
            label: Some("Footnote".to_string()),
            placeholder: "Add the footnote used under the summary".to_string(),
        }
    }
}
```

Rust 카드는 정지 프레임으로, 칩은 `edit_lang` 언어의 레이블을 읽고 선택기는 열려 있지 않습니다. `locales.clone()`이 있는 것은 두 필드가 같은 목록을 소비하기 때문입니다. 첫 필드는 자기 사본을 유지하고, 두 번째는 남은 것을 가져갑니다.

## 여러 줄, 크기 그리고 삭제 폴백

`multiline`은 기본 입력을 같은 칩 크롬 안의 자동 확장 여러 줄 텍스트로 바꾸고, `rows`가 그 높이를 씨앗으로 심으며 `autoGrow`가 콘텐츠에 따라 늘어나게 합니다. `size`는 기본 입력의 `sm` / `md` / `lg` 단계를 돌립니다. `label`은 상자 위의 캡션이고 `placeholder`는 그 안의 안내 문구입니다.

태그의 ×로 언어를 지우면 `translations`에서 빠집니다. 편집 중이던 언어였다면 필드는 폴백으로 이동합니다. `sourceLang`에 여전히 번역이 있으면 그것, 없으면 남은 첫 번째, 그것도 없으면 `sourceLang` 자체이고, 이동을 알립니다. 다른 언어를 지우면 필드는 결코 이동하지 않습니다. 값은 **다듬어서** 저장됩니다. 다듬으면 아무것도 남지 않는 번역은 맵에서 가지치기되므로, 저장된 맵과 필드가 공백 때문에 어긋날 수는 없습니다.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "zh-Hans", label: "简体中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
];

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Summary"
      modelValue="A short paragraph shown above the feed."
      sourceLang="en"
      multiline
      autoGrow
      rows={4}
      size="md"
      translations={{
        en: "A short paragraph shown above the feed.",
        "zh-Hans": "显示在信息流上方的一段短文。",
        de: "",
      }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Badge"
      modelValue="New"
      sourceLang="en"
      size="sm"
      disabled
      translations={{ en: "New", ja: "新着" }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), flag: Some("🇬🇧".to_string()) },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), flag: Some("🇨🇳".to_string()) },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), flag: Some("🇯🇵".to_string()) },
    LanguageOption { code: "de".to_string(), label: "Deutsch".to_string(), flag: Some("🇩🇪".to_string()) },
];
let mut de = String::new();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "A short paragraph shown above the feed.".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            multiline: true,
            auto_grow: true,
            rows: 4,
            translations: vec![
                ("en".to_string(), "A short paragraph shown above the feed.".to_string()),
                ("zh-Hans".to_string(), "显示在信息流上方的一段短文。".to_string()),
                ("de".to_string(), de.trim().to_string()),
            ],
            locale_options: locales.clone(),
            label: Some("Summary".to_string()),
        }
        LocalizedInput {
            model_value: "New".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            size: InputSize::Small,
            disabled: true,
            translations: vec![
                ("en".to_string(), "New".to_string()),
                ("ja".to_string(), "新着".to_string()),
            ],
            locale_options: locales,
            label: Some("Badge".to_string()),
        }
    }
}
```

값이 빈 문자열인 `de` 키는 맵에 있지만 채워진 언어가 아니며, 그래서 태그 목록이 이를 무시합니다. 양쪽이 쓰는 같은 `filledCodes` 규칙이고, 채워지지 않은 언어가 필드가 떠나는 순간 목록을 떠나는 이유이기도 합니다. 빈 값은 타이핑을 통해 맵에 절대 들어가지 않습니다. 비활성화된 필드는 행 전체를 흐리게 하고 칩을 비활성화합니다.

## 상호작용

Vue의 두 채널이면 편집기를 구동하기에 충분합니다. `update:modelValue`가 텍스트를 옮기고, `update:translations`가 합쳐진 맵을 담으며, `languagechange`는 필드가 어느 언어로 옮겨졌는지 호스트에 알려 줍니다. 아래 카드는 셋 다 드러냅니다.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
  { code: "de", label: "Deutsch" },
];

const text = ref("Save changes");
const map = ref<Record<string, string>>({ en: "Save changes" });
const lang = ref("en");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Button label"
      modelValue={text.value}
      sourceLang="en"
      translations={map.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { map.value = value; }}
      onLanguagechange={(code: string) => { lang.value = code; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Editing {lang.value} · {Object.keys(map.value).join(", ") || "no translations yet"}
    </p>
  </div>
);
```

`[D]` Rust 채널은 같은 세 번의 쓰기(`oninput`, `on_translations_change`, `on_language_change`)에, 선택기 통과(`picker_open` / `picker_query` / `picker_anchor`)와 그 작성자를 더한 것입니다. 미러는 팝업의 상태를 소유할 수 없으므로 호스트가 소유합니다. 미러의 태그 ×는 **즉시** 지웁니다. Vue의 ×는 공유 `HkMessageBox` 확인을 열어 그 확인 버튼이 삭제를 수행하는데, 이 호스트에는 대화 상자 서비스가 없어 그 가드를 옵트아웃했습니다(`confirm_remove: false`). 가드를 원하는 호스트는 삭제 경계에 자체 가드를 끼워 넣으십시오.

알아 두면 좋은 소스 결함: 미러는 `props.placeholder`를 무조건 `Some(...)`으로 기본 입력에 넘기는데, Vue에서 플레이스홀더의 기본값은 빈 문자열이고 기본 필드는 진짜 문자열을 실제 안내 문구로 다룹니다. 따라서 설정하지 않은 Rust 플레이스홀더는 기본 필드 자체의 문구로 대체되는 대신 그것을 이깁니다. 패밀리 다른 곳의 지역화된 플레이스홀더 폴백에도 같은 모양이 나타납니다.

## 접근성

- 필드는 기본 입력 자체의 껍데기입니다. `label`을 넘기면 캡션이 실제 `<label>`이고, 필드는 기본 입력의 키보드 동작을 유지합니다. 선행 `Languages` 글리프는 `aria-hidden`이며 텍스트 대안이 없고, 칩이 언어의 이름을 붙입니다.
- 칩은 양쪽 모두에서 i18n 키 `hikari::localizedInput.chooseLanguage`("Choose editing language")로 이름이 붙는 버튼입니다(크레이트 번들에서는 `components.hk.localizedInput.*`). 선택기의 검색 필드는 "Add language"로 이름이 붙고, 그 빈 상태는 "No matching language"로 읽힙니다.
- 태그의 기본 텍스트는 그 언어의 현재 번역이고, 접근 가능한 이름은 자칭과 로케일 코드를 담으므로, 채워지지 않은 언어도 사라지는 대신 "Not set"으로 스스로를 알립니다.
- `[D]` Vue의 태그 ×는 `HkMessageBox` 확인을 엽니다. 누름 자체는 요청만 하고, 지우는 것은 대화 상자의 확인입니다. Rust 미러는 그 누름에 곧바로 지우며 중간에 대화 상자가 없습니다. Rust 호스트에게 확인 가드를 문서화하지 말고, 손실이 받아들일 수 없다면 직접 공급하십시오.
- `[D]` Rust에서 포커스는 호스트의 일입니다. Vue는 칩의 mousedown을 억제하고 고른 뒤 필드에 다시 포커스를 주며, watch로 `sourceLang` 변경을 따릅니다. 미러는 둘 다 하지 않으므로(포커스할 요소 핸들도, 감시할 로컬 상태도 없습니다), 호스트가 `localized_input_switch`를 통해 `sourceLang` 경계를 구동합니다.
- 선택기 팝업은 자체 스크롤 영역을 마운트하지 않으며, Vue에서는 공유 스택 맥락에 참여합니다. Rust에서는 선택기 미러의 문서화된 차이(리스트 전환 없음, 팝업 관리자 띠 없음)를 그대로 물려받습니다.

## 관련 컴포넌트

- [HkInput](./input.md) — 이 필드가 감싸는 단일 로케일 텍스트 필드입니다.
- [HkFilePickerField](./file-picker-field.md) — 입력을 후행 칩 더하기 선택기 어포던스와 짝지은 또 다른 필드입니다.
- [HkSliderField](./slider-field.md) — 텍스트가 아니라 값을 위한 상자형 행 패턴입니다.
- [HkTagInput](./tag-input.md) — 항목이 언어마다 하나가 아니라 여러 자유 형식 문자열일 때 사용합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `sourceLang` | `String` | `"en"` | — |
| `translations` | `Object as PropType<Record<string, string>>` | `() => ({})` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `rows` | `Number` | `3` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**속성** — `LocalizedInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The text of the language being edited (Vue: `modelValue`, ""). |
| `source_lang` | `String` | `"en".to_string()` | The app's source language — the field's first edit target and the erase fallback (Vue: `sourceLang`, default "en"). |
| `translations` | `Vec<(String, String)>` | `[]` | Per-language values, INSERTION-ORDERED (see the header prop mapping). |
| `locale_options` | `Vec<LanguageOption>` | `[]` | The app's locale catalog — the same list its language switcher uses (Vue: `localeOptions`). |
| `multiline` | `bool` | `false` | Render the editor as an auto-growing textarea (long-form translations) instead of a single-line input. |
| `auto_grow` | `bool` | `false` | Grow the multiline field with its content (multiline only). |
| `rows` | `u32` | `3` | Visible row count of the multiline field (Vue default 3). |
| `label` | `Option<String>` | `None` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step (`basic::InputSize`, Vue <code>"sm" &#124; "md" &#124; "lg"</code>). |
| `edit_lang` | `String` | `"en".to_string()` | The language being edited (Vue's local `editLang` ref, seeded from `sourceLang`; the host owns moves — every switch rides `on_language_change`). |
| `picker_open` | `bool` | `false` | The picker popup's visibility (pass-through). |
| `picker_query` | `String` | `""` | The picker popup's live filter text (pass-through). |
| `picker_anchor` | `Option<PopoverAnchorRect>` | `None` | The chip rect to anchor the popup against (pass-through; `feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the edited language's new text (Vue: `update:modelValue`). |
| `on_translations_change` | `Option<EventHandler<Vec<(String, String)>>>` | `None` | Fires with the next translation map (Vue: `update:translations`). |
| `on_language_change` | `Option<EventHandler<String>>` | `None` | Fires after the edited language changed (switch or add — Vue: `languagechange`). |
| `on_picker_open_change` | `Option<EventHandler<bool>>` | `None` | The picker's open writer (pass-through). |
| `on_picker_query_change` | `Option<EventHandler<String>>` | `None` | The picker's filter writer (pass-through). |

<!-- api:end -->
