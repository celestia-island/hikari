---
title: حاوية تمرير
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer حاوية تمرير

`HkScrollContainer` هو مضيف التمرير في المكتبة: صندوق يحوّل فتحته الافتراضية إلى منطقة التمرير الوحيدة لسطح، ويستبدل شريط التمرير الأصلي بالمظهر التراكبي، ويستشعر هندسة التمرير الحيّة ليتمكّن ما يُعلّقه المضيف حول الحافة — تلاشياً، أو توهّجاً، أو ميناءً، أو إشارة عودة إلى الأعلى — من التفاعل معها. فاستخدمها حيث ينمو المحتوى خارج صندوقه ويجب ألا يتحرّك التخطيط المحيط.

- وبطاقة يتمرّر متنها داخل مظهرها هي [HkCard](./card.md) بـ `scrollable`؛ فالبطاقة تملك التمرير هناك.
- ولتثبيت شريط أدوات أو ترويسة خطوات على الحافة بينما يتمرّر المحتوى تحته، ضعها في [HkScrollPin](./scroll-pin.md) داخل هذه الحاوية، لا في غلاف موضَّع مطلقاً.
- ولتسمية نطاق الصفوف المرئي لقائمة تتمرّر، غلّف المحتوى بـ [HkScrollProgressDock](./scroll-progress-dock.md).
- وتُرسم تلاشيات الحواف والتوهّجات بـ [HkEdgeGlow](./edge-glow.md)؛ وهذه الحاوية تركّبها لك ما دام `fade` أو `overflowGlow` مفعّلاً.

## الاستيراد

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

توثّق هذه الصفحة تنفيذ Vue وحده: فـ `packages/components/src` لا يشحن حاوية تمرير في Rust، فكل مثال أدناه مكتوب بـ TSX.

## المحور والفيض والتلاشي

تختار `axis` اتجاه التمرير — `vertical` (الافتراضية)، أو `horizontal`، أو `both`. وتكتب الحاوية الفيض المستشعَر لكل محور على جذرها كـ `data-h-overflow` / `data-v-overflow`، كل منهما إحدى `none` / `start` / `end` / `both`، فيستطيع المضيف تنسيق أداة حافة في CSS خالصة. ويستخدم الاستشعار نطاقاً ميتاً 1px، فلا يُبلِّغ تخطيط دون البكسل عن فيض أبداً.

ويكتم `fade` منفذ العرض على الجوانب التي ما زال فيها محتوى مخفي. و`fadeDistance` (الافتراضي 96) المسافة المخفية بالبكسل التي يتعمّق فوقها النطاق المضاء من قطع حادّ إلى النطاق الكامل، فسحب الشريط ينمّي تلاشي الذيل والعودة تجعله يتراجع؛ و`0` أو قيمة سالبة تنحطّ إلى الشكل الثنائي حيث تقفز أي حافة مضاءة إلى النطاق الكامل مباشرةً.

وتحتاج الحاوية صندوقاً محدوداً من سياقها — شبكة تتمدّد، أو ارتفاع أقصى، أو أباً مرناً — وإلا فليس هناك ما يُمرَّر.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

المثال الأفقي هو الحالة التي وُجد شريط التمرير التراكبي وتلاشيات المحور السطري من أجلها: شريط أوسع من صندوقه. و`align="center"` صالح هناك أيضاً ويوسط المحتوى الذي يتّسع بينما يرجع المحتوى الفائض إلى البداية السطرية — وهو التوسط الآمن الذي لا يمنحه `justify-content: center`، لأنه يقتطع بدل أن يمرّر.

## الموانئ وتلميحات الاختيار وتوهّج الفيض

ثلاثة عناصر اختيارية تركب على الاستشعار. فيضيء `overflowGlow` الحواف الفيزيائية التي ما زالت تخفي محتوى ويتنفّس، للأسطح التي أزالت الشريط الأصلي ويجب أن تقول مع ذلك "هناك المزيد"؛ ويضيء `selectionHint` الحافة العليا أو السفلى عندما يجلس سليل يطابق `selectionSelector` (افتراضياً `aria-current`، أو `aria-selected="true"`، أو `.is-active`) خارج النطاق المرئي. وكلاهما يركّب راسم [HkEdgeGlow](./edge-glow.md) المشترك ابناً غير متمرّر للجذر، ولهذا لا يتدحرج النطاق بعيداً مع المحتوى أبداً.

وفتحتا `dockTop` / `dockBottom` تحملان ميناءً يبقى مثبَّتاً بينما يتمرّر المحتوى: ففي `dockMode="pin"` الافتراضي يكون الميناء شقيقاً مرناً غير متمرّر لمنفذ العرض، فينكمش المنفذ بارتفاعه ويظهر ما تبقّى من النافذة تحت المحتوى القصير. أما `dockMode="ride"` فتركّب الميناء السفلي في التدفّق، بعد المحتوى، خلف مباعد كتلي بارتفاع الميناء المقيس بالضبط — فالمحتوى القصير يجرّ الميناء مباشرةً تحته، والطويل ينال الهواء نفسه في نهاية التمرير. وRide تُتجاهل في `axis="horizontal"`، وهي موثَّقة كغير مدعومة مع `autoFollow`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

الميناء المثبَّت شقيق مرن: فالصندوق الذي تعطيه للحاوية هو السطح كله، ويأخذ الميناء ارتفاعه منه، ويتمرّر المحتوى في الباقي. و`dockFade` مفعّلة افتراضياً وتنطبق على ميناء مثبَّت: فالحافة السفلى تذوب تحته في وسط التمرير، ثم يتقاعد النطاق بمجرد أن تلتصق آخر صف، فقائمة متوقفة لا تظلّ مظلَّلة إلى الأبد.

## لوحة المفاتيح والتسمية والواجهة المكشوفة

تجعل `keyboardScroll` (مفعّلة افتراضياً) منفذ العرض قابلاً للتركيز بـ `tabindex="0"` وتتولّى الأسهم وPageUp / PageDown وHome وEnd — لكن ما دام منفذ العرض نفسه يحمل التركيز، فيحفظ حقل إدخال أو زر داخلي مفاتيحه. والمعدِّل الممسوك ينسحب، فتركيب IME وتكبير المتصفح لا يُمسّان. و`scrollRole` و`scrollLabel` تسمّيان منفذ العرض؛ فاستخدم دوراً غير حيّ مثل `region` للمحتوى المتدفّق، لأن `log` و`feed` تعلنان كل سطر يُلحق.

ويكشف المكوّن سطحاً أمرِيّاً: `scrollTo`، و`scrollToElement`، و`scrollToEnd`، و`scrollToStart`، و`getScrollElement`، و`getScrollTop`، و`refresh`، و`getOverflow`، و`isNearEnd`، و`recheck`، ومرجع `backTopVisible`. وتُطلق `approachEnd` مع `approachDistance` حدث `approachEnd` عندما يقترب منفذ العرض من نهايته العمودية ضمن الحدّ — وهو خطّاف التحميل اللانهائي. وكلاهما ميزة تفاعلية، فلا مثال ساكن لهما هنا.

## إمكانية الوصول

- منفذ العرض قابل للتركيز افتراضياً (`keyboardScroll`)، وهو ما يتيح لمستخدم لوحة المفاتيح بلوغ منطقة التمرير إطلاقاً؛ وإطفاؤها يقايض الامتثال بمحطة تبويب أقل.
- و`scrollRole` و`scrollLabel` سطح aria لمنفذ العرض. فمنطقة قابلة للتمرير بلا أي منهما بلا اسم: فأعطِ منطقة تمرير تحمل محتوى متمايزاً `scrollRole="region"` و`scrollLabel` فتظهر في قائمة العلامات المعمارية لقارئ الشاشة.
- وفضّل دوراً غير حيّ للمحتوى الذي يظلّ ينمو. فـ `log` و`feed` تحملان دلالات حيّة ضمنية وتقرآن كل سطر يُلحق عند وصوله.
- وHome وEnd تقفزان إلى بداية منفذ العرض ونهايته دون تغيير التركيز، فيمكن أن يتحرّك موضع التمرير بينما يبقى التركيز اللوحي في مكانه.
- وشريط التمرير التراكبي مظهر؛ وتمرير المنطقة ما زال تمرير المتصفح نفسه، فلا يُحجب مستخدم لوحة المفاتيح أو قارئ الشاشة بالشريط المرسوم أبداً.

## المكوّنات ذات الصلة

- [HkScrollPin](./scroll-pin.md) — محتوى لاصق داخل منفذ عرض هذه الحاوية، بعقد للفراغ الأبيض.
- [HkScrollProgressDock](./scroll-progress-dock.md) — الحبّة التي تسمّي نطاق الصفوف المرئي لقائمة داخل منفذ العرض.
- [HkEdgeGlow](./edge-glow.md) — راسم الحافة المشترك الذي تركّبه هذه الحاوية لـ `fade` و`overflowGlow`.
- [HkCard](./card.md) — سطح أصغر يتمرّر متنه بنفسه.
