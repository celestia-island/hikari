---
title: رئيسي وتفصيل
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail رئيسي وتفصيل

`HkMasterDetail` وحدة التحكّم القياسية في العائلة ذات اللوحتين: قائمة زائد تفصيل — صندوق وارد، أو متصفّح إعادة، أو سجلّ تدقيق، أو قائمة أعضاء تعديل: أي قائمة يظهر فيها اختيار صفّ بجانب القائمة. صفّ flex واحد بكامل الارتفاع **يحدّه المضيف** (`height: 100%` على الجذر): فركن القائمة شريط جانبي ثابت ملاصق، ومنطقة التفصيل تأخذ الباقي وتتمرّر داخلياً ولا تحمل **أي زينة بطاقة** — لا استدارة، ولا ظل، ولا هامش داخلي. والصفحة نفسها لا تتمرّر أبداً.

- استعمله حين يجب أن يكون الصفّ ومحتواه مرئيين في الوقت نفسه وأن تكون القوائم طويلة بما يكفي لتحتاج تمريراً خاصاً بها.
- التفصيل **منطقة تخطيط** لا بطاقة عائمة. وهذا قرار منتج مسجّل، فلا تلفّ اللوحة في بطاقة.
- الاختيار للمضيف: فيأخذ المكوّن `detailOpen` ويعيد `close`. وهو لا يملك أبداً أي صفّ مختار.
- الصفحة التي تتبدّل بين القائمة والتفصيل بدلاً من عرضهما معاً هي [AdaptiveDialog](./adaptive-dialog.md)؛ وشبكة السجلّات هي [AdminTablePage](./admin-table-page.md).

## الاستيراد

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

**لا مقابل في Rust** لـ `HkMasterDetail` — فالـ crate لا تشحن `MasterDetail` — فالأقسام الثلاثة أدناه كلها سياجات TSX.

## اللوحتان وشريط الترويسة وعنصر الإغلاق

عمود القائمة بعرض `listWidth` (الافتراضي `"20rem"`) مع فاصل 1px؛ ويأخذ التفصيل العرض المتبقي. و`listWidth` تأخذ **عرض** CSS عادياً لا مسار شبكة: فالقيمة التي تشبه المسار (`minmax(…)` أو `1fr` أو `repeat(…)`) تُرفَض وتُستبدل بـ `20rem`، مع تحذير واحد في التطوير لكل قيمة سيئة متمايزة. أما القواعد المتقاعدة فكانت مساراً، وهو غير صالح كعرض — فأسقط المتصفح التصريح وانطوى العمود.

ويُصيّر شريط ترويسة لوحة التفصيل (`.hk-master-detail-detail-head`) فقط حين يكون فيه شيء: فتحة `actions` الخاصة بالمضيف، أو عنصر الإغلاق، أو كلاهما. وعنصر الإغلاق نفسه يُصيّر فقط ما دام تفصيل **مفتوحاً** ومستمع `close` مربوطاً — فلوحة لا يستطيع المضيف إلغاء تحديدها لا زرّ فيها يُضغط، ولوحة مغلقة لا شيء فيها يُصرَف. وتأتي الإجراءات قبل زرّ الإغلاق.

و`detailTitle` مطلوبة: فهي تسمّي منطقة التفصيل، وتصير في صيغة النافذة الضيّقة عنوان النافذة المرئي.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## منافذ العرض الضيّقة: الصيغتان

تحت `splitAt` (الافتراضي `768`، وهو نقطة كسر الهاتف في العائلة) ثمة صيغتان ضيّقتان، وأيّهما تُطبَّق يتعلّق بـ **الصرف** لا بالعرض:

- المضيف الذي يربط `close` يستطيع إلغاء التحديد، فيركب التفصيل `HkModal` (التي ترسو على الهواتف كلوحة سفلية). ويبقى الحوار **مركَّباً** ويقوده `detailOpen`، فيُجري الإغلاق حركة الخروج الخاصة بالنافذة ويستعيد التركيز — وإلغاء تركيبه في منتصف الإغلاق سيهجر تركيز لوحة المفاتيح على `<body>`.
- المضيف الذي **لا** يربط `close` لا يستطيع إلغاء التحديد. وسيحبس الحوار المستخدم خلف حجابه وفخّ تركيزه وقفله لتمرير الصفحة، فيصير التفصيل العمود كلّه بدلاً من ذلك — تنقّل يملكه المضيف، وبلا طبقة تغطية إطلاقاً.

### لماذا تُعاد الصيغة تقريرها في كل تصيير

يُعاد قراءة ذلك القرار في كل تصيير عن قصد: فـ `instance.vnode.props.onClose` قراءة غير متتبَّعة، فكان computed سيثبّت الجواب الأول ويعلق المضيف الذي يربط `close` بعد التركيب في الصيغة الخاطئة.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

غيّر حجم المعاينة إلى أقل من 768px فيصير الترميز نفسه لوحة سفلية؛ واحذف ارتباط `onClose` فيصير عموداً في التدفّق بدلاً من ذلك. ولا يتغيّر شيء آخر في المكوّن.

## الحالة الفارغة وشريط التمرير والفتحات

حين تكون `detailOpen` كاذبة في التخطيط العريض تُصيّر لوحة التفصيل `HkEmptyState` (`boxed`، مع `emptyTitle` / `emptyDescription` / `emptyIcon`) بدلاً من التفصيل — فنصف أيمن أبلق يُقرأ كتخطيط معطوب. وترتدّ `emptyTitle` إلى الموطَّن «Nothing selected».

وتملك كل من الصيغتين في التدفّق **شريط تمرير تغطية** ملتصقاً باللوحة لا بصندوق التمرير، لأن مساراً داخل صندوق تمرير سيسافر مع المحتوى. أما الصيغة الضيّقة **النافذوية** فلا شريط خاصاً بها: فمتن `HkModal` هو الذي يتمرّر، وشريطها هو شريط الحوار.

والفتحات الثلاث تصييرات عادية واللوحة **لا توزّع أي حالة**: `list` عمود القائمة، و`detail` المتن المختار، و`actions` إجراءات الترويسة الختامية (تُصيّر قبل عنصر الإغلاق).

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `close` | — |

<!-- api:end -->

`splitAt={4000}` تفرض الصيغة الضيّقة في التدفّق في أي منفذ عرض حقيقي، وهي أسهل طريقة لترى أن شريط اللوحة وتمريرها ما يزالان يعملان بلا قائمة بجانبهما.

## إمكانية الوصول

- منطقة التفصيل `section` بـ `role="region"` تسمّيها `detailTitle`، فهي معلم يستطيع مستخدم قارئ الشاشة القفز إليه — ولهذا `detailTitle` مطلوبة لا اختيارية.
- عنصر الإغلاق `HkIconButton` أيقوني `aria-label` الخاص به `closeLabel` (الموطَّن «Close» افتراضياً)، ولا يُصيّر إلا بوجود مستمع `close` وتفصيل مفتوح — فالعنصر الذي لا يستطيع فعل شيء لا يدخل ترتيب Tab أبداً.
- في صيغة النافذة الضيّقة تُمرَّر `closeLabel` نفسها إلى زرّ الإغلاق الخاص بالحوار، فيُقرأ تسمية المضيف المخصّصة قراءة مماثلة في الصيغتين.
- عمود القائمة **بلا** دور أو اسم مدمج: محتوى فتحة `list` هو من يملك دلالته (`ul` أو جدول أو `HkScrollContainer`). والمكوّن لا يسمّيه.
- الحالة الفارغة هي `HkEmptyState`، وهي تسمّي نفسها من `emptyTitle`؛ وينبغي لفتحة `list` الخاصة بالمضيف أن تقول أيّ لوحة هي أيّ إن كانتا ملتبستين على قارئ الشاشة.
- شريط تمرير اللوحة زينة زخرفية؛ والتمرير نفسه أصلي، فيتحرّك مستخدم لوحة المفاتيح في اللوحة بالتركيز العادي لا بالشريط.

## المكوّنات ذات الصلة

- [AdminTablePage](./admin-table-page.md) — صفحة القائمة: قائمة ملء الصفحة بترويسة وحالات، حين لا يلزم أن يبقى التفصيل على الشاشة.
