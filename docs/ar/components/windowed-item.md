---
title: WindowedItem عنصر النافذة
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem عنصر النافذة

`HkWindowedItem` عنصر واحد في قائمة افتراضية: غلاف إما يرسم محتواه (عندما يكون العنصر داخل نافذة التمرير) أو يحفظ **مساحة** العنصر بلا محتواه (عندما يكون خارجها). وذلك الصندوق المحجوز هو الحيلة كلها — فطول التمرير لا ينطوي أبداً كلما غادر المحتوى النافذة، فلا يرتجف شريط التمرير ولا يعيد الصفحة تدفّقها أثناء سحب المستخدم — والغلاف غير مرئي في الحالين، فيمكن استعماله مع أي ترميز عنصر داخله.

- والغلاف يرسم **عنصراً واحداً**. فالقائمة وجذر تمريرها وأي العناصر موجودة تخصّ المضيف؛ وهذا المكوّن لا يجيب إلا "هل يرسم هذا العنصر أبناءه الآن".
- وفي Vue تأتي الإجابة من سياق نافذة التمرير ومن هندسة العنصر نفسه. وفي Rust الإجابة خاصية `in_window` التي تمرّرها، بالرياضيات نفسها مصدَّرةً كدوال خالصة. وذلك التفاوت موضوع القسم الثالث.
- والقائمة التي **تنمو** كلما بلغ المستخدم الأسفل هي [InfiniteTail](./infinite-tail.md) لا هذه: فالذيل يُلحق صفوفاً حقيقية ولا يبدّل محتويات أبداً. والقائمة النافذية طول ثابت يمكن الوثوق بشريط تمريره عليه.
- والحاوية التي تنشر سياق نافذة التمرير في Vue هي [ScrollContainer](./scroll-container.md) في نمطها `windowed`.

## الاستيراد

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

شكل Rust دالة عادية، `WindowedItem(WindowedItemProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `WindowedItem { … }` ويجوز حذف كل خاصية إلا `children`، وقيمتها الافتراضية العنصر الفارغ. و`as` في Vue مكتوبة `tag` في Rust — فـ `as` كلمة محجوزة في Rust، وهو التغيير نفسه الذي تطبّقه نظائر أخرى — و`itemKey` و`estimatedHeight` و`overscanScreens` تصير `item_key` و`estimated_height` و`overscan_screens`.

## الذراعان: محتوى حقيقي وصندوق محجوز

يحمل عنصر الجذر دائماً سمتَي بيانات: `data-state` (`"real"` أو `"placeholder"`) و`data-windowed-key` (هوية العنصر، غائبة عندما لا يعطي المضيف واحدة). والذراع الحقيقية ترسم الفتحة الافتراضية و**لا** تحمل نمطاً سطرياً. وذراع العنصر النائب ترسم *غياب* الفتحة: لا أبناء إطلاقاً، و`aria-hidden="true"`، وتصريح سطري واحد يحجز الارتفاع — `measuredHeight` عندما يكون المضيف قد قاس العنصر، و`estimatedHeight` (الافتراضي 96) إلى حينه.

والورقة تجعل ذلك الصندوق خاملاً شفافاً: `pointer-events: none` وخلفية شفافة، فلا يستقبل ضغطة ولا يرسم فوق السطح. وهو ما زال صندوقاً حقيقياً في التخطيط، وهذا ما يجعل طول التمرير ثابتاً.

و`as` (في Rust `tag`) تختار العنصر — `div` افتراضياً، و`li` داخل `ul`، و`article` لقائمة مقالات. والغلاف لا يضيف مظهراً يتجاوز `display: block` و`break-inside: avoid`، فترميز العنصر نفسه يملك البنية البصرية كلها.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

خارج سياق نافذة التمرير يأخذ الغلاف الذراع الحقيقية دائماً — فـ Vue تعامل السياق الغائب كـ "لا شيء يُحكم عليه" و`in_window: None` في نظير Rust تعني الشيء نفسه — فـ `HkWindowedItem` عارية وحدها غلاف عادي. ولهذا يُرسم المثال الأول تماماً كعنصر غير مغلّف.

## من يقرّر النافذة

في Vue يقرّر الغلاف بنفسه — لكن داخل سياق نافذة تمرير فقط، ينشره المضيف بوضع القائمة في حاوية تمرير `windowed`. وعند التركيب يقرأ ذلك السياق (جذر التمرير والمسح التمهيدي الافتراضي)، ويحكم هل العنصر ضمن شاشة مسح واحدة من الجذر بالمستطيل المرسوم إزاء `clientHeight` — مقايساً المخزن بمقياس الجذر المرسوم، لأن جذراً مكبَّراً أو مقايساً يجعل المستطيلات أكبر من الارتفاع المخطَّط — ثم يبقي الجواب حيّاً بـ `IntersectionObserver` جذره جذر التمرير و`rootMargin` فيه المسح — كنسبة مئوية من صندوق الجذر نفسه فوق وتحت، `Math.round(overscan * 100)%`، فيقايس مع الحاوية بدل افتراض ارتفاع شاشة. وعندما يعود العنصر يعيد قياس الارتفاع ليتبع الصندوق المحجوز الصندوق الحقيقي.

ويُحلّ المسح كـ `overscanScreens` على العنصر، ثم قيمة السياق، ثم شاشة واحدة. ورياضيات المقايسة وسلسلة الهامش مصدَّرتان في نظير Rust كـ `windowed_item_overscan_scale` / `windowed_item_in_buffer` و`windowed_item_root_margin`، فمضيف يدير مُراقبه الخاص يعيد إنتاج الحكم بالضبط.

ولا يستطيع نظير Rust تشغيل أي نصف — فلا دورة حياة DOM في الـ vdom — فالعضوية **خاصية متحكَّم بها**: `in_window: Some(true)` ترسم الذراع الحقيقية، و`Some(false)` الصندوق المحجوز، و`None` الذراع الحقيقية بلا شرط (حالة Vue بلا سياق). و`measured_height` كذلك خاصية تحمل آخر قراءة موجبة للمضيف؛ والنظير لا يقيّدها، لأن التقييد كان سيخالف بصمت الارتفاع الذي يحجزه الصندوق.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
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
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**الخصائص** — `WindowedItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

`overscanScreens` الخاصية الوحيدة في النظير التي لا تبلغ DOM أبداً: فهي الرقم الذي يستهلكه مُراقب المضيف نفسه — و`windowed_item_in_buffer` — وفي Vue تبلغ هامش المُراقب بدلاً منه. وكلا المثالين أعلاه يُحلّان إلى الذراع الحقيقية (`in_window: None` الافتراضية في النظير)، لأنها الذراع التي يستطيع العرض الساكن إظهارها.

## الإطار الساكن

القائمة النافذية تُعرَّف بالحركة: صفوف تغادر النافذة مع تمرير المستخدم وصناديقها تبقى خلفها. ولا تمرير للقطة ولا منفذ عرض نسبةً إلى الذيل ولا مُراقب، فـ **كل مثال في هذه الصفحة يرسم ذراعه الحقيقية** — وذراع العنصر النائب الشيء الوحيد الذي لا يستطيع العرض الساكن إظهاره. ولقراءة الصندوق المحجوز في لقطة، قد `in_window: Some(false)` صريحة في Rust (أو ركّب مكوّن Vue بلا حاوية تمرير `windowed` واقبل الذراع الحقيقية)؛ والسمات هي `data-state="placeholder"`، و`aria-hidden="true"`، وتصريح `height:` واحد.

**[D]** وخاصيتان خاصتان بالنظير موجودتان لهذا بالضبط: فـ `offset_top` تطبع `top:{V}px` بجانب الارتفاع المحجوز، لمضيف يوضّع الصفوف النافذية توضيعاً مطلقاً — أما Vue فتترك التوضيع كله لتدفّق المضيف وهذا الملف لا يستطيع اختراعه. ومع `offset_top: None` تكون سمة النمط نمط Vue بايتاً ببايت. و`class` كتابة النظير للصنف الذي تدمجه Vue في الجذر تلقائياً، ملحوقاً بعد `hk-windowed-item`.

وعناصر القائمة النافذية شأن مضيف: فهذا المكوّن يرسم عنصراً واحداً، والحلقة والمفاتيح والطول الكلي للصفحة. ومزوّد نافذة التمرير في جانب Vue، الذي ينشره النمط `windowed` في [ScrollContainer](./scroll-container.md)، لا نظير له في Rust: فهناك جذر التمرير للمضيف ويصل المسح كخاصية على كل عنصر.

## إمكانية الوصول

- الذراع الحقيقية محتوى عادي بلا دور خاص به، فدلالات العنصر تأتي من العنصر الذي تسمّيه `as` ومن ما يضعه المضيف داخله. فـ `ul` من أغلفة `as="li"` قائمة حقيقية؛ وكومة `div` منها ليست كذلك.
- وذراع العنصر النائب `aria-hidden="true"` وخاملة للمؤشر: فلا يلقى قارئ الشاشة صندوقاً فارغاً، ولا يضغط مؤشر أحداً منها. والارتفاع المحجوز تخطيط فقط — لا تُخبَر التقنيات المساعِدة بكم بعُد المستخدم في القائمة، وهو صحيح لأن شيئاً هناك ليس محتوى.
- ولا شيء هنا يدير التركيز. فتمرير عنصر خارج النافذة يزيل محتواه من DOM، فعنصر يحمل العنصر المركَّز يجب ألا يُسمح له بالمغادرة — فأبقِ العنصر المركَّز داخل المسح، أو انقل التركيز إلى عنصر تحكم ثابت قبل أن تتجاوزه النافذة.
- والعنصر النائب بلا اسم يمكن الوصول إليه وبلا دور منطقة حيّة؛ فالقائمة التي تريد إعلان "عرض الصفوف 21 إلى 40" تقول ذلك بنص حالتها، لا عبر هذه الأغلفة.
- ولأن العنصر النائب يحجز الارتفاع المقيس لا المقدَّر حيث يمكن، يبقى شريط التمرير الذي يحرّكه مستخدم لوحة المفاتيح أو قارئ الشاشة ثابتاً — فتقدير بعيد يُحوّل التمرير إلى قفزة، وهذه مشكلة استعمال قبل أن تكون بصرية.

## المكوّنات ذات الصلة

- [InfiniteTail](./infinite-tail.md) — القائمة التي تنمو بصفوف حقيقية، مع عناصر نائبة من هياكل تحميل وحاشية نهاية.
- [ScrollContainer](./scroll-container.md) — الحاوية التي تنشر سياق نافذة التمرير في Vue؛ فـ `mode="windowed"` و`overscanScreens` فيها هما ما يقرؤه هذا الغلاف.
- [CardList](./card-list.md) — سطح القائمة غير الافتراضية، للقوائم القصيرة بما يكفي لتُسلَّم كاملة.
- [Skeleton](./skeleton.md) — ذرّة العنصر النائب، عندما يجب أن يبدو الحجز كتحميل لا كفراغ.
- [Table](./table.md) — الشقيق الجدولي، عندما تكون البيانات النافذية أعمدة لا عمود عناصر.
