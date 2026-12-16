---
title: تلميح
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip تلميح

`HkTooltip` هو التلميح الخفيف: فقاعة نص مرتكزة على مشغّل، تظهر بعد تأخير قصير عند التحويم أو التركيز، وتزول عند مغادرة المؤشر أو التركيز. وعلى جانب Vue يحمل المكوّن نفسه نمطاً ثانياً — `trigger="click"` — يحوّل الفقاعة إلى سطح تأكيد صغير بإجراءاته.

- استخدمه لتعليق *يصف* عنصر تحكم: معنى رمز، أو قيمة مقتطعة، أو اختصار لوحة مفاتيح. فهو نصّ، وفي نمط النقر قرار — لا قائمة اختيارات أبداً؛ فالقائمة [PopupSelect](./popup-select.md)، واللوحة ذات المحتوى [Popover](./popover.md).
- والفقاعة لا تحمل في نمط التحويم شيئاً يجب أن ينقره المستخدم، ولا تحجب المؤشر أبداً: فالورقة تسلّح `pointer-events: none` فلا تبتلع تلميحٌ النقرة التي استدعته أبداً. ونمط النقر يستعيد أحداث المؤشر فقط ما دامت الفقاعة مرئية.
- وهي تجلس بجانب [Popover](./popover.md) لا فوقه: فكلاهما أسطح مدير منبثقات (نطاق التلميح)، ولا يُبنى أي منهما من [FloatingLayer](./floating-layer.md). و[SelectPanel](./select-panel.md) و[PopupSelect](./popup-select.md) لا ترسمانه؛ فتلميح على صف منتقٍ قرار المضيف نفسه.

## الاستيراد

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

شكل Rust هو `Tooltip(TooltipProps { … })`؛ والمشغّل حقل `children: Element` ويجوز كتابته مباشرةً كأبناء المكوّن داخل `rsx!`. ويجوز حذف كل خاصية — فقيمة `text` الافتراضية `""` (وتجعلها Vue اختيارية كذلك، `String` مع `default: ""`)، و`placement` أعلى، و`delay` ‏300 ms.

## التحويم والتركيز والتأخير والجوانب الأربعة

يُفعَّل التلميح بـ `mouseenter` وبـ `focusin` (فأحداث التركيز تنتشر، ولهذا يستخدم الغلاف الزوج `in`/`out` لا `focus`/`blur`). وبعد `delay` تظهر الفقاعة؛ والمغادرة تخفيها وتُلغي إظهاراً معلَّقاً. وفي وقت تشغيل Vue، يتبع نصف التركيز استدلال المنصّة `:focus-visible`: المؤشر الذي يُجلسه نصّ برمجي بعد إيماءة **مؤشر** — نافذة تضع التركيز على أول عنصر تحكم عند فتحها بالفأرة، أو نصّ مضيف ينقل التركيز — لا يُعد مرئيًا بلوحة المفاتيح ولا يفتح تلميحًا — **إلا على عنصر يقبل الإدخال بلوحة المفاتيح** (`input` و`textarea`: فالمنصّة تعدّها دائمًا مرئية بلوحة المفاتيح، لذا حقل نصّ يحمل `title` في نافذة مفتوحة بالفأرة سيُظهر تلميحه)؛ أما النافذة المفتوحة **بلوحة المفاتيح** فتحتفظ بتلميح العنصر الذي تركّز عليه، وهو الدليل الخاص بقارئ لوحة المفاتيح؛ والمحرّك الذي لا يدعم هذا الصنف الزائف يحتفظ بالسلوك القديم فيُظهر عند كل تركيز. والتلميح الذي ظهر بسبب تركيز ينسحب عند أول `pointerover` خارج المُشغِّل (ما ينسحب عليه التلميح هو "دخول" عنصرًا خارجيًا، لا الحركة داخله) — ونظير Rust ليس فيه أي من القاعدتين، انظر ملاحظة `[D]` تحت إمكانية الوصول. و`text` الفارغة لا تُظهر شيئاً إطلاقاً — فالفقاعة الفارغة أسوأ من عدمها، ووقتا التشغيل يحرسان على ذلك.

والتوضيع أحد أربعة جوانب — `top` (الافتراضية)، و`bottom`، و`left`، و`right` — بفراغ 8px (`TOOLTIP_GAP_PX` على جانب Rust، و`TOOLTIP_GAP_PX` نفسها في `runtime/tooltipPosition.ts` من Vue). والهندسة **دالة خالصة** على الجانبين: فـ `tooltip_position_declarations(rect, placement, max_width)` تعيد التصريحات الخمسة بترتيب Vue — `width: max-content`، و`max-width` اختيارية، و`top`، و`left`، و`transform` — و`tooltip_position_style` تجمعها في سلسلة سطرية واحدة.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

ترسم البطاقتان عقد DOM نفسه: `span.hk-tooltip-wrapper[data-position]` ← `span.hk-tooltip-trigger` (الزر) و`div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` ← `div.hk-tooltip-content`. والفرق هو *كيف* تصير الفقاعة مرئية — وفي بطاقات هذه الصفحة، أن أياً من الفقاعتين ليست مرئية: فالمعاينة الثابتة لا تستطيع التحويم على مشغّل (انظر الملاحظة أدناه).

> **اللقطة تُظهر الحالة المخفية (في Rust بالقصد).** فـ Vue تركّب المنبثقة كسولاً عند أول تفعيل وتقلب `.hk-tooltip-visible`؛ ونظير Rust يرسم المنبثقة من أول رسم وتبقيها `opacity: 0` في الورقة نفسها غير مرئية — وتعليق التوثيق لقاعدة `HkTooltip.scss` يقول ذلك. ولا شيء في أي المثالين يفتح فقاعة، والمعاينة الثابتة لا تستطيع التحويم على مشغّل. فليست الفقاعة المرئية جزءاً من أمثلة هذه الصفحة؛ وفي بطاقة TSX يُظهر الزرّان نفساهما حيّةً عند التحويم أو التركيز، بعد التأخير.

**[D]** **حامل الظهور يختلف بالقصد.** فـ Vue تقلب صنفاً؛ ونظير Rust يكتب `opacity` السطرية للمنبثقة (0 ↔ 1) — وهي التصريح نفسه الذي تحمله قاعدة `.hk-tooltip-visible` — لأن خطافات متن المكوّن محصورة بنطاق العرض في tairitsu 0.5.22، فعلم `visible` يعيش لعرض واحد سيُصفَّر بأي إعادة عرض من الأب. ويبقى الصنف في الورقة لشكل Vue وللمضيفين الذين يضبطونه بأنفسهم.

**[D]** **الحلقة المرئية لا تُشعَل إلا بعد التحديد (2026-12-16).** صنف `hk-tooltip-visible` في Vue معلّق على `visible && placed`: الفقاعة المُركَّبة حديثًا تحمل `hk-tooltip-unplaced` (الـ `visibility: hidden` من ورقة الأنماط) حتى يكتب تمرير التموضع إحداثياتها، لذا لن تُرسم فقاعة ذات تموضع ثابت أبدًا في موضعها الساكن — نهاية `body` — قبل أن تستقر بجوار مُشغِّلها. مرآة Rust غير متأثرة: لا teleport لديها (يُرسم المنبثق في مكانه عند المرساة)، فإطارها الأول على المرساة أصلًا، و`reveal()` ما زالت تكتب `opacity` مباشرة.

**[D]** **التركيب الكسول لا يُعاد إنتاجه.** فمنبثقة Vue لا توجد إلا بعد أول تفعيل (فقائمة وسوم كثيفة من تلميحات لم تُحوَّم قط لا كلّف عقدة منقولة ولا تسجيل نطاق ولا توصيل مؤشر). أما نظير Rust فيرسم المنبثقة من أول رسم ولا يسجّل مع أي مدير منبثقات أبداً.

## ما لا يفعله نظير Rust

هندسة Rust هي **النسخة الأدنى** من مسار التوضيع في Vue. فرياضيات المرساة هي رياضيات Vue، لكن ثلاثة أشياء غائبة، وهي غائبة بالقصد لا بالمصادفة:

- قسمة `ancestorZoom(document.body)` (`runtime/cssZoom.ts`) — فالمعامل 1.0 في كل جذر لا يحمل تكبير CSS؛
- مسار القياس والتقييد في `applyTooltipPosition` (القلب، والتحديد، والتقليص، وتقييد هامش منفذ العرض) — فالفقاعة التي كانت ستفيض عبر الهامش **لا** تُقلب ولا تُقلَّص، بل تحتفظ بتوضع مرساتها؛
- حافة `afterLeave` وأي مدير انتقال خروج، فلا حدث "انتهى الخروج" ليُبلَّغ به.

وما زالت `max_width` تتجاوز سقف 280px الخاص بالورقة، وتُكتب بالموضع نفسه الذي تكتبها فيه Vue (`width` أولاً ثم `max-width`).

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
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
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `Tooltip`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

السقف هو مقصود هاتين البطاقتين: النص الطويل نفسه يلتفّ عند `max-width: 120px` بدل 280px الخاصة بالورقة. وعلى جانب Rust يكون النمط السطري للمنبثقة `width:max-content;max-width:120px` من أول رسم؛ وعلى جانب TSX يُكتب عند تفعيل الفقاعة. ولا تستطيع أي من البطاقتين إظهار الصندوق الملتفّ ساكناً — حوّم على مشغّل TSX، أو شغّل مثال Rust في بناء wasm.

والنموذج اللوحي، للمضيف الذي عليه محاكاته: `ArrowDown` / `ArrowUp` و`Enter` تخصّ المشغّل في الاستعمال العادي؛ والتلميح نفسه لا يملك مفاتيح، وEscape لا يفعل شيئاً في نمط التحويم. وفي نمط النقر يُغلق شكل Vue بـ Escape وبضغطة مؤشر خارج المشغّل والفقاعة، ويعيد التركيز إلى المشغّل.

> **ما لا يستطيع نظير Rust تشغيله: اللمس.** فـ Vue تسلّم ضغطة لمس أو قلم إلى `runtime/touchHint.ts` (`armTouchHint(wrapper, text, { pointerId, origin })`): فالضغط المطوَّل يُظهر شريط تلميح مرسىً أعلى، والنقر السريع لا يُظهر شيئاً، وأحداث الفأرة الاصطناعية للضغطة تُكتم 600 ms (`TOOLTIP_TOUCH_SUPPRESS_MS`). ولا يستطيع النظير تشغيل ذلك المُعرِّف — فهو يحتاج مستمعات التقاط على مستوى المستند، و`tairitsu_vdom::DomOps` محصور بالعنصر. وبدلاً منه تخرج الضغطة عبر `on_touch_hint` كـ `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }`، و**المضيف** يسلّح ضغطه المطوَّل ويركّب `TouchHintBar`. والمضيف الذي لا يوصل شيئاً لا يحصل على تلميح لمس: فالنقر لا يرجع إلى الفقاعة المرتكزة، وهو بالضبط "النقر السريع لا يُظهر شيئاً" في Vue.

> **خلل في المصدر (Rust).** يُخصَّص معرّف المنبثقة لكل **عرض** (`next_tooltip_id()` داخل متن المكوّن)، لا مرة لكل نسخة كما تفعل Vue (`popupSeq` في setup). ويعترف تعليق التوثيق بذلك ("يُعاد تخصيصه لكل عرض لا مرة لكل نسخة") ويُبقي خطاف القياس (`data-hk-tooltip-anchor`) متزامناً فلا يشير معالج إلى عنصر متقادم أبداً — لكن كل إعادة عرض لتلميح Rust تعيد كتابة المعرّف على الغلاف وعلى `aria-describedby` وعلى المنبثقة. فأي شيء خارج المكوّن التقط المعرّف (اختبار، أو توصيل `describedby` خاص بالمضيف) يتقادم في إعادة العرض التالية للأب.

> **خلل في المصدر (Rust).** يُرسم `aria-describedby` **ثابتاً** على الغلاف، فكل تلميح في الصفحة — بما في ذلك الآلاف في قائمة كثيفة لا تظهر أبداً — رابط وصف دائم. أما Vue فتربطه فقط ما دامت منبثقته المركَّبة كسولاً موجودة (`visible`)، ولهذا لا يعلن قارئ الشاشة في Vue التلميح إلا وهو مرفوع فعلاً. وعلى جانب Rust يكون الوصف موصولاً دائماً؛ وهي مقايضة مقصودة (عقدة المنبثقة موجودة دائماً، فالرابط صالح دائماً) لكنها تغيّر ما تقرأه التقنيات المساعِدة عند التركيز.

## إمكانية الوصول

- الفقاعة `role="tooltip"`؛ والغلاف المرساة التي تصفها. وفي Vue يحمل الغلاف `aria-describedby` **ما دامت الفقاعة مرئية**؛ ونظير Rust يحمله دائماً — انظر خلل المصدر أعلاه قبل أن تعتمد على متى يُعلَن الوصف.
- والتلميح مكمّل لا الاسم الوحيد أبداً. فضع المعنى الحقيقي في نص المشغّل نفسه أو `aria-label`؛ فإن اختفى التلميح عند فقد التركيز، فلا يبقى لمستخدم لوحة المفاتيح الذي لا يحوّم شيء.
- ونمط التحويم لا يأخذ أحداث مؤشر، فالفقاعة لا تغطي مشغّلها أبداً ولا يمكن التحويم عليها. فلا تضع روابط في تلميحات التحويم — فهي غير قابلة للوصول بالبناء.
- و`trigger="click"` (في Vue) عقد مختلف: فتصير الفقاعة `role="dialog"` مع `aria-haspopup="dialog"` و`aria-expanded` حيّة على الغلاف، وتأخذ التركيز عند الفتح (`tabindex="-1"`)، وتُغلق بـ Escape (مع إعادة التركيز إلى المشغّل) وبضغطة مؤشر خارجية، وتعلّم المنبثقة المغلقة `inert` فلا إجراءاتها محطات تبويب ولا معلَنة. فاستخدمه لأشكال "هل أنت متأكد؟"، ومرّر السؤال في `text` — فيصير عنوان `aria-labelledby` للحوار.
- واللمس: الفقاعة المرتكزة تحت الإصبع تحجب العنصر الذي يُفحص بعينه، ولهذا يُمرَّر الأمر إلى شريط التلميح المرسى أعلى على الجانبين. ولا يُظهر شيء عند النقر السريع.
- `[D]` نظير Rust بلا نمط نقر، ولا `inert`، ولا توصيل إغلاق، ولا إعادة تركيز. فسطح التأكيد على جانب Rust هو [Popover](./popover.md) بـ `on_open_change` الخاص به، لا `Tooltip`.
- `[D]` نظير Rust بلا بوابة لنمط التركيز ولا تنازل للمؤشر: يظهر عند كل `focusin`، مبرمجًا كان أم لا، ولا ينسحب إلا عند focusout أو mouseleave. لذا النافذة التي تُجلس المؤشر برمجيًا لا تزال تُظهر تلميحًا من جهة Rust.

## المكوّنات ذات الصلة

- [Popover](./popover.md) — الشقيق التفاعلي: المرساة نفسها، ولوحة حقيقية، وإغلاق وتركيز.
- [IconButton](./icon-button.md) — المشغّل المعتاد لتلميح رمز.
- [PopupSelect](./popup-select.md) — عندما يكون ما بجانب عنصر التحكم اختياراً لا وصفاً.
- [FloatingLayer](./floating-layer.md) — الجانب الآخر من النطاق نفسه: مظهر يجب أن يعيش أطول من النوافذ.
