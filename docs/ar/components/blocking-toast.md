---
title: تنبيه حاجب
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast تنبيه حاجب

يرسم `HkBlockingToast` مطالبات الموافقة على شكل تنبيه تمنع التدفق: بطاقة مضغوطة في العمود الثابت نفسه عند الطرف العلوي الذي تستخدمه الكومة العابرة، تحمل رمز نبرة، وعنواناً عريضاً اختيارياً، والرسالة، وزر Confirm، و✕ للإلغاء. ولا تختفي تلقائياً أبداً — فالتحف ينتظر جواب المستخدم، أو مهلة اختيارية. وهو العارض لبوابة `useBlockingToast` / `use_blocking_toast`؛ و`BlockingToastCard` هي البطاقة الواحدة (في Vue: `HkBlockingToastCard`)، موثَّقة مع المضيف الذي يرتّبها.

- استخدمه عندما يحجب الجواب المستدعي — مثل سؤال حذف جهاز أو سؤال السماح لمديري مجموعة بمشاهدة استخدامك — ويكون الحوار المركزي ثقيلاً أكثر من اللازم.
- والرسالة التي يستطيع المستخدم تجاهلها هي [Toast](./toast.md)؛ والشرط الذي يبقى صحيحاً مدةً ما هو [PersistentToast](./persistent-toast.md).
- والمطالبات **تتكدّس**: فكل استدعاء `showBlockingToast` يرسم بطاقته فوراً ويُحلّ على استقلال. ولا تنتظر مطالبةٌ ثانية الأولى أبداً.

## الاستيراد

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

مكوّن Vue يُصدَّر باسم **`HBlockingToast`** (لا `HkBlockingToast`). وشكل Rust هو `BlockingToast(BlockingToastProps { … })` للمضيف و`BlockingToastCard(BlockingToastCardProps { … })` لبطاقة واحدة.

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

مكوّن Vue يُصدَّر باسم **`HBlockingToast`** (لا `HkBlockingToast`). وشكل Rust هو `BlockingToast(BlockingToastProps { … })` للمضيف و`BlockingToastCard(BlockingToastCardProps { … })` لبطاقة واحدة.

## طرح سؤال: وعد في Vue، ونداءات على Rust

تُعيد `showBlockingToast(message, options)` قيمة `Promise<boolean>` في Vue: `true` عند Confirm، و`false` عند Cancel **أو** عند انتهاء المهلة. وبوابة Rust ليس لديها ما تنتظره، فيصل الحاصل عبر نداءات — `on_confirm`، و`on_cancel`، و`on_timeout` على `BlockingToastOptions` — ويُبقى الحاصلان اللذان تطويهما Vue منفصلين، لأن انتهاء المهلة يريد عادةً نصاً مختلفاً. ومرّر المعالج نفسه إلى `on_cancel` و`on_timeout` لتعود إلى شكل Vue. وتُحلّ `resolveBlockingToast(id, true)` مطالبةً برمجياً؛ و`clearBlockingToasts()` تُحلّ كل مطالبة معلَّقة كملغاة.

تُرسم البوابة من قائمة انتظار، فركّب المضيف **مرة واحدة** على مستوى هيكلة الصفحة، بجانب مضيف التنبيهات. وكل بطاقة تحمل `role="alertdialog"` و`aria-label` = `title ?? message`؛ وزر Confirm `danger` في بطاقة الخطر و`primary` في الاثنتين الأخريين، وصغيراً دائماً؛ وزر الإلغاء هو ✕ الشبح المعتمد في المكتبة بحجم 24 واسمه الذي يمكن الوصول إليه هو تسمية الإلغاء المحلولة، وترتيب الأزرار **الأساسي أولاً (يسار) ثم الإغلاق (يمين)** — وهو الترتيب نفسه الذي تتبعه أسطح التأكيد الأخرى.

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

كلتا البطاقتين تطرحان السؤال نفسه. وبطاقة TSX حيّة: فاضغط Remove أو Keep device فينقلب السطر تحتها إلى `removed` أو `kept`؛ واتركها 30 ثانية فينقلب إلى `kept` — فانتهاء المهلة يُحلّ إلى `false`، القيمة نفسها التي يُنتجها الإلغاء. وبطاقة Rust ساكنة: نبرة الخطر، ورمز `Alert`، وRemove في زر الخطر، وKeep device اسم الـ ✕؛ وضغطها في مثال لا يُحلّ شيئاً، لأن صفحة التوثيق لا تركّب أي مخزن.

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

## النبرات والتسميات وفواصل Rust

ثلاث نبرات: `info` (الافتراضية، "Confirm")، و`warning` (برمز `AlertTriangle`)، و`danger` (المدمّرة). وكل تسمية ترجع إلى i18n — `hikari::blockingToast.confirm` / `hikari::blockingToast.cancel` — فتبقى البطاقة بلا `confirmLabel` / `cancelLabel` مقروءةً بلغة المستخدم؛ ونص الإلغاء يعيش **فقط** في اسم الـ ✕ الذي يمكن الوصول إليه (`aria-label` + `title`)، لا كنص مرئي أبداً.

> **اختلافات Rust، معلنة في المصدر.** يُصدر زر التأكيد في Rust عقد `hk-btn*` مباشرةً (`hk-btn hk-btn-primary hk-btn-sm`) بدل تركيب `Button` في Rust — وهي الآن نظير `HButton` القياسية وتُصدر أصناف `hk-btn*` نفسها، فالاختلاف في شكل الشيفرة لا في الترميز؛ وتُعرض الحاوية في موضعها بلا z-index سطري لكل بطاقة (فنطاق الورقة هو من يرتّب البطاقات، الأحدث أخيراً)؛ والانتقالات وتثبيت هندسة الخروج لا يُعاد إنتاجهما؛ ورمز الخطر هو `MdiIcon::Alert`، والشكل الذي يرسمه هذان الاسمان ليس `XCircle` / `CheckCircle` من lucide، بل `circle-alert` و`check` اللذان تحويهما الحزمة.

> **فجوة في Rust.** تأخذ `BlockingToast` خصائصها كـ `items` (`Option<Vec<BlockingToastItem>>`، و`None` يرسم قائمة الانتظار المشتركة) — فلا توجد خاصية تستطيع صفحة توثيق أن تُظهر بها بطاقات لم تضعها في القائمة، و`BlockingToast { items: … }` داخل سياج لا يُبنى: `error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`. وتحمل `BlockingToastOptions` أيضاً `on_confirm` / `on_cancel` / `on_timeout` حيث تحمل خيارات Vue بيانات وحدها، فابنِ البطاقات بـ `BlockingToastItem` مباشرة؛ و`timeout_ms: blocking_toast_timeout_ms(Some(n))` هو التطبيع نفسه الذي يطبّقه المخزن (`Some(0)` تعني "بلا مهلة").

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```
<!-- api:start -->
## API

### Vue

### Rust

**الخصائص** — `BlockingToast`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**الخصائص** — `BlockingToastCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

بطاقة تحذير على السطح نفسه: رمز المثلث، وسطر عنوان، والرسالة، وRetaliate كتسمية تأكيد. وتُترك `cancel_label` فارغة، فيُسمّى الـ ✕ بالنص الافتراضي في i18n "Cancel" — وهو مسار الرجوع، لا اسم غائب.

## إمكانية الوصول

- البطاقة `role="alertdialog"` مع `aria-label` = `title ?? message`، فيسمّي الإعلانُ السؤالَ بدل قراءة المتن الخام.
- وهي متميّزة عن الحوار: فلا فخّ تركيز، ولا قفل تمرير، ولا تركيز ابتدائي — فيواصل المستخدم عمله في مكان آخر بينما تنتظر المطالبة. وتُوصل البطاقة بترتيب Tab العادي، وهي **ليست** منطقة حيّة، فلا تُعاد مطالبة موضوعة في القائمة في كل تحديث لا علاقة له بها.
- النص المرئي لزر Confirm اسمه. وعنصر الإلغاء زر أيقونة `aria-label` له و`title` هما تسمية الإلغاء المحلولة، فيُسمَع "Keep device" رغم أن الزر لا يُظهر إلا ✕.
- الترتيب يرمّز المعنى مرتين: فالرمز يسمّي النبرة، وترتيب الأساسي/الإغلاق (تأكيد يساراً، إلغاء يميناً) هو العرف المعتمد عبر أسطح التأكيد.
- المهلة صامتة للتقنيات المساعِدة: فلا شيء يُعلن أن مطالبة ستنتهي. فإن كان الموعد النهائي يهمّ، فقل ذلك في الرسالة.

## المكوّنات ذات الصلة

- [Toast](./toast.md) — الكومة العابرة التي تجلس هذه البطاقات بجانبها.
- [IconButton](./icon-button.md) — مقعد ✕ الشبح الذي يركبه الإلغاء.
- [Button](./button.md) — عائلة الأزرار التي يعيد التأكيد نسخها في التباعد والتسمية.
- [PersistentToast](./persistent-toast.md) — حبّة تبقى ما دام شرط قائماً، بدل أن تسأل مرة واحدة.
