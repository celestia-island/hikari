---
title: لوحة فارغة
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas لوحة فارغة

`HkBlankCanvas` هي العرض الأساس لتركيب يملأ المساحة: صندوق مضيف 100% × 100%، وبوابة جاهزية للحجم، وإشارات تحجيم وتفكيك، وطبقة تراكب مرسومة فوق التركيب. ولا يرسم المكوّن **أي شيء** من عنده — لا خلفية، ولا شبكة، ولا حالة فارغة، ولا دعوة إلى إجراء — وهذا بالضبط ما يجعله أساس لوحة لا لوحةً.

- استخدمها عندما تكون العرض *هو* لوحة ولا شيء غير ذلك: فتوأم ثلاثي الأبعاد يسلّم السطح كله لمُصيِّر three.js، ومحرر مضمَّن يسلّمه إلى ما يضمّنه المضيف. فشكل تلك العروض ليس تخطيطاً ينبغي لهذه المكتبة أن تصوغه.
- وبوابة الحجم موجودة من أجل خلل واحد ملموس: تهيئة سياق WebGL (أو محرر) على عنصر 0 × 0 هي سبب وميض «الإطار الأول خاطئ ثم يستقر». والانتظار إطاراً واحداً للتخطيط أرخص من إعادة بناء السطح.
- والكاميرا فوق محتوى العقد هي [NodeCanvas](./node-canvas.md)؛ ورسم صناديق موصولة هو [Board](./board.md). وكلاهما سطح غنيّ — وهذا هو الصندوق الفارغ تحتهما.

## الاستيراد

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` هي `{ width, height }` ببكسلات CSS صحيحة ومصدَّرة من الجانبين. وفي Rust تكون النسخة المطابقة دالة عادية، `BlankCanvas(BlankCanvasProps { … })`.

## الطبقات الثلاث

العرض ثلاثة عناصر بالضبط:

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

التركيب `position: absolute; inset: 0` داخل جذر `position: relative`، فيتمكّن مُصيِّر المضيف من أخذ حجمه من صندوق العنصر دون أن يُسهم المكوّن بأي تخطيط خاص به. والتراكب `inset: 0` مع `pointer-events: none` على الطبقة و`pointer-events: auto` مُعاد تمكينها على كل ابن مباشر — فبطاقات الأجهزة وخطوط الإسناد ولوحات HUD تجلس فوق اللوحة بينما تواصل اللوحة استقبال الإيماءات بينها.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

شكل `children` هو قاعدة فتحة rsx لهذا المكوّن: فـ `BlankCanvasProps::children` الحقل الوحيد بلا قيمة افتراضية، فهو `Option<Element>` على السلك ويأخذ كتلة `rsx!` عارية. و`overlay` تأخذ `Some(…)` لأنها معلنة `Option<Element>`. والبطاقتان *ليستا* الرسم البياني نفسه: فبطاقة Vue تُظهر عنصراً نائباً مرسوماً بفتحة داخل التركيب مع شعار تراكب، والنسخة المطابقة في Rust لا تعود إلا في القسم التالي، لأن محتوى الفتحة هناك ترميز مضيف لا ميزة من ميزات المكوّن.

## بوابة الجاهزية ومسك الحجم

تحتفظ Vue بمرجع `ready` وتقلبه عند أول قياس غير صفري. وجدول قرار `publish()` قصير، وتصدّره النسخة المطابقة كدوال خالصة ليصل المضيف الذي يدير مُراقبه الخاص إلى قرارات متطابقة بايتياً:

| الحالة | ما يحدث |
| --- | --- |
| غير جاهز، والقيس 0 على أي محور | لا شيء؛ حاول مجدداً في القراءة التالية |
| غير جاهز، والقيس غير صفري | اضبط `ready`، واستدعِ `onMount(el, size)` **مرة واحدة** |
| جاهز، والحجم لم يتغيّر | لا شيء |
| جاهز، والحجم تغيّر | خزّنه، واستدعِ `onResize(size)` |

تُدوّر `blank_canvas_measure(width, height)` بدلالات `Math.round` (النصف نحو +∞)، فيُقرأ صندوق 10.5px كـ 11 على الجانبين بدل 10، وهو الافتراضي في Rust للنصف بعيداً عن الصفر. و`blank_canvas_publish(ready, previous, next)` هي الجدول أعلاه بلا الآثار الجانبية، و`blank_canvas_size_after` هي نصف «لا تخزّن إلا صندوقاً تغيّر»، و`blank_canvas_has_size` هي اختبار عدم الصفر.

وتُنشر البوابة كـ `data-ready`: فـ Vue تكتب `data-ready=""` عند الجاهزية وتحذف السمة قبلها، والنسخة المطابقة تفعل الشيء نفسه عبر `blank_canvas_data_ready`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

الصندوقان متطابقان إلا في `data-ready`، وهي ما يعتمد عليه CSS المضيف لإخفاء سطح حتى يصير له حجم حقيقي. ولا تسمح لك Vue بضبط `ready` أبداً — فهي مشتقة؛ والنسخة المطابقة تكشفها كخاصية لأنها لا تملك مُراقباً خاصاً بها.

## ما يُعكس وما هو من عمل المضيف

تملك مكوّنات Vue دورة الحياة: فـ `onMounted` تجدول `requestAnimationFrame` و`ResizeObserver`، و`publish()` تُطلق نداءَي `onMount` / `onResize`، و`onBeforeUnmount` تفصل المُراقب وتطلق `onUnmount` **فقط إذا** كانت البوابة قد انفتحت (فسطح لم يُهيَّأ قط لا شيء يجب التخلّص منه).

ولا تستطيع النسخة المطابقة حفظ تلك الحالة أو الوصول إلى مُراقب، فالتقسيم هو:

- **لا خصائص `onMount` / `onResize` / `onUnmount`.** فالمضيف يملك المُراقب الذي كان سيطلقها؛ وأي خاصية لا تُطلق أبداً قناة ميتة. وأما ما *تشحنه* النسخة المطابقة فهو جدول القرار أعلاه، ليتّفق مُراقب المضيف ومُراقب Vue.
- **لا نظير في Rust لـ `expose({ size, ready, measure })`.** ففي Vue تقرأ الصندوق عبر مرجع قالب؛ وفي Rust تحمل `BlankCanvasSize` التي أنتجها قياسك وتمرّر `ready` منها.
- **الخصائص هي `aria_label` / `children` / `overlay` / `ready`** — أي `ariaLabel` في Vue، والفتحة الافتراضية، وفتحة `overlay`، ومرجع `ready` الداخلي.
وتُدوَّر قيم `BlankCanvasSize` في Vue قبل أن تصل إلى نداء، فالمضيف الذي يخزّن عرض `getBoundingClientRect()` الخام يحصل على رقم كسري على جانب وعدد صحيح على الجانب الآخر. فدوّر أولاً؛ و`blank_canvas_measure` هي الدالة التي تفعل ذلك.

ويصل مضيفان إلى الحكم نفسه عبر الجدول المصدَّر: فقياس صندوق 640×360 على سطح غير جاهز بعد يُنتج `blank_canvas_publish(false, size(0,0), size(640,360))` ← حدث التركيب، وقراءة 640×361 لاحقاً تُنتج حدث التحجيم؛ و0 على أي محور لا يُنتج شيئاً إطلاقاً. فالمضيف الذي يدير مُراقبه الخاص يعيد إنتاج سلوك Vue دون نسخ إغلاقاته.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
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
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**الخصائص** — `BlankCanvas`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## إمكانية الوصول

- الجذر `div` عادي. فـ `ariaLabel` تصير `aria-label` له، لكن `div` بلا دور **ليست** منطقة مسمّاة — فالتقنيات المساعِدة ستتجاهل التسمية غالباً. فإن كان على السطح أن يكون علامة معمارية، فغلّفه بعلامة `<main>` / `<section>` أو أعطِ الغلاف دوراً؛ فالتسمية وحدها لا تفعل ذلك.
- لا يُسهم المكوّن بأي عنصر قابل للتركيز ولا بمحطة تبويب. فأي أداة بلوحة المفاتيح من عمل المضيف.
- طبقة التراكب `pointer-events: none` مع إعادة تمكين لكل ابن، وهذه قاعدة اختبار إصابة لا قاعدة إمكانية وصول: فأبناء التراكب يبقون في ترتيب التبويب، فلوحة HUD المبنية هنا عليها إدارة تركيزها وألا تبتلع إيماءات لوحة المفاتيح الخاصة باللوحة.

- لا `role="application"` على التركيب، فيبقى قارئو الشاشة في نمط التصفّح فوقه. والمُصيِّر الذي ينفّذ نموذج لوحة مفاتيح خاصاً به ينبغي أن يُعلن المضيف أنه كذلك، لا هذا الصندوق.
- ولا شيء يُعلن الانتقال إلى الجاهزية. فالمضيف الذي يتفاعل مع `onMount` ببدء تحميل عليه أن يعلن النتيجة بنفسه؛ فـ `data-ready` خطاف تنسيق، لا منطقة حيّة.

## المكوّنات ذات الصلة

- [NodeCanvas](./node-canvas.md) — سطح الكاميرا فوق المحتوى؛ الخطوة التالية فوق تركيب فارغ.
