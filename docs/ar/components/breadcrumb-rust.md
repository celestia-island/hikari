---
title: مسار التنقّل (Rust)
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb مسار التنقّل (Rust)

`Breadcrumb` مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير): مسار المسار في crate الخاص بـ Rust — `<nav aria-label="Breadcrumb">` يحوي `BreadcrumbItem`s، كل منها مرساة (أو span عادي) يتبعها فاصل سهم. و`BreadcrumbSeparator` هو السهم نفسه كعنصر مستقل. وهو يُبقي صفحات Rust القائمة قابلة للبناء؛ وينبغي للكود الجديد أن يفضّل مسار Vue، [HkBreadcrumb](./breadcrumb.md).

والقطع الثلاث ليس لها صفحات خاصة بها — فـ `BreadcrumbItem` و`BreadcrumbSeparator` موثَّقان هنا مع الحاوية التي ترتّبهما.

- والاثنان **ليسا** نظيرين لبعضهما، رغم الاسم المشترك. فـ `HkBreadcrumb` مكوّن في Vue وحده يأخذ مصفوفة `items` واحدة (`{ label, to }`) ويرسم `<ol>` يولّد عناصره؛ أما `Breadcrumb` هذا فهو حاوية في Rust يكتب المضيف أبناءها، مع اختيار رابط/span لكل عنصر من `href` و`onclick`، ولا يرسم عنصر قائمة ولا `separator` خاصاً به. فالاسم نفسه في اللغتين يعني مكوّنين مختلفين.
- فاستخدمه أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً؛ وعلى سطح جديد استخدم [HkBreadcrumb](./breadcrumb.md)، الذي يملك دلالات القائمة ودرجات الحجم.
- ومسار أقسام في سكة جانبية هو [Sidebar (Rust)](./sidebar-rust.md)؛ والرابط المفرد "back to the list" هو `Link`.

## الاستيراد

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

كل منها دالة عادية تأخذ بنية خصائصها: `Breadcrumb(BreadcrumbProps { … })`، و`BreadcrumbItem(BreadcrumbItemProps { … })`، و`BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`. وبنتا الخصائص ذواتا الحقول — `BreadcrumbProps` و`BreadcrumbItemProps` — في الـ prelude؛ أما `BreadcrumbSeparator` فتعلن وسيطها الوحيد سطرياً، فبنتها ليست فيه. ولكل حقل في الثلاثة قيمة افتراضية، فيجوز داخل `rsx!` حذف كل خاصية — بما في ذلك `item_key`، التي تُرسم حينها كسلسلة فارغة. وهجاءان **لا** يعملان، وكلاهما من قاعدة الفتحة المطلوبة الانزلاقية: فالـ `children` الختامية في `Breadcrumb` يجب أن تُكتب عارية (`children: rsx! { … }`)، وكذلك `children` للعنصر (`children: rsx! { span { "Home" } }` — لاحظ الفاصلة الختامية)؛ و`Some(…)` حول أي منهما خطأ نوعي.

## المسار وعناصره

يبني `Breadcrumb` قائمة أصنافه من اللوحة (`hk-breadcrumb` مع flex-row وفراغ 0.5rem)، ويُلحق `class`، ويكتب `aria-label="Breadcrumb"` على الـ `<nav>`. وأبناؤه هم العناصر، بالترتيب، ولا شيء غيرها — فلا يضيف المكوّن ورقة ولا فاصلاً ختامياً.

و`BreadcrumbItem` يأخذ ثلاثة أشكال، يحددها حقلاها: مع `href` يرسم `<a class="hk-breadcrumb-link">`؛ وبلا `href` ولكن مع `onclick` يرسم `<span class="hk-breadcrumb-link">` يحمل المعالج رغم ذلك؛ وبلا أي منهما يرسم `<span class="hk-breadcrumb-current">`. وفي كل شكل يُلحَق `span.hk-breadcrumb-separator` يحمل السهم **بعد** التسمية، فمسار من ثلاثة عناصر يرسم ثلاثة أسهم ويجرّ الأخير صفحته الحالية. وقيمة `item_key` الافتراضية السلسلة الفارغة، والترميز لا يقرأها إطلاقاً.

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## ضغطة بدل رابط، و`class`

العنصر ذو `onclick` وبلا `href` هو حالة موجّه المضيف الخاصة: فالـ span غير قابل للتركيز ولا يحمل دوراً، لكن المعالج موصول، وقاعدة الورقة `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` تجعل نص العنصر الأخير يُقرأ كالصفحة الحالية وتنزع أحداث مؤشره — فمعالج النقر ينتمي إلى العناصر **قبل** الأخير.

و`class` على الحاوية تُلحَق بعد أصناف اللوحة، و`class` على عنصر بعد أصنافه هو؛ وكلتاهما مخرج النجاة لتباعد مسار واحد.

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## الفاصل المستقل

يرسم `BreadcrumbSeparator` عنصر `span.hk-breadcrumb-separator` ويأخذ سلسلة `separator` واحدة، فارغة افتراضياً. والفارغة تعني سهم SVG بحجم 16px؛ وأي قيمة غير فارغة تُكتب نصاً بدلاً منه، فـ `separator: "›".to_string()` يعطي فاصلاً حرفياً. ولاحظ أن هذه **ليست** `separator` في `BreadcrumbProps` — فذاك معلن على الحاوية، وقيمته الافتراضية `"/"`، ولا مسار كود يقرأه، فلا يصل إلى عنصر ولا إلى الصفحة أبداً.

والعنصر يُلحق سهمه أصلاً، فالفاصل الموضوع بين العناصر يضاعف الفاصل: استخدم العنصر المستقل مع عناصر كتمت سهمها، أو كفاصل في مسار مكتوب يدوياً.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Breadcrumb`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**الخصائص** — `BreadcrumbItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**الخصائص** — `BreadcrumbSeparator`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الحاوية `<nav>` حقيقية مسمّاة "Breadcrumb"، فيحصل مستخدم قارئ الشاشة على علامة `navigation` يمكنه القفز إليها. ومساران في صفحة واحدة يُنتجان علامتين بالاسم نفسه؛ فافصلهما أو أعِد تسمية أحدهما في ترميز المضيف.
- لا توجد **قائمة**: فالعناصر `div`s من روابط وspan، فلا يُعلَن عدد المستويات ولا "الصفحة الحالية". ولا يكتب أي من المكوّنين `aria-current="page"` — فالعنصر الحالي مُميَّز بصنف `hk-breadcrumb-current` وبقاعدة الابن الأخير في الورقة وحدهما.
- وفاصل السهم SVG سطري بلا `aria-hidden` وبلا عنوان، فقد يتوقّف عليه قارئ الشاشة ولا يعلن شيئاً. وسهم العنصر الأخير هو المخالف المعتاد؛ ومسار Vue‏ [HkBreadcrumb](./breadcrumb.md) يحذف الفاصل بعد العنصر الأخير.
- والعنصر المصير قابلاً للنقر عبر `onclick` بلا `href` هو `<span>`: غير قابل للتركيز وبلا دور، فالإجراء بالمؤشر وحده. فأعطِ المضيف رابطاً حقيقياً (`href`) كلما وجب أن يكون المسار قابلاً للتشغيل من لوحة المفاتيح.
- وأحداث مؤشر العنصر الأخير تنزعها الورقة، وهو الشكل الصحيح لـ "أنت هنا" والمكان الخاطئ لقائمة.

## المكوّنات ذات الصلة

- [HkBreadcrumb](./breadcrumb.md) — مسار Vue بالاسم نفسه؛ الكتابة المفضَّلة للأسطح الجديدة، وليس نظيراً لهذا المكوّن.
- [Sidebar (Rust)](./sidebar-rust.md) — شجرة الأقسام في Rust، عندما يكون المسار سكة لا مساراً.
- [Stepper](./stepper.md) — شريط التسلسل المرقّم، عندما يهمّ الموضع في تدفّق لا الموقع في هرمية.
