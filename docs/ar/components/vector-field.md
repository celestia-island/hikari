---
title: حقل المتجهات
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

يحوّل `HkVectorField` متجه تضمين حقيقي واحد إلى صورة قابلة للمقارنة: يصبح كل بُعد نقطة داخل كرة أو مكعب، ويعرض منظر إسقاطي متعامد ثابت ذلك الشكل على لوحة canvas 2D.

تستخدم القيم الموجبة والسالبة والصفر أحباراً مختلفة من السمة، بينما تتبع سلّم حجم وشفافية من ثماني درجات `|value| / max|value|`، لذلك تبدو صفوف 768 و1024 و3072 بُعداً مختلفة من النظرة الأولى.

- تُبنى التسمية أسفل اللوحة من الخاصية `model` وعدد الأبعاد (`"DeepSeek Embedding · 768 dims"`)، مما يفصل المتجه الخام عن وسمه.
- التخطيط حتميّ لعدد أبعاد و`shape` معيّنين: بلا أرقام عشوائية ولا قيم ملفقة، لذا يرسم المتجه نفسه الحقل نفسه دائماً.
- يعرض `null` و`[]` الحالة الفارغة (نص مترجم وكفاف متقطّع)، بينما تُتخطّى المدخلات `NaN` أو اللانهائية وتُستبعد من الإحصاءات.

## الاستيراد

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

المكوّن خاص بـ Vue فقط (بلا نظير في Rust)، وتُصدّر نقطة الدخول نفسها في الحزمة الدوال النقية `vectorFieldStats` و`vectorFieldPoints` و`vectorFieldFrame` إضافةً إلى الاسم البديل `HVectorField`.

## كيف يُرسم الحقل

تضع الكرة البُعد `i` من `n` على شبكة فيبوناتشي الكروية (الحلزون الذهبي الزاوية لفوجل 1979، مع عودة روبرتس إليه في 2018)، ويضعه المكعب على متتالية هالتون ثلاثية الأبعاد بالأساسات 2 و3 و5 (هالتون 1960). يشترك المنظران في إسقاط متعامد ثابت (دوران 45° ثم ميل `atan(1 / sqrt(2))`) يضع المكعب داخل القرص الوحدوي نفسه الذي تشغله الكرة.

- لا تحرّك القيمة نقطتها؛ يحملها الإشارة (أحبار السالب والصفر والموجب) وسلّم مقدار من ثماني درجات، فتبقى الأبعاد القوية مقروءة فوق الضعيفة.
- يمكن لصف جدول تحميل `HkVectorField` واحد بـ `size={40}` و`:show-caption="false"`، ويمكن للوحة تفاصيل استخدام `size` أكبر مع إبقاء التسمية الافتراضية.
- يقرأ canvas المتغيّرات `--hk-vector-field-ink-positive` و`--hk-vector-field-ink-negative` و`--hk-vector-field-ink-zero` و`--hk-vector-field-ink-frame`، لذا يتبع الرسم السمتين الفاتحة والداكنة دون ألوان مثبّتة.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

تمرير `vector={null}` أو `vector={[]}` ينتج الكفاف الفارغ المتقطّع مع تسمية الحالة الفارغة المترجمة، بلا عنصر `canvas`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## إمكانية الوصول

- اللوحة ذات `role="img"`، واسمها الميسَّر هو `ariaLabel` إن قُدّم، وإلا الملخّص المترجم لعدد الأبعاد والأصغر والأكبر والمتوسط ومعيار L2.
- تأتي التسمية والملخّص من لغات hikari الإحدى عشرة تحت `hikari::vectorField.*`؛ ويمكن للمضيف تجاوز اسم اللوحة عبر `ariaLabel` وتنسيق أرقام الملخّص عبر `formatValue`.
- الـ canvas نفسه عليه `aria-hidden="true"`، وفي الحالة الفارغة تُخفى التسمية أيضاً عن تقنيات المساعدة لأن اسم اللوحة الميسَّر يصف الحالة الفارغة أصلاً.
- تتشارك كل أبعاد الصف الواحد لوحة canvas واحدة، لذا لا تضيف عشرات الصفوف بمئات إلى آلاف الأبعاد عقد DOM لكل بُعد؛ يبقي `ResizeObserver` وتنظيف إعادة الرسم ضمن التخطيط المرئي.

## المكوّنات ذات الصلة

- [CalendarHeatmap](./calendar-heatmap.md) يعرض شبكة قيم عبر الزمن؛ وحقل المتجهات هو الفكرة نفسها مطبّقة على أبعاد متجه واحد.
- [GaugeRing](./gauge-ring.md) هو القراءة المدمجة لقيمة واحدة للإحصاءات التي يلخّصها هذا المكوّن نصاً.
