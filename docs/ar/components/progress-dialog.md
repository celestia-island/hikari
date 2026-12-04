---
title: ProgressDialog حوار التقدّم
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog حوار التقدّم

`HkProgressDialog` نافذة المهمة **المفردة**: سطح عام واحد، يُفتح بنداء خدمة لا بخاصية، يعرض عنواناً، وإما شريطاً محدَّداً أو دوّاراً غير محدَّد، وذيل سجل يتمرّر. وهو يُرسم فوق [HkModal](./modal.md) بـ `closable: false` — مهمة لا يستطيع المستخدم إزالتها بضغط Escape في منتصفها.

- فاستخدمه عندما تُبلِّغ عملية طويلة عن تقدّمها بالكلمات كما بالنسبة المئوية: استيراد، أو بناء، أو ترحيل، أو رفع دفعي.
- وثمّة **واحد** من هذه في التطبيق بالضبط. وذلك هو المقصود: فالمستدعي لا يرسم مكوّناً، بل يستدعي `showProgressDialog({ title })` ويتلقّى مقبضاً يدفع فيه الأسطر والقيم. ومهمتان متزامنتان ستتنازعان السطح نفسه، فاصطفّهما أو أعطِ الثانية متنها الخاص.
- ولمؤشر سطري صغير استخدم الشريط نفسه — [ProgressBar](./progress-bar.md) — أو [Spinner](./spinner.md). ولحوار يستطيع المستخدم *إزالته* استخدم [Modal](./modal.md).

## الاستيراد

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

لا يُصدَّر التنفيذان بالطريقة نفسها، وهذا أكبر شيء يجدر معرفته قبل كتابة كود على هذه الصفحة:

- **Vue** تصدّر مكوّن السطح (`HkProgressDialog`) من برميل الحزمة، لكن الخدمة — `showProgressDialog`، و`useProgressDialog` ونوع `ProgressDialogHandle` — **لا** تُعاد تصديرها من `@celestia-island/hikari`؛ ولا يُوصل إليها إلا عبر المسار الفرعي `./composables/*` في الحزمة، كما في الاستيراد أعلاه.
- و**Rust** يصدّر المكوّن (`ProgressDialog`) والخدمة كلها (`show_progress_dialog`، و`use_progress_dialog`، و`ProgressDialogHandle`، و`ProgressDialogState`، و`MAX_LOG_LINES`) من جذر الـ crate، فـ glob المعتاد يجلبها كلها.

و`ProgressDialog` في Rust استثناء لقاعدة "يجوز حذف كل خاصية" في هذه العائلة: **فهو لا يأخذ خصائص إطلاقاً.** فكل ما يرسمه يأتي من مخزن المفرد، ولهذا لا يستطيع سياج Rust رسم نافذة مفتوحة بتمرير وسائط — فعلى المثال أدناه أن يفتح المخزن أولاً.

## مخزن واحد وثلاثة أفعال

`showProgressDialog({ title })` (في Rust: `show_progress_dialog(title)`) ينشئ المخزن أو **يعيد ضبطه** — العنوان مضبوط، والسجلات مفَرَّغة، و`value` عائدة إلى `null`، و`max` عائدة إلى `100`، و`open` صادقة — ويعيد مقبضاً. وللمقبض ثلاثة أفعال بالضبط على الجانبين:

- `log(line)` تلحق سطراً واحداً. وبعد 200 سطر يُقتطع الرأس (وهو `MAX_LOG_LINES` في Vue، و`MAX_LOG_LINES` العامة في Rust)، فمهمة ثرثارة لا تنمّي DOM بلا حد.
- `setProgress(done, total?)` تضبط القيمة، وعند إعطاء مجموع المقام. والمجموع الغائب يحفظ `max` السابقة — القاعدة نفسها على الجانبين.
- `close()` تقلب `open` إلى كاذبة.

**وكل نداء `showProgressDialog` يعيد ضبط المخزن كله**، لا عنوانه وحده: فالسجل يُفرَّغ والتقدّم يعود غير محدَّد. فمهمة من مرحلتين تريد حفظ أسطرها السابقة عليها إعادة استخدام المقبض الأول لا فتح ثانٍ. وثمّة مخزن واحد لكل تطبيق، فمستدعٍ ثانٍ يفتحه في وسط مهمة يستولي بصمت على نافذة الأول.

وما دامت `value` هي `null` يعرض المتن الدوّار الموسَّط؛ وبمجرد أن يُشغَّل `setProgress` يعرض شريط تقدّم صغيراً مع تسمية نسبته. والسجلات تحت المؤشر تجلس في `.s-progress-dialog-log`، لوحة أحادية العرض، ولا تُرسم إطلاقاً إلا بوجود سطر واحد على الأقل.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

البطاقتان تُظهران النافذة نفسها: العنوان، وشريط 42/120 بتسميته، وسطرا السجل. ولا خاصية تُمرَّر — فالسطح يقرأ المفرد، فالحالة يجب أن تُبذر أولاً.

## السجل والتمرير والشكلان

لوحة السجل **ليست** منطقة تمرير خاصة بها. فهي تنمو بلا سقف داخل ممرّر متن الحوار، وهو شريط التمرير الوحيد للنافذة (فقد أزال تدقيق 2026-09-08 المسار المتداخل الذي كانت اللوحة تحمله). ثم تُبقي Vue أحدث سطر مرئياً بتمرير تلك النافذة إلى الأسفل كلما وصل سطر. وذلك المراقب للتذييل يحتاج قياس DOM، ونظير Rust يتركه: فالسجل ينمو ببساطة، والتمرير شأن المضيف.

و`close()` السبيل الوحيد لمغادرة النافذة، لأن الحوار يُرسم `closable: false` وَمُعالج `update:modelValue` في المكوّن لا فعل له بالقصد. ولذلك نتيجة واحدة على المستدعي التخطيط لها: **فـ ✕ لا تُرسم أبداً، ولا Escape ولا ضغطة خلفية تُزيل النافذة.** فإن كانت المهمة قد تعلّق، فأعطِ المستخدم مخرجاً آخر — زر إلغاء في الصفحة حولها، أو حارساً يستدعي `close()`.

**[D]** و`use_progress_dialog()` (Rust) / `useProgressDialog()` (Vue) يعيدان المخزن الخام لا نسخة منه — في Rust `Signal<ProgressDialogState>`؛ وكل نداء يعيد استنساخ المقبض نفسه، فمكوّنان يقرآنه يريان الحالة نفسها. وفي Vue المخزن كائن `reactive`، فمكوّن يقرأ `state.logs` يُعاد عرضه كلما وصلت أسطر؛ وفي Rust القراءة لقطة وقت رسم `ProgressDialog`، والمضيف يعيد العرض عند تغيّر الإشارة.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

الفرع غير المحدَّد: فبلا نداء `setProgress` تعرض النافذة دوّاراً وسجلاً، وهو الشكل الصحيح لمهمة لا تستطيع الإبلاغ بنسبة مئوية.

## ما هو لـ Vue وحدها، وما يتركه النظير

- **العنوان والعرض وقابلية الإزالة.** الشكلان يثبّتان المظهر نفسه: `closable: false` وعرض `30rem`. ولا واحد منهما قابل للضبط، فمهمة بعنوان طويل تقتطع بدل أن توسّع النافذة.
- **التذييل.** Vue تمرّر النافذة إلى أحدث سطر في كل إلحاق؛ ونظير Rust بلا مسح قياس، فسجله ينمو وحده والمضيف يمرّر.
- **التسجيل وقت التشغيل.** خدمة Vue تُبلِّغ عن نفسها في سجل وقت التشغيل (`readHkRuntime("progressDialog")`) عند أول استعمال، فيمكن فحص شجرة الحوار الحيّ؛ ومخزن Rust لا نظير له.
- **لا `afterLeave` ولا حارس رجوع.** فالسطح لا يكشف حدث مغادرة على أي جانب. وكان حوار Vue سيدفع مدخلاً في التاريخ لإيماءة الرجوع، لكن الحارس مبوَّب على `closable`، وهي `false` هنا، فالنافذة لا تستهلك ضغطة رجوع أبداً؛ وإطار Rust لا يملك أياً منهما.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```
وظيفة لها عدد خطوات لا غير: `setProgress(0, 3)` تثبّت المقام مقدَّماً، فكل نداء `setProgress(n)` لاحق بلا مجموع يُبقي الشريط على ثلاثة أجزاء ويحرّك الملء وحده.

<!-- api:start -->
## API

### Vue

### Rust

**الخصائص** — `ProgressDialog`

<!-- api:end -->

الجدولان أعلاه فارغان بالقصد: فالشكلان يُقرآن هنا بلا خصائص، والكتلة
المولَّدة تقول ذلك بطباعة العناوين وحدها. **و`ProgressDialog` لا يعلن أي خاصية
إطلاقاً** — ولا حتى بنية فارغة — وسطح Vue كذلك لا يعلن شيئاً. فعقدهما كله
خدمة المفرد ومقبضها، الموثَّقان تحت "مخزن واحد وثلاثة أفعال"؛ وسلوك
`setProgress` / `close` الختامي هو الـ API الوحيد لهذين المكوّنين.

## إمكانية الوصول

- النافذة `role="dialog"` الخاصة بالحوار بـ `aria-modal="true"`، وهي **مسمّاة**: فعنوان المخزن يبلغ `aria-label` الإطار وترويسته المرئية معاً، فالترميز المرسوم يحمل `aria-label="<title>"` (متحقَّقاً في اللقطة المبنية). والعنوان الاسم الوحيد هناك — فمهمة تحتاج سياقاً أكثر مكانها أسطر السجل.
- ولا شيء هنا منطقة حيّة. فـ `log()` و`setProgress()` لا تعلنان شيئاً للتقنيات المساعِدة، فالمستخدم الكفيف يعرف التقدّم فقط بالتنقّل داخل الحوار. وصفحة تحتاج تقدّماً منطوقاً ينبغي أن تعكس حالة المقبض في سطر حالتها `aria-live="polite"` — فالمخزن قابل للقراءة لهذا بالضبط.
- ولا **أداة إزالة إطلاقاً**: لا ✕، ولا Escape، ولا ضغطة خلفية. وذلك صحيح لمهمة يجب أن تكتمل، لكنه يعني أن المستدعي يملك مخرج الطوارئ. فاقرن نافذة تقدّم دائماً بمسار إلغاء (زر في الصفحة المحيطة، أو مؤقّت يستدعي `close()`)، وإلا تركت مهمة معلَّقة المستخدم في نافذة لا يستطيع مغادرتها.
- سطح Rust لا يأخذ خصائص ولا يرسم شيئاً ما دام المخزن مغلقاً، فمضيف يركّبه مرة واحدة في جذر التطبيق ويقوده بـ `show_progress_dialog` وحده يطابق عقد Vue بالضبط.
- ولوحة السجل أحادية العرض عادية: فكل مدخل `<li>` عارٍ بلا دور وبلا تنسيق خاص به، فسطر يقول "failed" أو "skipped" يُقرأ نصاً عادياً داخل الحوار. وكل ما يجب أن يُقال للمستخدم بدل أن يستطيع إيجاده ينبغي أن يمرّ عبر سطر الحالة أدناه، لا عبر اللون أو الموضع في الذيل.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار الذي تجلس عليه هذه النافذة، والاختيار عندما يجب أن يستطيع المستخدم الإزالة.
- [ProgressBar](./progress-bar.md) — المسار داخل هذه النافذة، والمؤشر السطري لكل ما هو أصغر.
- [Spinner](./spinner.md) — الحالة غير المحدَّدة التي تعرضها مهمة قبل أول قياس لها.
- [ConfirmDialog](./confirm-dialog.md) — القرار الذي *يبدأ* عادةً مهمة كهذه.
- [Toast](./toast.md) — الإشعار القصير لمهمة انتهت بينما كان المستخدم في مكان آخر.
