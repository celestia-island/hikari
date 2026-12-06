---
title: حوار نظام لوني
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog حوار نظام لوني

`HColorSchemeDialog` هو حوار "Edit scheme": غلاف رقيق لا يملك إلا غلاف النافذة — العنوان وتذييل Decline / Save ودورة حياة فتح → إعادة زرع → حفظ — حول [ColorSchemeEditor](./color-scheme-editor.md)، وهو نموذج الرموز نفسه. وهو ينتمي إلى المركَّب الخاص بمبدّل المظهر لأن اللوحة تفتحه من مدخل التخصيص فيها.

التأكيد يُطلق `confirm` بكائن `HCustomTheme` (وهو `CustomThemePreset` بنيوياً)؛ ويحفظه المستدعي بـ `useTheme().addCustomTheme()` ويطبّقه بـ `setTheme()`. والحوار لا يطبّق مظهراً بنفسه أبداً.

### متى تستخدمه

- مدخل التخصيص في [ThemePanelContent](./theme-panel-content.md) هو الطريق المعتاد إليه؛ ولا تركّبه مباشرة إلا حين يكون للمضيف أداة "نظام جديد" خاصة به.
- المضيف الذي يريد النموذج داخل درجه أو تبويباته يتخطّى هذا الغلاف ويركّب [ColorSchemeEditor](./color-scheme-editor.md).
- الإطار خلف النافذة هو الحوار المشترك في المكتبة — [Modal](./modal.md) — فحصر التركيز ومعالجة Escape ومكدّس النوافذ عقده، لا عقد هذه الصفحة.

## الاستيراد

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

مكوّن Rust هو `ColorSchemeDialog(ColorSchemeDialogProps { … })`، معلَن في `hikari_components::theme`. وجذر الحزمة يعيد تصدير أسماء مزوّد المظهر فحسب، والمقدمة تعيد أنواع الخصائص فحسب، فـ `use` على مستوى الكتلة هو مرة أخرى الكتابة الوحيدة التي تُترجم داخل `rsx!`: فالوسم المجرّد ينتج `error[E0425]: cannot find function, tuple struct or tuple variant`، وكلٌّ من `theme::ColorSchemeDialog { … }` و`hikari_components::theme::ColorSchemeDialog { … }` ينتج `error: unexpected token` لأن وسم المكوّن يجب أن يكون معرّفاً مجرّداً. و`ColorSchemeDialogProps` في المقدمة، ونوع الحِمل `CustomTheme` يعيد الحوار تصديره كما تعيد Vue تصدير `HCustomTheme` منه.

## دورة الحياة: الفتح وإعادة الزرع والحفظ

يتحكّم `modelValue` في الفتح (وهو مطلوب على جانب Vue). وفي كل انتقال من مغلق إلى مفتوح تستدعي Vue `reset()` في المحرّر، فيعكس النموذج النمط الفعّال الحالي والقيم المسبقة الحالية — `initialDark` و`initialLight` و`initialGroups`، وكل منها يرجع إلى نظام النمط الافتراضي المخزون وإلى مجموعات السجل الافتراضية. والإغلاق **لا** يعيد الزرع؛ والفتح التالي هو الذي يعيده.

يطلب الحفظ المسوّدة من المحرّر (`getDraft()`)، ويُطلقها كـ `confirm` ثم يغلق نفسه (`update:modelValue(false)`)، بهذا الترتيب. وإن غاب مرجع المحرّر، يعود `handleConfirm` دون إطلاق ودون إغلاق — وهي حالة حدّية حقيقية فقط إن فشل تركيب المحرّر.

`[D]` نظير Rust مُتحكَّم به من طرف إلى طرف: لا مسوّدة داخلية تُقرأ، فحِمل الحفظ هو **خاصية** `draft` — اللقطة التي جمعها المضيف من تدفّق تغييرات المحرّر — وكل قصد من المحرّر (`on_token_change`، `on_mode_change`، `on_name_change`، `on_picker_open_change`) يُمرَّر حرفياً. ومراقب إعادة الزرع عند الفتح شأن المضيف؛ والنصف الخالص هو `color_scheme_editor::scheme_editor_reset`، ومساعد كتابة المعرّف هو `color_scheme_editor::custom_theme_id`.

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

## الإطار والعنوان والتذييل

تستخدم النافذة إطار الحوار المشترك بعنوان "Edit scheme" وعرض `36rem`؛ وعلى الهاتف يحطّ ذلك الإطار درجاً سفلياً ككل حوار آخر. والتذييل إجراآن اثنان بالضبط — **Decline** (ثانوي) و**Save** (أساسي)، بهذا الترتيب. وفي Vue يُبنى كلاهما مضمّناً من مفتاحي i18n `hikari::protocol.decline` و`hikari::theme.save`؛ وفي نظير Rust يأتي الزوج من الدالة الخالصة `color_scheme_dialog_footer_spec`، فتستطيع الاختبارات تثبيت الترتيب والأنماط دون الوصول إلى الشجرة المرسومة.

`[D]` يتبع تغييران في الأسماء النمط نفسه: خاصية Vue هي `modelValue` حيث يأخذ Rust `open`؛ والإغلاق قناة واحدة على جانب Rust — `on_open_change(bool)` — تصبّ فيها Decline وSave و✕ وضغطة الطبقة العلوية وEscape، بينما تُطلق Vue `update:modelValue` من كل تلك الطرق زائداً `confirm` منفصلاً.

إطار Rust برسمه الموضعي بدل نقل عناصره، فالمضيف الذي يركّبه داخل حاوية مقصوصة سيقصّ النافذة؛ أما Vue فتنقلها إلى body. وهو الاختلاف نفسه الذي تسجّله [Modal](./modal.md).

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

## القيم المسبقة وما تحمله المسوّدة

القيم المسبقة جداول رموز عادية (`ThemeSchemeTokens` في Vue، و`SchemeTokens` في Rust) زائد خرائط مجموعات الامتداد. ونوعان من الفتحات اختياريان عمداً ويُعاملان كذلك على الجانبين: ألوان المحتوى على الملء الصلب (`onSolidText`، `onSolidIcon`) والأحبار لكل نبرة (`onDanger`، `onSuccess`، `onWarning`، `onInfo`). والقيمة المسبقة التي تحذفها تعود إلى الأبيض (المحتوى) أو إلى حكم الملء نفسه (الأحبار) بدل أن تترك قيمة متقادمة داخل المحرّر.

المسوّدة التي ينتجها الحفظ تحمل `id`، و`name`، وخريطة `nameI18n` اختيارية لكل لغة، وجدولي رموز الداكن والفاتح، و— فقط حين تكون مجموعات امتداد مسجَّلة — جدول `groups` بفتحات كل مجموعة. ومحرّر Vue يسكّ المعرّف `custom-theme-${Date.now()}`؛ وعلى المضيف الذي يحتاج معرّفاً مستقراً أن يستبدله بعد التأكيد.

`[D]` لا مقابل في Rust لتلك الخصائص `initial*`: فالنظير يأخذ `dark` و`light` و`theme_name` **الحيّة** بدلاً منها، زائد `show_name` والمنتقي المكشوف. وعلى المضيف الذي يريد سلوك Vue في "لوحة بيضاء في كل فتح" أن يمرّر خصائص جديدة عندما يقلب `open`.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**الخصائص** — `ColorSchemeDialog`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- الحوار `role="dialog"` بـ `aria-modal="true"` وبالاسم **"Edit scheme"** مأخوذاً من العنوان — فيُقال لمستخدم قارئ الشاشة على أي سطح حلّ، دون أن يقرأ النموذج.
- حصر التركيز ومفتاح Escape وإعادة التركيز عند الإغلاق عقد إطار الحوار المشترك (انظر [Modal](./modal.md))؛ وإطار Rust يشحن السمات و`tabindex="-1"` لكن **بلا حصر وبلا إدارة تركيز**، فمضيف Rust وحده يضع التركيز ويعيده بنفسه.
- إجراءا التذييل زرّان حقيقيان بنص مرئي ("Decline"، "Save")، فلا يعتمد أي منهما على اسم أيقونة؛ وSave هو النمط الأساسي، وهو كذلك دليل الترتيب البصري.
- المتن منطقة تمرير داخل الإطار؛ فالنموذج الطويل لمجموعات الامتداد ما زال يمرّر داخل النافذة بدل أن ينمو خارج منفذ العرض. ونظير Rust يتشارك الإطار، فالنتيجة نفسها، لكن أدوات الكشف داخل المحرّر شأن المضيف على ذلك الجانب.
- أدوات الألوان بالداخل منتقيات مسمّاة — كل عيّنة تحمل `aria-label` يجمع اسم الرمز وقيمته (مثلاً "Primary #000000")، وشريط النمط `radiogroup` مسمّى ("Editing palette"). انظر [ColorSchemeEditor](./color-scheme-editor.md) لحقائق كل أداة.

## المكوّنات ذات الصلة

- [ColorSchemeEditor](./color-scheme-editor.md) — نموذج الرموز الذي يؤطّره هذا الحوار، والمكوّن الذي يُركَّب حين يملك المضيف النافذة.
