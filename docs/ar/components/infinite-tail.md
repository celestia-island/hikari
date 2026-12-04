---
title: InfiniteTail ذيل لانهائي
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail ذيل لانهائي

`HkInfiniteTail` هو نصف DOM في سقالة القائمة اللانهائية: الشيء الذي تركّبه مباشرةً بعد جسم القائمة (داخل أي منطقة تمرير تملكها صفحتك أصلاً — فهو لا ينشئ منطقة تمرير أبداً) ليكون للقائمة أسفل يقول إما "النافذة التالية في طريقها"، أو "هناك المزيد، مرّر إليه"، أو "كان ذلك كل شيء". وهو يرسم واحدة من أربع أدوات يختارها الحالة والنمط: صفوف تركيب هيكلية، أو حارس غير مرئي تستطيع الصفحة رصده، أو زر تحميل المزيد الصريح، أو ملاحظة النهاية الحاملة للعدّ.

- هذا المكوّن هو الذيل وحده. أما آلة حالة الصفحة — أي صفحة في الطريق، وهل استنفد المشي، وكيف تُعاد محاولة الفشل — فهي لك. وعقد المكوّن أنك تشتق `state` من أعلامك بالقاعدة الموثّقة أدناه بالضبط.
- الشريط الذي يفوّض إليه في النمط اليدوي وفي حالة النهاية هو [LoadMore](./load-more.md): فالزر وتحوّل الدوّارة وعدّاد `shown / total` وجملة النهاية كلها ملك لذلك المكوّن. هذه الصفحة تصف آلة الحالة حوله؛ وتلك الصفحة تصف الزخرفة داخله.
- صفوف التركيب هي [SkeletonList](./skeleton-list.md)، مبنيةً من ذرة [Skeleton](./skeleton.md). طابق `skeletonItemHeight` مع ارتفاع صفك الحقيقي، وإلا قفزت القائمة حين تهبط الصفوف الحقيقية.
- حين تكون البيانات نافذة لا مضافة — قائمة افتراضية تحفظ طول تمرير ثابتاً وتبدّل الصفوف دخولاً وخروجاً — فإن غلاف العنصر هو [WindowedItem](./windowed-item.md)، ولا يوجد ذيل على الإطلاق: فموضع التمرير، لا جلب، هو ما يقرّر ما يُرسم.
- **المقتطف إطار ساكن.** ترسم كلتا الصيغتين واحدة من الفروع الأربعة ولا شيئاً غيره؛ فراصد الحارس وإعادة فحص الملء التلقائي وإطلاق `loadMore` سلوك وقت تشغيل لا يقوم به رسم ساكن. انظر القسم المخصص لذلك أدناه.

## الاستيراد

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

صيغة Rust دالة عادية، `InfiniteTail(InfiniteTailProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `InfiniteTail { … }` ويجوز حذف كل خاصية. وسلسلة `state` في Vue هي التعدّد `InfiniteTailState` هناك — `Idle` (الافتراضي)، و`Loading`، و`End` — وإطلاق `loadMore` في Vue هو `on_load_more`. ابنِ الحالة بـ `infinite_tail_state(exhausted, loading, loading_more)` لا يدوياً: فتلك الدالة هي الاشتقاق الموثّق، منقولاً حرفياً.

## اشتقاق الحالة

اربط هذا بالضبط، وبهذا الترتيب:

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` يتقدّم على أي علم قيد التنفيذ. و`loading` هي الصفحة الأولى و`loadingMore` كل ما بعدها؛ ويجب أن يؤول الاثنان إلى `loading`، لأن صفحة أولى تبلّغ `idle` ترسم حارساً فوق قائمة فارغة، وصفحة أولى قصيرة لا تملأ نفسها تلقائياً أبداً. ويصدّر النظير القاعدة نفسها كـ `infinite_tail_state`، فلا يستطيع مضيف يبني آلته الخاصة أن ينحرف عن فروع الذيل.

ويصدّر النظير أيضاً مصفوفة الحالة إلى الأداة كـ `infinite_tail_affordance(state, auto)` — الفروع الأربعة نفسها التي تأخذها دالة الرسم في Vue — زائد `infinite_tail_should_load(state, in_view)`، وهي حارس `maybeLoad` في Vue.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

البطاقات الأربع هي المصفوفة كلها. الأولى تلقائي زائد تحميل: صفوف تركيب، بلا عنصر تحكّم، بلا نص. والثانية يدوي زائد تحميل: زر تحميل المزيد يلبس دوّارته بالفعل، فلا تختفي الأداة في منتصف الطلب. والثالثة يدوي زائد سكون: الزر. والرابعة ملاحظة النهاية، وهي متطابقة في النمطين.

## النمط التلقائي: الحارس ونظره المسبق وإعادة فحصه

مع `auto` (الافتراضية) و`idle`، يرسم الذيل حارساً غير مرئي `aria-hidden` — شريحة تخطيط بعرض 1px بمستطيل مستقر — ويراقبه `IntersectionObserver` داخل نافذة المتصفح المرئية، لا داخل أي عنصر تمرير بعينه. وهذا ما يتيح له العمل تحت ممرَّر متداخل دون معرفة أي سلف يمرّر.

`lookahead` يضبط المسافة قبل وصول الحارس إلى المنطقة المرئية، بالبكسل: فتصير `rootMargin` الراصد `lookahead px 0px lookahead px 0px`، فيمتد النطاق فوق المنطقة المرئية **وتحتها** — فالقذف السريع لأعلى عائداً إلى النطاق يُحتسب أيضاً. والافتراضي 480، أي نحو نصف شاشة. وتغييره حياً يعيد الرصد بالهامش الجديد.

الرصد وحده يفوّت الحالة التي تهبط فيها صفحة والذيل ما زال على الشاشة: فالم راصد لا يعيد الإطلاق بغير تغيّر هندسي. لذا كل انتقال **إلى** `idle` يعيد فحص مستطيل الحارس في إطار الحركة التالي ويواصل السؤال حتى يغادر الذيل المنطقة المرئية فعلاً. وهذه عقيدة الملء التلقائي للشاشات الأولى القصيرة، ولهذا يملأ ذيل جديد على قائمة فارغة نفسه دون أن يمرّر المستخدم.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` خطاف تشخيصي لا اسم مفيد: فهو يُختم كـ `data-label` على الحارس للاختبارات وفحص DOM، ويبقى الحارس `aria-hidden` لأنه هندسة غير مرئية. ويضيف النظير سمة ثانية من هذا النوع، `data-lookahead`، ليقرأ مضيف أو اختبار DOM العتبة التي يُفترض أن يرصد بها — **[D]** وتلك السمة لا مقابل لها في Vue.

## النمط اليدوي وملاحظة النهاية و`loadMore` المُطلَقة

`auto={false}` يُسقط الحارس كلياً ويرسم الزر الصريح بدلاً منه — فالأداة *هي* عنصر التحكّم، ولا شيء يُطلق عند التمرير. وملاحظة النهاية تُرسم في النمطين.

يُطلق `loadMore` من موضعين في Vue: فالراصد وإعادة الفحص يستدعيان الحارس نفسه، وزر النمط اليدوي يستدعيه أيضاً. والحارس صارم — فيجب أن يكون الذيل `idle`، وعلى مسار الهندسة أن يكون في مجال الرؤية — وهذا يمنحك ميزة غير موجودة موثّقة: **لا توجد إعادة محاولة تلقائية بعد صفحة فاشلة.** فالصفحة الفاشلة تُنهي مشي الآلة؛ ويواصل الذيل إطلاق `loadMore` كلما عاد الحارس إلى مجال الرؤية، وكل إطلاق بلا أثر حتى يستدعي المضيف فعل إعادة التحميل الخاص به، والصفوف المسلَّمة تبقى على الشاشة تحت أي شريط متقادم ترسمه الصفحة. وإعادة المحاولة التلقائية من الذيل كانت ستُطلق من جديد على هندسة ثابتة بلا تدرّج تراجعي، بطلب واحد لكل رحلة ذهاب وعودة، وهذا يقفل ميزانية معدّل مشتركة — فرفضُها تصميمي لا حادثة تُركت.

وفي نظير Rust لا يوجد الراصد وإعادة الفحص (انظر أدناه)، فيُطلق `on_load_more` من نقر زر النمط اليدوي وحده، تماماً كإطلاق [LoadMore](./load-more.md) نفسه.

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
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
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `loadMore` | — |

### Rust

**الخصائص** — `InfiniteTail`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## الإطار الساكن، وما يتركه النظير للمضيف

المثال المرسوم هو إطار واحد من آلة حالة، ووظيفة هذا المكوّن كلها تغيير الإطارات. وفي المقتطفات أعلاه يُظهر الذيل التلقائي إما ثلاثة صفوف تركيب وإما شريحة بعرض 1px؛ ولا شيء يرصد شيئاً، ولا شيء يعيد الفحص، ولا `loadMore` يغادر الصفحة — فسلوك المتصفح لا يأتي إلا حين يُركَّب المكوّن في مستند حيّ.

ونظير Rust لا يستطيع التركيب في ذلك المستند كذلك، ولسبب أقوى: فـ vdom لا يملك خطافات دورة حياة DOM. فلا `IntersectionObserver`، ولا إعادة فحص بإطار حركة، ولا قياس. وبدلاً من ذلك يصدّر النظير المحمولات الخالصة التي يحتاجها المضيف ليقود راصده ويصل إلى الحكم نفسه:

- `infinite_tail_root_margin(lookahead)` — سلسلة `rootMargin`، بالمسافة نفسها فوق وتحت.
- `infinite_tail_sentinel_in_view(…)` — حساب المستطيل خلف إعادة الفحص، بما في ذلك الخروج المبكر للمساحة الصفرية.
- `infinite_tail_should_load(state, in_view)` — الحارس، أي قاعدة "لا إعادة محاولة تلقائية" كشيفرة.
- `infinite_tail_lookahead_px(lookahead)` — التطبيع: مسافة سالبة أو غير منتهية تُقرأ `0` بدلاً من قلب النطاق.

والسلاسل غير مكررة: فملاحظة النهاية وتسميات الأزرار في النظير تأتي من نظير `LoadMore` تحت عائلة الترجمة `components.hk.loadMore.*` نفسها، فلا يضيف الذيل مفتاحاً من عنده.

## إمكانية الوصول

- ذيل الهيكل منطقة `role="status"` بـ `aria-live="polite"` تلتف حول قائمة هي `aria-hidden`، فيُقال لقارئ الشاشة إن القائمة ما زالت تُملأ دون أن يمشي عموداً من صفوف تركيب فارغة. أعطِ المنطقة نص انشغال خاصاً بها في الصفحة (`aria-busy` على حاوية القائمة) إن احتاجت الرسالة إلى دقة تتجاوز "شيء ما يُحمَّل".
- الحارس `aria-hidden` وخامل أمام المؤشر: لا يحمل اسماً ولا دوراً ولا محطة. و`data-label` الخاصة به للاختبارات وفحص DOM ولا يُنطق أبداً — لا تستخدمها لنقل شيء إلى المستخدم.
- ملاحظة النهاية والزر اليدوي هما العنصران المفيدان في [LoadMore](./load-more.md): جملة `role="status"` للأولى، وزر مسمّى بـ `aria-busy` للثاني. والذيل يغيّر أيهما موجود، وكلاهما يُعلَن حين يظهر.
- التحول من صفوف الهيكل إلى ملاحظة النهاية يستبدل محتوى المنطقة الحيّة بدل أن يضيف إليه، فالإعلان "استُنفد" لا نسخة ثانية من القائمة.
- لا شيء في الذيل محطة tab في النمط التلقائي، فمسار لوحة المفاتيح إلى مزيد من الصفوف هو تمرير الصفحة نفسه؛ وفي النمط اليدوي يكون الزر المحطة الوحيدة، وهذا هو المقايضة المقصودة بين النمطين.

## المكوّنات ذات الصلة

- [LoadMore](./load-more.md) — الشريط الذي يفوّض إليه هذا الذيل في النمط اليدوي وفي حالة النهاية، بعدّاده وجملة نهايته.
- [SkeletonList](./skeleton-list.md) — صفوف التركيب التي يرسمها الذيل التلقائي ما دامت صفحة في الطريق.
- [CardList](./card-list.md) — سطح القائمة الذي يُركَّب الذيل بعده، ومالك حالة الفراغ.
- [WindowedItem](./windowed-item.md) — استراتيجية القوائم الطويلة الأخرى: احجز ارتفاع كل عنصر وبدّل المحتويات، بلا ذيل.
- [Table](./table.md) — المضيف الجدولي، حين تكون البيانات النافذة أعمدة لا صفوفاً.
