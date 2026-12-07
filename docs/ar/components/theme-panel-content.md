---
title: متن لوحة السمة
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent متن لوحة السمة

`HkThemePanelContent` متن قائمة السمة، مفصولاً عن منبثقة [ThemeToggle](./theme-toggle.md): شريط نمط اللون، وصفوف السمات الجاهزة والمخصّصة بفتحات المضيف، ومدخل التخصيص، والفتحة الإضافية بعده. وهو ينتمي إلى مركّب مفتاح السمة لأن منبثقة المفتاح وكل سطح إعدادات عند المضيف يرسمان هذا التنفيذ الواحد.

وهو يخاطب محرّك السمة بنفسه في Vue — فـ `useTheme()` مفرد — فالسطح المالك يوفّر الفتحات ويتفاعل مع حدثين وحدهما: `request-close` (طُبِّقت سمة أو ضُغط مدخل التخصيص؛ فمضيف المنبثقة يُغلق طبقته، والمضيف السطري يتجاهله) و`open-customize` (يُضغط بينما `externalCustomize` مضبوطة).

### متى تستخدمه

- فركّبه مباشرةً عندما يملك المضيف صفحة إعداداته ويريد عناصر السمة سطرية لا خلف زر؛ وركّب [ThemeToggle](./theme-toggle.md) عندما يكفي زر ترويسة واحد.
- والحواران اللذان يقودهما لهما صفحتاهما: [ColorSchemeDialog](./color-scheme-dialog.md) (و[ColorSchemeEditor](./color-scheme-editor.md) داخله) و[SolarLocationEditor](./solar-location-editor.md). وبطاقة ضوء النهار التي كانت تعيش في اللوحة هي [SolarLocationSetting](./solar-location-setting.md).
- ولأن الحوارات تنقل نفسها آنياً، فاستضافة هذا داخل أي سطح — درج، أو تبويب إعدادات، أو منبثقة — آمنة.

## الاستيراد

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

المكوّن في Rust يعيش تحت `hikari_components::theme`. وجذر الـ crate يعيد تصدير أسماء مزوّد السمة وحده، فلا glob الـ crate ولا الـ prelude يجلبان المكوّن ولا أنواع قيمه إلى النطاق؛ و`ThemePanelContentProps` وحدها في الـ prelude. والـ `use` على مستوى الكتلة أعلاه الصيغة **الوحيدة** التي تُترجم داخل `rsx!`:

- `ThemePanelContent { … }` العارية تحت استيرادات المحرّك الافتراضية هي `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`؛
- و`hikari_components::theme::ThemePanelContent { … }` و`theme::ThemePanelContent { … }` كلتاهما `error: unexpected token`، لأن وسم المكوّن في `rsx!` يجب أن يكون معرّفاً عارياً؛
- والاستيراد المسمّى يعمل، وعليه أن يسمّي **أنواع القيم** أيضاً: فـ `current_mode: ThemeMode` بلا `ThemeMode` في قائمة `use` هي `error[E0425]: ... not found in this scope`.

## شريط نمط اللون

مجموعة النمط هي `HkTabs` في المكتبة في النمط المقسَّم — `radiogroup` من "Auto" و"Light" و"Dark" — والضغط على واحدة يستدعي `setMode`. وفي النمط **التلقائي** ينطوي نصفا Light وDark في الخلية المدمجة للمجموعة: شريط ارتفاع شمسي يبدو خاملاً يعرض رمز شمس أو قمر والارتفاع الحالي منسَّقاً مثل `+32.5°`. والضغط على ذلك الشريط ينزل إلى اليدوي على الجانب الذي يُحلّ إليه auto الآن (نهاراً ← فاتح، وليلاً ← داكن)، فلا خطوة "حلّ" منفصلة أبداً. وخيارا Light وDark يبقيان **ممكَّنين** في النمط التلقائي بالقصد: ففي مسار الانحطاط حيث لا تستطيع الخلية المدمجة الرسم، يجب أن تخرج الضغطة من التلقائي مع ذلك.

والقراءة الختامية دالة خالصة على جانب Rust. فـ `altitude_deg` تصل خاصيةً و`format_solar_altitude` تؤدي تقريب `toFixed(1)` في ECMAScript — أقرب عُشر، والتعادلات نحو العُشر الأكبر — وهو صراحةً ليس `{:.1}` في Rust. ومؤقّت إعادة النبضة كل 60 ثانية وارتداد الضغط 700 ms شأنان في وقت تشغيل المضيف؛ والنظير بلا حالة لا يملك أياً منهما.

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

## صفوف السمات ومدخل التخصيص والإضافات

كل سمة صف قائمة معتاد (`role="listitem"`، و`tabindex="0"`، و`aria-current` على النشطة)، لا زراً: فالتحديد غسيل الصف مع عقد النقر/Enter فيه. والصف المخصّص يحمل الحذف المدمج على ممر الإجراءات المعتاد؛ وقائمة `rows` ملفوفة في حاوية `role="list"` فيُقرأ تشريح الصف صحيحاً للتقنيات المساعِدة. ومدخل التخصيص بلاطة الإضافة المضغوطة المعتادة في نهاية القائمة، و`menu-extra` تُرسم بعد اللوحة.

وتخصّص ثلاث فتحات ذات نطاق تشريح الصف: `item-leading` تُرسم في خلية الأيقونة الثابتة لكل صف، و`item-name-suffix` تُرسم سطرياً بعد الاسم (المحلول من الكتالوج) مباشرةً، و`item-trailing` ترسم محتوى ختامياً هادئاً. وتُحلّ أسماء العرض عبر خريطة `nameI18n` الخاصة بالسمة أولاً ثم عبر `t()`، وهي ترجع إلى السلسلة الخام لأي شيء ليس مفتاح رسالة.

`[D]` ويختلف حِمل الفتحة بحقل واحد: فـ `ThemeItemScope` في Vue تحمل `preset` (الإعداد المسبق أو المخطط المخصّص المحلول)؛ و`ThemeItemScope` في Rust تحمل `id` / `name` / `is_custom` وحدها، بحجة أن استنساخ مخطط كامل لكل صف في كل عرض لم يكن له مستهلك. و`itemActions` خاصية دالة لا فتحة على الجانبين — فمُرجَعات الفتحات كانت ستُطبَّع إلى vnodes وتُدمَّر كائنات الإجراء العادية في الطريق.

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

## الحواران اللذان يقودهما

تقلب `externalCustomize` مدخل التخصيص بين [ColorSchemeDialog](./color-scheme-dialog.md) المدمج وسطح المضيف: مضبوطةً يُطلق المدخل `request-close` ثم `open-customize`، ولا يُرسم الحوار الداخلي إطلاقاً. ومسحَها يفتح ضغط المدخل الحوار؛ وتأكيده يستدعي `addCustomTheme` و`setTheme` في Vue ويُطلق `update:scheme` (في Rust: `on_scheme_update`) — وتطبيق السمة يبقى للمضيف.

و`solarEditor` الشكل المجهَّز لمدخل ساعة الشمس: فخيار **auto** ينال أداة "⋯" تُكشف بالتحويم ومدخل قائمة بالنقر الأيمن، كلاهما يفتح [SolarLocationEditor](./solar-location-editor.md)، وتُطلق اللوحة `solar-applied` بعد أن يطبّق المحرر استراتيجية. وخارج النمط التلقائي يُخفى المدخل كلياً بدل تعتيقه — فساعة الشمس لا تقود السمة إلا في التلقائي، فأداة ميتة دائماً أسوأ من لا أداة.

`[D]` وتحفظ Vue عَلَمَي الفتح مرجعين محليين (`schemeDialogOpen` و`solarEditorOpen`) وتعيد بذر مسوّدة من المحرّك في كل فتح؛ والنظير متحكَّم به، فحالة فتح الحوار ومسوّدته والنمط المحرَّر وجدولا الرموز الداكن والفاتح والاسم والمنتقي المكشوف كلها تصل كخصائص `scheme_*` وتغادر عبر قنوات `on_scheme_*` المطابقة. فإعادة البذر بالتالي تخصّ المضيف المالك لتلك الخصائص.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**الخصائص** — `ThemePanelContent`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- مجموعة النمط `radiogroup` بمشغّلات `role="radio"` تحمل `aria-checked`؛ ويضيف نظير Rust اسماً يمكن الوصول إليه (**"Color mode"**) تتركه Vue، بحجة أن مجموعة أزرار بلا اسم هي بالضبط ما يُقصد بعقد التبويبات منعه. ومضيف يريد DOM Vue بايتاً ببايت يفقد ذلك الاسم.
- والشريط يحمل `tabindex` متجولاً: فالمشغّل النشط محطة التبويب الوحيدة للمجموعة والبقية `-1`، ويُوصل إليها بمفاتيح الأسهم. وخلية الارتفاع المدمجة `<button>` حقيقية بـ `aria-label` و`title` ("Auto follows the sun altitude. Press to switch to manual")، فوُصول إليها وواصفة لنفسها رغم عدم وجود تسمية مرئية لها تتجاوز الرقم.
- وصفوف السمات `role="listitem"` داخل `role="list"`، بـ `aria-current="true"` على السمة المطبَّقة ومحطة تبويب على كل صف. وهي **ليست** أزراراً: فتناظر Enter/Space يعيش في معالج keydown لصف القائمة في Vue، و`[D]` يرسم نظير Rust الـ div القابل للنقر بلا ذلك الجسر اللوحي، فعلى مضيف Rust وحده توصيل Enter بنفسه.
- وممر الإجراءات شريط أدوات مسمّى (Vue: `hikari::theme.rowActionsLabel`؛ Rust: "Row actions") وكل زر يحمل `aria-label` و`title` خاصين به. ويُكشف الممر بالتحويم أو focus-within؛ و`[D]` نظير Rust بلا `matchMedia`، فقائمة "⋯" اللمسية في نسخة Vue غير منعكسة وصدفة لمس تكشف الممر بجسر تركيزها الخاص.
- وحذف سمة مخصّصة معلَّم `data-danger`؛ وإجراءات المضيف في نظير Rust تُرسم أزراراً بـ title/aria فقط لأن الـ crate بلا نظير تلميح بعد، وزر الحذف المدمج يُرسم فارغاً على ذلك الجانب.
- ومدخل التخصيص `<button>` حقيقي (بلاطة الإضافة) نصّه هو الاسم الذي يمكن الوصول إليه، والحواران اللذان يفتحهما حواران مسمّيان — انظر [ColorSchemeDialog](./color-scheme-dialog.md) و[SolarLocationEditor](./solar-location-editor.md).

## المكوّنات ذات الصلة

- [ThemeToggle](./theme-toggle.md) — مشغّل الترويسة ومظهر المنبثقة اللذان يركّبان هذا المتن افتراضياً.
