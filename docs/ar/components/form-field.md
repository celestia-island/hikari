---
title: FormField حقل النموذج
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField حقل النموذج

`FormField` سطح هجرة قديم: عمود يُكوّم عنونة، وأي عنصر تحكّم تمرّره كأبناء، وسطر نص ختامي واحد — نص مساعدة أو رسالة خطأ. كما يرسم العنونة بحبر حالة. هذا السطح من أسطح الهجرة القديمة التي أُبقيت للصفحات القائمة؛ أما الشيفرة الجديدة فينبغي أن تفضّل [Input](./input.md)، الذي تحمل خصائصه `label` و`hint` و`error` و`required` ثلاثية العنونة/الرسالة/علامة الإلزام نفسها داخل الحقل نفسه.

- استعمله أثناء هجرة صفحة تغلّف عدة عناصر تحكّم مختلفة في قشرة واحدة من العنونة والرسالة — إذ يمكن أن يكون الأبناء أي عقدة، لا حقل نص فقط.
- أما حقل النص أو الرقم العادي، فإن [Input](./input.md) و[NumberInput](./number-input.md) يرسمان بالفعل عنونتهما وسطر رسالتهما الخاصين.
- لا تتحقق الحالة من أي شيء: `status` يختار فقط حبر العنونة والصندوق؛ وأنت من يضبطه انطلاقاً من تحققك الخاص.

## الاستيراد

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

صيغة Rust دالة عادية، `FormField(FormFieldProps { … })`. داخل `rsx!` يجوز حذف كل خاصية — والخاصية المحذوفة تأخذ قيمتها الافتراضية. والأبناء هم الفتحة الافتراضية للحقل. تحذف الأمثلة أدناه الاستيرادات التي عرضتها الصفحة للتو.

## العنونة وعلامة الإلزام ونص المساعدة

`label` يرسم العنونة؛ والسلسلة الفارغة تعني "لا عنونة على الإطلاق". و`required` يضيف إليها نجمة حمراء. و`help_text` يرسم سطراً واحداً تحت عنصر التحكّم. والأبناء هم كل ما تضعه بينهما.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## الحالة وسطر الخطأ

`status` يرسم العنونة والغلاف بأحد أربعة أحبار: `FormFieldStatus::Default` (الافتراضي)، و`Error`، و`Warning`، و`Success`. وسطر الرسالة يعرض `help_text` متى كان مضبوطاً؛ ولا يعرض `error_message` إلا حين يكون `help_text` غير مضبوط (فالحبر الخطأ وحده لا يكبت نص المساعدة أبداً). ومع `show_status` على قيمته الافتراضية (`true`)، يظهر ذلك السطر متى كان `error_message` مضبوطاً؛ وإيقافه يخفي السطر مع الإبقاء على الحبر. يمرّر المثال `help_text: None` حتى يكون كل حكم هو المتحدّث.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## نص المساعدة مقابل الرسالة، وأي عنصر تحكّم كابن

`help_text` يتقدّم على `error_message`: حين يُضبَطان معاً لا يُرسم سوى سطر المساعدة. وهذا يجعل نص المساعدة موضع التعليمات الدائمة وسطر الرسالة موضع الحكم الآني، ويعني أنك تُفرغ نص المساعدة حين تريد أن يتحدّث الحكم. والأبناء فتحة، لذا قد يحمل الحقل مفتاحاً أو مربع اختيار أو قائمة — أي شيء.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `FormField`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## ملاحظات

- السطر الختامي يحمل رسالة واحدة لا رسالتين: نص المساعدة ورسالة الخطأ يتقاسمان الفتحة، ونص المساعدة يفوز دائماً. والحقل الذي عليه أن يعرض الاثنين في آن واحد يحتاج إلى سطره الثاني الخاص.
- `status` زخرفي. لا شيء في هذا المكوّن يفحص الأبناء أو يقرّر ما إذا كانت القيمة صالحة.
- `show_status` لا يتحكم إلا في سطر الرسالة؛ وحبر الحالة يبقى على العنونة في كل الأحوال، و`help_text` يبقى هو الفائز ما دام مضبوطاً.
- سطر الرسالة يحمل دائماً صنف `hk-form-field-error-msg`، أيّاً كانت الحالة — فالحبر على العنونة هو ما يميّز التحذير من النجاح، والسطر نفسه لا يميّز.
- تُرسم الأبناء كما هي: لا تُربط بالعنونة برمجياً، ولا يُولَّد أي معرف.
- `class` و`style` يستقرّان على الغلاف.

## إمكانية الوصول

- العنونة عنصر `<label>` بلا `for`، فهي غير مرتبطة بعنصر التحكّم الابن. أعطِ الابن معرفه `id` وربطاً صريحاً، أو استخدم `aria-labelledby`، أو استخدم عنصر تحكّم يسمّي نفسه.
- علامة الإلزام محرف `*`: مرئية فقط. اضبط `required` على عنصر التحكّم نفسه حتى تعرف التقنية المساعدة.
- سطر الرسالة غير موصول بعنصر التحكّم كوصف؛ وحين يهمّ ذلك، صِلْه بـ `aria-describedby` على الابن.
- حبر الحالة لوني فقط — وعلى نص الرسالة أن يقول ما الخطأ أيضاً.

## المكوّنات ذات الصلة

- [Input](./input.md) — حقل النص الحالي بعنونته وتلميحه وسطر خطئه وعلامة إلزامه.
- [NumberInput](./number-input.md) — حقل الرقم بعمود الخطوة اللاحق.
