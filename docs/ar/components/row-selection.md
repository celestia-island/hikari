---
title: RowSelection اختيار صف
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection اختيار صف

`RowSelection` سطح ترحيل قديم: عنصر تحكم اختيار صف واحد في crate الخاص بـ Rust — حقل إدخال تُبقيه الورقة خارج الأبصار تحت عنصر تحكم مرسوم يدوياً (فصنفه لا قاعدة ورقة له اليوم — انظر «إمكانية الوصول»)، محدَّداً من `selected_keys` الخاصة بالمضيف ويُبلِّغ بمفتاح الصف عند الضغط. وهو النصف الخاص بكل صف من عمود الاختيار؛ أما العمود الذي يرسم كل صف وصف «تحديد الكل» فهو [Selection](./selection.md).

ولا ينبغي للكود الجديد أن يستخدم إلا عمود `selectable` في `HkTable`، الذي يرسم مربّع اختيار واحداً لكل صف وترويسته لتحديد الكل، ويُبلِّغ بالصفوف المختارة عبر `v-model:selectedRows`. ومربّع الاختيار المستقل الذي لا علاقة له بالصفوف هو `HkCheckbox`.

- استخدم `RowSelection` أثناء ترحيل صفحة Rust ترسم ترميز صفوفها بنفسها وتحتاج إلى عنصر التحكم في رأسها؛ أما في جدول جديد فاستخدم `selectable` من `HkTable`.
- الشكلان اللذان ترسمهما هما مربّع اختيار برمز صحّ، ودائرة اختيار بنقطة ممتلئة، يختارهما `selection_type`.
- العمود الذي يملك كل صف هو [Selection](./selection.md)؛ وخلايا البيانات بجانبه هي [Cell](./cell.md).

## الاستيراد

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` دالة عادية، `RowSelection(RowSelectionProps { … })`. ويجوز داخل `rsx!` حذف `row_key` (سلسلة فارغة) رغم أنها الحقل الوحيد بلا قيمة افتراضية — فالماكرو يملأها — فلكل خاصية قيمة؛ وقيمة `selected_keys` الافتراضية فارغة، و`selection_type` هي `SelectionType::Checkbox`، و`class` هي `""`، و`on_select` هي `None`. و`RowSelectionProps` موجودة في الـ prelude، أما `SelectionType` فليست (خذها من `hikari_components` عندما تسمّيها).

## مربّع اختيار واحد

عنصر التحكم هو `div.hk-row-selection` ← `label.hk-row-selection-label` ← `input.hk-row-selection-input` (الحقل الذي تُبقيه الورقة خارج الأبصار، لو كانت ورقة أنماط تغطّي صنفه — انظر «إمكانية الوصول») ← `span.hk-row-selection-custom`، الذي يحصل على `hk-row-selection-checked` عندما يكون `row_key` في `selected_keys`. ويضيف مربّع الاختيار المحدَّد رمز الصحّ SVG داخل ذلك الـ `span`؛ وغير المحدَّد يتركه فارغاً.

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## شكل الدائرة

تُبدّل `selection_type: SelectionType::Radio` عنصر التحكم المرسوم بنقطة: فدائرة الاختيار المحدَّدة ترسم `span.hk-row-selection-radio-dot` بدل رمز الصحّ، وتتشارك كل النسخ `name="hk-selection-radio-group"` فيُبقيها المتصفح متنافية.

واسم سمة حقل الإدخال مكتوب كمعرّف خام (`r#type`)، فلا تصل سمة `type` إلى DOM أيّاً كان النمط. فالشكل المرئي والاسم `name` المشترك يأتيان من `selection_type`؛ أما «النوع» فلا يتبعها — انظر «إمكانية الوصول».

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## داخل صف، وأصناف المضيف

لا يستقبل المكوّن أي محتوى صف: فهو عنصر التحكم، ويضعه المضيف بجانب ترميز الصف نفسه (وضعت الأمثلة أعلاه `span` بجانبه في صف flex). وتستقرّ `class` على الـ `div` الخارجي بعد `hk-row-selection`، فهي طريق المضيف إلى إعادة تنسيق عنصر تحكم صف واحد؛ ولا توجد خاصية `style`.

و`on_select` من النوع `EventHandler<String>` تُطلَق بـ `row_key` عند تغيّر الحقل. ولا يحفظ المكوّن حالة خاصة به — فـ `selected_keys` هي الحقيقة كلها، فالمضيف الذي لا يعيد تغذية القائمة الجديدة يرى رمز الصحّ ثابتاً في موضعه. واللقطة لا تُشغّل المعالج أبداً.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `RowSelection`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- **الحقل ليس مربّع اختيار أصلياً.** فتكبس النسخة المطابقة السمة كمعرّف خام (`r#type`)، ويُخرجه rsx كما هو: فالترميز هو `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`. ولا تصل سمة `type` إلى DOM، فلا شيء يُعلن مربّع اختيار — والصنف الذي كان سيخفي الصندوق (`hk-row-selection-input`) لا قاعدة له في أي ورقة، فيُعرض الحقل عديم النوع أيضاً حقلاً مرئياً بلا توضيع. وقد تحقّق ذلك بعرض المكوّن.
- ولا يزال ضغط الصندوق المرسوم يقلب الصف، لأن `<label>` يغلّف الحقل والـ `span` معاً؛ فالحالة نفسها صحيحة، لكن الدور المكشوف لها ليس كذلك.
- الحقل **بلا اسم يمكن الوصول إليه**: فلا `<label for>`، ولا نص داخل التسمية، ولا `aria-label`. واسمه فارغ، فعلى نص الصف أن يوفّر المعنى — خارج عنصر التحكم، كما في الأمثلة.
- الـ `span` المرسوم زخرفي (رمز صحّ أو نقطة)، لكنه `<span>` عارٍ بلا `aria-hidden`؛ ولا شيء يعلّمه على ذلك.
- ولأنه لا توجد سمة `type` حيّة إطلاقاً، فالصف على شكل دائرة لا يُعلَن دائرة اختيار أيضاً. فاستضف `HkRadioGroup` حيثما يهمّ معنى «اختر واحداً من هذه» — فنمط الدوائر في `Selection` يحمل السمة المفقودة نفسها ولا يصلح بديلاً عنها.
- ولا شيء يكتب `aria-selected` أو `aria-current` على الصف؛ فحالة الاختيار تعيش في الحقل وحده.

## المكوّنات ذات الصلة

- [Selection](./selection.md) — عمود الاختيار كاملاً، مع صف «تحديد الكل».
- `HkTable` — جدول Vue الذي يكون عموده `selectable` البديلَ المبنيّ لهذا العنصر.
- `HkCheckbox` — مربّع اختيار مستقل بتسمية، عندما لا يكون الاختيار صفَّ جدول.
- [Cell](./cell.md) — خلايا البيانات التي يقترن بها الصف.
- [Table](./table.md) — صفحة المكوّن لجدول Rust الذي كُتب هذا العنصر من أجله.
