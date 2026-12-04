---
title: SecretRevealModal حوار كشف السر
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal حوار كشف السر

`HkSecretRevealModal` لوحة السر الذي يُعرض مرة واحدة: مفتاح API، أو رمز، أو كلمة مرور مولَّدة تُعرض مرة واحدة بالضبط، مع ملاحظة "يُعرض مرة واحدة" وفعل نسخ، لأن الخدمة لن تعرضه مرة أخرى أبداً. والقيمة خاصية — فالمستدعي يقرّر من أين جاءت ومتى تُهمَل (عند الإغلاق عادةً).

- فاستخدمه في نهاية تدفّق إنشاء، عندما يجب نسخ بيانات الاعتماد المنشأة قبل ضياعها: مفتاح API جديد، أو سرّ توقيع، أو رابط دعوة.
- واستخدم [MessageBox](./message-box.md) عندما تكون القيمة حقلاً *يكتبه* المستخدم؛ وهذه اللوحة تعرض دائماً قيمة لا يملكها المستخدم بعد.
- ويضيف نظير Rust بوابة احتفاظ للكشف لا يملكها شكل Vue (انظر القسم الثاني) — فاقرأ ذلك الفرق قبل أن تعِد في تدفّق يعمل على الجانبين بأن "القيمة على الشاشة".

## الاستيراد

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

حقيقتان في الاستيراد تهمّان على جانب Rust. أولاً، **النظير في موديول `theme`**، بجانب حوارَي الإعدادات والسمة، و`pub use theme::*` في جذر الـ crate يتظلّل بقائمته الصريحة `pub use theme::{…}` (التي تسمّي المزوّد واللوحات والخطّافات لا الحوارات) — فـ glob جذر الـ crate لا يجلب `SecretRevealModal`، والمسار المسمّى مطلوب. وثانياً، كتل مكوّنات `rsx!` تأخذ معرّفاً عارياً: فـ `use hikari_components::theme::SecretRevealModal;` على مستوى الكتلة هو ما يجعل `SecretRevealModal { … }` يُحلّ داخل الماكرو. وقد جُرّبت ثلاث صيغ على بوابة السياجات، والنتائج الثلاث أدناه حقيقية:

- `use hikari_components::theme::SecretRevealModal;` (على مستوى الكتلة) + `SecretRevealModal { … }` — **يترجم**، وهو ما تستخدمه السياجات هنا (مع `SecretRevealModalProps` من الـ prelude).
- `rsx! { theme::SecretRevealModal { … } }` — **يفشل**: ``error: unexpected token`` والمؤشر تحت `::` في الوسم. فكتلة المكوّن تأخذ معرّفاً عارياً.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` كنداء دالة عادي، وvnode الخاص به مرسوم كـ `{node}` — **يترجم**: فالمسار المؤهَّل كاملاً جيد في Rust، لا داخل كتلة مكوّن فحسب. و`use hikari_components::theme::*;` تعمل أيضاً، بكلفة جلب أسماء موديول السمة كله إلى السياج.

و`SecretRevealModalProps` *في* الـ prelude (تُعاد تصديرها مع خصائص السمة الأخرى)، فالسطر الثاني يكفي للنوع — والـ `use` المسمّى في السطر الأول يخصّ دالة المكوّن نفسها وحدها.

## اللوحة: الملاحظة وصندوق القيمة وفعل النسخ

الإطار [Modal](./modal.md) بعرض 34rem وعنوانه مؤلَّف كـ `"{label} — {title}"`، حيث `title` ترجع إلى "Secret" المترجمة و`label` اسم المستدعي للسر ("API Key"، "Webhook signing secret"). و`title` صريحة تغلب التركيب كلياً — بما في ذلك السلسلة الفارغة، وهي `??` الخالية في Vue و`Some("")` في النظير.

والمتن ثلاثة أجزاء. صف ملاحظة (رمز تحذير مع `notice`، الافتراضية "Shown only once") — الجملة الوحيدة التي تمنع المستخدم من إغلاق الحوار مبكراً. وصندوق `code.s-secret-modal-value` يحمل السر بـ `data-revealed` خطّافاً لحالته. وصف إجراءات فيه فعل النسخ، وهو `button` خام بصنف ورقته لا زر مكتبة `Button`، ومبوَّب على `value` غير فارغة تماماً كما تبوّبه Vue — والفراغ يُحتسب سرّاً.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

البطاقتان ترسمان اللوحة. وبطاقة TSX تُظهر السر صريحاً، لأن Vue ترسمه صريحاً؛ وبطاقة Rust تمرّر `revealed: true` صراحةً لترسم الحالة نفسها، لأن اللقطة لا تُشغّل احتفاظاً أبداً. وأسقط ذلك الحقل فتُقنِّع بطاقة Rust القيمة — والقسم التالي يشرح لماذا.

## بوابة Rust: احتفظ لتكشف، وقناع ثابت

**[D]** يحجب شكل Rust القيمة خلف كشف متحكَّم به لا تملكه Vue. فـ `revealed` (الافتراضية `false`) تقرّر ما يحويه صندوق `code`: فعندما تكون صادقة السر؛ وعندما تكون كاذبة **قناع ثمانية نجوم ثابت** لا يحمل السر ولا طوله. وما دام مقنَّعاً يحمل الصندوق أيضاً `aria-label` "Hold to show"، و`data-revealed="false"` لتنسيق المضيف.

والإيماءة من عائلة الفأرة: فـ `mousedown` (الزر الأساسي وحده، ويستدعي `preventDefault` فلا يحدّد احتفاظ نصاً) تنشر `true` عبر `on_reveal_request`؛ و`mouseup` و`mouseleave` تنشران `false`. ولا رفع مؤشر على مستوى المستند في هذه المجموعة، فـ `mousemove` يُبلِّغ `buttons == 0` يعمل بديلاً — وهو التحرير الذي حدث في مكان لم يسمع به العنصر أبداً. والحركة محتفظاً (أي زر مضغوط) لا فعل لها. والسرّ الفارغ لا ينشر شيئاً، فاحتفاظ على صندوق فارغ لا يكشف ما ليس موجوداً.

ونتيجتان على المضيف التخطيط لهما. فضغط اللمس لا يقود الكشف بنفسه — فلا ربط `touch*`، بل ما يصنعه منصة المضيف من أحداث توافق فأرة للنقرة. والحالة خاصية، فلا شيء يُكشف إلى أن يكتب المضيف `revealed: true`؛ ولهذا أيضاً تمرّر سياجات هذه الصفحة العَلَم صراحةً، فما للقطة مؤشر لتحتفظ به.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

الحالة الافتراضية: الصندوق يعرض `••••••••` أيّاً كان الطول الحقيقي للسر، وفعل النسخ حيّ (فالقيمة غير فارغة)، والاسم الذي يمكن الوصول إليه يقول للمستخدم إن القيمة مخفية بالقصد. وذلك الافتراضي الأمين لمضيف Rust لم يوصل `on_reveal_request` بعد — فتنحطّ اللوحة إلى "هناك سرّ هنا، اضغط لتراه" بدل تسريبه في لقطة شاشة.

## النسخ ومن ينفّذه

فعل النسخ في Vue يشغّل خدمة الحافظة ويؤكد بتنبيهاً مترجماً؛ و`copied` تُطلق فقط عندما ينجح الكتاب، فإذن حافظة مرفوض صامت لا نجاح كاذب. والبوابة نفسها على الجانبين: فـ `value` الفارغة تعطّل الزر، والمعالج يعيد فحصها، فلا يمكن إطلاق زر معطَّل بنقرة اصطناعية شاردة.

`[D]` ولا حافظة في wasip2 ولا مضيف تنبيه في هذا الإصدار، فيُبلِّغ نظير Rust بالضغط عبر `on_copied` و**المضيف** ينفّذ الكتاب (وأي تأكيد له). والزر يبقى مبوَّباً على المحتوى — فاللوحة لا تعرض نسخاً لا يعمل أبداً — لكن مضيف Rust لا يفعل شيئاً عند `on_copied` يشحن زراً لا يفعل شيئاً بمرئي.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

الحالة الفارغة: `value` هي `""`، فيُرسم فعل النسخ بسمة `disabled` الأصلية ولا يكون الإغلاق وحده قابلاً للتنفيذ. وهي الحالة التي تهبط فيها صفحة عندما فشل نداء الإنشاء بعد فتح اللوحة — ولهذا عَلَم التعطيل سمة حقيقية لا نمطاً بصرياً.

## التفاعل

يحفظ المثال التفاعلي عَلَم الفتح وإقرار النسخ في المضيف معاً، وهو الشكل نفسه الذي يستخدمه مضيف Rust لـ `revealed`. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه: فاللقطة لا تُشغّل معالجاً ولا احتفاظاً.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**الخصائص** — `SecretRevealModal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## إمكانية الوصول

- الإطار حوار [Modal](./modal.md): `role="dialog"`، و`aria-modal="true"`، مسمّى بالعنوان المؤلَّف `"<label> — <title>"`. فمرّر `label` محدّدة — "API key" تُقرأ اسماً للحوار أفضل من "Secret".
- والملاحظة أول ما في ترتيب القراءة، لأنها التعليمة التي تهمّ: فينبغي أن يسمع مستخدم قارئ الشاشة "shown only once" قبل بلوغ القيمة.
- وصندوق القيمة عنصر `code` يحمل نصاً عادياً، فيُقرأ محرفاً بمحرف عند الطلب ويمكن تحديده. ولا قناع مشتقّ من الطول على أي جانب يكشف حجم السر.
- وفعل النسخ زر حقيقي مبوَّب على المحتوى. وعندما يكون معطَّلاً يُعلَن غير متاح ويتخطّاه Tab؛ فاقرن تلك الحالة بشرح مرئي إن كان المستخدم يستطيع بلوغه (وصف الملاحظة هو المكان الصحيح).
- وعلى جانب Rust، ما دام مقنَّعاً، يحمل صندوق القيمة `aria-label` "Hold to show" و`data-revealed="false"`. وقناة الكشف احتفاظ بمؤشر مربوط بصندوق `code` (`mousedown` / `mouseup` / `mouseleave` / `mousemove`)، وهي ليست عملية لوحة مفاتيح — فسطح Rust يجب أن يكون قابلاً للتشغيل بلوحة المفاتيح كلياً يقرن اللوحة بأداة كشف صريحة خاصة به تكتب `revealed`.
- وتأكيد النسخ بصري (تنبيه) في Vue ومسؤولية المضيف في Rust. وأيّ تأكيد ترسمه، فارسمه نصاً في مكان يبلغه قارئ الشاشة — فتغيّر لون على الزر وحده يترك أولئك المستخدمين بلا الإقرار الذي يمنحه التنبيه للمبصرين.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار وعقد الإغلاق الذي تركبه اللوحة.
- [MessageBox](./message-box.md) — الطلب الأمرِيّ، لقيمة يوفّرها المستخدم.
- [CopyBadge](./copy-badge.md) — أداة النسخ السطرية، عندما تستطيع القيمة الحياة في الصفحة.
- [ConfirmDialog](./confirm-dialog.md) — التأكيد قبل تدوير سرّ أو إبطاله.
