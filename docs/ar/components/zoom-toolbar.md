---
title: شريط التكبير
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar شريط التكبير

`HkZoomToolbar` هي مجموعة التكبير العائمة التي تركب فوق عارض صورة أو مشهد: زر تصغير، وقراءة نسبة مئوية، وزر تكبير، و — فقط ما دام العرض بعيداً عن حالة راحته — زر إعادة ضبط. وهي تعكس حالة العارض عبر خصائصها وتمرّر النيّات عبر أحداثها؛ ولا تنفّذ تكبيراً بنفسها.

- استخدمها عندما يملك العارض مستوى التكبير أصلاً ويحتاج مجرد المظهر الذي ينقره المستخدم؛ فالمكوّن بلا حالة على الجانبين، فتبقى الكاميرا حيث يجب أن تكون.
- ونظير Rust، `ZoomToolbar`، نظير واحد لواحد لهذا المكوّن (الأصناف نفسها، والنيّات الثلاث نفسها، وبوابة الرسم نفسها) وهو البديل المقصود لـ [ZoomControls](./zoom-controls.md) الأقدم (مرآة على النصفين، `HkZoomControls` / `ZoomControls`)، الذي يحمل إشارته وعائلته من الرموز `--hi-*` وعائلة أصناف مختلفة.
- والسطح الكامل للكاميرا الذي يشحن تحريكه وتكبيره هو [NodeCanvas](./node-canvas.md)؛ والشريط هو المظهر الذي تركّبه فوقه.

## الاستيراد

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

في Vue يُصدَّر المكوّن باسمه `Hk*` وحده. وفي Rust يكون النظير دالة عادية، `ZoomToolbar(ZoomToolbarProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `ZoomToolbar { … }` ويجوز حذف كل خاصية.

## المقياس والنسبة وبوابة الرسم

`zoom` **مقياس** لا نسبة مئوية: فـ `1` هي 100%، والتسمية هي `Math.round(zoom * 100)` متبوعةً بـ `%`. ولا يرسم المكوّن شيئاً إطلاقاً ما دام العرض غير مكبَّر وغير قادر على التصغير:

```text
if (!isZoomed && !canZoomOut) return null;
```

تلك البوابة هي سبب قدرة الشريط على التركيب بلا شرط فوق عارض: ففي الراحة — ملائماً، أو مصغَّراً إلى أقصى حدّ — لا شيء يُعاد، فيختفي المظهر وتحتفظ الصورة بالسطح كاملاً.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

المجموعة `position: absolute` في ورقتها (أعلى اليمين، بإزاحة رمز التباعد الخاص بالسطح)، فتحتاج سلفاً موضوعاً — إطار `position: relative`، أو غلاف اللوحة الخاص بالعارض. ومتى رُكّبت على متن الصفحة ثُبّتت في زاوية المستند العلوية اليمنى بدلاً من ذلك.

## الأزرار الثلاثة وحرّاسها وبوابة الإعادة

الأزرار، بترتيب الورقة:

| الخانة | الرمز | الصنف | `disabled` عندما |
| --- | --- | --- | --- |
| تصغير | `zoom-out` من lucide بمقاس 14px | `hk-zoom-btn` | `!canZoomOut` |
| القراءة | — | `hk-zoom-label` | (ليس عنصر تحكم) |
| تكبير | `zoom-in` من lucide بمقاس 14px | `hk-zoom-btn` | `!canZoomIn` |
| إعادة الضبط | `rotate-ccw` من lucide بمقاس 14px | `hk-zoom-btn hk-zoom-reset-btn` | لا يُعطَّل أبداً — إما يُرسم أو يغيب |

و`isZoomed` تؤدي دورين: فهي نصف بوابة المكوّن أعلاه **و** بوابة رسم زر الإعادة نفسه. وزرّا الدرج موجودان دائماً ما دامت المجموعة؛ ويُعطَّلان لا يُزالان، فتحفظ المجموعة عرضها ويرى المستخدم أن حداً بلغه بدل أن يشاهد زراً يختفي. وينفصل زر الإعادة عن زرَّي الدرج بإطار ابتدائي سطري، ولهذا كان الترتيب تصغير ← تسمية ← تكبير ← إعادة ثابتاً لا تفضيلاً تنسيقياً.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

المجموعة الأولى عند السقف — التكبير معتَّم، والإعادة حاضرة. والثانية عند الأرض: فهي غير مكبَّرة لكنها ما زالت قادرة على التصغير، فتُرسم المجموعة والتصغير معتَّم و**بلا زر إعادة إطلاقاً**. ولاحظ أن المجموعتين موضوعتان مطلقاً في الإطار نفسه، فتتراكبان في المعاينة؛ وذلك توضيع الورقة، لا خلل تراكب.

## تدوير التسمية والحالة غير المحدودة

تدوّر Vue بـ `Math.round(zoom * 100)`، أي النصف **إلى أعلى** نحو +∞: فـ `1.005` تُقرأ `101%`، و`0.995` تُقرأ `100%`، و`-0.004` تُقرأ `0%` — فـ JavaScript لا تطبع `-0` أبداً. ويعيد نظير Rust إنتاج ذلك بـ `js_round` الخاصة به لا بـ `f64::round` (التي تُرسل التساويات بعيداً عن الصفر وتختلف عند `x.5` بالضبط)، ويضيف حالة واحدة لا جواب لـ Vue عنها: فـ `zoom` غير المحدودة (‏`NaN` من حساب كاميرا فاشل) تُحلّ في النسخة المطابقة إلى `0`، حيث تطبع JavaScript‏ `NaN%`. وكل قيمة أخرى تُرسم متطابقة بايتاً ببايت.

وتحمل النسخة المطابقة مفاتيح i18n نفسها لـ `aria-label`s الثلاثة (`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`، بالنصوص الإنجليزية كبدائل)؛ وتقرأ Vue‏ `hikari::zoomToolbar.*` بالبدائل نفسها، فيتطابق DOM الإنجليزي على الجانبين.

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## التفاعل

الشكلان بلا حالة: فكل ضغطة تُطلق نيّة ولا تكتب شيئاً عائداً. ولا يوجد `update:zoom` — فالمضيف الذي يتجاهل حدثاً يرى التسمية ثابتة بينما تتحرك الكاميرا، فتوصيل النيّات إلزامي لا اختياري.

وأحداث Vue هي `zoomIn` و`zoomOut` و`reset`، كلها بلا حمولة. ويُتوقّع من المضيف أن يحرّك مقياسه، ويعيد حساب `canZoomIn` / `canZoomOut` / `isZoomed` منه، ويمرّرها عائدةً. ولأن الحرّاس خصائص، فالمضيف الذي ينسى إعادة حسابها يترك أزراراً حيّة لا تفعل شيئاً أو ميتة يجب أن تعمل — فالمكوّن لا يشتقّ الحرّاس أبداً.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**الخصائص** — `ZoomToolbar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

لا يوجد سياج Rust لهذه الحالة بالقصد: فحالة النسخة المطابقة الوحيدة هي الخصائص، فلو كان للمثال التفاعلي لقطة لكانت الإطار الساكن نفسه الذي في القسم الأول. فمضيف Rust يكتب النيّات بنفسه — يقرأ المقياس الجديد من حدث، ويعيد اشتقاق الحرّاس الثلاثة، ويمرّرها عائدةً كـ `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed`.

ومسار اللمس هو الأزرار الثلاثة نفسها — فلا إيماءة على الشريط نفسه، ولا نقر مزدوج، ولا ضغط مطوَّل. فالعجلة والقرص للعارض تحته، ولهذا لا يحمل الشريط معالجات إيماءة إطلاقاً.

## Rust: كاميرا متحكَّم بها، وما تتركه النسخة المطابقة

النسخة المطابقة دالة خالصة لخصائصها. فـ `zoom` ترجع افتراضياً إلى `1.0` (وتعلّمها Vue مطلوبة؛ وخاصية Rust يجب أن تكون قابلة للبناء بـ `Default`)، والحرّاس الثلاثة ترجع افتراضياً إلى `false`، والنيّات الثلاث هي `on_zoom_in` / `on_zoom_out` / `on_reset` من النوع `Option<EventHandler<MouseEvent>>`. والأزرار هي `Button` المنعكسة عند `variant: ghost, size: sm`، تماماً كما ترسم Vue‏ `HButton` — فقاعدة الورقة `.hk-zoom-btn.hk-btn` لا تطابق إلا عندما تصل عائلتا الأصناف إلى عنصر واحد، فعناصر الأزرار المكتوبة يدوياً تفقد المقاس 24×24.

والاختلافات التي توثّقها ترويسة المصدر:

- **لا عنصر تحكم للملاءمة.** فللمصدر المعتمد ثلاث نيّات بالضبط (تصغير / تكبير / إعادة). ولا زر "fit" هنا ولا سلّم: فمستوى التكبير يخصّ العارض الذي يغذّي `zoom`، ورياضيات المستوى الوحيدة في المكوّن هي تسمية النسبة. وسلالم ±5% / ±15% تعيش في عائلة الخريطة المصغّرة، لا هنا.
- **الرموز ترميز ثابت موثوق.** فالنسخة المطابقة تركّب مسار بيانات lucide عبر `dangerous_inner_html` على مضيفها `display:contents` الخاص (فابن `svg {}` في `rsx!` سيُخلق في نطاق HTML ولا يرسم أبداً). ويحمل كل غلاف صنف lucide الخاص `class="lucide lucide-{name}-icon lucide-{name}"` مع `aria-hidden="true"`، فتبقى `aria-label` الخاصة بالزر هي الاسم الذي يمكن الوصول إليه في الشكلين.
- **التسميات تأتي من مفاتيح i18n.** فالنسخة المطابقة تقرأ `components.hk.zoomToolbar.*` حيث تُثبّت Vue النصوص الإنجليزية في دالة عرضها؛ والبدائل هي الكلمات نفسها، فيتطابق DOM الإنجليزي ولا يختلف إلا بناء مترجم.
- **`zoom` لها قيمة افتراضية.** فعلامة `required` في Vue لا نظير لها في Rust على بنية خصائص قابلة للبناء بـ `Default`، فـ `zoom` المحذوفة ترسم `100%` بدل أن يفشل البناء.

ونتيجة لذلك الأخير تظهر في اللقطة نفسها: فـ `zoom` الخاصية الوحيدة التي تختلف بين الشكلين في موضع الاستدعاء بما يغيّر البكسلات **عند حذفها**، والحرّاس هي ما تبوّب الأزرار — فمرّر الأربعة صريحةً دائماً فتتطابق المعاينتان.

واللقطات لا تُشغّل معالج حدث أبداً، فجانب Rust من كل مثال أعلاه إطار ساكن: فالأزرار تحمل سمة `disabled` أو يغيب زر الإعادة، ولا يمكن الضغط على شيء.

*ملاحظة لقطة Rust:* تُظهر البطاقة HTML الثابت الذي تصدره النسخة المطابقة — صفةً بصفة ما ترسمه Vue قبل التفاعل، لا أداة حيّة.

## إمكانية الوصول

- الاسم الذي يمكن الوصول إليه لكل زر هو `aria-label` الخاصة به — "Zoom out"، و"Zoom in"، و"Reset zoom" — والرموز زخرفة `aria-hidden`. ولا شيء يُعلَن من الرمز، فالتسميات هي العقد كله.
- وقراءة النسبة span عادي بـ `user-select: none`. وهي ليست `role="status"` ولا تعلن نفسها: فالمضيف الذي يريد أن يُنطق المستوى الجديد عليه أن يعلنه، لأن قراءة تتغيّر بصمت غير مرئية لقارئ الشاشة.
- و`disabled` تُخرج زر الدرج من ترتيب التبويب لمدة الحد وحده — فهو زر معطَّل أصلي، فيتولّى المتصفح فقد التركيز؛ وزر الإعادة لا يُعطَّل أبداً بل يغيب، وهو الشكل الصحيح لـ "لا شيء يُعاد".
- والمجموعة `position: absolute` ولا تحمل دوراً خاصاً بها: فهي ليست علامة معمارية لشريط أدوات، فلا تظهر في قائمة العلامات. فضعها داخل تسمية العارض نفسه عندما يحتاج العارض أن يُتنقّل فيه كمجموعة.
- والتباين: تستخدم القراءة رمز الحبر الخفيض على سطح بشفافية 85% مع ضباب خلفي. وفوق صورة مزدحمة يكون الضباب هو ما يُبقيها مقروءة؛ والمضيف الذي يزيل مرشّح الخلفية (متصفح لا يدعمه) يحصل على حبر خفيض عادي على لوحة شبه شفافة.

## المكوّنات ذات الصلة

- [ZoomControls](./zoom-controls.md) — مجموعة التكبير الأقدم، مرآة على النصفين (`HkZoomControls` / `ZoomControls`)، بإشارتها وعائلة رموزها؛ ففضّل هذا المكوّن للأسطح الجديدة.
