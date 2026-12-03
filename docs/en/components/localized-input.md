---
title: Localized Input
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input

`HkLocalizedInput` is a single-field multilingual text editor: one input that edits **one language at a time**, with a language chip riding the right edge that opens a picker of every language the catalog offers. The picker's tags are the languages that already hold a translation; its searchable add rows are the ones that do not.

- Reach for it in any content editor where a string has per-locale variants — a page title, a label, a long description — and one field must serve them all instead of a column per language.
- `modelValue` is always **the text of the language being edited**; `translations` is the whole map. The two stay in step: every keystroke writes `modelValue` and also emits `update:translations` with that language's value merged in, so a parent can persist drafts without watching for blur.
- For a single-locale text box use [HkInput](./input.md); if you only need a language selector, that is a plain select, not this component.

## Import

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `LocalizedInput(LocalizedInputProps { … })`. Every prop may be omitted inside `rsx!`. `[D]` Two structural differences: `translations` is an **insertion-ordered** `Vec<(String, String)>` rather than a JS object (a `HashMap` would scramble both the tag list and the erase fallback), and Vue's local `editLang` ref is the controlled prop `edit_lang` — the mirror keeps no state, so every language switch rides `on_language_change` and the host writes `edit_lang` back.

## One field, many languages

The field itself is the mirrored `HkInput`: a `Languages` glyph leads, the text is centered, and the right edge carries the chip (a primary `Badge` with the language's autonym plus a caret). The chip shows only the label — the locale code appears inside the opened menu as the muted suffix on each tag — so the field's width never pays for the code.

The picker is `HkAffixPicker` in multi/tags mode: a tag per filled translation, the edited language's tag carrying the active dot (an italic "Not set" while it is still empty), and a searchable list of the languages not yet present. Picking a language commits the current text, swaps the field to that language's stored text and refocuses the input. The chip disables itself once there is nothing left to do: nothing filled, nothing addable, and no other tag to switch to.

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

The Rust card is a still frame; its chip reads the `edit_lang` language's label and the picker is not open. `locales.clone()` is there because two fields consume the same list — the first field keeps its copy, the second takes what is left.

## Multiline, sizes and the erase fallback

`multiline` swaps the base input for an auto-growing textarea inside the same chip chrome, `rows` seeds its height and `autoGrow` lets it stretch with the content; `size` runs the base input's `sm` / `md` / `lg` steps. `label` is the caption above the box and `placeholder` the prompt inside it.

Erasing a language through its tag × drops it from `translations`; if it was the language being edited, the field moves to a fallback — `sourceLang` when that still holds a translation, else the first remaining one, else `sourceLang` itself — and announces the move. Erasing any other language never moves the field. Values are stored **trimmed**: a translation that trims to nothing is pruned from the map, so the stored map and the field can never disagree over whitespace.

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

A `de` key whose value is an empty string is in the map but is not a filled language, which is why the tag list ignores it; that is the same `filledCodes` rule both sides use, and it is also why an unfilled language leaves the list the moment the field switches away — empty values never enter the map through typing. The disabled field dims the whole row and disables the chip.

## Interaction

The two Vue channels are enough to drive the editor: `update:modelValue` moves the text, `update:translations` carries the merged map, and `languagechange` tells the host which language the field moved to. The card below surfaces all three.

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

`[D]` The Rust channels are the same three writes (`oninput`, `on_translations_change`, `on_language_change`), plus the picker pass-throughs `picker_open` / `picker_query` / `picker_anchor` and their writers — the mirror cannot own the popup's state, so the host does. The mirror's tag × erases **immediately**: Vue's × opens a shared `HkMessageBox` confirmation whose Confirm button performs the erase, and that guard is opted out here (`confirm_remove: false`) because no dialog service exists on this host. A host that wants the guard interposes its own on the erase edge.

Source defect worth knowing: the mirror hands `props.placeholder` to the base input as `Some(...)` unconditionally, but Vue's placeholder defaults to an empty string and the base field treats a true string as a real prompt. An unset Rust placeholder therefore wins over the base field's own copy instead of falling back to it — the same shape appears in the localized placeholder fallbacks elsewhere in the family.

## Accessibility

- The field is the base input's own shell: the caption is a real `<label>` when `label` is passed, and the field keeps the base input's keyboard behaviour. The leading `Languages` glyph is `aria-hidden` and carries no text alternative — the chip is what names the language.
- The chip is a button named by the i18n keys `hikari::localizedInput.chooseLanguage` ("Choose editing language") on both sides (`components.hk.localizedInput.*` in the crate bundle); the picker's search field is named "Add language" and its empty state reads "No matching language".
- A tag's primary text is that language's current translation, and its accessible name carries the autonym and the locale code — so an unfilled language announces itself as "Not set" rather than vanishing.
- `[D]` Vue's tag × opens a `HkMessageBox` confirmation — the press itself only asks, and the dialog's Confirm is what erases. The Rust mirror erases on that press with no dialog in between. Do not document the confirmation guard for Rust hosts, and supply your own if the loss is unacceptable.
- `[D]` Focus is the host's job in Rust: Vue suppresses the chip's mousedown and refocuses the field after a pick, and follows `sourceLang` changes on watch; the mirror does neither (no element handles to focus, no local state to watch), so a host drives the `sourceLang` edge through `localized_input_switch`.
- The picker popup mounts no scroll region of its own and participates in the shared stacking context in Vue; in Rust it inherits the picker mirror's documented deltas (no list transitions, no popup-manager band).

## Related components

- [HkInput](./input.md) — the single-locale text field this one wraps.
- [HkFilePickerField](./file-picker-field.md) — another field that pairs an input with a trailing chip-and-picker affordance.
- [HkSliderField](./slider-field.md) — the boxed row pattern, for a value rather than a text.
- [HkTagInput](./tag-input.md) — when the entries are several free-form strings rather than one per language.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**Props** — `LocalizedInput`

| Prop | Type | Default | Description |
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
