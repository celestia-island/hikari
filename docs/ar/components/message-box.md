---
title: MessageBox صندوق الرسائل
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox صندوق الرسائل

`HkMessageBox` صندوق رسائل بنمط Windows: حوار صغير بـ 26rem يعرض إشعاراً، أو يطرح سؤالاً بنعم/لا، أو يجمع **قيمة واحدة**. وهو ليس مكوّناً على جانب Vue — بل كائن خدمة بثلاثة أوامر، كل منها يركّب مضيفه القصير العمر ويعيد وعداً بقرار المستخدم.

- فاستخدمه من كود لا شجرة عرض له يستضيف بها حواراً: معالج نقر، أو معالج اختصار لوحة مفاتيح، أو تأكيد حذف داخل نداء صف جدول. فينتظر موضع الاستدعاء الوعد ويتصرّف حسبه.
- والصندوق أدنى ما يمكن بالقصد — حقل واحد على الأكثر، ولا فتحات لمحتوى حرّ. وبمجرد حاجتك إلى حقلين أو مربّع اختيار أو قائمة، ابنِ [Modal](./modal.md) حقيقية بنموذج داخلها وركّبها كمكوّن.
- وجانب Rust الشكل المعاكس: فـ `MessageBox` عنصر `#[component]` عادي يرسم الصندوق نفسه عندما تكون `open`، ويُبلِّغ عبر `on_resolve` — نظير مكوّن لا خدمة. والقسم الأخير أدناه هو ذلك الفرق.
- ولقرار *ترسمه* الصفحة فعلاً، فـ [ConfirmDialog](./confirm-dialog.md) التوأم التصريحي بترتيب الأزرار نفسه.

## الاستيراد

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` كائن حرفي لا مكوّن: `HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)` — ولا شيء غيره عليه. وشكل Rust دالة عادية، `MessageBox(MessageBoxProps { … })`؛ وداخل `rsx!` يجوز حذف كل خاصية إلا `message`، وحالة الفتح تعيش في سجل المكوّن نفسه لا في خاصية.

## ثلاثة أوامر، وثلاثة أنواع من الوعود

يحلّ `alert` قيمة `void` عند الإغلاق. ويحلّ `confirm` بـ `true` على فعل التأكيد وبـ `false` عند الإلغاء أو Escape أو ضغطة التراكب. ويحلّ `prompt` سلسلة الحقل عند التأكيد وبـ `null` عند أي إغلاق. وفي كل حالة تُحلّ القنوات الوعد مرة واحدة — فسباق إلغاء مع تأكيد لا يستطيع حلّه مرتين، لأن كل نداء يحلّ وعده خلف علم أحادي.

ويُفتح الصندوق في مهمة كبرى (`setTimeout(…, 0)`)، لا تزامنياً داخل إرسال النقرة عند المستدعي: فصندوق مركَّب وسط الإرسال سيرى تلك النقرة نفسها تبلغ مستمعاته المسجّلة حديثاً على مستوى المستند فيُغلق نفسه فوراً. ويُستعاد المضيف عند انتهاء انتقال الخروج، أو بعد 360ms على الأكثر، مع شبكة أمان خمس دقائق لصندوق لا يُجاب أبداً — فـ `afterLeave` ضائعة (تغيير مسار يمسح DOM) يجب ألا تسرّب تطبيقاً.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

بطاقة TSX هي الـ API كله: ثلاثة أزرار، كل منها يشغّل أمراً واحداً. اضغط واحداً فيظهر الصندوق فوق الصفحة. وبطاقة Rust شكل التأكيد — مكوّن بنبرته وفعليه وهوية طلب — لأن اللقطة لا تُشغّل أمراً أبداً؛ ولمتغيّري `alert` و`prompt` بطاقتهما الخاصة في Rust أدناه في هذه الصفحة.

ولاحظ ترتيب الفعلين: زر التأكيد أولاً، والإلغاء ثانياً — وهو عرف سطح المكتب (OK يساراً / إلغاء يميناً) المشترك مع [ConfirmDialog](./confirm-dialog.md). وذلك الترتيب ليس قلباً يعتمد على RTL؛ فالصف موضوع في الاتجاه السطري.

## حقل الإدخال، وما يتحقّق منه

`prompt` حقل واحد على الأكثر، يوصفه `HkMessageBoxPrompt`: `value` ابتدائية، و`label`، و`placeholder`، و`type` من `"text" | "password" | "number"`، ودالتا رسم `prefix` / `suffix` للزوائد (حبّة رمز اتصال، أو وحدة)، وخطاف `validate(value)` عند التأكيد. وعلى جانب Rust الشكل نفسه هو `MessageBoxPromptSpec` (`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`)؛ وزوائده فتحات `Option<Element>` لا دوال رسم، فيمرّر المضيف `Some(rsx! { … })`. ويعيد `validate` سلسلة خطأ لـ **حجب** التأكيد؛ وتُعرض السلسلة تحت الحقل ويبقى الصندوق مفتوحاً. وضغطة مفتاح جديدة تمسح تحقّقاً فاشلاً، فلا يُحبس المستخدم برسالة متقادمة أبداً. وEnter يؤكّد (وVue تحرس على `isComposing`، فقائمة مرشّحي IME ليست إرسالاً).

والفراغ ليس فشل تحقّق افتراضياً: فـ `validate` هي القاعدة الوحيدة، فصندوق بلا مدقّق يقبل سلسلة فارغة. فاكتب `validate: (value) => (value.trim() ? undefined : "Enter a name")` عندما تكون القيمة مطلوبة.

**[D]** يرسم نظير Rust حقل `Input` في الـ crate إلى أن يصل نظير `HkInput`، وتستخدم صفوف تسميته وتحقيقه `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error` — أصنافاً لا تنسّقها ورقة Vue، فتُرسم صفوفاً عادية بعد الحقل، حيث تضع Vue الخطأ داخل خانة الخطأ في الإدخال نفسه. وEnter يؤكّد على الجانبين. والمدقّق نفسه `Rc<dyn Fn(String) -> Option<String>>` (`MessageBoxPromptSpec::validate`)؛ والبطاقة أدناه تتركه `None` لأن اللقطة لا تستطيع الكتابة في الحقل لإظهار حالة فشل.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

تشغّل بطاقة TSX المدقّق فعلاً — اضغط "Create a key"، واكتب محرفاً واحداً، واضغط Enter فترى الخطأ يحجب التأكيد إلى الضغطة التالية. وبطاقة Rust تعلن الحقل نفسه مسبق الملء بـ `ci-runner`؛ واللقطة لا لوحة مفاتيح لها، فترسم الحقل والفعلين ولا شيء آخر.

## نظير Rust: مكوّن لا خدمة

هذا هو الشيء الوحيد الذي يجب أن يستقيم قبل مقارنة الجانبين. فـ `HkMessageBox` في Vue **خدمة**: فـ `HkMessageBox.confirm({…})` تنشئ التطبيق والوعد والتفكيك، والشيء الوحيد الذي يملكه المستدعي هو الوعد. وRust لا وعد لها، فـ `MessageBox` مكوّن بدورة حياة شبيهة بـ `open` مطبوخة داخل سجل وحدة صغير:

- لا يُرسم الصندوق إلا ما دام مدخله في السجل مفتوحاً. ومدخله مفتاحه `instance_key` (الافتراضي `"message-box"`؛ وصندوقان في صفحة واحدة يجب أن يمرّرا مفتاحين مختلفين) ومختوم بـ `request_id`. و**على المضيف الذي يعيد إظهار صندوق محسوم أن يمرّر `request_id` جديداً** — فالسجل يحفظ علم الحسم، والطلب نفسه بعد حسم لا يرسم شيئاً. وVue لا تحتاج ذلك لأن كل `show()` يركّب مضيفاً جديداً.
- ويصل الحاصل على `on_resolve` كـ `MessageBoxOutcome`: `AlertDismissed`، أو `Confirmed`، أو `Cancelled`، أو `PromptValue(String)`، أو `PromptCancelled`. وهو حمولة الوعد مبسَّطة إلى تعداد، وبوابة الأحادية تعيش في السجل، فسباق تأكيد وإغلاق في نبضة واحدة ما زال يحلّ مرة واحدة.
- ومسار الاستعادة ليس `.then()` في موضع الاستدعاء بل علماً يملكه المضيف: فيحفظ المضيف "أي صندوق مفتوح" — `Signal<String>` بمعرّفات الطلبات، أو `Signal<Option<Request>>` — ويكتبه عائداً إلى `false`/`None` من `on_resolve`. وهو العقد نفسه المملوك للمستدعي في كل حوار آخر في المكتبة.
- و`hide_cancel` تنعكس `hideCancel` في Vue، و`kind` تقرّر أي فعلين يوجدان: فـ `Alert` بلا إلغاء، و`Confirm` و`Prompt` تُظهران واحداً إلا أن تُضبط `hide_cancel`.
- ومسار خطأ حقل الإدخال حيّ في النظير، وكذلك حافة Enter للتأكيد فوق `Input` في الـ crate. وذاك الإدخال لا متغيّر كلمة مرور في هذا الإصدار (فيرجع إلى حقل `type="password"` عادي بدل سطح النقاط في Vue)، فـ `"password"` مقنَّعة لا منقَّطة. أما مسار الخطأ نفسه: فـ `MessageBoxPromptSpec::validate` من النوع `Rc<dyn Fn(String) -> Option<String>>`، يعمل قبل حسم التأكيد، وأي سلسلة تُعاد تُخزَّن في السجل وتُرسم تحت الحقل؛ وضغطة مفتاح تمسحها. وEnter يؤكّد على الجانبين، لكن Vue تتجاوز أيضاً مفتاحاً يصل وسط التركيب (`isComposing`) بينما `KeyboardEvent` في هذه الحزمة لا يحمل ذلك العلم (وتلك الملاحظة نفسها تستقبل حارس Enter في `Input` نفسه)، فـ Enter الذي يؤكّد قائمة مرشّحي IME سيُرسل الصندوق أيضاً.

و`on_resolve` تُطلق مرة واحدة بالضبط لكل طلب: فـ Vue تحلّ وعدها عند الحسم، والنظير يستدعي المعالج في النقطة نفسها، مرة لكل `request_id`. والحسم الثاني للمعرّف نفسه لا يفعل شيئاً.

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

صندوق الإشعار: فعل واحد، بلا إلغاء، ورمز صحّ النبرة الناجحة. ولا شيء آخر على الشاشة — فالإشعار لا شيء ليقرّره، ولهذا لا يوجد زر إلغائه بدل أن يُخفى بـ CSS.

## التفاعل

يُستدعى `HkMessageBox` من معالج ويُنتظر؛ فلا حالة وقت عرض تُدار. والمثال أدناه موضع الاستدعاء الواقعي: إجراء مدمّر يسأل أولاً ثم يفعل عمله — وفي نداء ثانٍ، مطالبة تعيد السؤال ما دام المدقّق يشتكي. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه؛ واللقطة لا معالج لها تشغّله.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**الخصائص** — `MessageBox`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## إمكانية الوصول

- الصندوق `role="dialog"` مع `aria-modal="true"`، مسمّى بعنوانه (`title`، وإلا الرجوع المترجم لكل نوع: "Notice"، و"Please confirm"، و"Input"). وEscape والتراكب و✕ كلها إلغاء، ولا يبقى الصندوق نصف مفتوح بعد إغلاق أبداً.
- والرسالة نص عادي — لا تُفسَّر HTML أبداً — وهي متن المحتوى الوحيد الذي يقبله الصندوق. وعندما تكون `tone="danger"` تحمل كتلة النص `role="alert"`، فيعلن قارئ الشاشة رسالة عاجلة وهي تظهر.
- ورمز النبرة `aria-hidden`: فالعجالة في الكلمات وفي صوت زر التأكيد، لا في لون لا يستطيع قارئ الشاشة تسميته.
- والتركيز يستقرّ على أول عنصر تحكم داخل الإطار (زر التأكيد) ويعود إلى الفاتح عند الإغلاق — وهو فخّ [Modal](./modal.md). وعلى جانب Rust لا فخّ؛ فالمضيف يضع التركيز ويستعيده.
- وخطأ الإدخال يُعلَن عبر خانة الخطأ في الإدخال نفسه، ويحتفظ الحقل بتسميته؛ وزر التأكيد يبقى قابلاً للتركيز ليستطيع مستخدم لوحة المفاتيح إعادة المحاولة دون حركة.
- و`confirmText` / `cancelText` سلاسل من المستدعي، فأمر يجب وصفه بدقة ("Delete 3 rules" لا "OK") يستطيع أن يقول ذلك. فأبقِهما أفعالاً لا أسماء.

## المكوّنات ذات الصلة

- [ConfirmDialog](./confirm-dialog.md) — القرار الثنائي نفسه كمكوّن، للصفحات التي ترسم حواراتها أصلاً.
- [Modal](./modal.md) — الإطار خلف الصندوق، والمضيف الصحيح حالما ينمو نموذج فوق حقل واحد.
- [ProgressDialog](./progress-dialog.md) — النظير الطويل الجري، لعمل يعيش أطول من جواب واحد.
- [Toast](./toast.md) — الإشعار غير الحاجب، لكل ما لا يجب أن يقرّ به المستخدم.
