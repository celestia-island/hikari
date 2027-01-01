---
title: شريط الحالة
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar شريط الحالة

`HkStatusBar` هي حبّة الحالة في نطاق التذييل: نقطة إشارة مرور، وإصدار اللوحة المقدَّم، و(اختياراً) إصدار المحرّك، مع بطاقة تفاصيل عند الطلب تسرد حالة الرابط وزمن الاستجابة، وتحت ملّي ثانية الزمن سطراً ثانياً يسمّي طبقة البروتوكول ومنطقة الشبكة ورقم AS، بالإضافة إلى تقدم إعادة المحاولة وأي صفوف إضافية يضيفها المضيف. وهي الشريط الذي يخبر مشغّل طرفية أهذا الشيء الذي ينظر إليه ما زال يتكلم مع الشيء وراءه.

- استخدمه كفتحة `footer` في [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) — نطاق ثابت محجوز في أسفل الإطار — أو كحبّة عارية داخل نطاق يملكه المضيف أصلاً (`standalone={false}`).
- ويطوي `compact` الحبّة إلى النقطة وحدها للهواتف والتذييلات الضيّقة؛ فتركب الحالة الاسم الذي يمكن الوصول إليه وتنتقل صفوف التفاصيل إلى البطاقة.
- والحبّة التي تعلن *رابطاً* بلا صفوف إصدار هي `StatusPill`؛ والصف الواحد من أزواج مفتاح/قيمة هو `StatusRow`.

## الاستيراد

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` في برميل Vue باسمها وباسم `HStatusBar`؛ والشريط يقرأ حكم حداثة بيانات الصفحة ومخزن رسائل الحالة مباشرةً، فمعظم المضيفين لا يمرّرون شيئاً يتجاوز الإصدارات وحالة الاتصال. وعلى جانب Rust يكون `StatusBar` مكوّناً في **جذر الـ crate** بخصائص في الـ prelude؛ و`StatusBarConnection` (الحالات الست) وشكل التفاصيل الإضافية في جذر الـ crate كذلك.

## الحبّة والإصدارات وحالة الاتصال

`version` سطر إصدار اللوحة نفسه وقيمته الافتراضية `0.1.0`. وتضيف `engine_version` خانة ثانية معنونة وتُخفى عند غيابها؛ و`panel_build_hash` و`engine_build_hash` يندمجان في سطريهما بقاعدة العائلة القائمة على المجموعة — فكل رمز مسافة في سطر الإصدار ثم الختم يُفتح بمفتاح، والمكرَّر يُسقط، فلا يستطيع أي زوج مدخلات أن يطبع هوية واحدة مرتين بينما يبقى *ارتكاب مختلف* ظاهراً دائماً (وذلك الانحراف إشارة التضمين المتقادم التي تستحق الرؤية).

و`connection_status` إحدى `connected`، و`degraded`، و`reconnecting`، و`connecting`، و`disconnected` (الافتراضية)، و`idle`، وهي ما ترسمه النقطة: أخضر لرابط سليم، و**أصفر** لمتدهور، وكهرماني لمُعيد الاتصال أو المتصل، وأحمر لمنقطع، والرمادي المحايد لـ `idle`. و`idle` ضوء الراحة "الهيكل حيّ ولا جلسة بعد" الذي ترتديه صفحة دخول.

و`degraded` حالة من الدرجة الأولى معناها "الرابط ما زال يعمل، لكن بشكل سيئ": إمّا فاز ممر احتياطي بالسباق، وإمّا زمن الذهاب والإياب ضعيف. ويبقى الأحمر محجوزاً لـ "لا يعمل أي ممر إطلاقاً" — فالرابط البطيء العامل كان يُصبغ بالأحمر، وهو ما يُقرأ عطلاً لا يستطيع المشغّل إصلاحه.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

البطاقة الأولى الشكل السليم — خانتا إصدار ونقطة خضراء. والثانية في وسط إعادة الاتصال، حيث تُظهر البطاقة صف إعادة المحاولة بميزانية المحاولات والعدّاد المتدحرج. ويتهجّى النظير الحقول نفسها بنمط snake ويأخذ القيم المدمجة مباشرةً، لأن `connectionInfo` مبسَّطة هناك.

## ضوء التدهور

الرابط المتدهور يُعلَن لا يُخفى. تصير الحبّة صفراء، وتقول كلمة حالتها "اتصال متدهور"، ولا تضيف بطاقة التفاصيل أي صفّ تلميح تحت تلك الكلمة (صفّ التلميح المائل أُزيل في 2026-12-29 — كلمة العنوان وحدها تحمل الحكم). والضوء **لا** يعيد المحاولة عند الضغط عمداً (فلا شيء ليعيد محاولته: الممر أجاب)، ولا ينمو له سلّم إعادة محاولة ولا صف "Click to retry"، ويبقى وميض التعافي للضوء الأخضر وحده — فالعودة من التدهور إلى السليم تعافٍ حقيقي ويومض؛ وأول اتصال في حياة المكوّن يبقى صامتاً.

والحكم حكم السبر، والزمنان يطويانه الطيّ نفسه. ترسم Vue التدهور عندما تكون حالة السبر `degraded`، أو عندما يعلّم سبر متصل `degraded: true` (فاز ممر احتياطي بالسباق)، أو عندما تكون الجودة المشتقة `poor`؛ ويؤدي `useConnectionInfo` الطيّ نفسه لـ `HkConnectionInfo.state`. ويحمل النظير الحالات الثلاث نفسها (`StatusBarConnection::Degraded`، و`ConnectionStateInput::Degraded`، و`ConnectionInfoState::Degraded`) وحكمَي السبر نفسيهما كخصائص (`degraded: bool`، و`quality: Option<String>`). ومضيف لا يعرف إلا زمن الذهاب والإياب بالمللي ثانية لا يلزمه تصنيفه: فسلّم زمن الاستجابة المشترك يفعل ذلك — `<= 120ms` ممتاز، و`<= 350ms` جيد، و`<= 900ms` مقبول، وما فوق ذلك ضعيف — وهو السلّم نفسه الذي يركبه حبر شريحة زمن الاستجابة.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

والبطاقة أعلاه هي الشكل الأصفر: حبّة واحدة، وزمن ذهاب وإياب واحد قدره 640ms، ولا إعادة محاولة في أي مكان.

## بطاقة التفاصيل: الحالة وملخّص الكمون وإعادة المحاولة

لا تُفتح البطاقة إلا عندما يطلب المضيف: فـ `popup_open` متحكَّم بها في النظير ومملوكة داخلياً في Vue، وضغطة على الحبّة هي الدلالة نفسها "اطلب الفتح، ومع سماح النمط، أعد المحاولة" في الاثنين. وداخلها العنوان دائماً حالة محدَّدة — لا عنصراً نائباً "fetching" أبداً — وصفوف الإصدار تظهر في البداية، والأجزاء المعتمدة على السبر (إعادة المحاولة، وسطر النقل تحت الكمون، والتفاصيل الإضافية) تنضم فقط عندما توجد حقائقها.

`transport_tier` هو الآن تسمية البروتوكول في سطر الملخّص تحت شريحة الكمون، لا صفاً مستقلاً. والقيمة الحارسة `none` (وكذلك `unknown`) تكتم سطر النقل كاملاً، وهو ما يمرّره هيكل سطح المكتب عندما تعني "connected" أن الوجه المحلي حيّ فقط ولا نقل يوصف. ويُبقي `region` و`asn` و`is_localhost` حقائقها في السطر الثاني بالترتيب `region · AS<n> · Local`؛ والمنطقة ما زالت تحليل المضيف المشتق من نظام الحكم الذاتي (ASN) — هذا التغيير ينقل موضع العرض فقط ولا يغيّر الحكم على المنطقة ولا مصدر البيانات. `attempt_number` / `max_retries` / `countdown` تملأ صف إعادة المحاولة. و`extra_details` تضيف صفوف المضيف (نقطة بوابة، أو سجلّ) بعد صفوف الإصدار.

يُقيَّد عمود بيانات التعريف بـ `min(200px, 45vw)` ويُحاذى إلى اليمين؛ تحتفظ تسمية البروتوكول بعرضها بينما تقتطع خلية الشبكة بعلامة حذف، ويبقى النص الكامل مقروءاً عبر `title`. وأثناء الاتصال تقرأ التسمية `Probing...` وتلبس لون التحذير. وعندما تكون الطبقة هي الحارس `none`/`unknown` يُكتم سطر النقل كاملاً (كما كان)؛ وتبقى شريحة الكمون وحدها إن وُجدت.

ويركب حبر شريحة زمن الاستجابة السلّم نفسه الذي يستخدمه حكم التدهور: فـ `<= 120ms` و`<= 350ms` يُقرآن سليمين، و`<= 900ms` يرتدي صبغة التحذير، ولا يصير أحمر إلا زمن ذهاب وإياب أبطأ — فلوحة بـ 100ms على رفع بطيء ليست عطلاً.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

البطاقة أعلاه شكل "الحقائق تتوارد": زمن استجابة وتحته ملخّص البروتوكول، وميزانية إعادة محاولة بعدّاد، وصفّ واحد من المضيف. وصف الاتصال هو العنوان دائماً؛ وكل ما سواه يظهر عندما توجد حقائقه.

## النطاق المستقل والضغط والاختلافات

يغلّف `standalone` (الافتراضية `true`) الحبّة في نطاق `footer.s-status-bar` الخاص بالهيكل، مثبَّتاً في أسفل منفذ العرض بترتيب z لشريط الأدوات — وهو الشكل الذي تريده فتحة `footer` في الهيكل. ويعيد `standalone={false}` الحبّة وحدها ليضعها المضيف المالك لتذييله في شريطه.

ويطوي `compact` الحبّة إلى النقطة: لا نص حالة سطري (وهو توجّه ثابت — فالحالة تركب الاسم الذي يمكن الوصول إليه بدلاً منه)، وتنتقل صفوف الإصدار إلى البطاقة. ويعيد `inline_versions` إظهار صفوف الإصدار حتى في الوضع المضغوط، للتذييلات الواسعة التي تتشارك النطاق مع مبدّل موسَّط؛ وتطويها الورقة مجدداً تحت 1024px، حيث يفوز عرض المبدّل.

**[D]** اختلافات النظير، كما تقول ترويسته نفسها: فـ `connectionInfo` مبسَّطة في الخصائص التي يدمجها المضيف؛ و**لا مؤقّت فتح/إغلاق بالتحويم ولا محرّك لمس** — فيحفظ النظير دلالة النقر على `click` ويترك للمضيف دفع `popup_open` من أحداث مؤشره؛ ووميض التعافي علم متحكَّم به `recovered` يحسبه `status_bar_recover_flash` لا مؤقّتاً داخلياً لـ 1200ms؛ وعدّاد إعادة المحاولة يستخدم مكوّن الرقم المنعكس، لكن خانة الإصدار لا نظير تمرير لها، فهوية فرع طويلة تُقتطع بدل أن تتمرّر؛ وأسماء المناطق تُحلّ عبر مفتاح i18n ثم الرمز الخام؛ ورموز lucide في Vue تُناظَر إلى أعضاء lucide المضغوطة التي ترسمها أسماء `MdiIcon`. كما تقرأ Vue مخزن رسائل الحالة بنفسها، بينما يأخذ النظير `actions` كفتحة عنصر.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```
The Vue card is the compact-but-inline shape with a stale-data verdict — the yellow light and the re-run action belong to Vue's freshness channel, which the mirror does not carry (it has no lane props). The Rust card is the same pill without the band, showing the two rows kept inline.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**الخصائص** — `StatusBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## إمكانية الوصول

- الحبّة عنصر `role="button"` بـ `tabindex="0"` و`aria-label` يصف حالة الرابط؛ وفي النمط المضغوط ذلك الاسم هو أيضاً حيث يعيش نص الحالة، فالنقطة ليست الناقل الوحيد للمعنى أبداً. وذلك الاسم ينطق كلمة التدهور أيضاً ("اتصال متدهور · 0.12.3"): فنقطة صفراء وحدها تترك مستخدم قارئ الشاشة بلون بلا حكم.
- وخانات الإصدار تحمل سمات `title` بالنص الكامل، فالهوية المقتطعة لفرع تبقى مقروءة عند التحويم ولقارئ شاشة يقرأ العنوان، حتى حيث كانت التمريرة تمرّرها في غير ذلك.

- والعدّ التنازلي داخل صف إعادة المحاولة هو الرقم المتدحرج المشترك وهو زخرفي بالطريقة نفسها التي بها عدّاد تعريف الشاشة — وميزانية إعادة المحاولة مذكورة بالكلمات إلى جانبه.
- وبطاقة التفاصيل سطح منبثق مرتكز على الحبّة لا حواراً: فهي لا تحبس التركيز ولا تحجب الصفحة. ومضيف يفتحها بنقرة ينبغي أن يجعل إزالة النقرة الخارجية تعمل أيضاً، لأن النظير لا يحمل مؤقّت إغلاق بالتحويم خاصاً به.
- والنطاق `position: fixed` في الأسفل بترتيب z لشريط الأدوات؛ وحجز ارتفاعه عبر الصدفة (فتحة `footer` مملوءة أو `footer_height`) هو ما يُبقي آخر صفوف المحتوى من تحته.
- وحكم بيانات الصفحة — عندما يوفّره المضيف — لا يتقدّم على شيء: فالرابط المنقطع أحمر والموصول كهرماني أيّاً كان، والحكم المتقادم لا يظهر إلا على ضوء سليم في باقيه، فلا يكذب الضوء أبداً بشأن الرابط لتبليغ بيانات متقادمة. ويحافظ الرابط المتدهور على حكم التدهور للسبب نفسه: فممر بيانات الصفحة لا يستطيع أن يعيد رابطاً يعمل لكنه بطيء إلى الأخضر.

## المكوّنات ذات الصلة

- [AdminShell](./admin-shell.md) — الإطار الذي تستضيف فتحة `footer` فيه هذا النطاق، والمكوّن الذي يحجز ارتفاع النطاق تحت متن التمرير.
