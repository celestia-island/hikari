---
title: LoadMore تحميل المزيد
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore تحميل المزيد

`HkLoadMore` هو المؤشّر السفلي الموحَّد لقائمة تُحمَّل ديناميكياً: شريط مسطَّر بعنصر تحكّم واحد في الوسط، وثلاث حالات تتشارك ارتفاعاً واحداً. `idle` زر "Load more" شفاف؛ و`loading` هو الزر نفسه لابساً دوّارته الخاصة؛ و`end` يستبدله بجملة باهتة (نص ثابت، بلا عدّ فيه) ويُبقي العدّاد بجانبه. وهو موجود حتى تكفّ لوحات التمرير والجداول والتغذيات عن اختراع سطر "هناك المزيد" الخاص بكل منها، وحتى لا تقفز الأداة عندما تتغيّر الحالة تحت إصبع المستخدم.

- هذا هو **المؤشّر** لا المحمّل. فهو يرسم عنصر تحكّم ويُطلق `loadMore`؛ وأما حالة الصفحة والطلب وقائمة العناصر فهي لك.
- المكوّن الذي يحوّل المؤشّر إلى ذيل قائمة لانهائية كامل — صفوف تركيب ما دامت صفحة في الطريق، وحارس غير مرئي حين يقرّر التمرير بدل الزر — هو [InfiniteTail](./infinite-tail.md). وذلك الذيل يؤلّف هذا المكوّن في نمطه اليدوي وفي حالة `end` عنده، فتصف الصفحتان الشريط نفسه من جانبين.
- أما انتظار ليس "مزيداً من القائمة نفسها" — تحميل أول بلا صفوف بعد — فاستخدم له [SkeletonList](./skeleton-list.md)؛ والذيل يختار بين الاثنين لك أصلاً.
- العدّاد بجانب الزر يقرأ `shown / total`. وحين لا يكون لديك إجمالي موثوق فاحذفه: فالعدّاد أحادي المسافة بمقام مخمَّن أسوأ من لا عدّاد.

## الاستيراد

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

صيغة Rust دالة عادية، `LoadMore(LoadMoreProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `LoadMore { … }` ويجوز حذف كل خاصية. وإطلاق `loadMore` في Vue هو `on_load_more` هناك، وسلسلة `state` هي التعدّد `LoadMoreState` — `Idle` (الافتراضي)، و`Loading`، و`End`.

## الحالات الثلاث

الحالة خاصية لا داخلية: فالمكوّن لا يقرّر أبداً مغادرة `idle`. و`idle` يرسم زراً شفافاً بحجم `sm` ومحرف شيفرون لأسفل ويُطلق `loadMore` عند الضغط. و`loading` يرسم الزر **نفسه** بدوّارته المدمجة — لا تُبدَّل دوّارة ثانية، بل تتحوّل الأداة في مكانها ويحفظ الشريط ارتفاعاً مستقراً. و`end` لا يرسم زراً على الإطلاق، بل ملاحظة النهاية وحدها، والملاحظة منطقة `role="status"` فيُعلَن التغيّر دون سرقة التركيز.

`shown` و`total` عدّا العناصر المسلَّمة والكاملة. ويجب أن يكون الاثنان حاضرين ليُرسم العدّاد — فالواحد وحده يُتجاهل لا يُطبع `3 / undefined`. وفي حالة `end` يبقى العدّاد: فجملة النهاية في النظير نص ثابت، فيُرسم `19 / 19` بجانبها. وأما Vue فتُطوي الإجمالي في الجملة بدلاً من ذلك (`[D]` — انظر القسم الأخير).

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

زر `Button` في Rust داخل النظير يفرض `disabled` ما دام `loading` مضبوطاً (`disabled || loading` في Vue)، فلا يمكن ضغط حالة التحميل مرتين: فالطلب في الطريق أصلاً وضغطة ثانية كانت ستطلب النافذة نفسها.

## ملاحظة النهاية والعدّاد

يعتمد نص ملاحظة النهاية على ما يعرفه المستدعي. فمع عدّ فوق الصفر تكون جملة "All {n} items listed" المترجمة؛ وبلا عدّ على الإطلاق تتدرّج إلى "All items listed" العادية. وترتد Vue إلى `shown` حين تغيب `total`، فقائمة تعدّ ما سلّمته فقط تحصل على رقم رغم ذلك — وتمرّر `0` كـ "لا عدّ"، لأن "All 0 items listed" تُقرأ كخطأ لا كختام.

العدّاد ليس توأم ملاحظة النهاية عمداً: لا يُرسم إلا في `idle` و`loading`، حيث يكون تقدّماً ("3 / 19")، وهو نص عادي لا منطقة حالة ثانية، فيُقرأ في موضع اسم الزر لا بدلاً منه.

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** لا تملك نسخة Rust سلسلة ارتداد `useI18n`: فـ `load_more_label` تقرأ مفاتيح `components.hk.loadMore.*` نفسها بالارتدادات الإنجليزية نفسها التي تشحنها Vue، لكنها لا تملك استبدال `{n}` لملاحظة النهاية — فتسمية `end` في النظير ثابتة، فحالة `end` في Rust تُعلِن جملة بلوغ النهاية ونص عدّادها (`19 / 19`) منفصلين بدل طيّ الإجمالي في الجملة. ومضيف Rust الذي يريد جملة Vue يبنيها بـ `load_more_count_text` ويرسمها في عقدته.

## توصيله بصفحة

في النمط اليدوي الزر *هو* الفاتح: فلا حارس تمرير للصفحة، والمستخدم يطلب النافذة التالية صراحةً. وهذا الشكل الصحيح حين تكون القائمة قصيرة، أو الطلب مكلفاً، أو حين تكون للصفحة المحيطة ملكية تمرير قائمة أصلاً لا يجوز اختطافها.

الآليتان بديلان لا طبقتان — ركّب `HkLoadMore` **أو** ذيلاً تلقائياً تحت قائمة، لا الاثنين، وإلا فصفحة تمرّر إلى الأسفل تُطلق الحارس وتعرض زراً للنافذة التالية نفسها معاً. زوج أعلام واحد يكفي هنا: فالمثال أدناه يقرأ `end` حين وصل كل شيء، و`loading` ما دام المؤقّت يقوم مقام طلب، و`idle` فيما عدا ذلك — الاشتقاق نفسه الذي توثّقه [InfiniteTail](./infinite-tail.md)، مع تقدّم `exhausted` على `busy` وعلم انشغال واحد يغطي الصفحة الأولى وكل ما يليها.

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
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
        LoadMore {
            state: LoadMoreState::Idle,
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
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `loadMore` | — |

### Rust

**الخصائص** — `LoadMore`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

يحمل مثال Rust الصفين المسلَّمين نفسيهما والشريط الذي يقرأ `2 / 5`؛ وضغطة الزر عند المضيف، فالمقتطف يُظهر الحالة التي يبدأ منها مثال Vue.

## إمكانية الوصول

- عنصر التحكّم في `idle` و`loading` هو `<button>` حقيقي واحد بـ `aria-label` تتبع حالته — "Load more" أو "Loading…" — فالدوّارة التي حلت محل التسمية ما زالت موصوفة. وأثناء التحميل يكون الزر `disabled` و`aria-busy` أيضاً، فلا يمكن ضغطه مرتين وتُعلَن حالة الانشغال.
- ملاحظة النهاية عنصر `role="status"`: تُعلَن عند ظهورها، بلا نقل التركيز، وهذا بالضبط الصحيح لـ "القائمة انتهت". وهي نص باهت عادي فيما عدا ذلك — بلا زر وبلا محطة tab.
- الخطان اللذان يحيطان بالشريط `aria-hidden`، فالمحتوى المفيد للشريط هو عنصر التحكّم والعدّاد ولا شيء غيرهما.
- العدّاد نص عادي ("3 / 19")؛ ويقرؤه قارئو الشاشة بعد الزر. لا تضع الرقم الوحيد هناك — فالمستخدم الذي لا يرى الشريط يحتاج ملاحظة النهاية لتحمل الإجمالي، وهي تحمله.
- لا يضيف المكوّن منطقة حيّة خاصة به في حالة `idle`، فالصفحة التي تُضيف صفوفاً بعد `loadMore` ينبغي أن تعلن الوصول على منطقة القائمة (`aria-busy` على الحاوية المالكة)، لا هنا.

## المكوّنات ذات الصلة

- [InfiniteTail](./infinite-tail.md) — ذيل القائمة اللانهائية الذي يرسم هذا المكوّن في نمطه اليدوي وفي حالته `end`.
- [SkeletonList](./skeleton-list.md) — صفوف التركيب التي يرسمها الذيل ما دامت صفحة في الطريق.
- [CardList](./card-list.md) — سطح القائمة الذي تجلس تحته هذه الأشرطة عادةً.
- [Table](./table.md) — المضيف الشائع الآخر: جدول ببيانات نافذية يضع هذا الشريط تحت صفه الأخير.
- [Spinner](./spinner.md) — مؤشّر الانشغال العاري، لانتظارات ليست "مزيداً من الصفوف".
