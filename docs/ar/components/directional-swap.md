---
title: DirectionalSwap تبديل اتجاهي
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap تبديل اتجاهي

`HkDirectionalSwap` هو تبادل المحتوى الذي يعرف الاتجاه: تنزلق اللوحات من حافة بينما تتلاشى خارجةً نحو الحافة الأخرى، فيقول الحركة إن القارئ مضى **إلى الأمام** أو **إلى الخلف**. وهو مفردات تدفّق خطوات، أو معالج، أو عارض تعريف تفاعلي، أو مفتاح تبديل بين مصدر ومعاينة.

- استعن به حين يكون للتبديل *اتجاه*. وإن كان تغيّر المحتوى بلا اتجاه، فـ [Crossfade](./crossfade.md) هو الأصل الصحيح — وذلك عمداً: فعقده "شفافية صرف، وليس تحويلاً أبداً"، وهو ما تعتمد عليه كل مستهلكاته القائمة، فتقعد الحركة في هذا المكوّن الثاني بدل خاصية في ذاك.
- وكالذوبان، يكدّس الجيلين في خلية شبكة واحدة، فتحتفظ الخلية بارتفاع الجيل **الأطول** طوال التبادل، ولا ينكمش السطح في منتصف الحركة أبداً. والتبديل بين لوحتين مختلفتي الارتفاع يظل يقفز في الإطار الذي يبدأ فيه التبادل وينتهي؛ و`animateHeight` الاختياري هو الجواب، موصوفاً أدناه.
- المكوّن **في Vue وحده**: فـ `packages/components/src` لا تشحن `DirectionalSwap`، فمضيف Rust لا نظير له. وأقرب الخيارات في Rust هي الذوبان في [Crossfade](./crossfade.md) والتحوّل المقيس في [TransitionContainer](./transition-container.md).

## الاستيراد

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` مكوّن؛ و`resolveSwapDirection` و`SwapDirection` تصديران مسمّيان بجانبه. و`resolveSwapDirection(order, previous, next)` يحوّل تسلسل المضيف نفسه إلى `"forward"` / `"back"`: يقارن موضعي المفتاحين في `order` ويرجع فقط حين يقعد التالي قبل سابقة. والمواضع المجهولة على أي جانب تُحلّ **إلى الأمام**، فتبديل ليس خطوةً (تبويب، أو مفتاح نمط) يحصل على اتجاه واحد ثابت قابل للتكرار بدل الوميض بين اثنين.

## الاتجاه، والمحور، والانتقال

`direction` بيانات، لا صنفاً على المضيف أن يتذكّره: فالأمام يدخل من الحافة النهائية ويخرج عبر حافة البداية، والخلف ينعكس عنها، والاختيار يبلغ DOM كـ `data-direction` على جذر المضيف. و`axis` (`horizontal` افتراضياً، أو `vertical` للأسطح المتكدّسة) تُكتب `data-axis`، وورقة الأنماط — لا المكوّن — هي مالك الهندسة: مجموعة قواعد لكل محور، فيشترك الأفقي والرأسي في زوج واحد من الخصائص المخصّصة.

و RTL يعكس مفردات الأفقية مرة أخرى: تحت `[dir="rtl"]` يسافر "الأمام" في الاتجاه الآخر على الشاشة، وهذا ما يعنيه "انتقل القارئ إلى الأمام" في تخطيط من اليمين إلى اليسار.

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` طول التبادل بالمللي ثانية (افتراضي العائلة 300) و`travel` المسافة بالبكسل (افتراضي 24 — صغيرة عمداً: تغيّر موضع، لا انزلاق صفحة). وكلتاهما تُكتب على المضيف كخصائص مخصّصة مضمّنة (`--hk-swap-duration`، `--hk-swap-travel`)، وهكذا تقرأ قواعد الورقة وانتقال الارتفاع ساعة واحدة. والتبديل الثاني أعلاه يعرض `axis="vertical"` مع `travel={12}`، تبديلاً `back` على محور مختلف وبانتقال أقصر؛ وصفتا الاتجاه والمحور هما ما تعرضه المعاينة كبيانات، أما الانتقال نفسه فحركة لا تستطيع المعاينة تثبيتها.

## الارتفاعات وانتقال الارتفاع الاختياري وحدث التبديل

تضمن الشبكة شيئاً واحداً وله كلفة: فتحتفظ الخلية بالجيل **الأطول** طوال التبادل، فيقفز التبديل بين لوحتين مختلفتي الارتفاع — أطول في اللحظة التي يبدأ فيها التبادل، وأقصر في الإطار الذي ينتهي فيه. و`animateHeight` (اختياري، معطّل افتراضياً) يلطّف ذلك بالضبط: يُجمَّد الغلاف عند الارتفاع الذي كان له قبل إدراج النسخة الداخلة، ويتحوّل إلى ارتفاع الجيل الداخل **الخاص به** في المدة نفسها ومنحنى التسارع نفسه الذي للانتقال، ويُفلت عائداً إلى `auto` حالما يستقرّ الدخول ولا تبقى نسخة خارجة.

عقدان يفترضهما التحوّل في مضيفه: أن لا يثبّت المضيف `height` / `min-height` على `.hk-dswap-item` (فالقراءة تُرتخي العنصر، والتثبيت يبطلها — قِس اللوحة، أي طفل العنصر، بدلاً منه)، وأن يكون المضيف border-box بلا حشو ولا حدّ خاص به (فالقراءات أرقام `getBoundingClientRect` تُكتب في `height`). والآلية ساندويتش تخطيط قسري حول الكتابتين، **بلا إطارات حركة في أي مكان** — فكتابة هدف محكومة بإطار تجوع في التبويبات الخلفية.

`swap` يُطلق حالما يستقرّ التبادل، بـ `{ key, previous, direction }`، فيستطيع المضيف أن يعطي أدوات تمريره وإدارة تركيزه المفردات نفسها.

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

يُبقي المثال الاتجاه على جانب المضيف عمداً — فهذا هو العقد — بتذكّر المفتاح السابق بجانب الحالي وتمرير الاثنين إلى `resolveSwapDirection`؛ ويُظهر السطر المستقرّ ما يحمله محتوى `swap`. **ليس لأي مثال على هذه الصفحة سياج Rust**، ولا يمكن أن يكون: فـ `packages/components/src` لا تشحن `DirectionalSwap`، فلا صيغة Rust تُرسم ولا إطار ساكن يُرسم — والجوابان الوحيدان اللذان يملكهما عمود Rust لهذا المكوّن هما الذوبان في [Crossfade](./crossfade.md) والتحوّل في [TransitionContainer](./transition-container.md).

## النسخة الخارجة محتوى ميت، والحركة المخفّضة تبقي التلاشي

تُعلَّم النسخة الخارجة `inert` + `aria-hidden` خلال التبادل (وتُعاد إن أُلغي الخروج)، فلا تبقى نسخة مجمّدة من لوحة قابلة للوصول بـ Tab ولا بمؤشر قارئة الشاشة الافتراضي، وتجعلها الورقة `pointer-events: none` للفأرة. وتحتفظ الورقة أيضاً بالشيء الوحيد الذي لا تستطيع الشبكة التعبير عنه — `overflow: clip` — فتنزلق اللوحة الأطول من الصندوق المتقلّص عبره بدل أن تفيض.

وتحت `prefers-reduced-motion: reduce` يُبقى التلاشي ويُطرح الانتقال: فالمكوّن يصفّر `--hk-swap-travel` للتبديل، واستعلام الوسائط يضبط قاعدتي `transform` على `none`، ويُتجاوز انتقال الارتفاع كلياً (فمدة صفرية هي تفضيل "القفز"، لا تحوّل معطوب). والقراءات تحدث **لكل تبديل**، فإعداد نظام يتغيّر في منتصف الجلسة يُحترم في التبادل التالي. ومفتاح المضيف العام `html[data-css-animations="0"]` يتصرّف بالطريقة نفسها.

ويمكن لـ `<Transition>` المحكومة بـ rAF في Vue أن تعلق بالطريقة نفسها التي تعلق بها حول [Crossfade](./crossfade.md)، فيحمل هذا المكوّن الشكل نفسه من حارس الوقوع: بعد انقضاء النافذة مع عنصر خارجي مجمّد، يُكنس العنصر، ويُفلت الارتفاع الصريح (إن كان قد سُلّح تحوّل) ويُسقط الغلاف، فتُطبَّق المفاتيح تزامنياً من ذلك الحين. و`disabled` هو النسخة اليدوية من مخرج الطوارئ هذا. والتبديل التالي الأسرع يقاطع تحوّلاً جارياً بدل إعادة تشغيله: فيبقى التحوّل مسلَّحاً في حالته الوسطى، ويعيد التبادل التالي التجميد من هناك، فلا تُرى قفزة.

## إمكانية الوصول

- لا شيء يُعلن التبادل: فمحتوى اللوحة الداخلة هو ما يصل إليه القارئ، لكن لا منطقة حيّة تُطلق ولا اسم يتغيّر. وإن كان على القارئ أن يعرف "انتقلت إلى الخطوة الثالثة"، فقُلها في عنوان اللوحة نفسها أو في سطر الحالة في المضيف.
- التركيز **لا** يُنقل عنك، والنسخة الخارجة خاملة، فيفقد عنصر تحكّم مركَّز داخل اللوحة الخارجة تركيزه حالما تصيب السمة. انقل التركيز إلى اللوحة الداخلة قبل أن تغيّر `swapKey`؛ وحدث `swap` هو لحظة استقرار التبادل، لا اللحظة التي ينبغي أن يتحرّك فيها التركيز.
- الحركة المخفّضة تُسقط الإزاحة وتُبقي التلاشي، لأن الإزاحة هي الجزء الذي يستأذن في كفّه القرّاء الحسّاسون للحركة، والتلاشي لا يزال يحمل تغيّر الحالة. ويُتجاوز انتقال الارتفاع تحت التفضيل نفسه: فالقفز **هو** عقد الحركة المخفّضة هناك.
- عنصر المضيف يحمل `data-direction` / `data-axis` كبيانات. ولا شيء يعتمد عليها في المعنى؛ فهي خطّاف تنميط، لا وصفاً لما تقرؤه التقنيات المساعدة.
- `disabled` يرسم عنصراً عارياً بلا أصناف انتقال، فيكون التبديل متزامناً ولا يبقى أي محتوى حبيسَ شفافية 0 بانتظار حركة لن تعمل.

## المكوّنات ذات الصلة

- [Crossfade](./crossfade.md) — الذوبان في الموضع نفسه بلا انتقال، والنظير المرآة في Rust لهندسة هذا المكوّن.
- [TransitionContainer](./transition-container.md) — تحوّل الصندوق المقيس، حين يغيّر التبديل حجم الحاوية لا محتواها فقط.
- [ListTransition](./list-transition.md) — النظير في القوائم المفتَّحة، للصفوف لا للوحة واحدة.
- [PaneHolder](./pane-holder.md) — للوحات التي يجب أن تبقى مركَّبة بينما أخرى على الشاشة، وهو ما لا يستطيعه هذا التبديل المفتَّح.
