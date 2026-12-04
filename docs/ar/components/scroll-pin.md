---
title: ScrollPin تثبيت أثناء التمرير
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin تثبيت أثناء التمرير

`HkScrollPin` هو محتوى لاصق بعقد للفراغ الأبيض: تركبه الفتحة على أحد حافّتي أقرب مضيف تمرير موسوم ولا ينزلق مع التمرير أبداً، ويسافر معه تباعد المضيف، فيحتفظ شريط أدوات أو ترويسة خطوات مثبَّت بمساحة تنفّسه بدل أن يلتصق بالترويسة أعلاه. وهو غلاف `position: sticky` صِرف — فذلك كل ما يرسمه، مع العقد الذي يحدد من أين يأتي الفراغ الأبيض.

- للمنطقة القابلة للتمرير نفسها استخدم [HkScrollContainer](./scroll-container.md)؛ وهذا المكوّن هو ما تضعه داخلها.
- ولتعويم حبّة أو شريط ميناء فوق قائمة تتمرّر، فذلك [HkScrollProgressDock](./scroll-progress-dock.md)، لا تثبيت.
- ولترويسة تنتمي إلى بطاقة لا إلى منطقة تمرير، ففتحة ترويسة البطاقة نفسها هي المكان الصحيح.

## الاستيراد

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

توثّق هذه الصفحة تطبيق Vue وحده: فـ `packages/components/src` لا يشحن تثبيت تمرير في Rust، ومن ثمّ كل مثال أدناه مكتوب بـ TSX.

## الجوانب

`side` هي حافة مضيف التمرير التي يُثبَّت عليها: `top` (الافتراضية)، أو `bottom`، أو `left`، أو `right`. فالتمرير العمودي يثبّت أعلى وأسفل، والأفقي يساراً ويميناً؛ والجانب الذي يخالف المحور المعرَّف للمضيف يُطلق تحذيراً في التطوير لا خطأً في وقت التشغيل، فيبقى التضارب مرئياً ما دام البناء جارياً.

يجب أن يجلس التثبيت داخل تدفّق التمرير الخاص بالمضيف — لا داخل سلف `position: absolute` أو `position: fixed`، ولا خلف سلف `overflow: hidden` بينه وبين المضيف، فذلك يكسر اللصق. أما التراكب فمُعالَج من أجلك: يطفو التثبيت فوق المحتوى المتمرّر، ويستطيع المضيف إعادة ضبط الطبقة عبر `--hk-scroll-pin-z` أو الخاصية `z`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## الاستراتيجيات

يحدد `strategy` مَن يملك الفراغ الأبيض الذي يحجزه المضيف للمحتوى:

- `auto` (الافتراضية) تقرأ المضيف: فالمضيف الذي يرسم هوامشه بنفسه (يحمل سمة `data-pad-cover` ويعرّف قيمة `--hk-scroll-pad-*` المطابقة) يُحلّ إلى `offset`؛ وكل مضيف آخر يُحلّ إلى `bleed`.
- `offset` تتوقف عند خط الهامش المعرَّف للمضيف وتدع المضيف يرسم المنطقة فوق التثبيت أو تحته، فيغيب المحتوى المتمرّر تحت الفراغ الأبيض بدل أن يظهر عبر فجوة.
- `bleed` تدمج تباعد المضيف داخل التدفق في التثبيت نفسه (تباعد زائد هامش سالب)، فيرسم خلف التثبيت نفسه فوق منطقة التباعد ويسافر الفراغ الأبيض مع المحتوى المثبَّت. وهذا لا يكون آمناً إلا لتثبيت على الحد — فتثبيت `bleed` الأعلى يجب أن يكون أول عنصر في المحتوى المتمرّر، وتثبيت `bleed` الأسفل آخره — وإلا لتراكب الهامش السالب مع شقيق سابق.
- `none` عنصر لاصق عادي ملتصق بالحافة، لمضيف بلا تباعد معرَّف أو لمستهلك يرفض العقد.

تُكتب الاستراتيجية المحلولة على العنصر الجذر بـ `data-strategy`، فيجد الـ stylesheet مفتاحاً واحداً يعتمد عليه. ويجري الحل مرة واحدة عند التركيب: فالتثبيت الذي يغيّر مضيفه يحتاج إلى مفتاح جديد من المستهلك.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

كلا التثبيتين أعلاه على حدّ من حدود المحتوى المتمرّر، وهذا ما يجعل `bleed` — الاستراتيجية التي تُحلّ إليها `auto` على مضيف لا يرسم هامشاً خاصاً به — مشروعة لهما. أما شريط أدوات في وسط التدفق فينبغي أن يُعطى `strategy="none"`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## إمكانية الوصول

- لا يضيف التثبيت أي `role` أو اسم أو محطة تبويب خاصة به: فهو غلاف. وكل ما يستقرّ داخله يحتفظ بدلالاته، فشريط الأدوات داخل تثبيت يبقى شريط أدوات، والمحتوى المثبَّت يبقى قابلاً للوصول بترتيب القراءة.
- يبقى المحتوى اللاصق حيث يضعه التخطيط، فترتيب DOM هو ترتيب القراءة: والتثبيت الذي هو أول ابن في المحتوى المتمرّر يسبق كل ما يطفو فوقه، في شجرة إمكانية الوصول كما على الشاشة.
- الصف المثبَّت الذي يغطي المحتوى عند لصقه ليس إلا تراكباً بصرياً؛ فالمحتوى الفعلي تحته ما زال حاضراً في الشجرة، فيقرأ مستخدم قارئ الشاشة القائمة كاملة دون حاجة إلى التمرير.
- يحذّر المكوّن في التطوير عندما يكون المضيف غير موسوم أو عندما يخالف الجانب محور المضيف. ويشير التحذيران معاً إلى إخفاق حقيقي في الاستعمال — فالتثبيت بلا عقد للفراغ الأبيض يلتصق، والتثبيت الأفقي على متمرّر عمودي لا يلتصق أبداً.
- لا يحمل شيء هنا مستمعاً، فلا يحتاج فكّ التركيب إلى تنظيف، ولا يترك التثبيت حالة خلفه.

## المكوّنات ذات الصلة

- [HkScrollContainer](./scroll-container.md) — مضيف التمرير الموسوم الذي يلتصق هذا التثبيت داخل منفذه.
- [HkScrollProgressDock](./scroll-progress-dock.md) — حبّة شريط الصفوف المرساة عند حافة منفذ العرض.
- [HkEdgeGlow](./edge-glow.md) — الشريط الحافّي المرسوم، للمحتوى الذي يختفي بدل أن يلتصق.
- [HkCard](./card.md) — البطاقة التي تكون ترويستها صفاً ثابتاً فوق متن قابل للتمرير.
