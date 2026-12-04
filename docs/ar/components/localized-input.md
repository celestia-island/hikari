---
title: Localized Input حقل مُعرَّب
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input حقل مُعرَّب

`HkLocalizedInput` محرّر نصّ متعدّد اللغات وحيد الحقل: حقل إدخال واحد يحرّر **لغة واحدة في كل مرة**، وتحمل حبّة اللغة على حافّته اليمنى منبثقةً تعرض كل لغة يوفّرها كتالوج اللغات. وسوم المنبثقة هي اللغات التي تحمل ترجمةً بالفعل؛ أما صفوف الإضافة القابلة للبحث فهي اللغات التي لا تحمل ترجمة.

- استعمله في أي محرّر محتوى يكون فيه للنصّ نسخ لكل لغة — عنوان صفحة، أو تسمية، أو وصف طويل — ويكون على حقل واحد أن يخدمها كلّها بدلاً من عمود لكل لغة.
- `modelValue` هو دائماً **نصّ اللغة الجاري تحريرها**؛ و`translations` هي الخريطة كاملة. ويبقى الاثنان متزامنين: كل ضغطة مفتاح تكتب `modelValue` وتُطلق أيضاً `update:translations` بالقيمة المدموجة لتلك اللغة، فيستطيع المضيف حفظ المسودّات دون مراقبة فقدان التركيز.
- لحقل نصّ أحادي اللغة استعمل [HkInput](./input.md)؛ وإن لم تحتج إلا إلى محدّد لغة فهو الحقل `select` العادي، لا هذا المكوّن.

## الاستيراد

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية هي `LocalizedInput(LocalizedInputProps { … })`. ويجوز حذف كل خاصية داخل `rsx!`. `[D]` ثمة اختلافان بنيويان: `translations` من نوع `Vec<(String, String)>` **مرتّبة بإدراجها** لا كائن JS (فـ `HashMap` تشوّش قائمة الوسوم وترتيب الارتداد عند المحو معاً)، والمرجع المحلي `editLang` في Vue صار الخاصية المضبوطة `edit_lang` — فالنظير لا يحفظ أي حالة، ومن ثمّ يمرّ كل تبديل لغة عبر `on_language_change` ويكتب المضيف `edit_lang` عائدةً.

## حقل واحد ولغات كثيرة

الحقل نفسه هو `HkInput` المنسوخ: يسبقه رمز `Languages`، والنصّ في الوسط، وعلى الحافّة اليمنى الحبّة (`Badge` أساسية تحمل الاسم الذاتي للغة مع سهم صغير). والحبّة تُظهر التسمية وحدها — إذ يظهر رمز اللغة داخل القائمة المفتوحة كاللاحقة الباهتة على كل وسم — فلا يدفع عرض الحقل ثمناً لرمز اللغة.

المنبثقة هي `HkAffixPicker` في نمط الوسوم المتعدّدة: وسم لكل ترجمة معمورة، ووسم اللغة الجاري تحريرها يحمل النقطة النشطة (نصّ «Not set» مائل ما دامت فارغة)، وقائمة قابلة للبحث باللغات غير الموجودة بعد. واختيار لغة يثبّت النصّ الحالي، ويبدّل الحقل إلى النصّ المخزّن لتلك اللغة، ويعيد التركيز إلى حقل الإدخال. وتُعطّل الحبّة نفسها حين لا يبقى ما يُفعل: لا شيء معمور، ولا شيء قابل للإضافة، ولا وسم آخر يُبدَّل إليه.

بطاقة Rust إطار ساكن؛ حبّتها تقرأ تسمية لغة `edit_lang` والمنبثقة غير مفتوحة. و`locales.clone()` موجودة لأن حقلين يستهلكان القائمة نفسها — فيحتفظ الحقل الأول بنسخته ويأخذ الثاني ما تبقّى.

## متعدّد الأسطر والأحجام وارتداد المحو

تبدّل `multiline` حقل الإدخال الأساسي بمنطقة نصّ تنمو تلقائياً داخل زينة الحبّة نفسها، و`rows` تبذر ارتفاعها و`autoGrow` يتيح لها التمدّد مع المحتوى؛ بينما يمضي `size` عبر درجات `sm` / `md` / `lg` للحقل الأساسي. و`label` هو التعليق فوق الصندوق و`placeholder` الإرشاد داخله.

محو لغة من خلال علامة × في وسمها يحذفها من `translations`؛ وإن كانت هي اللغة الجاري تحريرها انتقل الحقل إلى بديل — `sourceLang` ما دامت تحمل ترجمة، وإلا فالأولى من اللغات المتبقية، وإلا فـ `sourceLang` نفسها — وأعلن الانتقال. أما محو أي لغة أخرى فلا ينقل الحقل أبداً. وتُخزّن القيم **مشذّبة من الفراغات**: فأي ترجمة لا يسفر تشذيبها عن شيء تُنقّى من الخريطة، فلا يمكن أن تختلف الخريطة المخزّنة والحقل يوماً بشأن المسافات البيضاء.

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

المفتاح `de` ذو القيمة نصّ فارغ موجود في الخريطة ولكنه ليس لغة معمورة، ولهذا تتجاهله قائمة الوسوم؛ وهي القاعدة نفسها `filledCodes` التي يستعملها الجانبان، ولهذا أيضاً تغادر اللغة غير المعمورة القائمة لحظة تبديل الحقل بعيداً عنها — فالقيم الفارغة لا تدخل الخريطة بالكتابة أبداً. والحقل المعطَّل يعتمّ الصفّ كلّه ويعطّل الحبّة.

## التفاعل

قناتا Vue كافيتان لقيادة المحرّر: `update:modelValue` تنقل النصّ، و`update:translations` تحمل الخريطة المدموجة، و`languagechange` تخبر المضيف باللغة التي انتقل إليها الحقل. والبطاقة أدناه تُظهر الثلاث جميعاً.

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
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**الخصائص** — `LocalizedInput`

| الخاصية | النوع | الافتراضي | الوصف |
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

`[D]` قنوات Rust هي الكتابات الثلاث نفسها (`oninput` و`on_translations_change` و`on_language_change`)، إضافةً إلى تمريرات المنبثقة `picker_open` / `picker_query` / `picker_anchor` وكاتباتها — فالنظير لا يستطيع امتلاك حالة النافذة المنبثقة، فيمتلكها المضيف. وعلامة × في وسم النظير تمحو **فوراً**: إذ تفتح × في Vue حوار تأكيد `HkMessageBox` مشتركاً ينفّذ زرّ Confirm فيه المحو، وهذا الحاجز مُلغى هنا (`confirm_remove: false`) لأنه لا توجد خدمة حوارات على هذا المضيف. والمضيف الذي يريد الحاجز يقحّم حاجزه على حدّ المحو.

خلل في المصدر يستحق المعرفة: يمرّر النظير `props.placeholder` إلى الحقل الأساسي كـ `Some(...)` بلا شرط، لكن placeholder في Vue يفترض أن يكون نصّاً فارغاً والحقل الأساسي يتعامل مع أي نصّ حقيقي كإرشاد فعلي. ومن ثمّ يغلب placeholder غير المضبوط في Rust نسخة الحقل الأساسي الخاصة بدلاً من الارتداد إليها — والشكل نفسه يظهر في ارتدادات الـ placeholder الموطّنة في أنحاء أخرى من العائلة.

## إمكانية الوصول

- الحقل هو هيكل حقل الإدخال الأساسي نفسه: التعليق عنصر `<label>` حقيقي حين تُمرَّر `label`، ويحتفظ الحقل بسلوك لوحة المفاتيح للحقل الأساسي. ورمز `Languages` السابق `aria-hidden` ولا يحمل بديلاً نصّياً — فالحبّة هي التي تسمّي اللغة.
- الحبّة زرّ يسمّيه مفتاحا i18n `hikari::localizedInput.chooseLanguage` («Choose editing language») على الجانبين (`components.hk.localizedInput.*` في حزمة الـ crate)؛ وحقل البحث في المنبثقة مسمّى «Add language» وحالتها الفارغة تقرأ «No matching language».
- النصّ الأساسي للوسم هو ترجمة تلك اللغة الحالية، واسمه الذي ينطق به يضمّ الاسم الذاتي للغة ورمز اللغة — ومن ثمّ تُعلن اللغة غير المعمورة نفسها بـ «Not set» بدلاً من أن تختفي.
- `[D]` تفتح × في وسوم Vue حوار تأكيد `HkMessageBox` — فالضغطة نفسها تسأل فقط، وConfirm في الحوار هو ما يمحو. أما نظير Rust فيمحو بتلك الضغطة دون حوار بينهما. لا توثّق حاجز التأكيد لمضيفي Rust، وقدّم حاجزك إن كان هذا الفقد غير مقبول.
- `[D]` التركيز مسؤولية المضيف في Rust: إذ يكبت Vue mousedown على الحبّة ويعيد التركيز إلى الحقل بعد الاختيار، ويتابع تغيّرات `sourceLang` بالمراقبة؛ والنظير لا يفعل أياً منهما (لا مقابض عناصر لتُرَكَّز، ولا حالة محلية لتُراقَب)، فيقود المضيف حدّ `sourceLang` عبر `localized_input_switch`.
- نافذة المنبثقة لا تُركّب منطقة تمرير خاصة بها وتشارك سياق التكديس المشترك في Vue؛ وهي في Rust ترث اختلافات نظير المنتقي الموثّقة (لا انتقالات للقائمة، ولا شريط مدير منبثقات).

## المكوّنات ذات الصلة

- [HkInput](./input.md) — حقل النصّ أحادي اللغة الذي يلفّه هذا المكوّن.
- [HkFilePickerField](./file-picker-field.md) — حقل آخر يقرن حقل إدخال بعنصر جرّار يجمع حبّة ومنبثقة في نهايته.
- [HkSliderField](./slider-field.md) — نمط الصفّ المؤطّر، لقيمة بدلاً من نصّ.
- [HkTagInput](./tag-input.md) — حين تكون المدخلات سلاسل حرّة عدّة لا واحدة لكل لغة.
