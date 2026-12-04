---
title: Masonry بناء مرصوص
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry بناء مرصوص

`HkMasonry` شبكة متدرّجة خفيفة قائمة على القياس: فيحزم تدفّق العناصر في أعمدة flex مستقلة، وكل بطاقة تُسقَط في العمود **الأقصر** حالياً وفق ارتفاعها **المقاس**، فيُقرأ كل عمود كمكدّس متّصل — بطاقة بعد بطاقة، لا شريط صفوف ينتظر أطول جاره. وهي لا تملك تمريراً ولا افتراضية؛ بل كتلة عادية تتحجّم من محتواها.

- الشقيق الافتراضي المالك للتمرير المجمَّع في مجموعات هو [HkWaterfall](./waterfall.md). فاستعمل هذا المكوّن حين تكون مجموعة البطاقات محدودة وتعيش داخل سطح يتمرّره المضيف أصلاً — متن حوار، أو درج إعدادات، أو قسم صفحة.
- قائمة البطاقات بعمود واحد هي `HkCardList`؛ وإن كانت كل البطاقات بالارتفاع نفسه فالشبكة العادية أبسط من الحزم.
- يشحن المكوّن صيغة Vue واحدة ولا نظير له في Rust، فمضيف Rust على السطح نفسه يحتفظ بتخطيطه الخاص.

## الاستيراد

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

لا مقابل له في Rust: فـ `packages/components/src` لا تحمل `Masonry` ولا أساس شبكة متدرّجة، فالحزم موجود على جانب Vue وحده.

## الحزم بالقياس

كل بطاقة تجلس في غلاف يرصده المكوّن بـ `ResizeObserver`: فحين يتغيّر ارتفاع محتوى بطاقة — بتبدّل صفوف في موضعها — يُبلَّغ بالارتفاع الجديد ويُعاد حزم كل ما تحته. والغلاف شفّاف للتخطيط (`min-width: 0`) ووُجد ليحصل الراصد على صندوق واحد مستقرّ لكل مفتاح مهما صيّرت البطاقة. وتقرير ارتفاع صفري (شجرة فرعية `display: none`) يُتجاهَل، فتحتفظ البطاقة المخفية بآخر ارتفاع معروف لها بدلاً من إفساد الجدول.

وهذا سبب كون التخطيط أعمدة flex لا أعمدة CSS المتعدّدة: فموازن الأعمدة المتعدّدة يجزّئ المحتوى وقد يتقادم، فيُبقي ارتفاع العمود السابق للتغيير ويقصّ البطاقات عند الحافّة السفلى القديمة؛ أما أعمدة flex فلا شيء فيها ليُجزَّأ — فالبطاقة تُوضَع كاملة أو يكون التخطيط خاطئاً.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## الأعمدة

`columns` عدد أو `"auto"` (الافتراضية)؛ ويستنبط `"auto"` العدد من العرض المقيس للجذر ومن `columnMinWidth` (220px افتراضياً)، دون واحد أبداً. ولأن كل الأعمدة تشترك في `flex: 1 1 0` يبقى الارتفاع المقيس في عمود صالحاً في كل غيره — وتلك النقطة الثابتة هي سبب تقارب حلقة القياس/الحزم بعد إعادة توزيع واحدة بدلاً من التذبذب.

وتمشي العناصر **من الأول إلى الأخير** إلى العمود الأقصر حالياً، فيحافظ الحزم على ترتيب القراءة بقدر ما تسمح به الارتفاعات. والارتفاع الذي لم يبلّغ به الراصدون بعد يُحتسَب **وحدة واحدة** لا صفراً: فبالأصفار المجرّدة تبقى كل المجاميع متساوية ويهجر المسح التدفّق كلّه في العمود الأول، فالتدفّق غير المقيس يُحزَم جشعاً بالعدد ويصحّح نفسه في أول تمريرة رصد.

والأعمدة متباعدة بهوامش أشقّائها لا بـ `gap` على الحاوية، فلا يكلّف العمود الفارغ المنطوي أي فجوة على أي حافّة — والعمود بلا بطاقات (عناصر أقل من الأعمدة) ينطوي إلى عرض صفر بدلاً من ترك الناجي بنصف العرض إلى جانب شبح. ويضبط المضيفون الكثافة بخاصية CSS المخصّصة `--hk-masonry-gap`، وهي تقود فجوة البطاقات الرأسية وهامش الأشقاء الأفقي معاً.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## الفراغ والمفاتيح

`itemKeyOf` توفّر الهوية المستقرة التي يُبنى عليها جدول الارتفاعات وانتقالات ما بين الأعمدة؛ وبدونها يفتح التدفّق بالفهرس الموضعي، وهو يظل يُصيّر لكنه يعيد قياس كل غلاف كلما حُذف عنصر من الوسط. ومصفوفة `items` الفارغة تُصيّر فتحة `empty` مكان الأعمدة داخل الجذر نفسه.

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## إمكانية الوصول

- تأخذ الشبكة اسمها من `ariaLabel`؛ وبدونه تكون `div` بلا اسم ويتلقّى مستخدم قارئ الشاشة بطاقاتها بلا منطقة يتخطّاها به.
- ترتيب القراءة هو ترتيب DOM للأعمدة، والحزم يمشي في التدفّق من الأول إلى الأخير بالعمود الأقصر، فموضع البطاقة في DOM ليس موضعها في `items`. وحين يهمّ ترتيب التدفّق أعطِ كل بطاقة عنوانها الخاص واجعل العنوان وحدة التنقّل.
- الغلاف المقيس شفّاف للتخطيط ولا يحمل دلالة خاصة به، فيبقى اسم البطاقة الذي يُنطق به هو اسم البطاقة.
- لا يضيف المكوّن أي معالجة لوحة مفاتيح: فأي موضع تركيز هو للجريان، بالترتيب العادي للمستند.

## المكوّنات ذات الصلة

- [Waterfall](./waterfall.md) — الشقيق الافتراضي المالك للتمرير والمجمَّع في مجموعات لتدفّقات الدردشة.
- `CardList` — قائمة البطاقات بعمود واحد مع ترقيم الصفحات والحالة الفارغة.
- [Card](./card.md) — البطاقة التي تُصيّرها فتحة `card` عادةً.
- [EmptyState](./empty-state.md) — اللوحة التي تُصيّرها فتحة `empty` عادةً.
