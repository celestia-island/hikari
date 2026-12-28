---
title: تنبيه
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast تنبيه

يرسم `HkToast` كومة الزاوية العابرة: بطاقة واحدة لكل **نوع** في العمود الثابت عند الطرف العلوي، وتعرض كل بطاقة رسالة واحدة (أحدث رسالة انتهى تبديلها)، ورمزاً لكل نوع، وعدّاداً "N msgs" اختيارياً، وزر إجراء سطري اختياري، وزر نسخ اختياري، و✕ للإغلاق. وهو العارض للمخزن `useToast()` / `use_toast()`؛ فالمخزن يقرّر ما يتكدّس، والبطاقة ترسمه فقط.

- استخدمه عندما تحتاج صفحة أن تقول شيئاً وتواصل العمل — "Saved"، "Upload failed". فادفع عبر المخزن (`toast.success("…")`) ولا تركّب البطاقات يدوياً أبداً: فالمخزن يملك خانة كل نوع، والمدد، وسقف الرسائل، والمؤقّتات.
- والمطالبة التي يجب أن **يُجاب عنها** قبل أن يتواصل التدفّق هي [BlockingToast](./blocking-toast.md) — وهي لا تختفي تلقائياً أبداً.
- وحبّة حالة تعيش في شريط مظهر بجانب شرط (تحميل جارٍ، أو انقطاع في المنبع) هي [PersistentToast](./persistent-toast.md)؛ وصف منها بفيض هو [PersistentToastGroup](./persistent-toast-group.md).

## الاستيراد

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

مكوّن Vue يُصدَّر باسم **`HToast`**؛ و`HkToast` (و`HkToastItem`) ليستا في barrel الجذر، فـ `import { HkToast } from "@celestia-island/hikari"` لا يُحلّ — استخدم `HToast`. وخاصيتها `teleport` وقيمتها الافتراضية `true`. وشكل Rust هو `Toast(ToastProps { … })`.

## خانة لكل نوع، وكيف تصل الرسائل إليها

تتجمّع الدفعات حسب **النوع**: `error`، و`success`، و`warning`، و`info`، و`loading` — خانة واحدة لكل نوع على الأكثر، بترتيب أول دفعة. وكل دفعة لاحقة من النوع نفسه تُضاف إلى قائمة رسائل تلك الخانة، إلى `MAX_TOASTS_PER_SLOT` (5)؛ وبعدها **تُسقَط أقدم رسالة**. والنص المتطابق المدفوع مرتين متتاليتين **مكرَّر**: فيستبدل المدخل السابق بدل أن يُضاف إليه، معيداً استخدام معرّفه، ويعيد تشغيل مؤقّت الإغلاق. وتعرض البطاقة `count > 1` كعدّاد "N msgs" بينما يعرض المتن رسالة واحدة في وقت واحد — الأحدث، بعد إغلاق نافذة تبديلها (انظر أدناه).

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

تُبذر بطاقة TSX ثلاث خانات عند التركيب — نجاح أخضر، ومعلومات أزرق، وخطأ أحمر — لكل منها رمزها وساعتها. وبطاقة Rust **إطار ساكن**: فلا شيء يُدفع، فالكومة العمود الفارغ. وواجهة المخزن على ذلك الجانب هي `use_toast()`، وهي مقبض `ToastStore` قابل للنسخ فيه `success` و`error` و`show` و`push` و`loading` و`remove` و`slots`.

## زر الإجراء وزر النسخ و✕ الإغلاق

الإجراء السطري (`action.label` + `action.onClick`، واليوم "Undo" بعد حذف) **ملك آخر دفعة**: فكل دفعة تضبطه أو تمحوه، فرسالة عادية تُزيل الزر من الخانة المشتركة. والإجراء أحادي الاستعمال، والبطاقة تُغلق **أولاً** ويجري المعالج **ثانياً** — فمعالج يُطلق خطأً لا يستطيع إبقاء تنبيه مغلق على الشاشة. و`copyable` ترقية أحادية (فـ `true` صريحة تشغّلها للخانة كلها ولا تُطفئها أبداً) وقيمتها الافتراضية `true` لـ `error` / `warning` وحدها؛ وحمولة النسخ كل الرسائل المكدَّسة موصولةً بسطر فارغ. و✕ تُزيل الخانة دائماً.

ويوفّر مضيف Rust مصرف الحافظة بنفسه: فـ `Toast { on_copy }` من النوع `Callback<String>` يستقبل ذلك النص الموصول، لأن الـ crate لا يكشف أي عملية حافظة. وداخل `ToastItemView` يكون التماس نفسه `on_copy`.

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

خانة واحدة، ورسالتان، والأحدث معروضة، والعدّاد يقرأ "2 msgs". وتحمل البطاقة الإجراء السطري وزر النسخ و✕ — ثلاثة عناصر تحكم في صف واحد. بطاقة Vue حيّة: ✕ تزيل من مخزن التنبيهات — وهو فرد وحيد على مستوى الوحدة تشترك فيه صفحة التوثيق —، وزر النسخ يكتب إلى الحافظة، وRetry ينفّذ ردّ نداء بلا أثر. بطاقة Rust إطار ثابت — عناصر تحكمها لا تفعل شيئاً.

## التوقيت والتدوير واختلافات Rust

لكل نوع مدّته الافتراضية: `error` / `warning` ‏30 ث، و`success` / `info` ‏3 ث، و`loading` أبداً (`0`)؛ وتتجاوزها `duration` الخاصة بكل نداء، و`0` تعني "انتظر ✕". والساعة **تعيد التشغيل عند كل دفعة** إلى الخانة. وعندما تتكدّس رسائل عدة يبدّل المتن خارجاً-داخلاً إلى الأحدث (نافذة ~150 ms) — فالبطاقة التي تراها في لقطة إطار واحد من ذلك التدوير، لا الحركة أبداً.

> **اختلافات Rust، معلنة في المصدر.** المخزن محلي خيطي يشترك فيه كل مضيفي `Toast`، فمضيفان مركَّبان يرسمان الكومة نفسها؛ وأصناف الانتقال `hk-toast-enter/leave/move` في الورقة وتثبيت هندسة الخروج لا يُعاد إنتاجهما (فالخانة المحذوفة تختفي في العرض التالي)؛ وتُرسم الحاوية في موضعها — و`position: fixed` تتولّى العمل — وتفقد سياج التراكب في جذر طبقة التراكب؛ و`error` تستخدم `MdiIcon::Alert` و`success` ‏`MdiIcon::Check` لأن الاسمين يرسمان `circle-alert` و`check` من lucide، لا توأمَي `XCircle` / `CheckCircle` اللذين تلجأ إليهما Vue.

> **النصوص العددية.** تهجّئ الأمثلة المدد بلا فواصل أرقام (`Some(30000)`)، موافقةً لما تقرأه افتراضيات النوع (30 ث لـ `error` / `warning`، و3 ث لـ `success` / `info`). وذلك أسلوب لا حدّ — فالنصوص المجمَّعة مثل `Some(30_000)` Rust عادية وتُبنى بلا مشكلة.

> **فجوة في Rust.** لا تأخذ `Toast` / `ToastItemView` خاصية أيقونة في Rust: فـ `ToastItemViewProps` هي `slot`، و`displayed`، و`on_remove`، و`on_copy`. وتمرير `icon: …` داخل كتلة `rsx!` يفشل بـ `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'`. أما رسم `Toast` نفسه فيُبنى — فهو يركّب حاوية المخزن المحلي الخيطي ويطبع ما يحمله المخزن أصلاً (`Toast {}` يرسم `div.hk-toast-container` فارغاً)، وهي اللقطة الأمينة لمضيف لم يدفع شيئاً بعد.

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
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
| `teleport` | `Boolean` | `true` | — |

### Rust

**الخصائص** — `Toast`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**الخصائص** — `ToastItemView`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

تركّب بطاقة TSX الكومة بـ `teleport: false`، وهو الوجه لهياكل المضيف التي تملك سياق تراكبها — حيث يُرسم النطاق المنقول آنياً فوقه خلفية الهيكل. وبطاقة Rust شكل الرسالة الواحدة: تحذير واحد، وزر نسخ، ولا عدّاد، ولا إجراء.

## إمكانية الوصول

- كل بطاقة منطقة حيّة خاصة بها: `role="alert"` + `aria-live="assertive"` لـ `error`، و`role="status"` + `aria-live="polite"` لكل نوع آخر. فالأخطاء تقاطع قارئ الشاشة، والباقي يصطفّ خلف ما يقوله.
- والعدّاد ("2 msgs") نص عادي داخل المنطقة الحيّة، فيُعلَن مع الرسالة التي يجاورها — لا كتحديث منفصل.
- وعنصرا النسخ والإغلاق زرّان حقيقيان بأسماء منصوصة من `hikari::toast.copy` / `hikari::toast.close` (و`title` لتلميح التحويم)؛ وتسمية الإجراء السطري المرئية **هي** اسمه — فـ Vue لا تضيف `title` بالقصد، فلا يكرّر التلميح الزر أبداً.
- وspan الرسالة يحمل `title` = النص الكامل، وهي أداة التحويم الوحيدة لرسالة مقتطعة عند ثلاثة أسطر.
- والكومة عمود ثابت بلا دور علامة معمارية ولا شيء قابل للتركيز خاص بها غير أزرار البطاقات؛ والتنبيه لا يأخذ التركيز أبداً، فلا يبلغ مستخدم لوحة المفاتيح أزراره إلا بالتبويب إلى الزاوية.

## المكوّنات ذات الصلة

- [BlockingToast](./blocking-toast.md) — المطالبة على شكل تنبيه التي تنتظر جواباً.
- [PersistentToast](./persistent-toast.md) — حبّة شريط المظهر التي تبقى ما دام شرط قائماً.
- [PersistentToastGroup](./persistent-toast-group.md) — صف من تلك الحبّات بفيض "+N".
- [IconButton](./icon-button.md) — مقعدا النسخ / الإغلاق الذين تركبهما البطاقة.
