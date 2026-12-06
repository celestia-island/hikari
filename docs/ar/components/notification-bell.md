---
title: جرس الإشعارات
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell جرس الإشعارات

`HkNotificationBell` زرّ الجرس ولوح مركز الإشعارات **تركيباً واحداً**. فهو زر أيقونة بدرجة زخرفة يحمل نقطة غير المقروء، زائد منبثقة تسرد كل ما سجّله سجل الإشعارات — تنبيه قابل للإغلاق، وبوابة حاجبة استقرّت، ونوبة تنبيه طارئ، وحبّة دائمة سجّلها المضيف — بنص لكل صف وإمكانيتَي الإغلاق والاستعادة وتذييل "Clear all".

- اطلبه مرة واحدة لكل هيكل تطبيق، في صف الأزرار أعلى اليمين: فهو السطح الذي يجيب "هل فوّت شيئاً".
- والسجل نفسه `useNotificationCenter` — النصف التخزيني في عائلة التنبيهات. فالجرس عرض واحد فوقه، لا مصدر السجلات.
- والموضع شأن المضيف: فالموضع المرجعي في العائلة جرس في مجموعة الإجراءات أعلى اليمين، يسار ترس الإعدادات، لا زراً في جسم الصفحة أبداً. وعمل المكوّن نفسه هو المشغّل والنقطة وجسم اللوح.
- وهذا المكوّن **خاص بـ Vue** — فلا نظير في Rust للجرس ولا للمنبثقة ولا للسجل في الـ crate.

## الاستيراد

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` له خاصية واحدة بالضبط، `aboveChrome` (الافتراضي `false`): مرّر `isNative()` حين يُركَّب الجرس **على** نطاق عنوان النافذة في المضيف، فيُرسم اللوح في الطبقة فوق شريط العنوان (`#hk-top-root` / `--hk-z-top-layer`) بدل أن يدفنه الصف الذي يتدلّى منه. ووجه المتصفح بلا نطاق عنوان ويحتفظ بالافتراضي.

## دلالات القراءة: فتح اللوح هو الإيصال

النقطة تجيب "هل فوّت شيئاً" لا "هل ثمّة شيء على الشاشة". وفتح اللوح يعلّم السجل كله مقروءاً، وذلك هو الشيء الوحيد الذي يمسح راية غير المقروء — فلا "تعليم مقروء" لكل صف ولا أمر صريح. والجرس يركّب العلامة في المشغّل نفسه: `dot` مفعّلة، و`dotVariant="primary"`، و`dotLabel` ("Unread notifications") حاضرة فقط ما دام العدّ فوق الصفر، فيطول الاسم الميسَّر للزر بالضبط حين تكون العلامة حقيقية.

والمشغّل زر أيقونة شبح بدرجة زخرفة مُقاس عبر `useChromeActionSize()`، فيُقرأ صفاً واحداً مع زرَّي البحث والإعدادات. واسمه الميسَّر "Notifications"، ويعلن `aria-haspopup="dialog"` ويُبقي `aria-expanded` متزامناً مع اللوح.

والسجلات **بلا إعادة إطلاق**: فمدخل السجل سجلٌ لما عُرض، لا إعادة إطلاق حيّة. وإجراءات التنبيه إغلاقات المتصل ولا تُعاد أبداً. والاستثناء الوحيد تنبيه طارئ مؤجَّل، مدخله يحمل مسار `onResummon` حقيقياً — يوصله `useEmergencyAlert` ويُسمّى بنص "Show again" الخاص بعائلة الطوارئ.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

المثال يسجّل ثلاثة مدخلات في نطاق الوحدة كي يكون للوح محتوى لحظة فتحه؛ و`id` و`kind` و`tone` و`title` الحقول المطلوبة الوحيدة في السجل، وكل حقل آخر يأخذ افتراضياً.

## الصفوف: النبرة والتجميع وحبّة الحالة

اللوح يرتّب الأحدث أولاً، وجسمه صف لكل **رسالة متمايزة** لا لكل سجل. والصفوف تُجمَّع بالنبرة + العنوان + الرمز + التفصيل، وأحدث عضو هو وجه المجموعة — وقته وحالته وإجراءاته. والمجموعة التي تضم أكثر من سجل تحمل شعار عدّ على رمز النبرة.

وشعار العدّ يستحق نظرة ثانية، لأنه مكتوب للجمهورين: فالسقف المرئي `99+` وهو `aria-hidden`، بينما span ثانٍ لقارئ الشاشة وحده يقول الزوج الكامل ("3 msgs"). وكلاهما خارج صندوق `aria-hidden` الخاص بالرمز.

وكلمات الحالة تظهر حبّةً شقيقة بعد العنوان: "Hidden" لمدخل مؤجَّل، و"Resolved" لمدخل مُزال. وهي شقيقة لا جزء من span العنوان عن قصد — فالعناوين الطويلة تُقصَّر بعلامة حذف، والحذف سيأكل كلمة الحالة أولاً.

وسطر تفصيل الصف يرسم `code` كـ `<code>` أحاديّ السعة و`detail` بعده؛ وكل منهما اختياري. والطابع الزمني عنصر `<time>` نصه المرئي `HH:mm` لليوم و`MM-dd HH:mm` في غير ذلك، منسَّقاً عبر `Intl.DateTimeFormat` باللغة النشطة.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

سجلان متطابقان ينهاران إلى صف واحد بشعار `2`؛ والثالث صف مستقل بنبرة مختلفة.

## إجراءات الصف الواحد والحركة واللوح الفارغ

كل صف يمكن أن يحمل ما يصل إلى ثلاثة عناصر تحكّم، بهذا الترتيب:

- **النسخ** — للنبرات التي تعدّها عائلة التنبيهات قابلة للنسخ افتراضاً فقط (error وwarning). وهو يكتب السجل **كاملاً** (العنوان والرمز والتفصيل، واحداً في كل سطر) إلى الحافظة، لأن الصف نفسه يقتطع.
- و**الإغلاق** — X واحدة تُنسي كل عضو قابل للإغلاق في المجموعة. وهي **معطّلة** لنوبة طوارئ حيّة، لأن ذلك المدخل يحمل مقبض الاستعادة الوحيد.
- و**الاستعادة** — زر لكل عضو قابل للاستعادة (حالته `snoozed` مع `onResummon`)، لا للأول وحده: فنوبتان متطابقتان نوبتان، لكل منهما استدعاؤها الراجع.

والصفوف تدخل وتخرج عبر كوريوغرافيا القوائم في المكتبة نفسها (تلاشٍ منبثق واستقرار زائد حركة FLIP)، وهو يبلّغ ناقل الرسوم المتحركة وينهار تحت الحركة المخفَّضة أو راية إيقاف الناقل أو مفتاح CSS للرسوم المتحركة العام. وما دام صف يغادر يحفظ نموذج القائمة ارتفاع ما قبل التعديل خلال نافذة المغادرة (320 ms) كي لا يُقتطع الشبح الأسفل بفعل منفذ التمرير المتقلّص؛ وعنوان "No notifications yet" يُركَّب بعد تلك النافذة وحدها، فلا يُرسم أبداً تحت صف يتلاشى.

وتذييل "Clear all" يُرسم فقط ما دامت الصفوف موجودة. والسجل الفارغ ما زال يُظهر الجرس كي لا يُعاد تدفّق زخرفة المضيف عند أول استعمال. وهو عندئذ زر أيقونة شبح عادي: لا شيء في الرسم يتغيّر للحالة الفارغة إلا أن النقطة ليس لها عدّ غير مقروء تُبلّغ عنه وأن جسم اللوح يعرض العنوان بدل الصفوف.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## إمكانية الوصول

- الاسم الميسَّر للمشغّل "Notifications" من الحزمة، و`dotLabel` لا تحضر إلا ما دام عدّ غير المقروء فوق الصفر، فالعلامة موجودة كحقيقة ميسَّرة بالضبط حين تكون صادقة — وفقط حين يكون المضيف قد وصل `dotLabel` (و`HkNotificationBell` يوصله؛ أما `HkIconButton` المبني يدوياً مع `dot` وحده فينال زخرفة لا غير).
- و`aria-haspopup="dialog"` على المشغّل تصف ما يُفتح. والسطح `HkPopover` في وضعه `sheetOnMobile` — منبثقة مرتكزة على الشاشات العريضة، ولوح سفلي على الهواتف، آمن لعبور نقطة الانقطاع حياً — ويحمل العنوان "Notifications" في الوضعين.
- والقائمة `ul` بـ `role="list"`. وما دام العنوان الفارغ يحمل الرسالة تكون القائمة العادمة الصفوف `aria-hidden="true"` كي لا يسمع قارئ الشاشة قائمة فارغة إلى جانبها.
- وشعار العدّ مقسوم نصفين: فالـ `99+` المرئي `aria-hidden`، وspan مخفي بصرياً يحمل نص "N msgs" بلا سقف. وكلمة الحالة ("Hidden" / "Resolved") نص عادي في الصف.
- وعناصر التحكّم في الصف الواحد أزرار أيقونات بـ `aria-label`s ("Copy" و"Dismiss" و"Show again") من الحزمة. وزر النسخ يحمل فوق ذلك `title` أصلياً، لأن الأيقونة وحدها هي الإمكانية كلها.
- والطابع الزمني للصف `<time datetime="…">` بنصه المرئي المترجم، فاللحظة المقروءة آلياً متاحة للأدوات بينما يسمع القارئ الشكل البشري.
- واللوح كشفٌ لا تدفّق إشعارات: فهو يعرض ما سُجّل، ولا شيء داخله معلَّم منطقة حيّة، فصف يصل واللوح مفتوح لا يُعلَن. والمضيف الذي يجب أن يعلن الوصول يحتاج منطقة حيّة خاصة به.

## المكوّنات ذات الصلة

- [BlockingToast](./blocking-toast.md) — بوابة يُسجَّل استقرارها هنا.
- [EmergencyAlert](./emergency-alert.md) — الاستيلاء الذي تظهر نوباته المؤجَّلة في هذا اللوح بإجراء استعادتها.
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — صينية شريط الزخرفة التي تحمل النوبات المؤجَّلة ما دام لوح الجرس مغلقاً.
