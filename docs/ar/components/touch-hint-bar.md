---
title: TouchHintBar شريط تلميح اللمس
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar شريط تلميح اللمس

`TouchHintBar` هو النصف الخاص بـ Rust وحده من حكاية تلميح اللمس في المكتبة: شريط تلميح مرسى في أعلى منفذ العرض موسَّطاً، بعيداً عن الإصبع، يُظهر ما يعنيه الضغط المطوّل على عنصر. فالإصبع لا يحوّم، وحيث ينال الفأر فقاعة مرتكزة ينال مستخدم اللمس هذا الشريط بدلاً منها — فلا يغطّي العنصر الذي يشرحه أبداً، ولا يطارد نقطة لمس مرتجفة.

**ولا يوجد مكوّن Vue على هذا الجانب.** فمكتبة Vue تحمل الشريط نفسه كـ **واجهة وقت تشغيل** لا كمكوّن: `installHkTouchHintBridge()` تنصّب مُعرِّف ضغط مطوّل على مستوى المستند لمساً أو قلماً فوق عناصر `[title]`، و`showHkTouchHintBar(text)` تقدّم الشريط أمرِيّاً، و`armTouchHint(el, text, opts)` تسلّح المُعرِّف لعنصر واحد معروف (وهو التسليم الذي يجريه `HkTooltip`). والثلاثة ينشئون DOM الشريط بأنفسهم، وترميز `.hk-touch-hint-bar` المشحون وورقته داخل `runtime/touchHint.ts` / `runtime/touchHint.scss`. ولهذا توثّق هذه الصفحة مكوّن Rust وحده — فلا `HkTouchHintBar` تُستورد، وكان سطر Vue أعلاه اسماً مختلقاً.

- فاستخدم مكوّن Rust في مضيف يعرف أصلاً أي ضغطة كانت ضغطاً مطوّلاً وما يقوله التلميح: فهو **مقدِّم متحكَّم به** (`visible` + `text`)، لا مُعرِّفاً.
- وتوقيت المُعرِّف مصدَّر كقيم ومحمول خالص واحد، فيستطيع مضيف يملك الإيماءة إعادة إنتاج إحساس Vue بالضبط: `TOUCH_HINT_HOLD_MS` (450)، و`TOUCH_HINT_SLOP_PX` (10.0)، و`TOUCH_HINT_LINGER_MS` (2200) و`touch_hint_move_cancels(origin, point, slop)`.
- وفقاعة التحويم المرتكزة مكوّن آخر ([Tooltip](./tooltip.md))؛ وهذه الصفحة مسار الإصبع.

## الاستيراد

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

شكل Rust هو `TouchHintBar(TouchHintBarProps { … })`؛ وداخل `rsx!` يجوز حذف كل خاصية — `text`، و`visible`، و`class` — و`text` المحذوفة ترسم شريطاً فارغاً.

## الظهور والإخفاء

الشريط `div` واحد بـ `role="status"` و`aria-live="polite"`، يحمل نص التلميح عقد نص فقط (فالتلميح ليس ترميزاً أبداً). و`visible` حالة الظهور: تضيف `is-on`، وهي الصنف الذي تحرّكه الورقة وتقلبه مقدِّمة Vue. والشريط المخفي ما زال في المستند — فـ `opacity: 0` في الورقة تخفيه بصرياً، ويبقى النص داخل منطقة حيّة تبدو فارغة إلى أن يمسحه المضيف.

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## الإيماءة التي يدين بها المضيف للشريط

لا مُعرِّف للمكوّن **ولا مستمعات على مستوى الصفحة**: فمستمعات الالتقاط على المستند في Vue لـ `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` لا يُوصل إليها من المنتَج المشحون على wasm، فالمضيف يقرّر أي ضغطة ضغط مطوّل ويسلّم النص. وثلاثة ثوابت ومحمول واحد يُبقون ذلك المضيف أميناً:

- تصير الضغطة تلميحاً بعد `TOUCH_HINT_HOLD_MS`؛ وأي حركة تتجاوز `TOUCH_HINT_SLOP_PX` تلغيها — والمقارنة صارمة، فالسفر بالضبط على التسامح ما زال يُعدّ ضغطاً. و`touch_hint_move_cancels` هي تلك الرياضيات، وهي إقليدية لا لكل محور.
- وبعد رفع الإصبع يلبث الشريط `TOUCH_HINT_LINGER_MS`؛ وضغطة جديدة أو تمرير أو Escape أو فقد النافذة تركيزها يخفيه فوراً. وتلك مستمعات المضيف يربطها.
- وتحرص Vue أيضاً على `user-select` / `-webkit-touch-callout` السطريين للمرساة مدّة الضغط، وتبتلع `contextmenu` واحداً بالضبط من ضغط Android المطوّل. وكلاهما واجبات على جانب المضيف هنا؛ فالمكوّن لا يكتب نمطاً سطرياً على مرساة أحد.

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```
## الاختلافات عن وقت التشغيل في Vue

> **اختلافات معلنة في المصدر.** تنشئ Vue الشريط عند أول إظهار؛ والنظير يرسمه من أول رسم لأن مكوّن Rust لا يستطيع تركيب عنصر من مسار جانبي أمرِيّ — ولا شيء يُعلَن قبل أن يوفّر المضيف نصاً، لأن `text` قيمتها الافتراضية `""` والمنطقة الحيّة الفارغة لا شيء فيه يُقرأ. وتسجّل Vue الشريط مع مدير المنبثقات وتكتب z للنطاق سطرياً؛ والـ crate لا مدير منبثقات لديه، فبديل `--hk-overlay-z-tooltip` في الورقة هو حكاية التراكب كلها. ويصل صنف المضيف كخاصية `class` بدل سمة تمرير في Vue.

ويُصدَّر `touch_hint_bar_classes(visible, host_class)` لمضيف يبني سلسلة الأصناف بنفسه؛ فيعيد ترتيب الأجزاء الثلاثة نفسه الذي يصدره المكوّن.

<!-- api:start -->
## API

### Rust

**الخصائص** — `TouchHintBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## إمكانية الوصول

- الشريط `role="status"` + `aria-live="polite"`: فيعلن نفسه مرة واحدة، دون مقاطعة، بديلاً عن تلميح أصلي غير مقروء لمستخدمي اللمس.
- وهو غير مرتكز على الإصبع وليس منبثقة: فلا تُنشأ علاقة `aria-describedby` بالمرساة، فالإعلان جملة عارية يجب على مستخدم قارئ الشاشة ربطها بالعنصر الذي ضغطه. فأبقِ التلميح مكتفياً بذاته ("Hold to archive" لا "This action…").
- والشريط المخفي يحفظ نصه في DOM؛ ومقدِّمة Vue نفسها تفعل ذلك. فامسح `text` عند تقاعد التلميح إن كانت جملة متقادمة في منطقة حيّة ستشوّش.
- والشريط غير قابل للتركيز ولا يأخذ إدخال مفاتيح — وEscape يتولّاها مستمع المضيف نفسه لا المكوّن.
- النص وحده: فمرّر جملة لا ترميزاً، وتجنّب تحميل التلميح العملي معلومة تحتاج أيضاً لوناً أو أيقونة لتُفسَّر.

## المكوّنات ذات الصلة

- [Tooltip](./tooltip.md) — فقاعة التحويم المرتكزة للمؤشرات القادرة على التحويم.
- [Toast](./toast.md) — كومة الزاوية، للرسائل التي يرفعها التطبيق لا الإيماءات.
- [PortalProvider](./portal-provider.md) — مضيف طبقة التراكب في Rust، إن وجب أن يجلس الشريط في جذر بوابة لا في الصفحة.
