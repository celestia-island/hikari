---
title: زخرفة السمة
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor زخرفة السمة

`HkThemeDecor` يحلّ **فتحة** زخرفة وفق السمة المحيطة ويرسم ما سجّلته تلك السمة — أو بديل `"*"`، أو أرضية hikari المدمجة — ولا شيء أكثر. وعقده كله *محتوى، لا توضيع أبداً*: فهو **لا يرسم عنصر غلاف** (فجذر المكوّن المحلول هو العقدة التي يراها تخطيطك) ولا يضبط `position` خاصة به أبداً.

- فاستخدمه عندما يكون في صفحة فجوة محتواها قرار سمة — درج حالة في تذييل، أو عنصر نائب قسم، أو خلفية — فتعبّئها السمة دون أن يستورد المضيف أدوات كل سمة.
- و`size` تُمرَّر **فقط** إلى زخرفة تعلن خاصية `size`؛ والسلّم سلّم العقد (`xs` / `sm` / `md` / `lg`)، ودرج السمة الافتراضية ينفّذ `sm` / `md` / `lg` وحده.
- والفتحة غير المسجّلة لا ترسم شيئاً إطلاقاً — لا عنصراً نائباً ولا خطأً. فـ "هذه السمة بلا درج" حالة مشروعة، وصامتة. لكن الأدنى المدمج في hikari يسجّل `placeholder.screen` و`placeholder.section` و`empty` و`divider` و`emergency.icon` (رمز شريط الطوارئ — انظر [EmergencyAlert](./emergency-alert.md)). كما يرسم الشريط هذا الرمز كسقف احتياطي، فيظهر حتى من دون `initTheme()`.
- وخلفية تغطّي الصفحة هي [WallpaperBackdrop](./wallpaper-backdrop.md)، وهي نفسها المكوّن الذي يسجّله المضيفون على فتحة `backdrop`.

## الاستيراد

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

`ThemeDecor` في Rust يعيش في **`theme::`** لا في جذر الـ crate، فالاسم العاري ليس في نطاق الـ prelude — فـ `rsx! { ThemeDecor { … } }` وحدها تفشل بـ ``cannot find function `ThemeDecor` in this scope`` (E0425). وقد تُرجمت أربع كتابات على هذه الشجرة:

| الكتابة | النتيجة |
| --- | --- |
| `rsx! { ThemeDecor { … } }` بglob الـ crate والـ prelude وحدهما | **يفشل** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **يفشل** — `error: unexpected token` (فوسم `rsx!` معرّف لا مسار أبداً) |
| `use hikari_components::theme::ThemeDecor;` ثم `rsx! { ThemeDecor { … } }` | **يترجم** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` ثم الوسم العاري | **يترجم** |

والشكلان العاملان استيرادان مسمّيان يوضعان **قبل** تعبير `rsx!`، في الكتلة نفسها. وشكل المسار الفرعي (`theme::theme_decor::…`) هو ما تستخدمه الأمثلة أدناه لأنه الوحدة التي يعيش فيها العنصران فعلاً وهو يجلب `ThemeDecorRecord` معه.

## السجل وترتيب الحل وما يتلقاه `render`

وعلى جانب Rust يكون التسجيل `ThemeDecorRecord` — فالمضيف يملك السجل ويمرّره خاصيةً، فالمكوّن نفسه خالص:

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

الحل سلّم من ثلاث درجات وتبقى الدرجات متمايزة: معرّف السمة **المطابق** أولاً، ثم البديل `"*"`، ثم أرضية `builtin`. ولا شيء في الفتحة إطلاقاً يُحلّ إلى لا شيء. و`render` من النوع `Callback<Option<String>, Element>`: يستقبل **الحجم الممرَّر الفعّال**، وتركيب الخصائص (الافتراضيات المسجّلة مدمجةً بتجاوزات المضيف) يحدث داخله — وهو ما يحفظ قاعدة الأسبقية في Vue: "حجم `size` صريح ينزل فقط عندما يعلن الهدف واحداً".

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

الزخرفة الثانية هي درجة البديل تؤدي عملها: فـ `theme_id: "day"` لا تطابق أي سجل مطابق، فتُحلّ العنصر النائب `"*"` بدلاً منه. و`declares_size` فيها `false`، ولهذا لا يرشح `size` المسقط من المضيف إلى عقدة DOM أبداً.

## الحجم والتجاوزات والمحوران التفاعليان

`decorProps` في Vue تجاوزات مضيف تغلب الافتراضيات المسجّلة. وتفاعلها مع `size` يعتمد على الهدف: فعندما **تعلن** الزخرفة خاصية `size` يفوز `size` الصريح ويُتجاهل `decorProps.size`؛ وعندما **لا** تعلنها يُسقط `size` الصريح ويُمرَّر `decorProps` كما هو — فمفتاح `size` داخل `decorProps` ينزل على عقدة DOM الهدف عبر تمرير السمات في Vue، خلافاً للخاصية. ويحفظ نظير Rust الأسبقية نفسها، بـ `declares_size` على السجل بديلاً عن استبطان Vue (`declaresSize`).

والحل تفاعلي على المحورين في Vue: فتبديل `useTheme().currentTheme` يعيد الحل في موضعه، وتسجيل يصل بعد أول عرض يعيد الحل أيضاً (`themeDecorVersion`). ولا يُعاد تركيب العنصر إلا عندما تُحلّ السمة الجديدة إلى مكوّن مختلف، وهو قاعدة نوع vnode في Vue نفسها لا شيء يضيفه هذا المكوّن.

**[D]** ونظير Rust بلا تفاعلية إطلاقاً: فتبديل السمة أو تسجيل متأخر يعيد الحل لأن **المضيف يعيد العرض بخصائص جديدة**. وذلك الاختلاف الموثَّق، وهو السبب في أن السجل خاصية صريحة هناك.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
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
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**الخصائص** — `ThemeDecor`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

البطاقة الثانية هي عقد الفتحة الفارغة في سطر واحد: فالفتحة تُحلّ إلى لا شيء ويعيد المكوّن vnode فارغاً، فينطوي صف الشبكة بدل ترك فجوة.

## إمكانية الوصول

- المكوّن لا يرسم عنصراً خاصاً به، فلا يُسهم بدور ولا اسم ولا علامة معمارية — فما تراه التقنيات المساعِدة هو الزخرفة المحلولة أياً كانت. والزخرفة التي تحتاج اسماً يمكن الوصول إليه يجب أن تحمله بنفسها.
- والفتحة غير المسجّلة لا ترسم شيئاً: فلا عنصر نائب "درج فارغ" يُعلَن، ولا خطأ يُلتقط. والمضيف الذي يجب أن يُظهر شيئاً آخر يمرّر مكوّن `fallback` إلى HkThemeDecor، فيُرسم داخل الفتحة حين لا يكون شيء مسجّلاً (شريط الطوارئ يفعل هذا برمز أرضه).
- و`size` تُمرَّر فقط إلى زخرفة تعلن الخاصية، فزخرفة حجمها خاطئ لا تتلقى سمة `size="md"` شاردة على عقدة DOM — وهو الشيء الوحيد القريب من إمكانية الوصول الذي تشتريه قاعدة التمرير.
- وفتحة `backdrop` حيث تسجّل [WallpaperBackdrop](./wallpaper-backdrop.md)، وذلك المكوّن يعلّم جذره `aria-hidden="true"`؛ والزخرفة المسجّلة على أي فتحة أخرى مسؤولية المضيف في إخفائها أو تسميتها.
- والزخرفة المسجّلة على فتحة `backdrop` يجب ألا تُركَّب داخل سلف محوَّل أو مُرشَّح، لأنها طبقة مثبَّتة على منفذ العرض.

## المكوّنات ذات الصلة

- [WallpaperBackdrop](./wallpaper-backdrop.md) — المُنصِّب المشحون على فتحة `backdrop`، والزخرفة الوحيدة التي تتوقّع hikari من المضيف تسجيلها صراحةً.
