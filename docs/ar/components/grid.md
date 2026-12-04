---
title: Grid شبكة
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid شبكة

`Grid` هو نظام الأعمدة الخاص بـ Rust وحده: شبكة CSS من `columns` من المسارات المتساوية أبناؤها من نوع `Col`، كلٌّ منها يطالب بامتداد (وإزاحة اختيارية). و`Row` هو النظير المرن في العائلة نفسها — صف flex يلتف ولديه فاصل وتبرير ومحاذاة — وقد وُثّق الاثنان معاً هنا لأن `Col` لا معنى له بلا شبكته.

توثّق هذه الصفحة **سطح هجرة قديماً**. فقد استقرّت العائلة في حزمة Rust قبل أن توجد صفحات المكوّنات، ولا تشحن `packages/vue/src` أي `HkGrid` / `HkRow` / `HkCol`، فلا يوجد توأم في Vue ولا نظير لملف الأنماط المشترك. وللعمل الجديد، تحلّ محله شبكة CSS Grid أو flexbox العادية على ترميز المضيف نفسه — فالسطح الحقيقي الوحيد للمكوّن هو `grid-template-columns` مضمّن واحد زائد `grid-column` مضمّن لكل عمود، وهو ما تفعله CSS مباشرة — أو يحلّ محله `Container` حين تكون الحاجة غلافاً متجاوباً بعرض أقصى لا أعمدة.

- هيكل الصفحة بأكمله شأن يخص المضيف؛ والإطار القديم هو [Layout](./layout.md).
- الإيقاع الرأسي والفواصل بين الكتل هي `Space`؛ والخط الفاصل بين الكتل هو [Divider](./divider.md).
- كتلة محتوى معنونة تصادف أنها تحتوي شبكة هي `Section`.

## الاستيراد

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

كلٌّ منها دالة عادية: `Grid(GridProps { … })`، و`Col(ColProps { … })`، و`Row(RowProps { … })`. وللثلاثة جميعاً حقل `children` مطلوب، ولا يعيد الـ prelude تصدير أي من بُنى الخصائص الثلاث — فالمضيف الذي يحتاج إلى تسمية إحداها يأخذها من `hikari_components` نفسها. وداخل `rsx!` يجوز حذف كل خاصية عدا حقل الفتحة المطلوب — وذلك الحقل يجب تسميته في هذه العائلة (انظر أدناه)، لذا تمرّره كل الأمثلة صراحةً.

## Grid وCol

يكتب `Grid` السطر `grid-template-columns: repeat({columns}, minmax(0, 1fr))` مضمّناً، و`columns` افتراضياً 12؛ ويختار `gap` خطوة من مجموعة مغلقة — `sm` (0.5rem)، و`md` (1rem، الافتراضي)، و`lg` (1.5rem) — وأي شيء آخر يرتد إلى `md`. ولا يستطيع المحتوى الطويل أن يفرط المسار، لأن `minmax(0, 1fr)` يتيح للمسارات أن تنقبض دون عرض محتواها.

يكتب `Col` السطر `grid-column: span N` مضمّناً من `span`، ويكتب `grid-column: {offset + 1} / span N` حين تكون `offset` مضبوطة — والإزاحة هي عدد المسارات التي تُتخطى، وصنف `.hk-col` في الملف المضيف يضيف `min-width: 0` فقط. و`span` افتراضياً 12 عند حذفها، فـ `Col` عارية تأخذ الصف بأكمله.

## تسمية فتحة الأبناء

في هذه العائلة يصل الأبناء عبر حقل اسمه حرفياً `children`، مكتوباً `children: Some(rsx! { … })` في المكوّنات الثلاثة جميعاً — الشكل نفسه في `Grid` و`Col` و`Row`. و`Grid { Col { … } }` عارية لا تُترجم: فالعقدة الكلية تسلّم عقد الكتلة إلى الفتحة كنقطة عادية بينما تتوقع الفتحة `Option<VNode>` (`E0308: expected Option<VNode>, found VNode`). وحذف الحقل كلياً يُفشل التشغيل (panic) وقت الرسم مع `` `children` is required but was not provided ``.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## الإزاحة وRow

`offset` يتخطى مسارات قبل أن يبدأ العمود، وهكذا يُدفع عمود إلى الحافة اللاحقة بلا عمود حشو فارغ: `span: 4, offset: 4` في شبكة من اثني عشر مساراً يبدأ عند المسار الخامس ويمتد أربعة.

`Row` هو الشقيق المرن: يقرأ `gap` خطوات `sm` / `md` / `lg` نفسها (افتراضياً `md`)، و`wrap` افتراضياً `true`، ويأخذ `justify` القيم `start` (الافتراضية)، و`center`، و`end`، و`between`، و`around`، ويأخذ `align` القيم `start`، و`end`، و`stretch`، و`center` (الافتراضية). و`rtl` يتجاوز اتجاه تخطيط السمة لهذا المثيل، فيقلب الصف إلى `row-reverse`. والأنماط المضمّنة التي يكتبها المكوّن تأتي أولاً وتُلحق خاصية `style` أخيراً، فيستطيع المضيف تجاوز إعلان لم يرق له.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## الامتدادات المتجاوبة

`span_md` و`span_lg` يشغلان صنفي الأدوات `md:col-span-*` / `lg:col-span-*`، ونقاط التوقف هي نقاط الملف المضيف: `md` من 768px، و`lg` من 1024px. أما `span_sm` فمعلَنة لكن لا مقابل لها في ملف الأنماط — لا قاعدة `sm:col-span-*` ولا شيء يقرأها، فحذفها لا يغيّر شيئاً على الشاشة. ولا توجد **أي** نقطة توقف خلف الصنف الأساسي — فـ `.col-responsive` هي `grid-column: span 12` ويكتب المكوّن أيضاً `grid-column: span N` مضمّناً، لذا على نافذة دون 768px يظل العمود ممتداً بامتداده الأساسي لا باثني عشر. والمضيف الذي يحتاج تكديساً حقيقياً يبدأ من الهاتف يضبط الإعلان المضمّن بنفسه أو يستخدم أصنافه الخاصة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Grid`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**الخصائص** — `Row`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**الخصائص** — `Col`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- يرسم `Grid` و`Col` و`Row` عناصر `div` عادية بلا أدوار ولا معالم ولا أسماء؛ وترتيب القراءة والتنقل هو ترتيب DOM الذي كتبه المضيف، وإعادة الترتيب البصري عبر `offset` أو `Row` مقلوب لا تغيّره — فاحفظ ترتيب DOM ذا معنى لمستخدمي لوحة المفاتيح وقارئ الشاشة.
- الالتفاف (`Row.wrap`، وهو الافتراضي) قد يعيد ترتيب العناصر بصرياً على نوافذ ضيقة؛ ولا شيء يعلن إعادة التدفق، فاجتنب فصل عنونة عن عنصر تحكّمها عبر الالتفاف.
- لا إدارة تركيز ولا معالجة لوحة مفاتيح هنا؛ ومحطات التركيز تأتي من المحتوى.
- يكتب `Grid` قائمة المسارات مضمّنة، فلا يستطيع ملف أنماط للمضيف أن يضيف إليها نقطة توقف دون تجاوز الإعلان المضمّن.

## المكوّنات ذات الصلة

- [Layout](./layout.md) — إطار الصفحة القديم الذي يحمل صف جسمه لوحة جانبية ومنطقة رئيسية.
- `Container` — غلاف متجاوب بعرض أقصى لمحتوى الصفحة.
- `Space` — عنصر التكديس/الفاصل الأولي للإيقاع الرأسي بين صفوف الشبكة.
- [Divider](./divider.md) — الخط الفاصل، حين تحتاج منطقة إلى حافة مرئية لا إلى فاصل.
