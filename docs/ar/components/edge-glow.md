---
title: EdgeGlow توهّج الحافة
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow توهّج الحافة

`HkEdgeGlow` هو رسّام التوهّج الحافّي الوحيد في المكتبة: شريط تدرّج منتشر يُفرَش على امتداد حافة واحدة أو أكثر من حافات أصله ذي الإحداثيات المحدّدة. تستخدمه أسطح التمرير لتقول إن جزءاً من المحتوى ما زال مختبئاً وراء إحدى الحافات؛ وأي سطح آخر يقصّ محتواه — مخططاً كان أم شريط صور متحرّكاً أم ترويسة ثابتة — يستطيع تركيبه مباشرة بدل إعادة كتابة الوصفة نفسها للعنصر الزائف.

- الشريط داخل منطقة تمرير يُركَّب عادةً نيابةً عنك: [HkScrollContainer](./scroll-container.md) يرسمه من أجل `fade` و`overflowGlow`.
- هذا ليس ستارة تعتيم: الشريط يلتصق بالحافة ويتلاشى نحو الداخل، وهو لا يعتّم السطح كله ولا يضبّبه، فإن كان المطلوب طبقةً فوق كل شيء فهذا مكوّن آخر.
- الخط الرفيع الذي يفصل كتلتين بدل أن يذوّب حافة هو مسطرة لا شريط — استخدم [HkDivider](./divider.md).

## الاستيراد

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

تغطّي هذه الصفحة تنفيذ Vue وحده: `packages/components/src` لا يتضمّن توهّجاً حافياً بـ Rust، فكل مثال أدناه مكتوب بـ TSX.

## الحافات

تأخذ خاصية `edges` جهاتٍ فيزيائية — `top` و`bottom` و`left` و`right` — ولا تأخذ أبداً الجهات المنطقية inline أو block. وهذا مقصود: المستهلكون الذين يحتاجون إلى رسّام هم أدوات التمرير الإرشادية، وحاوية التمرير تحلّ اتجاه الكتابة بنفسها أصلاً وتُسقط بدايتها ونهايتها المنطقيتين المرصودتين على الجهة الفيزيائية في الممر نفسه الذي تشتقّ فيه الأشرطة، فالحدّ المنطقي هنا يجعل المكوّن يخالف الشكل الهندسي الذي يرسمه.

الافتراضي يضيء الحافتين الأفقيتين في مجرى القراءة (`top` و`bottom`). وتُصيَّر الأشرطة بالترتيب المعياري `top` و`bottom` و`left` و`right` أيّاً كان الترتيب الذي يعدّده المستدعي، فيبقى DOM مستقراً بين عمليات التصيير. أما المصفوفة الفارغة فتركّب الجذر الخامل من غير أشرطة، وهذا ما يتيح لميزة أن تُشغّل شريطها وتطفئه دون تركيب الرسّام ونزعه.

الجذر هو `position: absolute; inset: 0`، ومن ثمّ يجب أن يكون المضيف ذا إحداثيات محدّدة. ركّبه آخر ولد في ذلك السلف ذي الإحداثيات المحدّدة — عادةً بعد منفذ العرض القابل للتمرير — كي يرسم فوق المحتوى.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## الحجم والانتشار واللون

`size` هي سماكة الشريط مقيسةً من الحافة نحو الداخل، و`feather` هو مقدار ذوبان طرفي الشريط العرضيين؛ وكلاهما يأخذ افتراضياً الرمز المشترك `--space-24`، وتعزّز `feather: "0"` النهايتين الصلبتين للشريط. أما `color` فهو حبر التدرّج عند الحافة — يتلاشى نحو الداخل إلى الشفافية — ويأخذ افتراضياً رمز اللون الأساسي بنسبة 32%، وهي الثقل الذي يشحنه شريط الإعدادات.

كل مِقبض هو نصّ عادي في فضاء قيم CSS، فالصيغة المعتادة هي متغيّر المستهلك الخاص بقيمة المكتبة بديلاً له: يضبط المضيف `var(--my-glow-size, var(--space-24))` ويكيّف ألوان الشريط من أي موضع أعلى الشجرة. انتشار الطرفين قناعٌ لا تدرّجاً ثانياً، وهذا ما يحفظ الشكل الهندسي دقيقاً على المحرّكات التي لا تدعم تركيب الأقنعة.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## التحريك والتراصّ

`animate` يضيف التنفّس المشترك — شفافية تتأرجح بين 0.62 و1 رجوعاً في مدة 2.6 ثانية، في حلقة CSS لا نهائية. ويبقى مطفأً افتراضياً بقرار مقصود: الشريط الساكن تلميح حالة ("الصف المحدّد يقع وراء هذه الحافة")، والتلميح الذي ينبض يلفت الانتباه إلى الأمر الخطأ؛ أما الشريط المتحرّك فزخرفة محيطة ("ثمة محتوى إضافي وراء هذه الحافة ما دام الشريط يتدوّل").

الرسّام زينة فقط: إنه `aria-hidden` و`pointer-events: none`، ولا يحمل محتوى قابلاً للتركيز ولا تنسيقاً خاصاً به. تُبقي قيمته `z-index: 2` تحت زخرفة شريط التمرير المتراكبة (10) وزر الرجوع (11) اللذين يجب أن يبقيا تفاعليين، والحلقة مسجّلة في ناقل التحريك الخاص بالمضيف، فيوقفها مفتاح التحريك العام، كما يوقفها `prefers-reduced-motion: reduce`.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## إمكانية الوصول

- الرسّام `aria-hidden="true"` في ترميزه الخاص، فلا يسهم بشيء في شجرة إمكانية الوصول: لا اسم، ولا دور، ولا إعلان. ولا يُخبَر مستخدم قارئ الشاشة أبداً بأن محتوى مختبئ وراء حافة.
- وهذا يعني أن المعلومات التي ينقلها التوهّج بصرياً ليس لها نظير يمكن الوصول إليه. فإن كان "ثمة المزيد" يهمّ مستخدم لوحة مفاتيح أو قارئ شاشة، فسطح aria الخاص بمنطقة التمرير هو المكان الذي يحمله — منطقة مسمّاة من [HkScrollContainer](./scroll-container.md)، أو سطر حالة يصيّره المضيف.
- `pointer-events: none` يمنع الشريط من ابتلاع النقرات على ما يغطّيه، فلا يصير شريط الحافة أبداً منطقة ميتة للمحتوى الذي تحته.
- حلقة التنفّس معطّلة تحت `prefers-reduced-motion: reduce` وبمفتاح التحريك العام الخاص بالمضيف؛ والافتراضي الساكن لا يتحرّك أبداً.

## المكوّنات ذات الصلة

- [HkScrollContainer](./scroll-container.md) — يركّب هذا الرسّام من أجل التلاشي وتلميح التحديد وتوهّج الفائض.
- [HkScrollPin](./scroll-pin.md) — أداة الحافة الأخرى: محتوى يثبت في مكانه بدل أن يذوب.
- [HkDivider](./divider.md) — المسطرة الرفيعة، للفصل الصلب.
- [HkCard](./card.md) — السطح ذو الإطار الذي يسكنه عادةً إطار مقصوص.
