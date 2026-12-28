# التنبيه والتراكبات: سياقات التغذية الراجعة

عائلة التغذية الراجعة أربعة سياقات بمجال الوحدة تتقاسم سجلاً واحداً وسجل تكديس واحداً: مخزن التنبيهات، وبوابة التنبيه الحاجب، وشريط التنبيه الطارئ، وسجل مركز الإشعارات تسجّل ما عُرض، بينما مدير المنبثقات وسجل التراكبات يقرّران كيف يتكدّس كل منبثق ويُغلق. والمضيف يركّب كل نصف بصري مرة واحدة ويقودها كلها عبر الدوال المُصدَّرة؛ ولا يملك أي سطح نسخة خاصة من الكومة أو ترتيب z أو السجل.

## عائلة التنبيه

`useToast()` يعيد قائمة الخانات التفاعلية `toasts` زائد `show` و`error` و`success` و`warning` و`info` و`loading` و`remove`. والدفعات تتجمّع حسب النوع (أو حسب `key` صريح) في خانة واحدة، بسقف خمس رسائل مكدّسة، وتطوي رسالة متطابقة متتالية، وتعيد تشغيل ساعة الإغلاق التلقائي (`TOAST_DURATION`: الخطأ والتحذير 30 ث، والنجاح والمعلومات 3 ث، والتحميل أبداً؛ والمؤقّتات تجري على `cronBus`). وخانات الخطأ والتحذير تسجّل افتراضياً؛ و`copyable` و`action` و`journal` خصائص لكل خانة. `useBlockingToast()` يعيد `queue` و`show`؛ و`showBlockingToast(message, options)` يحلّ `true` عند التأكيد و`false` عند الإلغاء أو انتهاء المهلة، و`resolveBlockingToast(id, value)` / `clearBlockingToasts()` يحسمان المطالبات المعلّقة. `useEmergencyAlert()` يعيد `alerts` و`raise` و`clear` و`snooze`؛ و`raiseEmergencyAlert({ id, severity, title, ... })` يعيد الرفع في مكانه بلا إحياء تأجيل، والمعرّفات المؤجَّلة تبقى في sessionStorage. `useNotificationCenter()` يعيد السجل (`entries` و`record` و`setState` و`forget` و`markAllRead` و`reset`)؛ وهو يحتفظ بـ100 مدخلة في sessionStorage، وفتح الجرس هو إيصال القراءة. والأنصاف البصرية هي `HToast` و`HBlockingToast` و`HEmergencyAlert`؛ وركّب كلاً منها مرة واحدة على مستوى الصدَف. أما تصميم الإشعارات (ما يُسجَّل، والاحتفاظ، والإعادة، والموضع) فيقيم في [مركز الإشعارات: قواعد الإخفاء](../design/notification-center.md)؛ وهذه الصفحة تذكر شكل الـAPI وحده.

## سياقات التراكب والمنبثقات

- **مدير المنبثقات** — `usePopupManager()` يعيد `registry` (خريطة للقراءة فقط)، و`register(kind, locksScroll?, title?, blocking?, requestClose?)` الذي يعيد `{ id, zIndex }`، و`setTitle` و`setBlocking` و`unregister` و`isOpen` و`closeAbove`. والنطاقات تأتي من `POPUP_Z_BANDS` وتتدرّج بـ `POPUP_Z_STEP`؛ والمراجع المشتقّة `hasLiveWindow` و`topWindowZ` هي ما يقرؤه كروم الطلب، والمدير ينشر `data-hk-window-open` على `<html>` ما دامت نافذة حيّة.
- **سجل التراكبات** — `useOverlay({ name, group?, onCloseRequested? })` يعيد `{ isOpen, open, close, toggle, onUpdate }` ويسجّل ما دام مفتوحاً؛ و`closeAll()` يغلق كل سطح مسجَّل، و`isOverlayOpen(name)` يستعلم عنها. والمداخل مفهرسة لكل نسخة، فلا تستطيع قائمتان منسدلتان بالاسم نفسه الكتابة فوق إحداهما الأخرى.
- **جذور التراكب وحدود المنبثقات** — الـTeleports تستهدف `ensureOverlayRoot()` (`OVERLAY_ROOT_SELECTOR` و`OVERLAY_Z`)؛ وطبقات HUD تمتطي `#hk-hud-root`. و`configurePopupInsets({ top, right, bottom, left } | null)` من `/runtime` يقلّص الإقليم الذي يجوز للمنبثقات الموضَّعة بـ JS شغله، ويعكس `--hk-popup-inset-*`، ويغذّي `popupViewportRect()`.
- **خانة المنبثقة العامة** — `HkPopupSelect` نسخة نشطة واحدة على مستوى الوحدة؛ و`isAnyPopupOpen()` و`closeAllPopups()` تفحصها وتغلقها.
- **المراسلة** — `useMessaging()` و`registerTransport(transport)` و`registerNativeBridge()` توجّه التغذية الراجعة إلى الناقلين المدمجين `toast` و`browser` زائد ناقلات مسجّلة من المضيف؛ وناقل التنبيه يدفع عبر مخزن التنبيهات.
- **تعريف الشاشة وحوار التقدّم** — `showScreenIdentify({ number, name?, durationMs? })` و`useScreenIdentify()` يقودان `HkScreenIdentifyHost`؛ و`showProgressDialog({ title })` من `/runtime` يعيد مقبضاً لـ `HkProgressDialog`. وكلاهما يبلّغ في سجل وقت التشغيل.

## مثال عملي: تنبيه وسجل وجرس

البطاقة تدفع تنبيه خطأ واحداً (يسجّل افتراضياً)، وتنبيه نجاح واحداً (بلا تسجيل)، ومدخلة واحدة يسجّلها المضيف، ثم تركّب كومة التنبيهات والجرس. تنبيه الخطأ ومدخلة المضيف تهبطان في الجرس؛ وتنبيه النجاح لا يهبط فيه أبداً.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

الخطأ والسجل يهبطان في الجرس؛ وتنبيه النجاح يعيش في كومة الزاوية ثلاث ثوانٍ فقط. وضغط زر النسخ في الخطأ يكتب عبر محور الحافظة، وفتح الجرس يعلّم كل مدخلة مقروءة بلا إعادة تشغيل أي شيء.

## مثال عملي: حوار في مدير المنبثقات

الحوار يسجّل نفسه في مدير المنبثقات ما دام مفتوحاً، والمراجع المشتقّة أدناه تقرأ الكومة الحيّة: `hasLiveWindow` تنقلب true و`topWindowZ` يسمّي خانة النطاق التي تشغلها النافذة. والبطاقة لا تنادي `usePopupManager().register` بنفسها أبداً — `HModal` يملك التسجيل.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

فتح الحوار يسجّل مدخل نافذة؛ فينقلب السطر إلى `hasLiveWindow=true` و`topWindowZ` يبلّغ عن خانته. وإغلاقه بـ ✕ أو بالقناع أو بـ Escape يزيل المدخل، ويعود السطر إلى `false` و`null`.

## الجانب الآخر في Rust: use_toast وToast

النظير في Rust هو مخزن التنبيهات المحلي للخيط: `use_toast()` يعيد مقبض `ToastStore` قابلاً للنسخ فيه `success` و`error` و`warning` و`info` و`loading` و`show` و`push` و`remove` و`slots` و`displayed_message` و`clear`؛ و`Toast { on_copy }` يرسم الكومة، و`ToastItemView` يرسم خانة واحدة. والسياج أدناه يدفع رسالتين ويرسم الكومة في مكانها — خانة خطأ وخانة نجاح واحدة.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **اختلافات Rust، معلنة في المصدر.** `Toast` في Rust يرسم في مكانه (`.hk-toast-container` هو `position: fixed`،
> فلا يهرب من التخطيط) ويفقد سياج تكديس جذر التراكب؛ والـcrate لا يكشف أي عملية حافظة،
> فـ `on_copy` هو `Callback<String>` من المضيف لا زر نسخ مدمج. ولا نظير في Rust، في crate
> المكوّنات، لسجل الإشعارات ولا لتنبيهات الطوارئ ولا لسياقات التراكب والمنبثقات ولا لحدود
> المنبثقات ولا للمراسلة.

## ما لا ينتمي هنا

هذه الصفحة تملك شكل الـAPI لسياقات التغذية الراجعة والتراكب؛ أما قواعد تصميم الإشعارات والاحتفاظ والموضع فتقيم في [مركز الإشعارات: قواعد الإخفاء](../design/notification-center.md)، وخصائص كل سطح وفتحاته تقيم في صفحة مكوّنه. والمضيف لا ينادي `usePopupManager().register` لمكوّن يسجّل نفسه أصلاً، ولا يركّب `<HToast />` ثانية، ولا ينادي `closeAll()` حين يريد إغلاق منبثقته الخاصة — فـ `closeAll()` هو مخرج الطوارئ العام.

## الصفحات ذات الصلة

- [مركز الإشعارات: قواعد الإخفاء](../design/notification-center.md) — مالك تصميم سجل الإشعارات.
- [Toast](../components/toast.md) — الكومة العابرة التي تجلس هذه البطاقات إلى جانبها.
- [BlockingToast](../components/blocking-toast.md) — بوابة الحجب للتدفّق.
- [EmergencyAlert](../components/emergency-alert.md) — الاستحواذ بملء الشاشة.
- [Modal](../components/modal.md) — أحد أسطح النوافذ التي يكدّسها مدير المنبثقات.
- [FloatingLayer](../components/floating-layer.md) — المكوّن الذي يقرأ السجل ويرسم المنبثقات في العمق الصحيح.
