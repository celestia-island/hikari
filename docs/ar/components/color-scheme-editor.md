---
title: محرّر النظام اللوني
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor محرّر النظام اللوني

`HkColorSchemeEditor` هو متن نموذج النظام اللوني المخصّص القابل للتحرير: حقل اسم بترجمات لكل لغة، وشريط Dark / Light يختار اللوحة التي تُحرَّر، وعيّنات اللكنة السبع، وقسم "Extended colors" يحوي ألوان المحتوى على العلامة وأي مجموعات رموز امتداد سجّلها التطبيق. وهو ينتمي إلى المركَّب الخاص بمبدّل المظهر وهو النموذج داخل [ColorSchemeDialog](./color-scheme-dialog.md).

يحرّر المحرّر رموز اللكنة السبعة (`primary` و`secondary` و`accent` و`success` و`error` و`warning` و`info`) لكل نمط؛ وكل رمز سطح آخر **مشتق** منها. وهذا الفصل هو المقصد: فالنظام يُؤمَّت لوحةً لا أربعين لوناً مستقلاً.

### متى تستخدمه

- ركّبه داخل [ColorSchemeDialog](./color-scheme-dialog.md) ما لم تكن النافذة للمضيف — تبويب إعدادات، أو درج، أو لوحة جانبية — وفي تلك الحالة يكون هذا المكوّن هو النموذج كله.
- غلاف النافذة ودورة حياة فتح → إعادة زرع → حفظ وحِمل `confirm` تنتمي إلى ذلك الحوار، لا إلى هنا.
- أداة العيّنة نفسها هي [ColorPicker](./color-picker.md)؛ وشريط النمط هو `HkTabs` المقسَّم في المكتبة.

## الاستيراد

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` معلَن في `hikari_components::theme`؛ وجذر الحزمة يعيد تصدير أسماء مزوّد المظهر فحسب، والمقدمة لا تجلب إلا نوع الخصائص. وداخل `rsx!` يكون `use` على مستوى الكتلة هو الكتابة الوحيدة النافعة — فالوسم المجرّد يُبلّغ

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

أما شكل مسار مثل `theme::ColorSchemeEditor { … }` فيُبلّغ `error: unexpected token`. وتتبع أنواع القيم القاعدة نفسها: فالمضيف الذي يبني جداول رموز يحتاج `SchemeTokens` و`SchemeRgb` و`SchemeMode` في قائمة `use` الخاصة به، لأن أيّاً منها لا يأتي من المقدمة — وتسمية `mode: SchemeMode::Light` دون استيراده تنتج `error[E0433]: cannot find type` `SchemeMode` `in this scope`.

## الاسم والترجمات لكل لغة وشريط النمط

يرسم `showName` (افتراضياً صحيح) حقل الاسم المدمج بعنوان "Theme name" ونص بديل "Custom theme". والمضيفون الذين يملكون حقل الاسم في مكان آخر — تبويب "basic" فوق المحرّر — يمرّرون `showName: false` ويدفعون القيمة عبر `setThemeName()` المكشوفة؛ والمسوّدة ما زالت تحملها.

خريطة الاسم لكل لغة حقل منفصل: هي `Record<locale, string>` تُثبَّت مع كتابة المستخدم ويعيد مكوّن الإدخال المحلي عكسها. ويبقى الاسم الأساسي احتياطاً غير مرتبط بلغة؛ والخريطة تضيف ترجمات فحسب، والمدخلات الفارغة تُشذَّب قبل أن تخرج المسوّدة. وقائمة اللغات ترجع افتراضياً إلى كتالوج hikari نفسه (`HK_LOCALE_CATALOG`)؛ وعلى المضيف الذي لديه مبدّل لغة على مستوى التطبيق أن يمرّر القائمة نفسها التي يستخدمها هناك.

شريط النمط `radiogroup` مقسَّم من Dark / Light و**لا** يبدّل مظهر التطبيق: فهو يختار اللوحة التي يحرّرها هذا النموذج. وهذا مذكور في التلميح تحت الشريط، لأن الالتباس سهل الاستدعاء.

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

## رموز اللكنة والسطح المشتق

عيّنات اللكنة السبع في شبكة واحدة. وتحرير أي منها يعيد اشتقاق رموز السطح للنمط الحالي: `background` و`surface` و`text` و`muted` و`border` و`focusedBorder` و`selectedBackground` و`selectedText` و`statusBarBackground`. والاشتقاق حتمي ويعيش خارج المكوّن، فاللوحة نفسها تنتج النظام نفسه دائماً.

أما لونا المحتوى على العلامة — `onSolidText` (النص على ملاءات العلامة) و`onSolidIcon` (الأيقونات والأشكال مثل مقبض المفتاح) — فيختارهما المستخدم ولا يُشتقّان أبداً. ويُرسمان **أول مجموعة** في قسم "Extended colors" لا في صف اللكنات، وهو موضع متعمَّد: فهما لونان متخصّصان يُضبطان نادراً ويجدر أن يكونا مع لوحات الامتداد الأخرى.

تتبع أحبار كل نبرة (`onDanger` و`onSuccess` و`onWarning` و`onInfo`) قاعدة البيت: الأبيض افتراضياً، والأسود فقط حين يكون الملء فاتحاً بما يكفي لاحتياجه، ويحسم ذلك `solidInk` مرة واحدة ولا "أي جانب يفوز بنسبة WCAG" أبداً. والحبر المخزّن يبقى ما دام مقروءاً على ملئه؛ ومتى هبط التباين تحت 4.5 استُبدل بحبر قاعدة البيت، لأن التسمية غير المقروءة ليست خياراً تصميمياً.

`[D]` حسابات الألوان تختلف بين الجانبين. تضرب Vue القنوات بلا تقريب (`p.r * 0.27` يبقى كسرياً حتى نص متغيّر CSS)؛ ويحفظ نظير Rust قنوات `f64` للسبب نفسه ويقرّب فقط عند حدود المنتقي، في `SchemeRgb::as_rgb8`.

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

## مجموعات الامتداد

حين يسجّل تطبيق مجموعات رموز امتداد (`registerTokenGroup` / `registerTokenGroupConfig`)، يرسم القسم لوحة توسيع لكل مجموعة — واحدة لكل قسم في المجموعات ذات الأقسام الفرعية — والفتحات مرتّبة على شبكة من عمودين إلى ثلاثة. وتتبع الأداة نوع الفتحة: منتقيات ألوان مقيَّدة بالدرجة تعرض أسماء ألوان محلية كاملة، ومنزلقات منسَّقة بوحدة لفتحات الأعداد، وأشرطة تبويبات مقسَّمة لفتحات التعداد. والسجل تفاعلي، فالمجموعة المسجَّلة بعد أول تصيير للمحرّر تظهر دون إعادة تركيب.

`[D]` نظير Rust لا يرسم لوحات المجموعات: فمنزلقات الأعداد وأشرطة التعداد وغلاف التوسيع لا نظائر لها هناك بعد، فيرسم المضيف لوحات امتداده بنفسه عبر فتحة `children`، بعد شبكة العلامة. ومساعدات حساب الألوان التي تحسبها Vue داخل المكوّن استُخرجت دوالً خالصة على جانب Rust — `scheme_editor_reset` لإعادة الزرع و`custom_theme_id` لمعرّف المسوّدة — فيعيد المضيف استخدام الاشتقاق نفسه بدل كتابة نسخة ثانية.

`[D]` كشف المنتقي قناة واحدة على جانب Rust: فـ `open_picker` من نوع `Option<SchemeEditKey>` والضغطات تخرج عبر `on_picker_open_change`، فتكون لوحة واحدة مفتوحة في كل مرة. أما منتقي Vue فيملك علم فتح لكل نسخة، فيجوز أن تكون عدة منتقيات مفتوحة معاً.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**الخصائص** — `ColorSchemeEditor`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- كل عيّنة زر مسمّى: يجمع الاسم المتاح الاسم المحلي للرمز وقيمته (مثلاً "Primary #000000")، والزر يحمل `aria-haspopup="dialog"` و`aria-expanded` يتتبع لوحة المنتقي. وعلى المضيف الذي يرسم شبكة منتقيّه (فتحة `children` في Rust) أن يحمل الأسماء نفسها.
- شريط Dark / Light `radiogroup` بمشغّلات `role="radio"` تحمل `aria-checked` وtabindex متجولاً — فالدرجة النشطة هي محطة Tab في المجموعة، وبقية الدرجات تُبلَغ بمفاتيح الأسهم. ويسمّي نظير Rust المجموعة **"Editing palette"**؛ والاسم يبيّن أن هذا الشريط يحرّر ولا يبدّل التطبيق.
- حقل الاسم زوج `<label>` + `<input>` حقيقي، فلا يحتاج `aria-label` إضافياً. وحقل الاسم المحلي كذلك حقل إدخال مسمّى بقائمة حبّات لكل لغة.
- تلميح النمط تحت الشريط نثر مرئي لا تلميحاً، فتوضيح "هذه التبويبات تختار اللوحة التي تحرّرها" متاح لكل مستخدم لا عند التحويم وحده.
- فتحات الأعداد والتعداد في مجموعات الامتداد مسمّاة على جانب Rust بغلاف حقل حول الأداة؛ ويأخذ `HSlider` في Vue تسمية الفتحة `ariaLabel` له. ولا يعتمد أي منهما على التعليق المرئي وحده.
- تُغلق لوحات المنتقي في Vue عند الضغط خارجها وعند Escape بمعالجتها الخاصة؛ ونظير Rust يأخذ `open_picker` خاصيةً ويبلّغ عن الضغطات، فالإغلاق على المضيف توصيله (وهو التدهور نفسه الذي تسجّله نظائر الخريطة المصغّرة وتنبيهات البقاء).

## المكوّنات ذات الصلة

- [ColorSchemeDialog](./color-scheme-dialog.md) — نافذة "Edit scheme" التي تؤطّر هذا النموذج وتملك دورة حفظه.
