# السمة: سياق المستند وخطوطه

سمة المتصفح سياق واحد على مستوى المستند: `initTheme` يطبّق اللوحة النشطة على عنصر `<html>`، و`useTheme` يقرأ الحالة المشتركة ويكتبها، و`initFontContext` يكتب أطقم الخطوط الثلاثة كمتغيرات مضمّنة إلى جوارها. كل سطح سمة، وطبقة خلفية جدارية، ومستهلك خطوط يقرأ المفردات الوحدة نفسها؛ ولا يملك أيٌّ منها نسخة خاصة.

## السياق

`initTheme()` هو نداء الإقلاع: مزلاج على مستوى الوحدة يسجّل مجموعات الرموز القياسية وافتراضيات الزخرفة، ويقرأ النمط والسمة المخزّنين، ويطبّق متغيرات السمة، ويبدأ الساعة الشمسية المستشعرة للظهور. `useTheme()` يعيد المراجع والإجراءات المشتركة: `currentTheme` و`currentMode` و`effectiveMode` (`system` يُحلّ عبر `period` الشمسية) و`geo` و`period` و`setTheme` و`setMode` و`toggleMode` و`presets` و`allThemeList` و`customThemes` و`addCustomTheme` و`removeCustomTheme`. والحالة تبقى تحت `hikari-theme` و`hikari-theme-mode` (`THEME_MODE_STORAGE_KEY`)؛ والقيم المطبَّقة تهبط كـ `<html data-theme>` و`<html data-mode>` زائد كتلة ورقة أنماط مُدارة من متغيرات CSS.

`initFontContext(options?)` هو نصف الخطوط: `useFontContext()` يعيد المراجع المشتركة الثلاثة (`sans` و`mono` و`reading`) مع مستويات كتابة وإعادة تعيين، والافتراضيات هي أطقم `HIKARI_FONT_SANS` و`HIKARI_FONT_MONO` و`HIKARI_FONT_READING` المُصدَّرة. والتجاوزات تبقى تحت `hikari-font-context` وتُطبَّق كـ `--font-sans` و`--font-mono` و`--font-reading` المضمّنة على `<html>` مع `data-font-context="on"`. وأدوار الرموز وقواعد CJK تنتمي إلى [Font Stacks](../guides/fonts.md)؛ وهذه الصفحة تملك الشكل التشغيلي وحده.

حالة الخلفية الجدارية هي الضلع الثالث لعائلة السمة: `initWallpaper(config)` يُقلع مراجع الوحدة (`useWallpaper` و`ensureWallpaperState` و`configureWallpaper`)، وسجل خلفيات سمات الخادم (`registerServerThemeWallpaper`)، وسجل الإعدادات المسبقة للمظلِّلات (`registerShaderPresets`)، وسجلَي مجموعات الرموز والزخرفة (`registerTokenGroup` و`registerThemeDecor` و`registerStandardThemeDecor`). وصفحات المكوّنات تملك الأسطح؛ والسياق هو الحالة المشتركة التي تقرؤها.

## مثال عملي: قراءة سمة المستند

البطاقة تقرأ حالة السمة الحيّة بلا تغييرها: `currentTheme` و`currentMode` و`effectiveMode` و`period` تأتي من المراجع المشتركة، وقائمة الإعدادات المسبقة هي الكائن نفسه الذي يقبل `setTheme` المعرّفات منه. و`currentTheme` البائتة في منتقي سمة ستظهر هنا فوراً، لأن البطاقة لا تحفظ نسخة محلية.

```hikari tsx
import { useTheme } from "@celestia-island/hikari";

export default {
  setup() {
    const theme = useTheme();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`theme=${theme.currentTheme.value} mode=${theme.currentMode.value} effective=${theme.effectiveMode.value}`}</p>
        <p>{`solar period=${theme.period.value} at ${theme.geo.value.lat}, ${theme.geo.value.lng}`}</p>
        <p>{`presets: ${Object.keys(theme.presets).join(", ")}`}</p>
        <p>{`custom themes: ${theme.customThemes.value.length}`}</p>
      </div>
    );
  },
};
```

البطاقة تعرض سمة هيكل التوثيق نفسه، لا عيّنة: فتغيير سمة الموقع من مفتاحها يعيد رسم السطر بـ `currentTheme` و`effectiveMode` الجديدين. ولا تنادي `setTheme` أو `setMode` أبداً؛ فتلك الكتابات تبقى في التخزين وتغيّر كل سطح في الصفحة.

## مثال عملي: قراءة سياق الخطوط

بطاقة الخطوط تقرأ المراجع المشتركة نفسها التي بذرها `initFontContext`، زائد الثوابت المدمجة الثلاثة، فيستطيع المضيف رؤية هل ما زالت الصفحة على الافتراضيات أم على تجاوز. وتغيير الطقم ملك إقلاع المضيف أو سطح إعدادات صريح؛ والبطاقة لا تنادي المستويات.

```hikari tsx
import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  useFontContext,
} from "@celestia-island/hikari";

export default {
  setup() {
    const fonts = useFontContext();
    const onDefaults = () =>
      fonts.sans.value === HIKARI_FONT_SANS &&
      fonts.mono.value === HIKARI_FONT_MONO &&
      fonts.reading.value === HIKARI_FONT_READING;
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p style={{ fontFamily: fonts.sans.value }}>{`sans: ${fonts.sans.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.mono.value }}>{`mono: ${fonts.mono.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.reading.value }}>{`reading: ${fonts.reading.value.slice(0, 48)}…`}</p>
        <p>{`Built-in stacks: ${String(onDefaults())}`}</p>
      </div>
    );
  },
};
```

كل سطر يرسم عائلته من المرجع المشترك، فالتجاوز المطبَّق عبر سطح إعدادات الخطوط يظهر في العيّنة المرسومة بلا إعادة تحميل.

## الجانب الآخر في Rust: ThemeProvider وفجوة use_theme

النظير في Rust هو `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`، مُعاد تصديره من جذر الـcrate. و`ThemeProviderProps` مُصدَّر من `hikari_components::theme` فقط، فيجب على السياج أن يستورده لكتابة البنية الحرفية: تنضمّ إلى خاصية `palette` (الافتراضية `"hikari"`) تجاوزات اختيارية لكل رمز (`primary` حتى `text_secondary`)، و`component_overrides`، و`direction`. والمزوّد يرسم غلاف `div.hk-theme-provider` يحمل `data-theme` و`dir` حول شجرته الفرعية. وcrate ثانية، `hikari-theme`، تشحن `ThemeProvider { initial_palette }` — وهو المزوّد المستقل الأقدم الموثّق في [نظام السمات](../system/theme.md)، لا مزوّد crate المكوّنات المعروض هنا.

```hikari rust
use hikari_components::theme::{ThemeProvider, ThemeProviderProps};

rsx! {
    ThemeProvider { palette: "tairitsu".to_string(),
        div { style: "display:grid;gap:8px;padding:12px",
            span { "ThemeProvider subtree" }
            span { "data-theme=tairitsu, dir=ltr" }
        }
    }
}
```

> **فجوة Rust.** `use_theme()` يُفزِع برسالة `ThemeContext not found` في بناء هذا الـcrate:
> فـ `ThemeProvider` يسجّل سياقه عبر `use_context_provider(move || ThemeContext { ... })`،
> والـprelude يسمّي `provide_context as use_context_provider`، وهو يخزّن الإغلاق تحت
> معرّف نوعه الخاص لا تحت `ThemeContext`. و`use_layout_direction()` ينحطّ إلى الافتراضي
> `ltr` بدل أن يُفزِع، لأنه يقرأ عبر `try_consume_context` ويرتدّ على `None`. لذلك يرسم
> السياج شجرة المزوّد ويترك القراءة خارجها؛ وتوصيل قراءة يحتاج إصلاح المزوّد أولاً.

## ما لا ينتمي هنا

هذه الصفحة سياق المستند التشغيلي في Vue. أما درس crate `hikari-theme` في Rust (الـ`ThemeProvider { initial_palette }` الأقدم)، وجداول متغيرات CSS الخاصة به، وشكل `ThemeContext`، فتقيم في [نظام السمات](../system/theme.md)، حيث يسبق مثال `initial_palette` أيضاً خاصية `palette` في crate المكوّنات؛ وقواعد رموز الخطوط وذيول CJK والأسماء البديلة للمساعدات تقيم في [Font Stacks](../guides/fonts.md)؛ وكل صفحة مكوّن لوحة أو منتقٍ تملك خصائصها وفتحاتها. والمكوّن لا ينادي `initTheme` (فهو نداء إقلاع)، ولا يكتب `data-theme` بيده، ولا يقرأ `hikari-theme` من التخزين بنفسه — سياق واحد، ومسار تطبيق واحد.

## الصفحات ذات الصلة

- [نظام السمات](../system/theme.md) — مزوّد crate `hikari-theme` في Rust ورموزه.
- [Font Stacks](../guides/fonts.md) — أدوار رموز الخطوط الثلاثة وقواعد CJK.
- [ThemeDecor](../components/theme-decor.md) — سطح سجل الزخرفة.
- [ColorSchemeEditor](../components/color-scheme-editor.md) — سطح تحرير السمة.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — سطح حالة الخلفية الجدارية.
- [ThemeToggle](../components/theme-toggle.md) — المفتاح الذي ينادي `setTheme`.
