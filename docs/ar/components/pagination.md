---
title: Pagination تقليب
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination تقليب

`Pagination` سطح هجرة قديم: شريط الصفحات في الـ crate الخاص بـ Rust — سهم سابق، وأرقام الصفحات (سلسلة عادية حتى سبع صفحات، ونافذة بأزرار حذف بعدها)، وسهم تالٍ، واختيارياً قراءة "x–y of n" ومنتقي حجم الصفحة. وهو لا يرسم صفوفاً ولا يجلب شيئاً: المضيف يقول كم عدد العناصر، والشريط يبلّغ عن الصفحة المطلوبة.

و`PaginationButton` زر الصفحة الواحدة الذي يُبنى منه الشريط، وليس له صفحة خاصة به؛ وهذه الصفحة توثّقه مع الشريط الذي ينسّقه. وهو يرسم إما سهماً أو رقماً أو حذفاً ويلفّ النتيجة في التوهّج الذي يمنح الشريط إبراز الضغط — وهو العضو الوحيد في هذه العائلة **غير البالغ من `rsx!`** بأي صياغة (انظر "PaginationButton" أدناه).

والشيفرة الجديدة ينبغي أن تقلّب عبر `HkCardList`، الذي يملك سطح القائمة كله — الصفوف والمجموع والحالة الفارغة ومقلّبه الخاص — بدل تركيب شريط بجانب جدول أو قائمة مرسومة يدوياً.

- اطلب `Pagination` أثناء هجرة صفحة Rust تُبقي صفوفها ومقلّبها منفصلين؛ وعلى قائمة جديدة استعمل `HkCardList`.
- وصفحات الشريط نفسه نص عادي بعد هذا المكوّن؛ وما *تحويه* كل صفحة شأن المضيف.
- وقراءة موضع التمرير لا الصفحات هي `ScrollProgressDock`؛ وذيل "load more" هو [LoadMore](./load-more.md).

## الاستيراد

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` دالة عادية، `Pagination(PaginationProps { … })`. وداخل `rsx!` تكون `current` افتراضاً `1`، و`page_size` `10`، و`show_size_changer` و`show_total` `false`، و`page_size_options` `[10, 20, 50, 100]`، و`class` `""`، والمعالجان `None`، و`instance_id` `None`؛ و`total` الحقل الوحيد بلا افتراضي معلَن (فالماكرو يملؤه). و`PaginationProps` و`PaginationButtonProps` كلاهما في الـ prelude؛ أما `PaginationButtonContent` فليس فيه، فالمضيف الذي يسمّي التعداد يأخذه من `hikari_components`.

## الصفحات والنافذة

عدد الصفحات مشتق من `total` و`page_size` — `(total - 1) / page_size + 1`، وعنصران `0` يُحسبان صفحة واحدة. وحتى سبع صفحات يطبع الشريط كل رقم كـ `button.hk-pagination-item`، والحالي يحمل فوق ذلك `hk-pagination-active`؛ وبعد السبع يطبع `1`، وحذف انتقال حين تكون النافذة قد تحرّكت يميناً، والصفحة الحالية وجارتها الاثنتين، وحذفاً ثانياً حين تبقى صفحات على اليمين، والرقم الأخير.

و`current` يبذر الشريط؛ والشريط يحفظ إشارة صفحته الخاصة بعد ذلك. والسهم السابق `disabled` عند الصفحة 1، والتالي عند الصفحة الأخيرة، وكلاهما رمز `Arrow` داخل قوقعة الزر نفسها؛ وكل زر — بما فيه الأسهم — ملفوف في `Glow` كي يتبع الكشّاف الأساسي الضغطة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## المجموع وحجم الصفحة والحذف

`show_total` يُقدّم `div.hk-pagination-total` يحمل النافذة الحالية نصاً؛ و`show_size_changer` يُقدّم `div.hk-pagination-size-selector` يحمل `select.hk-pagination-size-select` خياراته من `page_size_options`. وتغيير الحجم يعيد حساب عدد الصفحات ويقيّد الصفحة إن تجاوزت الآن، ثم يبلّغ عبر `on_size_change`.

**والنظير يطبع اثنين منها نصاً حرفياً.** فـ `div.hk-pagination-total` يرسم السلسلة `{_start}-{_end} of {total_items}` وكل خيار حجم يرسم `{size} / page` — فالسلسلة المختلطة تمضي حرفياً لا مُستَبدَلة، فيرى القارئ الأقواس. وينطبق الأمر نفسه على سطر `Page 1 to {total_pages}` في منبثقة الانتقال، وهو فوق ذلك لا يوجد إلا داخل فرع حذف مفتوح فلا يظهر في لقطة أبداً.

وزر الحذف ليس نصاً ميتاً: فهو يفتح منبثقة صغيرة بحقل رقم وزر سهم وسطر "Page 1 to n"، وينتقل عند التأكيد. ومرسيا الحذف يتشاركان حالة انتقال واحدة لكل نسخة، ولهذا يوجد `instance_id`: فشريطان بالمعرّف نفسه (الافتراضي) يكتبان معرّفَي DOM نفسهما ويفتحان الطبقة نفسها — فأعطِ كل شريط معرّفه.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## ما تُبلّغ عنه الضغطة

`on_change` هو `EventHandler<u32>` يُطلق بالصفحة التي طلبتها ضغطة (الأسهم أو رقم أو انتقال)؛ و`on_size_change` هو `EventHandler<u32>` يُطلق بحجم الصفحة الجديد. والشريط يقدّم إشارته الخاصة أولاً، فالمضيف الذي يتجاهل الاستدعاء الراجع ما زال يرى الصفحة المحلية تتحرّك — فلا تُغذِّ `current` عائدة إلا حين تصل البيانات. واللقطة تصريحية: فالعلامات في العينات تأتي من `current` وحدها.

## PaginationButton

`PaginationButton` قوقعة الزر التي تتشاركها عناصر تحكّم الشريط: `div.hk-pagination-item` (زائد `hk-pagination-active` حين `active`) بالصندوق السطري الثابت 28px، يحمل `Arrow` أو `Text` أو "..." حرفياً من `PaginationButtonContent`، ملفوفاً في `Glow` ما لم يكن `disabled`. و`glow_blur` / `glow_color` / `glow_intensity` تضبط ذلك التوهّج.

ولا مثال ترميزي له هنا لأن **كتلة `rsx!` لا تستطيع بناءه إطلاقاً**: فالشكل حقلاً بحقل الذي يُصدره الماكرو يحتاج `Default` على بنية الخصائص، و`PaginationButtonProps` يشتق `Clone, PartialEq, Props` فقط، فـ `PaginationButton { … }` يفشل. والصياغات الثلاث التي جُرّبت مقابل `cargo build` في مساحة عمل التوثيق الخاصة بهذا الريبو، وما أبلغت به كل واحدة:

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Pagination`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**الخصائص** — `PaginationButton`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

الاستدعاء المباشر يعمل، خارج `rsx!` — فـ `PaginationButton(PaginationButtonProps { … })` يُعيد العنصر — لكن السياج يجب أن ينتهي بجذر `rsx!`، فلا يستطيع مثال توثيق إظهاره. وهناك أمران في ذلك الاستدعاء يستحقان المعرفة إن هاجرت الشيفرة يدوياً: `onclick` هو `EventHandler<MouseEvent>` عارياً (لا `Option<…>`، خلافاً لكل معالج آخر في هذه العائلة)، فيُكتب `onclick: event_handler(|_event: MouseEvent| ())`؛ والشريط نفسه **لا** يستعمل هذا المكوّن — فـ `Pagination` يبني عناصر `button.hk-pagination-item` الخاصة به، ولهذا تكون عناصر تحكّم الشريط أزراراً حقيقية بينما صندوق هذا المكوّن `div`.

## إمكانية الوصول

- عناصر تحكّم الصفحات في الشريط عناصر `<button>` حقيقية، فهي في ترتيب Tab وEnter / Space يفعّلها؛ والأسهم المعطّلة معطّلة حقاً، ما يُخرجها من ترتيب Tab ويقول لقارئ الشاشة إنها غير متاحة. (أما `PaginationButton` المستقل، إن استعمله مضيف فعلاً، فيُصدر `div` بمعالج نقر بدلاً منها — بلا دور ولا موقف تبويب.)
- ولا شيء يعلّم الصفحة الحالية كذلك للتقنية المساعِدة: فـ `hk-pagination-active` صنف، ولا يُكتب `aria-current="page"` (ولا `aria-pressed`)، فالصفحة المختارة تُعلَن كأي رقم آخر.
- والشريط بلا معلم ولا قائمة ولا دور مجموعة، والأسهم بلا اسم ميسَّر: فمحتوى الزر الوحيد رمز SVG بلا `aria-label` ولا `title`، فيبلغ قارئ الشاشة زراً بلا اسم للسابق والتالي.
- وأزرار الحذف عناصر `<button>` تحمل أيقونة نقاط، وهي بلا اسم كذلك؛ وهي تفتح منبثقة محتواها (حقل رقم وسهم إرسال وسطر نطاق) خارج اسم الزر.
- ومنتقي الحجم `<select>` أصلي خياراته مكتوبة "`<n>` / page"؛ وليس له `<label>` مرافق، فيُعلَن عنصر التحكّم بلا غرضه عدا نص الخيار.
- وقراءة المجموع نص عادي بلا تسمية، فـ "51-100 of 250" تُقرأ سلسلة أرقام لا نطاقاً من مجموع.

## المكوّنات ذات الصلة

- `HkCardList` — قائمة Vue التي تملك الصفوف والمجموع والحالة الفارغة ومقلّبها؛ البديل عن شريط مركَّب بجانب صفوف حرّة.
- [LoadMore](./load-more.md) و[InfiniteTail](./infinite-tail.md) — تنمية قائمة في موضعها بدل تقليبها.
- [Cell](./cell.md) و[Table](./table.md) — الصفوف التي يقودها مقلّب، والجدول في Rust الذي كُتبت من أجله.
- `ScrollProgressDock` — أين أنت في قائمة طويلة، لا في أي صفحة أنت.
