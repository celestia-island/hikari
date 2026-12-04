---
title: Card List قائمة بطاقات
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List قائمة بطاقات

`HkCardList` هي القائمة المعيارية ذات الخطوط الشعرية: بطاقة بلا حشوة متنها عمود `role="list"` من صفوف تفصل بينها خطوط شعرية. وكل صف هو `HkListRow` — حبّة أيقونة اختيارية مصبوغة بنبرة، وعمود رئيسي (عنوان، وعنوان فرعي، ومحتوى حر الشكل)، وممر لاحق للشعارات أو المفاتيح أو أدوات التحكّم. وقد وُجد هذا المكوّن لأن تلك البنية كانت قد نُسخت ولُصقت في عشر شاشات في الكونسول قبل أن تصير مكوّناً: سطح مؤطَّر، وصفوف بـ `px-4 py-3` مع فسحة 12px وخط شعري بينها.

- حين تكون السجلات *شبكة* — أعمدة بعروض، وفرز، وتحديد، وإجراءات جماعية — استخدم [HkTable](./table.md)؛ فصف القائمة لا أعمدة له ولا ترويسة.
- حين تحتاج الصفوف إلى محرّر وسطر تحقّق لكل صف، استخدم [HkEditableTable](./editable-table.md).
- قائمة سجلات فيها أيقونة وعنوان وحالة لاحقة هي عمل هذا المكوّن بالضبط؛ ولقسم معنون يحوي قائمة كهذه، ضعها في [HkSectionCard](./section-card.md).

## الاستيراد

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

شكل Rust دالتان عاديتان، `CardList(CardListProps { … })` و`ListRow(ListRowProps { … })`. ويغلف `CardList` أبناءه في `Card` بـ `padded: false`، تماماً كما في Vue؛ والفرق في كيف يقرّر وجود صفوف إطلاقاً، وهو موضوع القسم الثاني.

## الصفوف: الأيقونة والعنوان والعنوان الفرعي والممر اللاحق

`HkListRow` هو شكل الصف: `icon` (يُرسم كـ `HkIconChip`)، و`iconTone` (`primary` افتراضياً، لوحة `HkStatCard`)، و`title`، و`subtitle`، والفتحة الافتراضية لأي شيء آخر في العمود الرئيسي، وفتحة `trailing` مثبَّتة على الحافة اليمنى للشعارات أو المفاتيح أو زر صغير. وكل قطعة اختيارية — فصف بعنوان وحده مشروع، وصف بفتحة افتراضية وحده هو الحالة الحرة الشكل.

الصف **عنصر قائمة، لا زر**. اضبط `clickable` حين يعبر الصف كله إلى تفاصيل: فذلك يضيف `tabindex="0"`، والصنف `hk-list-row-clickable` (عقد المؤشر والتركيز والتحويم) وحدث `click` ينطلق عند نقرة المؤشر *و* عند Enter / Space ما دام الصف نفسه مركَّزاً — والمفاتيح الصاعدة من ابن قابل للتركيز تُترك لحالها. وفي شكل Vue تتوقف النقرات داخل الممر اللاحق عند غلافه، فيملك مفتاح أو زر حذف في ذلك الممر ضغطته ولا يطلق العبور مرتين أبداً؛ أما نظير Rust فيغلّف الممر كذلك (`div.hk-list-row-trailing`، منسَّق في ورقة قائمة البطاقات)، لكن ذلك الغلاف لا يحمل موقفاً للنقر: فضغطة في الممر اللاحق ما زالت تتصاعد إلى معالج الصف وستطلق العبور كذلك، حيث يوقفها شكل Vue عند الغلاف. وتسجّل [ListRow](./list-row.md) الفصل نفسه.

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

الرسوم تختلف عمداً: جانبا Vue فيه مجموعة lucide كاملة (`Server`، `Database`)، أما `MdiIcon` فتعداد ثابت بلا رسم لقاعدة بيانات أو درع، فاستُخدمت أقرب البدائل المنشورة (`CubeOutline`، `Package`، `Layers`) — القائمة نفسها، بثلاث صور مصغّرة مختلفة. وملاحظتان بنيويتان للنظير. أولاً، `has_rows` علم صريح: فعنصر `Element` في Rust موجود دائماً، فلا يمكن أن يوجد فحص "هل رسمت الفتحة الافتراضية شيئاً؟" الذي تشغّله Vue — فمرّر `has_rows: true` كلما مرّرت صفوفاً، أو يرسم الناتج فرع القائمة الفارغة. ثانياً، `ListRow` في النظير **يستلزم** `children` (فما له فتحة افتراضية)، و`empty_vnode()` — عقدة النص الفارغة في المقدمة — هي طريقة كتابة الفتحة الافتراضية الفارغة (`rsx! {}` لا يحوي عنصراً ولا تعبيراً معقوفاً، وترفضه الماكرو بـ `Expected element, braced expression, or control flow`)؛ و`trailing` فتحة من نوع `Some(rsx! { … })` يتركها هذا المثال، ولهذا تعرض بطاقة Rust بلا شعارات بينما تعرضها بطاقة TSX.

## الحالة الفارغة، وما يُعدّ "لا صفوف"

فرع القائمة الفارغة هو ما لا مقابل له في خاصية Vue: يفحص المكوّن الـ vnodes **المرسومة** للفتحة الافتراضية، لا دالة الفتحة، ويعامل عنصر تعليق بديل، أو مصفوفة أبناء فارغة، أو جزءاً من مدخلات زائفة، على أنه *لا شيء مرسوم*. وهذا ما يجعل التعبير المعتاد يعمل — فـ `<HkListRow v-for="row in rows">` على مصفوفة فارغة وصفوف `v-if` كليهما يُقرأ فارغاً، فتنطوي القائمة إلى الممر الفارغ بدل أن تُظهر بطاقة مؤطَّرة فارغة.

وفي Vue تستبدل الفتحة **سطح القائمة كله** (`role="list"` يسقط وتسقط الخطوط الشعرية كلها)؛ ومع لا وجود لفتحة `empty` ولا لصفوف تكون البطاقة فارغة من الداخل ببساطة. والقائمة داخل بطاقة بلا حشوة في الحالتين، فممر الحالة الفارغة يوفّر حشوته بنفسه.

`total` مقام تقدّم التمرير: يُمرَّر إلى أقرب [HkScrollProgressDock](./scroll-progress-dock.md) مُمكَّن يحيط بالقائمة، وحذفه يجعل الرصيف يعدّ صفوف الـ DOM المسلَّمة — وهو صحيح لقائمة مُسلَّمة كاملة، ومنخفض انحرافاً لقائمة نافذية.

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

تبدأ بطاقة TSX فارغة وتعرض الممر `empty`؛ وحذف الصف الأخير من قائمة مملوءة يقلبها إلى الممر نفسه دون أي `v-if` على جانب المضيف. وبطاقة Rust هي الفرع نفسه، مدفوعاً بـ `has_rows: false` — و`children` الخاصة بها محذوفة كلياً، وهو ما لا يحتاجه `CardList` في النظير (فـ `ListRow` وحده يستلزم أبناء).

## إجراءات الصف: الممر المتراكب وقائمة اللمس

يحوّل `actions` الصف إلى سجل بأوامر مسمّاة. وعلى جهاز مؤشر تُرسم المصفوفة ممراً مضمّناً من أزرار أيقونية، كلٌّ مسمّى بـ `name` الخاص به (وتلك السلسلة هي الاسم المتاح للزر *و*تلميحه)، و`danger` يصبغه صبغةً مدمِّرة و`disabled` يرفض الضغط؛ ويُغلَّف الممر في `role="toolbar"` يسمّيه `actionsLabel` ويُكشف عند التحويم / التركيز داخل الصف — فلا يكلف الصف عرضاً وهو مخفي. وينقل `actionsMode: "persistent"` الممر إلى التدفّق فيبقى مرئياً.

وعلى عميل يعتمد اللمس أولاً (`hover: none` أو `pointer: coarse`) تصبح مصفوفة `actions` نفسها مشغّلاً واحداً ⋯ يفتح منبثقة `HkMenu`، لأن التلميحات لا تنطلق هناك أبداً. وهذا التبديل تلقائي؛ و`actionsMenuLabel` يسمّي المشغّل وعنوان القائمة (بالرجوع إلى `actionsLabel`). والنقرة داخل الصف تكشف الممر المتراكب؛ والنقرة في أي مكان آخر تزيله.

كل إجراء يحتاج `name`. فهو المفتاح الذي يُعاد به ربط اختيار القائمة، فإجراءان بالاسم نفسه هما المدخل نفسه — فأبقِ الأسماء فريدة لكل صف.

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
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
| `total` | `Number` | `undefined` | — |

### Rust

**الخصائص** — `CardList`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

ممر الإجراءات خاص بـ Vue. فالنظير يحمل هيكل الصف، وحبّة الأيقونة، والعنوان / العنوان الفرعي / الفتحة الافتراضية، وفتحة اللاحق — لكن لا `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`، فقائمة Rust التي تحتاج أوامر لكل صف ترسمها **داخل** `trailing` أو الفتحة الافتراضية وتملك معالجة النقر (وقائمة اللمس) بنفسها. وإن وجب أن تتصرف الأوامر تصرفاً متطابقاً على الوجهين، فمضيف Rust أفضل خدمةً له عمود `manageable` في [HkTable](./table.md)، وهو ما يحمله النظير.

قائمة خصائص `HkCardList` في Vue قصيرة — `total` وحدها. وبقية واجهة Vue التي تصفها هذه الصفحة تعيش في `HkListRow` (خصائصها وحدث `click` وفتحاتها)، وهو ما لا يغطيه الجدول المولَّد أعلاه: فهو مولَّد من أسماء `component.vue` / `component.rust` في الصفحة، والصف تصدير ثانٍ.

## إمكانية الوصول

- قائمة الصفوف `role="list"` حقيقي أبناؤه `role="listitem"`، فيُعلن قارئ الشاشة عدد العناصر. وحبّة الأيقونة زخرفية بالعقد (`aria-hidden`)، فيجب أن يعيش معنى الصف في نص عنوانه / عنوانه الفرعي — فلا تضع التسمية الوحيدة في الحبّة.
- الصف `clickable` هو `<div role="listitem" tabindex="0">` بمعالج Enter / Space: هو بلوغ وقابل للتنشيط، لكنه **ليس** رابطاً ولا زراً، فيُعلن عنصر قائمة بلا دور خاص به — والعبور الذي يجب أن يُعلن ملاحةً يجدر أن يغلّف `<button>` أو `<a>` داخل المحتوى الرئيسي للصف. وفي شكل Vue، المفاتيح المضغوطة على ابن قابل للتركيز (مفتاح، أو زر في الممر) تُترك لذلك الابن؛ أما معالج المفاتيح في النظير فلا فحص هدف كهذا، فـ Enter على أداة مركَّزة داخل صف Rust قابل للنقر يشغّل `onclick` الخاص بالصف أيضاً.
- ممر إجراءات المؤشر `role="toolbar"` يسمّيه `actionsLabel`، وفيه زر مسمّى واحد لكل إجراء؛ وبلا `actionsLabel` يكون شريط الأدوات بلا اسم. وشكل اللمس مشغّل واحد `aria-haspopup="menu"` يتبع `aria-expanded` الخاص به المنبثقة.
- توقف النقرات داخل الممر اللاحق وممر الإجراءات عند غلافيهما، فالزر في هذين الممرين لا يطلق عبور الصف أبداً — بما في ذلك النقرة التي يخلقها Enter من لوحة المفاتيح.
- `total` مقام تقدّم فحسب؛ لا تعلنه القائمة نفسها، وحبّة الرصيف هي السطح الذي يبلّغ عن التقدّم.

## المكوّنات ذات الصلة

- [HkTable](./table.md) — شبكة الأعمدة، حين تحتاج السجلات عروضاً أو فرزاً أو تحديداً أو إجراءات جماعية للصفوف.
- [HkEditableTable](./editable-table.md) — الشبكة القابلة للتحرير للتحرير المضمّن مع التحقّق.
- [HkSectionCard](./section-card.md) — القسم المعنون الذي يؤطّر قائمة بعنوان وتلميح وملاحظة تذييل.
- [HkScrollProgressDock](./scroll-progress-dock.md) — الحبّة التي يغذّيها `total`، وتعدّ الصفوف لقائمة طويلة.
- [HkEmptyState](./empty-state.md) — الممر الفارغ المعياري الذي ترسمه فتحة `empty` في هذه القائمة عادةً.
