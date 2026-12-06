---
title: نافذة بوابة الحذف
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow نافذة بوابة الحذف

- سطح التأكيد نافذة عادية ([HkModal](./modal.md) في الأساس) — عنوان، ومتن، وإغلاق؛ فالبوابة لا تبتكر طبقة جديدة؛
- عنصر التأكيد هو [HkSerpentineUnlock](./serpentine-unlock.md)، مركَّب بنبرة `danger`، وهو مالك المسار والمقبض ومسار لوحة المفاتيح والارتداد للخلف؛
- فتحة الرسالة مُهيَّأة لتمتلئ بحبّات [HkDeleteFact](./delete-fact.md)، واحدة لكل حقيقة أساسية، فيسمّي الفعل هدفه ظاهراً بدل أن يلوّح نحو كتلة بلا اسم.

- استعن بها في أي إجراء من فئة الحذف كلفته تُقاس ببيانات الآخرين: مساحة عمل، أو مجموعة مستودعات، أو حساب ملحقات.
- قاعدة البيت للفتحة جزء من العقد لا اقتراح أنماط: فيجب أن تحمل الصياغة اسم الشيء (والاسم المستعار لكل لغة إن وُجد)، ومالكه، وحجمه أو عدّاداته، وأسماء كل ما هو مرتبط به — كلٌّ منها ملفوف في حبّة حقيقة.
- التأكيد الذي لا يحتاج إلا إلى زر هو [HkConfirmDialog](./confirm-dialog.md)؛ أما هذه النافذة فتكلّف المستخدم انتباهاً حركياً حقيقياً، ولهذا بالضبط تُحفظ للأفعال غير القابلة للرجوع.

## الاستيراد

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` في Vue وحدها: فـ `packages/components/src` ليس فيها `delete_gate_window.rs` ولا `pub fn DeleteGateWindow`، فجانب Rust من هذه الصفحة بلا مقابل في هذه الموجة. والمكوّن تركيب رقيق — يرسم `HkModal` حول `HkSerpentineUnlock` ويمرّر فتحة الرسالة — فمضيف Rust يحتاج البوابة نفسها يركّب الحوار المنعكس مع عنصر تأكيده الخاص.

## النافذة ورسالتها

`open` هو ظهور النافذة (`v-model:open`)، و`title` عنوان النافذة، والفتحة الافتراضية هي منطقة الرسالة — إذ ترسم النافذة الغلاف حولها، فتدخل الحبّات دون معرفة أي اسم صنف. وإغلاق النافذة يتخلّى عن الإجراء: فـ `update:open` يصير false ولا يحدث شيء آخر. أما `confirm` فيُطلق مرة واحدة بالضبط، بعد مسار كامل أُفلت عند الهدف؛ والأب يُنفّذ الحذف الفعلي هناك.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` هو ما المستخدم المؤكِّد على وشك حذفه ("this workspace"): فيسمّي المسار في سطر التلميح الخاص بالبوابة وفي اسمها الذي تقرؤه التقنيات المساعدة، فاجعله عبارة اسمية تناسب جملة. و`grabHint` هي التعليمات قبل قبض المقبض، و`trackingHint` هي التعليمات أثناء تتبّعه.

## المسار ونبرته وكلفته

`turns` هو نطاق عدد المنعطفات `[min, max]` شاملاً؛ والعدد الفعلي سحب مبذور داخله، مُقرَّباً إلى قيمة فردية قابلة للبناء — فالساق الأخيرة في المسار بنيوية، فتُخفَّض الطلبات الزوجية، والنطاق المحذوف يُبقي الافتراضي `[3, 5]`. والحذف الأعلى مخاطرةً يطلب منعطفات أكثر، وهو المقبض الوحيد الذي يضبط كلفة الإيماءة.

`seed` يجعل المسار قابلاً للتكرار. الإنتاج يحذفه وتُولَّد متاهة عشوائية جديدة لكل تركيب؛ أما الاختبارات والمراجعة التصميمية فتمرّر بذرة ثابتة. و`disabled` يُطفئ البوابة ما دام طلب RPC للحذف في الجريان. والمسار يُولَّد مرة لكل تركيب، فإعادة فتح النافذة نفسها لا ترسم متاهة جديدة — والمنادي الذي يحتاج مساراً جديداً لهدف ثانٍ يعيد تركيب النافذة (`key` متغيّر)، لأن `resetKey` الخاص بمكوّن البوابة لا يمرّره هذا الغلاف.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## الأحداث ومهمة الأب

تبلّغ النافذة عن ثلاثة أشياء: `update:open` (النافذة طلبت الإغلاق)، و`confirm` (اكتمل المسار)، و`cancel(progress)` (إفلات مبكر، يحمل مدى تقدّم المقبض في المسار، `0..1`؛ وللأب أن يسجّله أو يتجاهله). ومهمة الأب عند `confirm` هي الحذف نفسه — وتبقى البوابة مشغولة أثناءه، ولهذا توجد `disabled`.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

`onConfirm` أعلاه يقلب `disabled`، فيُجمّد البوابة — فلا يُعاد تسليح المسار بضغطة ثانية ما دام الحذف جارياً. والأب الذي يعيد فتح النافذة بهدف جديد ينبغي أن يغيّر هوية الهدف أيضاً، لأن المسار نفسه لا يُعاد بذره إلا بـ `seed` أو بإعادة التركيب.

**في Vue وحدها.** كل مثال على هذه الصفحة بـ TSX فقط للسبب المذكور تحت الاستيراد: فالتركيب بلا نظير في Rust. وصفحة Rust تبلغ الشكل نفسه بتركيب الحوار المنعكس مع سطح تأكيدها الخاص، وتُحيل إلى [SerpentineUnlock](./serpentine-unlock.md) لعقد المسار نفسه.

## إمكانية الوصول

- النافذة هي سطح الحوار العادي: عنوان `h1`، وفتحة الرسالة، ومسار إغلاق. وEscape والطبقة تتبعان قواعد الإغلاق الخاصة بالحوار، فترث البوابة عقد الرفض العائلي بدل أن تبتكر واحداً.
- البوابة نفسها `role="group"` مسمّاة بـ `label` — فيسمع مستخدم قارئة الشاشة "this workspace, group" ثم سطر التلميح، وهو `aria-live="polite"` ويتغيّر مع تقدّم المحاولة.
- البوابة قابلة للتركيز (`tabindex="0"` وهي مفعّلة، و`-1` وهي `disabled`) ولها مسار لوحة مفاتيح كامل: أمسِك `Space` للقبض، ووجّه بأسهم لوحة المفاتيح، واضغط `Enter` عند الهدف، و`Escape` يُلغي. فالبوابة ليست عنصر تحكّم بالمؤشر وحده.
- ما دام الأب يعمل على مسار مكتمل تكون البوابة `aria-busy`، ويعرض سطر تلميحها مؤشر دوّاراً بدل علامة نجاح — فالبوابة لا تستطيع أن تعرف هل نجح الحذف، وعلامة صحّ هناك ستدّعي إكمالاً لا تملكه.
- حبّات الحقائق عناصر span عادية بتسمية وقيمة؛ وتُقرأ نصّاً داخل الرسالة، فبنية الجملة حولها على الأب أن يكتبها ("Deleting … created by …").

## المكوّنات ذات الصلة

- [SerpentineUnlock](./serpentine-unlock.md) — عنصر الفعل المتعمَّد الذي تركّبه هذه النافذة كمسار تأكيدها الوحيد.
