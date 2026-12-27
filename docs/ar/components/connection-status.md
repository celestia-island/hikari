---
title: حالة الاتصال
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus حالة الاتصال

`HkConnectionStatus` هو تذييل الاتصال المتكامل: حبّة حالة تُعلن الوصلة، وإشارة مرور ثانية اختيارية لواجهة خلفية، والنطاقات الثلاثة لشريط حالة إداري (يسار، وسط، يمين). وهو يركّب `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar` كي لا يجمع المضيف التذييل نفسه يدوياً في كل واجهة.

والخاصية المهمة هي ما **لا** يفعله: لا يلمس الشبكة أبداً. فالمسبار محقون. وحين يوفّر أب `HK_CONNECTION_PROBE`، يُستخدم ذلك المسبار — و`retryNow` الخاص به — حرفياً؛ وبلا حقن يرسم الغلاف حالة مجهولة خاملة ولا يُصدر طلباً أبداً. ونصف صحة المحرّك الشكل نفسه: يوفّر المضيف مرجعاً لمغلّف `/api/health` عبر `HK_ENGINE_HEALTH`.

- ضوء حالة بلا إصدارات ولا مسبار ولا نطاقات هو `StatusPill`؛ والصف الواحد من أزواج مفتاح/قيمة هو `StatusRow`.
- صف إجراءات الصفحة هو [ActionBar](./action-bar.md)؛ وهذا المكوّن تذييل لا شريط أدوات.
- شكل Rust، `ConnectionStatus`، الغلاف نفسه والحقن **مُسطَّح إلى خصائص** — وهو اختلافه الأبرز، وهو موثَّق أدناه.

## الاستيراد

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

يصدّر برميل Vue المكوّن (وكذلك باسم `HConnectionStatus`) ومفتاحَي الحقن، فيستطيع المضيف توفير مصدر مسبار. وجانب Rust يحتاج `use` على مستوى الكتلة من `theme::` قبل كتابة المكوّن في `rsx!`: فـ `ConnectionStatus` ليس في جذر الحزمة، وتعداد مسباره `ConnectionStateInput` ليس في المقدمة كذلك — **كلاهما** من `hikari_components::theme`. أما `ConnectionStatusProps` و`ConnectionBackendStatus` فمن جذر الحزمة.

## النطاقات وضوء الواجهة الخلفية

`standalone` (افتراضياً `true`) يغلف النطاقات الثلاثة في `footer.s-status-bar` الخاص بالغلاف؛ و`standalone={false}` يعيد الجزء العاري، وهو ما تريده حين تدمج التذييل في نطاق يملكه المضيف أصلاً. وفي الداخل، يحمل النطاق الأيسر حبّة الحالة من `HkStatusBar` (مُمرَّرة بـ `standalone={false}`)، ثم وسم `backendStatus` الاختياري، ثم فتحة `left`. والنطاق الأوسط موجود دائماً وفارغ دائماً — فهو فاصل تستخدمه شبكة الورقة. والنطاق الأيمن يحمل فتحة `right`.

`backendStatus` هو `{ label, state }`، و`state` إحدى `ok` / `warn` / `error` / `unknown`. ويرسم `.s-status-bar-tag` بنقطة ملوّنة يأتي لونها من الحالة، والتسمية، وكلمة الحالة؛ والكلمات تأتي من `hikari::statusBar.backend.<state>` (OK / Degraded / Error / Unknown) كي لا يضطر مضيف محلي إلى تمريرها.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

اقرأ البطاقتين معاً يظهر اختلاف الصفحة الرئيسي فوراً. بطاقة TSX **لا تحصل على مسبار** — فلا شيء يوفّر `HK_CONNECTION_PROBE` في المعاينة — فالحبّة خاملة وتُظهر حالة الاستقرار المحايدة/المجهولة؛ ووسم الواجهة الخلفية بجانبها ما زال يُرسم، لأن ذلك النصف خاصية عادية. وبطاقة Rust تُخبَر بما كان المسبار سيقوله (`probe_state: ConnectionStateInput::Connected`، و`latency_ms: Some(12.0)`) فترسم الضوء المتصل وسطر زمن الاستجابة. **المكوّن نفسه، والمؤلف معكوس**: Vue تقرأ حالتها من مسبار محقون، وRust يأخذها ثلاث عشرة خاصية صريحة.

## اشتقاق الحالة وتجاوز الخمول

يطوي الجانبان حالات المسبار الخام الست نفسها (`connected`، و`degraded`، و`disconnected`، و`connecting`، و`reconnecting`، و`failed`) في أربع الحبّة (`connected`، و`degraded`، و`reconnecting`، و`disconnected`)، وكلاهما يعطي `idle` الكلمة الأخيرة. وحالة `degraded` حكم قائم بذاته لا نكهة من `disconnected`: فالرابط ما زال يجيب، فالحبّة صفراء ("اتصال متدهور") وليست حمراء أبداً — والأحمر محجوز لـ "لا يعمل أي ممر إطلاقاً". ويثبّت `idle` الضوء وسطر الحالة على حالة الاستقرار الرمادية المحايدة — "الغلاف حيّ، ولا جلسة بعد" — **مهما أبلغ المسبار**، لأن ذلك قول في الغلاف لا حكم على الوصلة. تضبطه أسطح المصادقة بلا جلسة؛ وأسطح ما بعد الدخول لا تفعل أبداً. وكل ما سواه — الإصدارات وصفوف المعلومات والإجراءات — يحتفظ بالتوصيل نفسه.

تُشتق *معلومات* الاتصال (الفئة والجودة وزمن الاستجابة والمنطقة وعدّادات إعادة المحاولة) ولا تُمرَّر على جانب Vue: يطوي `useConnectionInfo` الحالة، ويرجع إلى فئة نقل تدرك localhost (`?? (isLocalhostUrl() ? "local" : "ws")`)، ويشتق الجودة (حكم المسبار نفسه أولاً، ثم سلّم زمن الاستجابة المشترك، ثم جدول الفئات) وحكم التدهور (علم المسبار، أو الحالة نفسها، أو جودة ضعيفة)، ويعطي العدّادات قيماً افتراضية بـ `?? 0` / `?? 3` / `?? null`، ويبلّغ دائماً بقيمة `asn` فارغة، أي بلا قيمة أصلاً مهما أجاب المسبار. وينقل النظير تلك الخطوات دوالَّ خالصة — `connection_info`، و`connection_tier`، و`connection_quality`، و`connection_quality_from_latency`، و`connection_quality_derived`، و`connection_is_degraded`، و`connection_info_state`، و`connection_status` / `connection_status_with_probe`، و`connection_is_localhost`، و`connection_detect_region` — فيستطيع مضيف Rust إعادة إنتاج أي منها بدقة.

ويستحق حكم التدهور الجملة الإضافية، لأنه الحالة التي يراها المشغّل أكثر من غيرها، والتي لا ينبغي أن يصنّفها المسبار بنفسه: فالغلاف يرسم التدهور عندما تكون حالة المسبار `degraded`، أو عندما يعلّم مسبار متصل `degraded: true` (فاز ممر احتياطي بالسباق)، أو عندما تكون الجودة المشتقة `poor`. والمسبار الذي لا يعرف إلا زمن الذهاب والإياب يترك الحكمين فارغين ويجيب السلّم المشترك — `<= 120ms` ممتاز، و`<= 350ms` جيد، و`<= 900ms` مقبول، وما فوق ذلك ضعيف — وهو السلّم نفسه الذي يركبه حبر شريحة زمن الاستجابة في شريط الحالة.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

ويأخذ النظير الحقائق الثلاث نفسها كخصائص — `probe_state: ConnectionStateInput::Degraded`، و`degraded: bool`، و`quality: Option<String>` — ويطويها بـ `connection_status_with_probe`، فيعيد مضيف Rust الضوء الأصفر دون أن يملك كائن مسبار.

طبقة صحة المحرّك هي الموضع الوحيد الذي يفوز فيه الخادم على التخمين المحلي: فـ `region` غير الفارغة وغير المساوية لقيمة الخادم المجهولة `"XX"` تستبدل المنطقة المكتشفة، و`asn` غير الفارغة تستبدل المحلية. ذلك هو `merge_engine_network` في النظير، و`mergedInfo` المحسوب في Vue.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `ConnectionStatus`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

هذا هو الزوج الذي يثبت التجاوز. بطاقة Rust تُعطى مسباراً *يعيد الاتصال* مع عدّاد تنازلي حي لإعادة المحاولة — وترسم الضوء المحايد الخامل نفسه الذي تُظهره بطاقة TSX، لأن `idle` يفوز على المسبار على الجانبين. اضبط `idle: false` في النظير تظهر عدّادات إعادة المحاولة تلك؛ وذلك المنطقي الواحد هو الفرق بين "جاهز لتسجيل الدخول" و"نحن نحاول مرة أخرى".

## الاختلافات

- **الحقن → الخصائص.** يصير `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` خصائص صريحة في النظير (`probe_state`، و`transport_tier`، و`latency_ms`، و`degraded`، و`quality`، و`attempt_number`، و`retry_total`، و`countdown`، و`engine_version`، و`engine_build_hash`، و`engine_region`، و`engine_asn`، و`locale`، و`localhost`، و`on_retry`)، وقيمها الافتراضية هي المسبار الخامل حرفياً. لا بحث في السياق، ولا جلب، أبداً.
- **غرابة محفوظة حرفياً.** يمرّر غلاف Vue `attemptNumber` كـ `retryCount` الخاص بخطّاف المعلومات كذلك (فـ `ProbeResult.retryCount` هو الاسم البديل المهجور). ويعيد النظير إنتاج ذلك التوصيل — `retry_count: Some(props.attempt_number)` — فيرى المضيف الذي يقرأ عدّاد إعادة المحاولة العدد نفسه على الجانبين.
- **حقيقتا مضيف تصيران خاصيتين.** تقرأ `detectRegion()` قيمة `navigator.language` وتقرأ `isLocalhostUrl()` قيمة `window.location.hostname` في Vue؛ ومضيف wasip2 لا يملك أيّاً منهما، فيأخذ النظير `locale` (افتراضياً `"en"`) و`localhost` (افتراضياً `false`).
- **شكل طبقة الشبكة.** تدمج Vue كائن `network` حين يحمله مغلّف الصحة؛ ويأخذ النظير `engine_region` / `engine_asn` خاصيتين اختياريتين، ووجود أيّ منهما يعني أن كائن الشبكة كان موجوداً. وكائن شبكة بلا حقلَيه لا يدمج شيئاً أصلاً، فالتائج متطابقة.
- **[D] `inlineVersions` في Vue وحدها.** يملك `HkStatusBar` خيار النمط المدمج لإبقاء صفوف الإصدار مضمّنة تحت 1024px؛ ويمرّره `HkConnectionStatus`، لكن `ConnectionStatusProps` في النظير لا حقل كهذا فيه ونداء `StatusBar` عنده لا يمرّره. فتذييل Rust في النمط المدمج يطوي الإصدارات كالافتراضي مهما أراد المضيف.
- **[D] مفاتيح i18n.** كلمات الواجهة الخلفية تُقرأ `components.hk.statusBar.backend.{ok,warn,error,unknown}` في Rust مقابل `hikari::statusBar.backend.*` في Vue، بالاحتياطات الإنجليزية نفسها (OK / Degraded / Error / Unknown).
- **التقادم.** يقرأ غلاف Vue مخزن حداثة بيانات الصفحة (`useDataFreshness`) ويمرّر `dataStatus` وممرات التقادم، فتصفرّ الحبّة حين يتأخر ممر استقصاء. والنظير لا مخزن له ولا يحاكي شيئاً من ذلك — فتذييل Rust يبلّغ عن الوصلة لا عن بيانات الصفحة.

## إمكانية الوصول

- حبّة الحالة أداة حقيقية لا زخرفة: فوسمها `<span role="button" tabindex="0">` يفتح منبثقة التفاصيل. وتعامل Enter وSpace بنفسها (بـ `preventDefault`)، فالحبّة كلها بلوغة من لوحة المفاتيح وقابلة للتشغيل.
- في النمط `compact` تنطوي الحبّة إلى النقطة وتأخذ `aria-label` يفصّل الحالة والإصدارين؛ وفي النمط الكامل تكون التسميات نصاً مرئياً، فلا يُضاف `aria-label` ويأتي الاسم من المحتوى. وذلك الاسم هو الكلمة نفسها التي يستخدمها سطر الحالة المرئي، فالرابط المتدهور يُعلَن "اتصال متدهور" — لا متصلاً أبداً ولا منقطعاً أبداً. وهذا الفصل هو ما يمنع الشكل المنطوي من أن يصير زراً بلا اسم.
- نقطة الواجهة الخلفية تحمل حالتها **باللون وحده** — فعنصر النقطة لا `aria-hidden` له، لكن لا نص له كذلك، وكلمة الحالة تجلس بجانبه في `.s-status-bar-tag-value`، فتُقرأ الإعلان "Backend, Degraded" بدل الاعتماد على درجة اللون. أبقِ `label` قصيرة وستؤدي كلمة الحالة العمل.
- النطاق الأوسط `<div>` فارغ بلا دور وبلا محتوى؛ وهو فاصل شبكة صرف ولا يسهم في شجرة إمكانية الوصول.
- تُمرَّر فتحات `left` و`right` و`actions` كما هي — فالأسماء والأدوار وترتيب التركيز كلها من ما يضعه المضيف بداخلها. وفتحة `actions` تسير على الحافة اليمنى لصف الحالة، وهي أداة الاستعادة الوحيدة في المنبثقة بعد تقاعد زر إعادة المحاولة المسمّى.
- حين يكون الاستقصاء منقطعاً ولم يوصل المضيف أي إجراء، ترسم المنبثقة سطر "Click to Retry" بـ `role="button" tabindex="0"` يعالج Enter وSpace — فمسار إعادة المحاولة موجود حتى بلا فتحة من المضيف.
- تجاوز الخمول يغيّر الإعلان لا الطلاء فقط: فالغلاف الخامل يقول إنه خامل حتى ومسبار يعيد الاتصال، وهو مقصد الخاصية، ويُقرأ صحيحاً لمستخدم قارئ الشاشة.

## المكوّنات ذات الصلة

- [ActionBar](./action-bar.md) — الحاوية الأخرى من `theme::` في هذه الطبقة: صف إجراءات لا تذييل حالة.
