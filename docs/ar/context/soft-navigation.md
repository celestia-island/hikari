# التنقّل اللطيف: سياقٌ واحدٌ للراوتر في العائلة

الانتقال داخل الموقع إمّا أن يستبدل الصفحة في مكانها، أو يكون تنقّلاً كاملاً — وكل فشل عليه أن يهبط على التنقّل الكامل، لا على صفحة ميتة أبداً. لدى العائلة سياق تنقّل لطيف **واحد**: `runtime/softNavigation.ts` في hikari. كل مضيف MPA يريد انتقالات بلا وميض أبيض — غلاف توثيق lagrange اليوم، وأي وقت تشغيل مضيف مستقبلي — يثبّته، ويوصل دالتَي callback، ولا يبني أبداً تسلسله الخاص من fetch/swap/المسار البديل.

## سلّم المسارات البديلة

التنقّل اللطيف تحسين، لا اعتمادٌ على الصحة أبداً. كل فشل يهبط على تنقّل متصفح كامل (مسار MPA العادي):

- **قبل التثبيت** — استدعاء `navigateTo` برمجياً قبل إقلاع المضيف يسلك `location.assign`.
- **البوّابة** — عنوان ليس مستنداً من الأصل نفسه (cross-origin، أو غير `.html`) يسلك التنقّل العادي عند بوّابته الخاصة.
- **فشل fetch/parse** — الصفحة القديمة ما زالت حيّة؛ `location.assign` يعيد التنقّل.
- **استبدال فاشل بعد التفكيك** (نقطة تثبيت الغلاف اختفت، أو callback تحديث يرمي وإعادته تفشل أيضاً) — `location.assign` هو المخرج الصادق: استعادة الإقلاع الخاصة بالصفحة الهدف تعمل بعدها على مستند جديد.
- **فشل تثبيت بعد الاستبدال** — أيضاً `location.assign`. السلوك القديم (سجّل وتابع) ترك «العنوان تقدّم، والصفحة ميتة»: عقد الإقلاع كان قد جرى أصلاً على مستند لم يعد قادراً على الوفاء به، ولم يكن هناك ما يستعيده أبداً. التحميل الجديد يعيد تشغيل العقد كله.

## ترتيب الإتمام هو حامل الوزن

تحت View Transition يكون callback التحديث — وبالتالي استبدال DOM — مؤجَّلاً. دفع السجل وإعادة تشغيل تثبيت المضيف قبل أن يستقرّ `updateCallbackDone` يرطّب الـmarkup **القديم**: يرى القارئ المحتوى الجديد دون أي توصيل، وهو أسوأ تماماً من الوميض الأبيض الذي يزيله هذا الراوتر. ينتظر الـpipeline `updateCallbackDone` **قبل** `pushState` + `rerun` (قيست في Chromium حقيقي؛ نجا العيب ست جولات مراجعة خضراء كلها في lagrange #224 لأن happy-dom لا يملك View Transition).

`updateCallbackDone` المحلولة تقول «الـcallback جرى»، لا «الاستبدال هبط» — غلاف اختفى يجعل الاستبدال يعيد false داخل انتقال محلول تماماً. حكم الـcallback يعبر الـawait، والإتمام الفاشل يعود إلى سلّم المسارات البديلة.

## السياق الوحيد

`installSoftNavigation(host, options)` يثبّت الـpipeline مرة واحدة لكل صفحة (التثبيت الثاني no-op صاخب: يحذّر ويُبقي على المضيف الأول المسجَّل):

- `applyPayload(payload)` / `applyMarkup(markup)` — كاتبا الاستبدال (المضيفات الحقيقية تحفظ الـpayload والـmarkup في عقد مختلفة). إعادة false تبلّغ عن عقدة اختفت؛ فيرتد الراوتر إلى البديل بدلاً من ابتلاع الفشل في مكانه.
- `unmountPage()` — يفكّ تطبيق الصفحة الخارجة الحيّ **قبل** أي كتابة markup.
- `rerun()` — يعيد إحياء المستند المستبدَل. رفضٌ يسلك سلّم المسارات البديلة.
- `select(doc)` — اختياري؛ يستخرج القطع من المستند المجلوب. الافتراضي يقرأ `#lagrange-page-data` (الـpayload) و`#app` (الـmarkup) — أشكال غلاف التوثيق.
- `applyMeta(doc)` — اختياري؛ الافتراضي يكتب `document.title` و`<html lang>` ووصف meta من المستند المجلوب. تنقّل لطيف يترك عنوان تبويب الصفحة القديمة ولغتها خلفه عيبٌ (هذه بقية lagrange #224 التي يغلقها هذا الافتراضي).
- `onPush()` — اختياري؛ الافتراضي يمرّر العرض إلى الأعلى عند تنقّل جديد (مدخلات الرجوع/التقدّم تستعيد تمريرها الخاص عبر `scrollRestoration` في المتصفح).
- `options.documentSuffix` — لاحقة الـpathname القابلة للتنقّل اللطيف، الافتراضي `".html"`.

`navigateTo(href)` هو المدخل البرمجي (روابط الشريط الجانبي، منتقيات اللغة): قبل التثبيت يسلك `location.assign`؛ وبعد التثبيت يشغّل الـpipeline نفسه كنقرة. يستثني الاعتراض النقرات المعدَّلة، والأزرار غير الأساسية، و`target` != `_self`، وروابط `download`، و**أي هدف يحمل fragment** — إتمامٌ بـpushState لا يمكنه توصيل تمرير الـfragment (قفزة الـhash في المتصفح لا تعمل إلا على تنقّل حقيقي)، فروابط الـfragment تسلك التنقّل الكامل الذي يعالج التمرير أصليًا — وروابط href خارجية الأصل / غير مستندية.

يعلن الـpipeline نفسه لسجل وقت التشغيل (`readHkRuntime("softNavigation")`) عند التثبيت، وينبض عند كل تنقّل لطيف وكل ارتداد إلى تنقّل كامل، كي تكون الحالات الميدانية قابلة للعدّ.

## مثال عملي

الأشكال الافتراضية مُصدَّرة ليتمكّن المضيف من إعادة استعمالها بدل إعادة كتابة محدِّدات غلاف التوثيق. والبطاقة تحلّل مستند عيّنة صغيراً عند التركيب وتعرض ما يستخرجه `defaultSelect`: حمولة JSON من `#lagrange-page-data` والـmarkup داخل `#app`.

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

مستند بلا أي من العقدتين يجعل `defaultSelect` يعيد `null`، ويعالج الـpipeline ذلك كمضيف لا يستطيع رسم الصفحة، فيسلّم التنقّل إلى مسار التنقّل الكامل. ومعامل `doc` هو المستند الهدف المحلَّل الذي جلبه الـpipeline أصلاً — فالـcallback لا يجلب أبداً.

يثبّت غلاف التوثيق الـpipeline عند الإقلاع؛ وبطاقة حيّة لا يجوز أن تنادي `installSoftNavigation` مجدداً (فالتثبيت الثاني يحذّر ويُبقي على المضيف الأول). `navigateTo` هو المدخل البرمجي الذي يكشفه الغلاف المثبَّت، والزر أدناه يستعمل تثبيت غلاف التوثيق نفسه ليقفز إلى صفحة أخرى في مكانها.

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

النقر يغادر هذه الصفحة: غلاف التوثيق ثبّت السياق أصلاً، فـ `navigateTo` يركب تسلسل الجلب والاستبدال والإتمام الخاص به بدل تعيين `location`. وفي مضيف لم يثبّت الراوتر بعد، يعود النداء نفسه إلى `location.assign`، وهو الدرجة الأولى من السلّم أعلاه.

## من يستهلكه

- **غلاف توثيق lagrange** — يوصل `applyPayload`/`applyMarkup` بوسم script `#lagrange-page-data` ونقطة تثبيت `#app`، ويوصل `rerun` بإعداد صفحته، ويستورد `navigateTo` للشريط الجانبي ومنتقي اللغة. ولا يحتفظ بأي كود fetch/swap خاص به.
- **أي مضيف MPA مستقبلي** — يستورد الـpipeline نفسه بمجال الوحدة ويحتفظ بسلّم المسارات البديلة نفسه، وترتيب الإتمام نفسه، وبوّابة الاعتراض نفسها.

## ما لا ينتمي هنا

مضيف يستورد `fetch` + استبدال `innerHTML` + `history.pushState` للانتقالات داخل الموقع هو تشعّبٌ في الراوتر: يعيد تعلّم ترتيب VT، وإسقاط التنقّلات البائتة، وسلّم المسارات البديلة التي يعالجها وقت التشغيل أصلاً، ويعيد تسليح عيب الصفحة الميتة مع كل مستدعٍ جديد. الاستثناء: حدّ مضيف لا يصل إلى الحزمة أصلاً — وذلك أيضاً ينسخ العقد بصوت عالٍ.

## الصفحات ذات الصلة

- [نظرة عامة](./overview.md) — خريطة القسم وقائمة تحقّق ترتيب الإقلاع.
- [الحافظة: سياقٌ واحدٌ للعائلة](./clipboard.md) — سياق MPA الشقيق المهاجَر في الخطوة نفسها.
- [FaceShell](../components/face-shell.md) — الهيكل الذي يستبدل المضيف نقطة تثبيته.
- [هيكل الصفحة: قواعد شريط الإجراءات](../design/page-chrome.md) — كروم الصفحة الذي يجب أن يبقى التنقّل اللطيف متسقاً معه.
