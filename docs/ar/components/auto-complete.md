---
title: AutoComplete إكمال تلقائي
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete إكمال تلقائي

`AutoComplete` سطح ترحيل قديم: حقل نص بقائمة اقتراحات منسدلة تنفتح ما دام الحقل مركَّزاً. وهو يرشّح خياراته بنفسه بحسب البادئة كلما أعاد المضيف القيم إليه، ويُبلّغ كل اختيار عبر مستدعٍ واحد. وهي أسطح ترحيل قديمة أُبقيت للصفحات القائمة؛ والعمل الجديد ينبغي أن يفضّل [Input](./input.md) مع قائمة اقتراحات يرسمها المضيف بنفسه — فالـ crate يشحن الآن مكوّنات حقول أساسية تكون منبثقته قراراً للمضيف لا قائمة منسدلة ثابتة.

- استعمله أثناء ترحيل صفحة تستخدم هذا الشكل بالفعل: قيمة خاضعة للتحكم، وقائمة سلاسل عادية، ومستدعٍ واحد لـ "المستخدم اختار شيئاً".
- ودلالات اختياره بسيطة عن قصد: فيُطلق المستدعي عند ضغطة مفتاح كما يُطلق عند الاختيار، فيستطيع المضيف معاملته كـ "تغيّرت القيمة" والترشيح خارجياً إن أراد.
- وتُطابَق الخيارات بالبادئة على القيمة كاملة بأحرف صغيرة، فالحقل الفارغ يسرد كل الخيارات.

## الاستيراد

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الشكل الـ Rust دالة عادية، `AutoComplete(AutoCompleteProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية — فالخاصية المحذوفة تأخذ افتراضها. والأمثلة أدناه تُسقط الاستيرادات التي عرضتها الصفحة للتو.

## القيمة والخيارات والنص النائب

`value` نص الحقل و`options` بركة الاقتراحات؛ وكلتاهما خصائص مطلوبة، والحقل خاضع للتحكم — فيخزّن المضيف ما يبلّغه `on_select` ويعيد تمريره. والاقتراحات المرئية هي الخيارات التي تكون القيمة الحالية بادئة لها (بلا حساسية لحالة الأحرف)، ويُسرد كل خيار ما دامت القيمة فارغة. والقائمة المنسدلة لا توجد إلا ما دام الحقل مفتوحاً وله اقتراحات.

واللقطة لا تستطيع فتح القائمة المنسدلة: فالحقل يبدأ مغلقاً، ولا يفتحه إلا التركيز أو ضغطة مفتاح أو اختيار. لذا يعرض المثال حالة السكون.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## المسح

يرسم `allow_clear` زر مسح صغيراً عند حافة الحقل اللاحقة ما دام الحقل يحمل نصاً وممكَّناً؛ والضغط عليه يبلّغ بسلسلة فارغة عبر المستدعي نفسه ويغلق القائمة المنسدلة. وهو معطّل افتراضاً.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## الإبلاغ عن القيمة

`on_select` القناة الوحيدة: فهي تُطلَق بقيمة الحقل كاملة عند كل ضغطة مفتاح، وبالخيار المختار عند نقرة، أو عند Enter على الخيار المميّز، أو عند زر المسح (ك سلسلة فارغة). و`class` يُضاف إلى أصناف القائمة المنسدلة الخاصة، و`style` يُكتب على الغلاف قبل قاعدة تموضعه.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `AutoComplete`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## ملاحظات

- الحقل خاضع للتحكم: فهو لا يخزّن القيمة التي يعرضها أبداً، وعلى المضيف أن يغذّي كل إبلاغ عائداً عبر `value`. وإلى أن يفعل، يحتفظ حقل الإدخال بما كتبه المستخدم — واللقطة تُظهر دائماً `value` المزروعة.
- `on_select` تعني "القيمة التي يجب أن يحملها هذا الحقل الآن"، لا "أتمّ المستخدم اختياراً" — فضغطة المفتاح تبلّغ أيضاً. والمضيفون الذين يحتاجون إشارة اختيار مميّزة يقارنون القيمة المبلَّغة بقائمة الخيارات، أو يرصدون إغلاق القائمة المنسدلة.
- سلوك لوحة المفاتيح: Down وUp يحرّكان التمييز دورياً عبر الاقتراحات المرئية، وEnter يختار المميّز، وEscape يغلق القائمة المنسدلة. ولا شيء منها يعدّل القيمة إلا Enter.
- تسرد القائمة المنسدلة الخيارات نفسها التي ترشّحها القيمة الحالية؛ وتُغلق بزوال التركيز، وبـ Escape، وبأي اختيار.
- تُرشَّح الخيارات مرة واحدة، من القيمة التي رُكّب المكوّن بها، فالقائمة المنسدلة تتبع القيمة التي يعيد المضيف تمريرها — لا النص الخام الجالس في الحقل.
- يُدمج `style` على قاعدة `position: relative` الخاصة بالغلاف، فخاصية تضبطها هناك أيضاً تتكرّر بدل أن تُستبدل.

## إمكانية الوصول

- الحقل `<input type="text">` عادي بـ `placeholder` وحده: فامنحه تسمية مرئية أو برمجية خاصة بك؛ فالنص النائب ليس اسماً ميسَّراً.
- والقائمة المنسدلة غير موصولة بالحقل كصندوق مُدمج: فلا `role="listbox"` ولا `aria-expanded` ولا `aria-activedescendant`، فالتمييز بلوحة المفاتيح غير مرئي لقارئ الشاشة. فعامِل الاختيار بلوحة المفاتيح كتسهيل لمستخدم المؤشر.
- زر المسح لا اسم ميسَّر له؛ وحين يكون الطريق الوحيد لتفريغ الحقل، ينبغي للمضيف أن يوفّر طريقاً آخر.
- الخيارات نص عادي: فأبقِها قصيرة غير ملتبسة، إذ لا شيء آخر يصفها.

## المكوّنات ذات الصلة

- [Input](./input.md) — حقل النص الحالي، بالتعليقة والتلميح وسطر الخطأ وفتحات الزينة.
- [Search](./search.md) — حقل البحث بقائمة اقتراحات منسدلة ولوح موضَّع عبر بوابة.
- [SearchInput](./search-input.md) — حقل البحث العاري.
