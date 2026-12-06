---
title: إعداد موقع الشمس
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting إعداد موقع الشمس

`HkSolarLocationSetting` بطاقة موقع ضوء النهار: بطاقة معتمدة واحدة يسمّي متنها الاستراتيجية التي تتبعها ساعة الشمس حالياً، مع ملخّص حيّ وزر تعديل أيقوني وحيد يفتح [SolarLocationEditor](./solar-location-editor.md). وهي تنتمي إلى مركّب مفتاح السمة لأن تنسيق hikari المدفوع بالشمس يحلّ موقعاً جغرافياً عبر استراتيجية يراها المستخدم ويغيّرها.

وسلّم الاستراتيجية ثلاث درجات، والبطاقة تسمّي المعمول بها: **timezone** (الافتراضية، بلا إنترنت كلياً — فخط الطول مشتق من منطقة IANA للجهاز، بلا طلب وبلا طلب إذن)، و**ip** (السلسلة المتتالية الكلاسيكية على الويب: تحديد موقع المتصفح الممنوح أصلاً ← بحث IP ← تقدير بالمنطقة الزمنية)، و**manual** (منطقة IANA منتقاة صراحةً مع نصف كرة).

### متى تستخدمها

- فسقطها في أسفل صفحة إعدادات عندما يريد المضيف أن تكون ساعة الشمس مرئية وقابلة للتحرير؛ فالبطاقة مع حوار المحرر تغطيان التفاعل كله.
- وعندما يريد المضيف المدخل راكباً شريط الأوضاع بدلاً منها — وهو الشكل الذي تستخدمه لوحة السمة — فمرّر `solarEditor` إلى [ThemePanelContent](./theme-panel-content.md) وتجاوز هذه البطاقة.
- وهي جزء أعمال عام، لا عنصر تحكم في نموذج: فهي تقرأ حالة السمة بنفسها في Vue، فسقوطها تحت مفتاح وضع لا يحتاج توصيلاً.

## الاستيراد

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

المكوّن في Rust عند جذر الـ crate مع أنواع قيمه — وهذه الصفحة الوحيدة في مركّب مفتاح السمة التي لا تحتاج استيراداً من `theme::`، لأن `SolarLocationSetting` تعيش في `layout` لا في `theme`. و`SolarLocationSettingProps` في الـ prelude أيضاً، فالسطران أعلاه هما السطران المعتادان.

والتعدادات الأربعة التي يسمّيها المضيف مباشرةً هي `SolarLocationStrategy` (`Timezone` / `Ip` / `Manual`)، و`SolarHemisphere` (`North` / `South`)، و`SolarManualLocation`، و`SolarGeo`؛ ولكل استراتيجية أيضاً `token()` تعيد سلسلة الاتحاد التي تحفظها Vue (`"timezone"`، و`"ip"`، و`"manual"`)، وهي أيضاً سمة `data-strategy` التي تكتبها البطاقة.

## سطر الملخّص وأيقونات الاستراتيجية

المتن صف واحد: رمز، ونص الملخّص، وإجراء تعديل. ويتبع الرمز الاستراتيجية — ساعة للـ timezone، وكرة أرضية للـ IP، ودبّوس خريطة للـ manual — و`aria-hidden`، لأن نص الملخّص يقول الشيء نفسه أصلاً.

وللملخّص أشكال ثابتة ليُقرأ بانتظام: `Auto · By time zone`، أو `Auto · IP location`، أو `Manual · {zone} · {hemisphere}`. فالدرجة اليدوية وحدها تثبّت منطقة معيّنة في السطر؛ أما منطقة الجهاز في درجة timezone فتعيش في قراءة القيمة المكتشفة داخل المحرر، فالبطاقة لا تكرّرها.

و`title` تتجاوز ترويسة البطاقة؛ و**السلسلة الفارغة** تخفي الترويسة كلياً، لمضيفين يضعون تسمية قسمهم فوق البطاقة.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## أداة التعديل وبوابة الوضع التلقائي

التعديل زر أيقونة شبح معتاد عند الحجم 28 يحمل رمز قلم — لا حبّة نص. وهو مبوَّب على الوضع التلقائي: فساعة الشمس لا تقود السمة إلا عندما يكون الوضع `system`، ففي وضع فاتح أو داكن يدوي يكون الزر معطَّلاً ومعتَّماً.

والبوابة مشروحة مرتين، بالقصد. فالغلاف يملك `title` الأصلية، لأن الزر المعطَّل لا يتلقى أحداث مؤشر ولا يُظهر تلميحاً أبداً؛ والجملة نفسها ("Switch to Auto mode to change the daylight location") تركب span مخفي بصرياً يشير إليه الزر عبر `aria-describedby`، لأن عنصر تحكم معطَّلاً أصلياً غير قابل للتركيز، ومستخدم لوحة المفاتيح لن يعرف السبب في غير ذلك أبداً.

`[D]` تشتقّ Vue البوابة بنفسها من `useTheme().currentMode`، فالبطاقة لا تحتاج توصيلاً. ونظير Rust بلا محرّك سمة ويأخذ `editor_disabled` خاصيةً؛ ومضيف يغذّيه بـ `current_mode != System` يعيد إنتاج سلوك Vue بالضبط.

`[D]` ومعرّف span السبب ثابت (`hk-solar-edit-reason`) على جانب Rust، بينما توزّع Vue معرّفاً بعدّاد لكل نسخة فلا تتصادم صفحة ببطاقتين. ومضيف Rust يركّب بطاقات عدة عليه أن يحصر معرّفاته بنفسه.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## المحرر الذي تفتحه، وحدّ المحرّك

ضغط التعديل يفتح [SolarLocationEditor](./solar-location-editor.md) حواراً صغيراً. وهو يعيد بذر مسوّدة من المحرّك في كل فتح، فالمضيف الذي يُبقي الاثنين مركَّبين ينال مسوّدة جديدة في كل زيارة. وعند التطبيق يستدعي المحرر دوال الضبط في المحرّك، ويحدّث ساعة السمة، ويُغلق ويُطلق `applied` — وهي التي تعيد هذه البطاقة إطلاقها. والمحرر المستقل لا يحمل بوابة وضع تلقائي: فتبويب *الأداة* قرار المضيف، وهذه البطاقة هي المضيف المبوِّب.

`[D]` والمحرّك غير منعكس إطلاقاً. فبطاقة Rust تأخذ الاستراتيجية والتثبيت اليدوي المخزَّن ومعرّف منطقة النظام كخصائص، وتصل قراءة القيمة المكتشفة في المحرر جاهزةً كخاصية `detected`؛ والمضيف يملك فحص IP وإعادة محاولته. ونتيجة واحدة تستحق الذكر: فالـ crate يرسم كتلة القراءة لأي **استراتيجية مسوّدة** عندما تكون `detected` هي `Some`، بما في ذلك manual — حيث تخفيها Vue دائماً. وعلى المضيف المنعكس لـ Vue أن يمرّر `None` للمسوّدة اليدوية.

`[D]` وعند التطبيق تستدعي Vue أيضاً `refreshThemeClock()`. ولا نداء كذلك على جانب Rust؛ فالمضيف يطبّق الاستراتيجية المسوّدة عبر `on_apply` ويحدّث ساعته بنفسه.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**الخصائص** — `SolarLocationSetting`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## إمكانية الوصول

- عنصر تحكم التعديل `<button>` حقيقي باسمه الذي يمكن الوصول إليه "Edit"؛ وحالته المعطَّلة أصلية (`disabled`)، فيُزال أيضاً من ترتيب التبويب — ولهذا بالضبط يجب أن يوجد الشرح في مكان آخر.
- وذلك الشرح متاح على قناتين: `title` على span الغلاف لمستخدمي المؤشر، وعقدة نص مخفية بصرياً تشير إليها `aria-describedby` لمستخدمي لوحة المفاتيح والتقنيات المساعِدة. والقناة الثانية هي المهمة؛ ومضيف يعيد تنسيق البطاقة يجب أن يحفظ العقدة المشار إليها في DOM.
- ورمز الملخّص `aria-hidden`، فيعلن الصف كلمات الاستراتيجية مرة واحدة بدل أن يعنها صورة بلا اسم أيضاً.
- وترويسة البطاقة عنوان بطاقة حقيقي (`h3` داخل ترويسة البطاقة) عند ظهورها؛ ومع `title=""` لا عنوان إطلاقاً، فتصير تسمية القسم المحيط العنوان الوحيد — وهو الاستخدام المقصود لتلك الخاصية.
- والحوار الذي تفتحه حوار مسمّى بتذييل إلغاء / تطبيق؛ وحقائق إمكانية الوصول الخاصة به (شريط الاستراتيجية المقسَّم، وشارات القيمة المكتشفة القابلة للنسخ، ومنطقة حالة الفحص) تنتمي إلى [SolarLocationEditor](./solar-location-editor.md). وتلك الصفحة توثّق جانب Vue وحده؛ ونظير هذه البطاقة في Rust يضمّن حواراً منعكساً سلوك تركيزه سلوك الإطار، بلا مصيدة تركيز.

## المكوّنات ذات الصلة

- [SolarLocationEditor](./solar-location-editor.md) — حوار الاستراتيجية الذي تفتحه هذه البطاقة، والسطح الذي يُركَّب مباشرةً عندما يملك المضيف مدخله الخاص.
