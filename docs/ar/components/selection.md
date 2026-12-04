---
title: Selection اختيار
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection اختيار

`Selection` سطح ترحيل قديم: عمود الاختيار في crate الخاص بـ Rust — كومة صفوف على شكل مربّعات اختيار (أو دوائر اختيار) مبنية من قائمة مفاتيح — الشكل المرسوم حقيقي، أما عنصر التحكم الأصلي فليس كذلك؛ انظر «إمكانية الوصول»، إضافةً إلى صف «تحديد الكل» أعلى العمود يديره بنفسه قائمة المضيف بكل مفتاح قابل للتحديد. ولا يرسم إلا العمود: لا جدول، ولا ترويسة، ولا صفوف بيانات.

ولا ينبغي أن يركّبه الكود الجديد بجانب جدول. فـ `HkTable` يحمل اختياره الخاص: تُضيف `selectable` عمود مربّعات الاختيار البادئ وترويستها الخاصة بتحديد الكل بنفسها، وتُبلَّغ الصفوف المختارة عبر `v-model:selectedRows`. أما الاختيار فوق شبكة من البلاطات لا فوق صفوف فهو `HkSelectionGrid` / `HkSelectionWaterfall`.

- استخدم `Selection` أثناء ترحيل صفحة Rust ترسم هذا العمود بجانب خلاياها؛ أما في جدول جديد فاستخدم `selectable` من `HkTable`.
- نظيرها لكل صف هو [RowSelection](./row-selection.md) — مربّع اختيار واحد مرسوم ذاتياً لصف واحد، بينما يرسم `Selection` حقل الإدخال لكل صف بنفسه — راجع خلل الإدخال تحت «إمكانية الوصول» قبل أن تعتمد عليه.
- مربّع اختيار منفرد مع تسمية هو `HkCheckbox`؛ وحبّة قيمة تصفية هي [FilterChip](./filter-chip.md).

## الاستيراد

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` دالة عادية، `Selection(SelectionProps { … })`. ويجوز حذف كل حقل داخل `rsx!`: `row_keys` و`available_keys` قيمتهما الافتراضية قائمتان فارغتان، و`selection_type` قيمتها `SelectionType::Checkbox`، و`fixed_column` قيمتها `false`، و`class` قيمتها `""`، و`on_change` قيمتها `None` — أما `total_rows` فلها أيضاً قيمة افتراضية مكتوبة يدوياً، `0`، لا يقرأها المكوّن أبداً، فيأتي عدد الصفوف من `available_keys` وحده. و`SelectionProps` موجودة في الـ prelude؛ أما `SelectionType` فليست كذلك، فيأخذها المضيف الذي يسمّي التعداد من `hikari_components` (وقيمة تعداد مكتوبة داخل `rsx!` لا تحتاج إلى استيراد).

## مربّعات الاختيار وصف «تحديد الكل»

الـ `<div>` الخارجي هو `hk-row-selection hk-selection-column`، ويضاف إليه `hk-selection-fixed` عندما تكون `fixed_column` مفعّلة؛ ويكرّر `<div>` داخلي `hk-selection-column` (و`hk-selection-fixed`) ويحتوي الصفوف. ويصير كل مفتاح صفاً واحداً `div.hk-selection-row` ← `label.hk-selection-item` ← `input.hk-selection-checkbox` والمفتاح نصّه.

ويُضاف لمربّعات الاختيار صفٌّ آخر **بعد** صفوف المفاتيح: `div.hk-selection-header` ← `label.hk-selection-all` ← حقل إدخال بلا نص وبلا تسمية خاصة به. وتتبع `checked` الخاصة به إشارة «الكل محدَّد»، التي يشتقّها المكوّن من `available_keys` — لا من `total_rows`.

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## الدوائر والمفاتيح المحدَّدة مسبقاً والعمود الثابت

تُبدّل `selection_type: SelectionType::Radio` نوع حقل الإدخال وتعطي كل حقل الاسم المشترك `name="hk-selection-radio-group"`، فيعاملها المتصفح كمجموعة واحدة — ويختفي صف «تحديد الكل». و`row_keys` هي اختيار المضيف الحالي: تبذر الحقول المحدَّدة، وهي القيمة التي يحفظها المكوّن مع ضغط المستخدم. و`fixed_column` صنف فقط (`hk-selection-fixed`)؛ فالورقة تعلّم النسخة الثابتة، والتوضيع شأن الجدول.

تُلحَق `class` بعد أصناف اللوحة على الـ `<div>` الخارجي، وهي خطاف التنسيق الوحيد للعمود — فلا توجد خاصية `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## ما يفعله الضغط

`on_change` من النوع `EventHandler<Vec<String>>`؛ فتُطلَق بقائمة المفاتيح الجديدة بعد الضغط — يُحذف المفتاح المضغوط إن كان محدَّداً، ويُضاف إن لم يكن، وفي الدوائر تُفرَّغ القائمة لتحتوي المفتاح وحده. ويكتب صف «تحديد الكل» قائمة فارغة عندما يكون كل شيء محدَّداً، وقائمة `available_keys` كاملة في غير ذلك، ويستدعي المعالج نفسه.

اللقطة تصريحية ولا تُشغّل أي معالج، فالمثال لا يُظهر إلا الحالة التي أنتجتها `row_keys`. ولاحظ أيضاً أن ضغط عمود الدوائر **يضيف المفتاح إلى قائمة**؛ فـ «واحد فقط» البصري يأتي من اشتراك الدوائر في `name`، لا من فرض المكوّن مفتاحاً واحداً.

<!-- api:start -->
## API

### Rust

**الخصائص** — `Selection`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- **لا تصير حقول الإدخال عناصر تحكم أصلية أبداً.** تكتب النسخة المطابقة اسم السمة كمعرّف خام (`r#type`)، ويُخرجه rsx كما هو، فالترميز المرسوم هو `<input name="" r#type="checkbox" class="hk-selection-checkbox">` — أي أن سمة `type` لا تظهر إطلاقاً ويعامل المتصفح العنصر كحقل نص عادي. وقد تحقّق ذلك بعرض المكوّن: ثلاثة صفوف تُنتج ثلاثة عناصر كهذه. وإلى أن يكتب المصدر مفتاح `"type"` حرفياً، فلا تصف هذه بمربّعات اختيار أو دوائر اختيار، وأعطِ أي نموذج حقيقي عنصر تحكم من رسم المضيف.
- ولهذا فإن نص المفتاح قابل للنقر فقط عبر غلاف `<label>` الذي تصدره النسخة المطابقة أيضاً — فالنقر ما زال يقلب حالة الصف، لكن التقنيات المساعِدة تعلن حقلاً بلا نوع، لا مربّع اختيار.
- حقل «تحديد الكل» **بلا اسم يمكن الوصول إليه إطلاقاً**: فهو داخل `label` بلا نص، وبلا `aria-label` وبلا `title`. فيسمع مستخدم قارئ الشاشة حقلاً بلا اسم ولا شيء مرتبطاً به؛ فأعطِ العمود خلية ترويسة حقيقية بنص (أو تعليقاً على الجدول) ليكون المعنى متاحاً.
- لا يوجد `aria-checked="mixed"` على حقل «تحديد الكل»: فيتتبّع المكوّن إشارة «غير محسوم» لكنه لا يكتبها في DOM أبداً، فلا يُعلَن الاختيار الجزئي.
- لا يُعطى شيء دور مجموعة أو اسماً، والصفوف `div`s عادية: فلا يُعلَن العمود كقائمة، ولا تُقرأ أسماء صفوفه إلا واحداً واحداً.
- لا تحمل الصفوف `aria-selected` / `aria-current`؛ وعندما يجلس العمود داخل جدول، تأتي دلالات الصف من الجدول، لا من هذا المكوّن.

## المكوّنات ذات الصلة

- `HkTable` — جدول Vue بعمود اختيار مدمج (`selectable` + `v-model:selectedRows`)؛ بديل `Selection` الموضوع يدوياً.
- [RowSelection](./row-selection.md) — مربّع اختيار الصف الواحد المرسوم ذاتياً.
- [Cell](./cell.md) — خلايا البيانات التي تجلس بجانب هذا العمود.
- `HkSelectionGrid` — الاختيار فوق البلاطات لا فوق صفوف الجدول.
- [Table](./table.md) — صفحة المكوّن لجدول Rust الذي كُتب هذا العمود من أجله.
