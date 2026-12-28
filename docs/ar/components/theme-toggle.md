---
title: مفتاح السمة
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle مفتاح السمة

`HkThemeToggle` عنصر التحكم في السمة في الترويسة: زر لوحة واحد يفتح قائمة السمة. ومتن القائمة هو [ThemePanelContent](./theme-panel-content.md) المشترك — المكوّن نفسه الذي يرسمه المضيف سطرياً في سطح إعداداته — وهذه الصفحة تملك المشغّل ومظهر المنبثقة حوله وحدهما.

والمفتاح **مركّب**. ولكل من أبنائه الخمسة صفحته:

- [ThemePanelContent](./theme-panel-content.md) — متن القائمة: شريط نمط اللون، وصفوف السمات، ومدخل التخصيص.
- [ColorSchemeDialog](./color-scheme-dialog.md) — حوار "مخطط مخصّص جديد" الذي تفتحه اللوحة.
- [ColorSchemeEditor](./color-scheme-editor.md) — نموذج الرموز داخل ذلك الحوار.
- [SolarLocationSetting](./solar-location-setting.md) — بطاقة موقع ضوء النهار للوضع التلقائي.
- [SolarLocationEditor](./solar-location-editor.md) — حوار الاستراتيجية الذي تفتحه البطاقة وخيار auto في اللوحة.

### متى تستخدمه

- فاستخدمه عندما تحتاج الصفحة زراً واحداً يبلغ كل قرار سمة: النمط الفاتح/الداكن/التلقائي، والسمات الجاهزة والمخصّصة، وإنشاء مخطط جديد.
- ومضيف يملك صفحة إعدادات أصلاً يأخذ [ThemePanelContent](./theme-panel-content.md) مباشرةً ويتجاوز هذا المظهر؛ فاللوحة المكوّن نفسه في المكانين، فلا تنحرف منبثقة عن تركيب سطري أبداً.
- وقلبة فاتح/داكن واحدة بلا قائمة سمات ليست هذا المكوّن — فخلفه محرّك سمة كامل.

## الاستيراد

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

المكوّن في Rust دالة عادية، `ThemeToggle(ThemeToggleProps { … })`، ونوع خصائصه `ThemeToggleProps` **في** الـ prelude. وما لا يُوصل إليه هو المكوّن نفسه: فـ `ThemeToggle` معلن في `hikari_components::theme`، وجذر الـ crate يعيد تصدير أسماء *مزوّد* السمة وحدها (`ThemeProvider`، و`use_theme`، …) — لا مكوّنات السمة. فلا glob الـ crate ولا الـ prelude يجلبه إلى النطاق. وصيغتان لا تعملان هناك وكلتاهما خطأ لا تحذير:

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

لـ `ThemeToggle { … }` العارية تحت استيرادات المحرّك نفسها، و

```text
error: unexpected token
```

لـ `hikari_components::theme::ThemeToggle { … }` ولـ `theme::ThemeToggle { … }` — فماكرو `rsx!` يقبل معرّفاً عارياً وسماً للمكوّن، لا مساراً أبداً. والصيغة الوحيدة التي تُترجم **`use` على مستوى الكتلة داخل السياج**، وهو ما يحمله كل مثال Rust أدناه.

## مشغّل واحد، وما يفتحه

المشغّل زر أيقونة شبح معتاد (`HkIconButton`، بحجم من سلّم المظهر) برمز لوحة؛ وعمله الوحيد فتح القائمة — فتبديل النمط يعيش داخل القائمة. ويحمل `aria-haspopup="menu"`، و`aria-expanded` تعكس حالة القائمة، والاسم الذي يمكن الوصول إليه من مفتاح i18n‏ `hikari::theme.themes` ("Themes")، والسلسلة نفسها `title` أصلية. وصنف `s-theme-toggle-btn` خطّاف مستقرّ للمستهلكين والاختبارات ولا يحمل CSS خاصة به.

والقائمة `HPopover` مرتكزة على المشغّل: و`popoverPlacement` افتراضيتها `bottom-end`، و`sheetOnMobile` تحوّلها إلى ورقة سفلية تحت نقطة انكسار الهاتف بالعنوان نفسه. وفي الداخل يجلس `HkThemePanelContent`، مع تمرير `externalCustomize` و`itemActions`، وفتحات اللوحة `mode-extra` و`item-leading` و`item-name-suffix` و`item-trailing` و`menu-extra` تمرّ كما هي — فالمفتاح لا يرسم أي صف سمة خاص به.

`[D]` ويختلف الجانبان في مكان حالة الفتح. فـ Vue تحفظ مرجع `menuOpen` خاصاً وتكشف `closeMenu()`؛ ونظير Rust **متحكَّم به**: فـ `open` خاصية وكل نيّة — ضغطة المشغّل، وإغلاق المنبثقة بخلفيتها أو Escape، و`request-close` من اللوحة (طُبِّقت سمة، أو ضُغط Customize) — تنصبّ في `on_open_change(bool)`. ويُسقط تسعةُ Rust أيضاً `aria-haspopup` / `aria-expanded` / `title` من المشغّل، لأن `IconButton` المنعكسة بلا تمرير سمات؛ ولا ينجو إلا `aria-label` الخاصة به. وذلك خلل إزاء عقد إمكانية الوصول في Vue، لا اختيار تصميم، وهو مدرج مرة أخرى تحت إمكانية الوصول.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## القائمة المتحكَّم بها وقنوات المضيف

ولأن حالة الفتح في Rust خاصية، فاللقطة أمينة في الاتجاهين: مع `open: false` يُرسم المشغّل وحده ومتن القائمة خارج الشجرة؛ ومع `open: true` تُرسم المنبثقة واللوحة وحوار المخطط المدمج كلها. و`is_desktop` تختار درجة المشغّل من سلّم المظهر (`ghost/32` على الشاشات العريضة، و`ghost/28` تحت) — فالـ crate بلا نقطة انكسار حيّة، فالمضيف يقرّر أي قيمة يمرّر.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
        }
    }
}
```

`anchor` مستطيل المشغّل المقيس كـ `PopoverAnchorRect`. فـ Vue تسلّم `HPopover` مرجع العنصر الحيّ؛ والنظير لا يستطيع، لأن `IconButton` المنعكسة لا تحمل قناة معرّف عنصر، فالمضيف يقيسه ويمرّره عبر `feedback::popover::anchor_rect_from_element_id`. وبلا مرساة لا مكان للمنبثقة تشير إليه.

كل نيّة من اللوحة تُعاد إطلاقها باسم أسطَح: `on_mode_change`، و`on_select_theme`، و`on_delete_theme`، و`on_scheme_update` (وهي `update:scheme` في Vue، تُطلق بعد أن يكون حفظ الحوار نفسه قد طلب الإغلاق)، و`on_open_customize` وقنوات المحرر الأربع في الحوار (`on_scheme_dialog_open_change`، و`on_scheme_token_change`، و`on_scheme_mode_change`، و`on_scheme_name_change`، و`on_scheme_picker_open_change`). وتطبيق سمة — `addCustomTheme` + `setTheme` في Vue — خطوة المضيف على الجانبين.

## استضافة سطح تخصيصك

`externalCustomize` مخرج الهروب: بضبطها يُطلق مدخل "Customize" الحدث `open-customize` ويُغلق القائمة (بهذا الترتيب) بدل فتح [ColorSchemeDialog](./color-scheme-dialog.md) المدمج، ولا يُرسم الحوار الداخلي إطلاقاً. ويكشف مكوّن Vue إضافةً `closeMenu()` ليستطيع محتوى المضيف الحيّ *داخل* القائمة — أداة صف تفتح نافذة من المستوى الثاني — أن يُزيل أي شكل تكون فيه القائمة، منبثقة حاسوب أو ورقة محمولة.

وتبقى الفتحات الثلاث لكل صف قابلة للتخصيص من المضيف: `item-leading` تُرسم في خلية الأيقونة الثابتة لكل صف فتبقى الأسماء محاذاة، و`item-name-suffix` تُرسم سطرياً بعد الاسم المحلول مباشرةً، و`item-trailing` ترسم محتوى ختامياً هادئاً (شعارات، أو علامات). وأدوات الصف نفسها تعيش على ممر الإجراءات المعتاد؛ و`itemActions` خاصية **دالة** لا فتحة، لأن Vue كانت ستُطبّع مُرجَعات الفتحات إلى vnodes وتُدمّر كائنات الإجراء العادية.


<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**الخصائص** — `ThemeToggle`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- يأخذ المشغّل اسمه الذي يمكن الوصول إليه من `hikari::theme.themes` ("Themes") وهو `<button>` حقيقي، فهو محطة تبويب واحدة ويُنشَّط بـ Enter وSpace.
- وتعلّم Vue المشغّل `aria-haspopup="menu"` وتُبقي `aria-expanded` متزامنة مع حالة الفتح، وتعكس الاسم في `title` أصلية. `[D]` ويُسقط نظير Rust السمات الثلاث كلها — فـ `IconButton` المنعكسة لا تكشف تمرير سمات، فلا يبلغ DOM إلا `aria-label`. وعلى جانب Rust تُعلَن القائمة زراً عادياً لا تتغيّر حالته أبداً؛ وترويسة `theme_toggle.rs` تسجّل ذلك اختلافاً يُعاد النظر فيه عندما تنمو `IconButton` قناة سمات.
- ومتن القائمة عقد اللوحة لا عقد المفتاح: فشريط النمط فيها مجموعة أزرار مسمّاة، وصفوف سماتها عناصر `role="listitem"` بـ `aria-current` على النشط، وممر إجراءاتها شريط أدوات مسمّى. انظر [ThemePanelContent](./theme-panel-content.md).
- وعلى الهواتف تصير المنبثقة ورقة سفلية بالعنوان نفسه، فيحفظ السطح اسماً واحداً عبر أشكال العامل؛ ولا مشغّل خاص بالهاتف وحده يُسمّى.

- و`closeMenu()` في Vue أداة برمجية لا عنصر تحكم مُعلَن: فمضيف يُزيل القائمة من داخلها يحرّك التركيز بنفسه، لأن المفتاح لا يوصّل عودة التركيز.

## المكوّنات ذات الصلة

- [ThemePanelContent](./theme-panel-content.md) — متن القائمة الذي يغلّفه هذا المظهر، والمكوّن الذي يُركَّب سطرياً عندما يملك المضيف سطح إعداداته.