---
title: Localized Input Локализованное поле
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input Локализованное поле

`HkLocalizedInput` — однополевой редактор многоязычного текста: одно поле, редактирующее **один язык за раз**, с чипом языка на правом краю, открывающим выбор из всех языков, которые предлагает каталог. Теги в выборе — это языки, у которых уже есть перевод; строки добавления с поиском — те, у которых его нет.

- Обращайтесь к нему в любом редакторе содержимого, где у строки есть варианты по локалям, — заголовок страницы, подпись, длинное описание, — и одно поле должно служить им всем вместо колонки на каждый язык.
- `modelValue` — это всегда **текст редактируемого языка**; `translations` — вся карта. Они идут в ногу: каждое нажатие клавиши пишет `modelValue` и одновременно порождает `update:translations` со значением этого языка, влитым внутрь, поэтому родитель может сохранять черновики, не следя за потерей фокуса.
- Для текстового поля одной локали используйте [HkInput](./input.md); если нужен только выбор языка, это обычный select, а не этот компонент.

## Импорт

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```
Rust-форма — обычная функция, `LocalizedInput(LocalizedInputProps { … })`. Внутри `rsx!` любое свойство можно опустить. `[D]` Два структурных различия: `translations` — это `Vec<(String, String)>` **в порядке вставки**, а не JS-объект (у `HashMap` перепутались бы и список тегов, и откат при стирании), а локальный ref `editLang` во Vue — контролируемое свойство `edit_lang` — зеркало не хранит состояния, поэтому каждая смена языка едет через `on_language_change`, а хост записывает `edit_lang` обратно.

## Одно поле, много языков

Само поле — это зеркалированный `HkInput`: ведёт глиф `Languages`, текст центрирован, а правый край несёт чип (бейдж `Badge` в primary-тоне с автонимом языка плюс каретка). Чип показывает только подпись — код локали появляется внутри открытого меню как приглушённый суффикс на каждом теге, — поэтому ширина поля никогда не платит за код.

Выбор — это `HkAffixPicker` в режиме multi/tags: тег на каждый заполненный перевод, тег редактируемого языка несёт активную точку (курсивное «Not set», пока он ещё пуст), и список языков, которых ещё нет, с поиском. Выбор языка фиксирует текущий текст, переключает поле на сохранённый текст этого языка и заново фокусирует ввод. Чип отключает себя, когда делать больше нечего: ничего не заполнено, ничего нельзя добавить, и нет другого тега для переключения.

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
Карточка Rust — застывший кадр; её чип читает подпись языка `edit_lang`, а выбор не открыт. `locales.clone()` здесь потому, что оба поля потребляют один и тот же список — первое поле держит свою копию, второе берёт то, что осталось.

## Многострочность, размеры и откат при стирании

`multiline` подменяет базовый ввод на автоувеличивающуюся textarea внутри того же хрома чипа, `rows` засевает её высоту, а `autoGrow` позволяет ей растягиваться по содержимому; `size` прогоняет ступени `sm` / `md` / `lg` базового ввода. `label` — подпись над блоком, `placeholder` — приглашение внутри него.

Стирание языка через его тег × убирает его из `translations`; если это был редактируемый язык, поле переходит к откату — `sourceLang`, если тот ещё держит перевод, иначе к первому оставшемуся, иначе к самому `sourceLang` — и объявляет переход. Стирание любого другого языка никогда не переносит поле. Значения хранятся **обрезанными**: перевод, который после обрезки пуст, удаляется из карты, поэтому сохранённая карта и поле никогда не разойдутся по пробельным символам.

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
Ключ `de` с пустой строкой в карте есть, но заполненным языком не является, поэтому список тегов его игнорирует; это то же правило `filledCodes`, которое используют обе стороны, и поэтому же незаполненный язык покидает список в момент, когда поле переключается прочь, — пустые значения никогда не попадают в карту через ввод. Отключённое поле приглушает всю строку и отключает чип.

## Взаимодействие

Двух каналов Vue достаточно, чтобы вести редактор: `update:modelValue` двигает текст, `update:translations` несёт слитую карту, а `languagechange` говорит хосту, на какой язык поле перешло. Карточка ниже показывает все три.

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
`[D]` Каналы Rust — те же три записи (`oninput`, `on_translations_change`, `on_language_change`), плюс проходы выбора `picker_open` / `picker_query` / `picker_anchor` и их писатели — зеркало не может владеть состоянием поповера, поэтому им владеет хост. Тег × в зеркале стирает **сразу**: × во Vue открывает подтверждение в общем `HkMessageBox`, чья кнопка подтверждения и выполняет стирание, а здесь эта защита отключена (`confirm_remove: false`), потому что у этого хоста нет службы диалогов. Хост, которому нужна защита, вклинивается сам на ребре стирания.

Дефект в исходниках, который стоит знать: зеркало передаёт `props.placeholder` базовому вводу как `Some(...)` безусловно, но плейсхолдер во Vue по умолчанию пустая строка, а базовое поле считает настоящую строку реальным приглашением. Поэтому незаданный плейсхолдер в Rust побеждает собственную подпись базового поля вместо отката к ней — та же форма встречается в откатах локализованного плейсхолдера в других местах семейства.

## Доступность

- Поле — это собственная оболочка базового ввода: подпись — настоящий `<label>`, когда передан `label`, и поле сохраняет поведение клавиатуры базового ввода. Ведущий глиф `Languages` — `aria-hidden` и не несёт текстовой альтернативы — язык называет чип.
- Чип — кнопка, названная ключами i18n `hikari::localizedInput.chooseLanguage` («Choose editing language») с обеих сторон (`components.hk.localizedInput.*` в бандле крейта); поисковое поле выбора названо «Add language», а его пустое состояние читается как «No matching language».
- Основной текст тега — текущий перевод этого языка, а его доступное имя несёт автоним и код локали, — поэтому незаполненный язык объявляет себя как «Not set», а не исчезает.
- `[D]` × тега во Vue открывает подтверждение `HkMessageBox` — само нажатие только спрашивает, а стирает кнопка подтверждения диалога. Зеркало Rust стирает на этом нажатии без диалога между. Не документируйте защиту подтверждением для хостов Rust, и предусмотрите свою, если потеря неприемлема.
- `[D]` В Rust фокус — забота хоста: Vue подавляет mousedown чипа и заново фокусирует поле после выбора, а также следит за изменениями `sourceLang` наблюдателем; зеркало не делает ни того ни другого (нет дескрипторов элементов для фокусировки, нет локального состояния для наблюдения), поэтому хост проводит ребро `sourceLang` через `localized_input_switch`.
- Поповер выбора не монтирует собственного региона прокрутки и участвует в общем контексте наложения во Vue; в Rust он наследует документированные дельты зеркала выбора (без переходов списка, без полосы менеджера поповеров).

## Связанные компоненты

- [HkInput](./input.md) — текстовое поле одной локали, которое это оборачивает.
- [HkFilePickerField](./file-picker-field.md) — другое поле, сочетающее ввод с замыкающим аффордансом «чип плюс выбор».
- [HkSliderField](./slider-field.md) — паттерн строки в блоке, для значения, а не текста.
- [HkTagInput](./tag-input.md) — когда записи — это несколько свободных строк, а не по одной на язык.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**Свойства** — `LocalizedInput`

| Свойство | Тип | По умолчанию | Описание |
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
