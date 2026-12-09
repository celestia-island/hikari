---
title: محرر موقع الشمس
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor محرر موقع الشمس

`HkSolarLocationEditor` هو حوار استراتيجية موقع النهار، مستخرَجاً من متن [SolarLocationSetting](./solar-location-setting.md) ليستطيع أي مضيف فتحه من أداته الخاصة. وهو ينتمي إلى المركَّب theme-toggle: فخيار التلقائي في اللوحة وبطاقة الإعدادات ينتهي كلاهما هنا.

يصوغ الحوار استراتيجية — شريط مقسَّم: Clock / Globe / MapPin — ويعلن مبدأ تلك الاستراتيجية في سطر واحد تحت الشريط، ويتبعه، في الدرجتين غير اليدويتين، بقراءة القيمة المكتشَفة. وزر OK يطبّق المسودة، ويحدّث ساعة السمة، ويُغلق، ويُطلق `applied`.

والنصفان كلاهما يُشحن: فـ `SolarLocationEditor` في crate الخاص بـ Rust مدخل مستقل إلى جانب نظير [SolarLocationSetting](./solar-location-setting.md)، والاثنان يلفّان **متن محرر واحد** — فالبطاقة تطويه في حوارها، والمدخل يُركّب الحوار نفسه بعرض `sm`. والنصف الخاص بـ Rust مقيَّد كما كل نظير هنا: فالمسودة (الاستراتيجية، والمنطقة، ونصف الكرة) وقراءة القيمة المكتشَفة والإحداثيات المحلولة تصل كخصائص، ولحظتا emit في Vue تخرجان كـ `on_close` (`update:modelValue(false)`) و`on_apply` (`applied` حاملةً الاستراتيجية الممسودة). والقراءة يغذّيها المضيف لا يشتقّها المكوّن — فسبر عنوان IP ومطابقة zone→band شأنان من شؤون المحرّك لا يحملهما هذا الـ crate.

### متى يُستخدم

- افتحه من خيار التلقائي في اللوحة (`solarEditor` في [ThemePanelContent](./theme-panel-content.md)) أو من زر Edit في البطاقة ([SolarLocationSetting](./solar-location-setting.md))؛ وركّبه مباشرةً عندما لا يناسب أي من نقطتي الدخول.
- وخلافاً للبطاقة، لا يحمل المحرر **أي بوابة للنمط التلقائي** — فبوابة الأداة (رمادية أو مخفية) شأن المضيف، لأن هذا المكوّن هو سطح التحرير نفسه.

## الاستيراد

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

اسم التصدير المرئي هو `HkSolarLocationEditor`، ويكتبه الـ barrel أيضاً `HSolarLocationEditor`. و`modelValue` تدفع حالة الفتح؛ و`update:modelValue` تُبلِّغ بإغلاق من أي مسار، و`applied` تحمل الاستراتيجية التي اعتُمدت.

## شريط الاستراتيجية وسطر المبدأ

الشريط هو `HkTabs` المقسَّم في النمط الكتلي، بثلاثة خيارات: timezone (رمز ساعة)، وip (رمز كرة أرضية)، وmanual (رمز علامة خريطة). واختيار واحد يغيّر **المسودة** وحدها — فلا شيء يُطبَّق قبل OK. وسطر المبدأ تحت الشريط يتبدّل مع المسودة، فيقول الحوار دائماً ما ستفعله الاستراتيجية المختارة لا ما تفعله الاستراتيجية الحالية أصلاً.

والحوار كله نافذة بعرض `sm` عنوانها "موقع الساعة الشمسية"، مع تذييل Cancel / Apply. فـ Cancel تُغلق دون تطبيق وتُسقط المسودة؛ والفتح التالي يبذرها من جديد.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## قراءة القيمة المكتشَفة

في درجة **timezone** تُظهر القراءة معرّف منطقة الجهاز، بالإضافة، عندما يكون إزاحة المنطقة القياسية بالساعات الكاملة أحد قطاعات العجلة الأربعة والعشرين، إلى اسم النطاق المترجم ومدنه المثالية؛ أما المناطق خارج تلك العجلة — مناطق نصف الساعة مثل `Asia/Kolkata`، أو مناطق الساعات الكاملة مثل `Pacific/Apia` عند +13 — فترجع إلى إزاحة UTC الدقيقة (`UTC+05:30`، `UTC`) بدل أن تُسمَّى أقرب نطاق. وذلك الرجوع اختيار صواب بالقصد، لا اقتطاع.

وفي درجة **ip** يسبر الحوار المحرّك عند دخول التبويب ويُبلِّغ بالحقول التي أعادها البحث فعلاً فقط: عنوان IP، والمصدر (source)، والنظام المستقل، والمنظمة، وسلسلة منطقة، والمنطقة الزمنية لعنوان IP. ويسمّي صف المصدر **أي مصدر بحث مسجَّل أجاب** — وهو معرّف مدخل السجل الذي يطبعه المسح، لا سلسلة المورّد الواردة في جسم الاستجابة — ويرافق كل قراءة ينتجها المسح، لأن المسح يطبع معرّف المدخل الذي أجاب. ولا يخلو من هذا الصف إلا مضيف لم يسجّل **أي** مصدر بحث إطلاقاً: حينها يختصر السبر الطريق إلى حالة غير المهيّأة بدل أن يبني قراءة. و**السبر الأول** الفاشل يُظهر سطر الإخفاق؛ أما **التحديث** الفاشل فيُبقي آخر القيم المعروفة ويقول ذلك، بدل أن يناقضها. وما دام سبر جارياً يُظهر الصف مؤشر انشغال مدمجاً، ويركب الجملة المعلَّقة عقدة مخفية بصرياً، فتبقى المنطقة تعلن ما يحدث دون أن يتردّد النص ظهوراً وغياباً.

وكل قيمة حبّة نسخ: انقر لتنسخ، والتحويم يقول ذلك. والمعرّفات التقنية (معرّفات المناطق، وعناوين IP، وASNs) تستخدم الوجه الأحادي العرض؛ والقيم النثرية الطويلة (قوائم المدن، وسلاسل المناطق) تُعرض حبّة تلتفّ بلطف بدل حبّة دوائية.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## مدخل Rust

يُركّب نظير Rust السطح نفسه من الخصائص: فـ `open` هو `modelValue` في Vue، و`draft_strategy` / `draft_time_zone` / `draft_hemisphere` هي المراجع المبذورة، و`detected` / `resolved_geo` تحملان القراءات. وزر Cancel وعلامة ✕ في الحوار يُطلقان `on_close`؛ وزر Apply يُطلق `on_close` أولاً ثم `on_apply` بالاستراتيجية الممسودة — وهو ترتيب Vue نفسه (`update:modelValue(false)` ثم `applied`).

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## اللوحة اليدوية: الكرة الأرضية ونصف الكرة

تستبدل الدرجة اليدوية القراءة بمنتقي الكرة الأرضية IANA — أربعة وعشرون قطاعاً زمنياً متساوياً على كرة صفائح عالمية دوّارة بلا حدود، مع قراءة دائمة في أعلى الوسط — بالإضافة إلى مجموعة مقسَّمة صريحة لنصف الكرة. وتُحمَّل الكرة كسولاً: فلا تدخل كرة Three.js ولوحتها رسمَ الحزمة إلا عندما يفتح المضيف اللوحة اليدوية فعلاً.

**ولا يُستنتج نصف الكرة من المنطقة أبداً.** فاختيار منطقة ينقل المنطقة وحدها؛ ويبقى نصف الكرة اختيار المستخدم الصريح، وقيمته الافتراضية الشمالية. وتحت الزوج سطر إحداثيات محلولة يحسبه المحلِّل نفسه الذي يغذّي به المحرّك ساعة الشمس، فخط العرض وخط الطول الذي يقرأه المستخدم هنا هما الرقمان اللذان يدفعان السمة.

والتطبيق يستدعي المحرّك بترتيب ثابت: يُخزَّن الموقع اليدوي في الدرجة اليدوية وحدها، ثم تُضبط الاستراتيجية، ثم تعيد `refreshThemeClock()` الحل، ثم يُغلق الحوار وتُطلق `applied`. وضابطات القيم تُسقط ذاكرة المحرّك المؤقتة لكنها لا تعيد الحل بذاتها، ولهذا يكون التحديث الصريح جزءاً من المكوّن لا من عمل المضيف.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**الخصائص** — `SolarLocationEditor`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## إمكانية الوصول

- الحوار حوار مسمّى ("موقع الساعة الشمسية")؛ ويحمل شريط الاستراتيجية داخله `ariaLabel` = العنوان نفسه، فلا تكون مجموعة الدوائر أبداً مجموعة بلا اسم داخل منبثقة مسمّاة.
- الشريط `radiogroup` من أزرار `radio` بـ `aria-checked` وفهرس تبويب متجول، فالاستراتيجيات الثلاث محطة Tab واحدة يُوصل إليها بمفاتيح الأسهم — وهو العقد نفسه الذي يتبعه كل شريط مقسَّم آخر في المكتبة.
- صف السبر الجاري `role="status"` مع `aria-live="polite"`: فمؤشر الانشغال زخرفي، والجملة التي يشرح بها مخفية بصرياً لا غائبة، فيُخبَر مستخدم قارئ الشاشة بأن السبر جارٍ ثم يُخبَر بنتيجته.
- سطر الإخفاق نص مرئي بجانب زر "Retry" حقيقي، فمسار التعافي قابل للوصول دون قراءة منطقة الحالة.
- تُعلن حبّات النسخ نيّة نسخ عبر نص التحويم الخاص بها وهي أزرار حقيقية؛ ونسختا الخط الأحادي والالتفاف تغيّران الوجه فقط، لا الدلالات.
- مجموعة نصف الكرة شريط مقسَّم مسمّى ("Hemisphere")، وسطر الإحداثيات المحلولة نثر عادي — فهو قراءة لا عنصر تحكم، ولا يحمل دوراً.
- منتقي الكرة سطح ثلاثي الأبعاد تفاعلي؛ وهو أداة مؤشر داخل اللوحة اليدوية، والمنطقة التي يكتبها هي القيمة نفسها التي تكتبها قائمة مناطق معرَّبة، فالمضيف الذي يحتاج مساراً بلوحة المفاتيح وحده عليه أن يوفّر قائمته بدل الاعتماد على الكرة.

## المكوّنات ذات الصلة

- [SolarLocationSetting](./solar-location-setting.md) — بطاقة الإعدادات التي يفتح زر Edit فيها هذا الحوار، والطريق الوحيد للمضيفين الذين لا يرسمون لوحة السمة.
