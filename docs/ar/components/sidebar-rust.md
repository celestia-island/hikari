---
title: شريط جانبي (Rust)
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (Rust) شريط جانبي (Rust)

`Sidebar` مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير): شجرة التنقّل متعددة المستويات في crate الخاص بـ Rust — `<nav aria-label="Sidebar navigation">` أبناؤها `SidebarSection`s و`SidebarItem`s و`SidebarLeaf`s، وكل مستوى يطوّي أبناءه. وهو يُبقي صفحات Rust القائمة قابلة للبناء؛ وينبغي للكود الجديد أن يفضّل لوحة Vue، [HkSidebar](./sidebar.md).

وصفوف المكوّنات الثلاثة ليس لها صفحات خاصة بها، فتوثّقها هذه الصفحة مع الحاوية التي توفّر سياق اختيارها.

- والاثنان **ليسا** نظيرين لبعضهما، رغم الاسم المشترك. فـ `HkSidebar` لوحة في Vue وحدها: `<aside>` بفتحتَي `header` / `footer`، وسكة أيقونية قابلة للطيّ بالتاق بالتحويم، ولا ترسم صفوفاً إطلاقاً — فالمضيف يضع قائمة داخلها. أما `Sidebar` هذا فـ `<nav>` في Rust تشحن شجرتها من الأقسام والبنود والأوراق. فالاسم نفسه في اللغتين يعني مكوّنين مختلفين.
- فاستخدمه أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً؛ وعلى سطح جديد استخدم [HkSidebar](./sidebar.md)، الذي يملك الإطار ويترك التنقّل للقائمة التي يغلّفها.
- ومسار مسار لا شجرة هو [Breadcrumb (Rust)](./breadcrumb-rust.md)؛ والسكة داخل الصفحة فوق المستند نفسه `Anchor`.

## الاستيراد

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

كل منها دالة عادية تأخذ بنية خصائصها: `Sidebar(SidebarProps { … })`، و`SidebarSection(SidebarSectionProps { … })`، وهكذا للاثنين الآخرين. وبنى الخصائص الأربع كلها في الـ prelude، ولكل حقل في الأربع قيمة افتراضية — فصف بلا `id` وبلا عنوان قانوني ويرسم فارغاً. والشيء الوحيد الذي يجب تهجّئته بالقصد هو فتحة متداخلة: في `SidebarSection` و`SidebarLeaf` يُكتب حقل `children` عارياً (`children: rsx! { … }`)، بينما في `SidebarItem` هي فتحة `items: Option<Element>` مكتوبةً `Some(rsx! { … })`؛ وفتحة `content` في `SidebarItem` كذلك `Some(…)`.

## الحاوية وسياق الاختيار

يرسم `Sidebar` عنصر `<nav class="hk-sidebar">` بـ `role="navigation"` و`aria-label="Sidebar navigation"` المثبَّتة، ويُلحق `class`، و — وهو ما يجعل الصفوف تعمل — يوفّر `SidebarContext` لكل ما تحته: `active_id` الحالي ونداء `on_select`. ويقرأ `SidebarLeaf` ذلك السياق، ويقارن `id` الخاص به بـ `active_id`، ويعلّم نفسه `data-active="true"` عند تطابقهما، وعند النقر يستدعي `on_select` بـ `id` الخاص به.

فالشكل `Sidebar { active_id, on_select, … rows … }` والمضيف يملك الحالة: فضغط ورقة يُبلِّغ بالمعرّف، ويمرّر المضيف `active_id` الجديد عائدةً. وكونه ليس عنصر سياق، لا يُبلِّغ `SidebarItem` بالضغط أبداً.

وتمنح الورقة اللوحة `width: 100%` و`height: 100%`، فتملأ أي صندوق يعطيها المضيف؛ وبلا أب مقيس تنطوي إلى محتواها في تدفّق المستند.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## الأقسام والبنود والأوراق

`SidebarSection` المجموعة العليا: ترويسة قابلة للنقر (`div.hk-sidebar-section-header`، تحمل العنوان، و`secondary_title` اختيارية، وسهماً) تقلب سمة `data-expanded` على حاوية الأبناء، ويتبع `aria-hidden` الخاص بها الحالة نفسها. و`default_expanded` القيمة الابتدائية وهي أيضاً القيمة التي تُظهرها اللقطة؛ وتُلحَق `class` بعد أصناف القسم نفسه وهي خطاف التنسيق الوحيد للقسم.

و`SidebarItem` المستوى الأوسط: ترويسة ظاهرة دائماً، وعنصر `content` اختياري (رابط `a` من المضيف، أو شعار، أو أي شيء يجب أن يعرضه الصف بدل التسمية)، وعنصر `items` اختياري — الصفوف المتداخلة. ولا يحصل على سهم إلا البند الذي له `items`، وحينها فقط تقلب الترويسة: فالبند بلا أبناء قابل للنقر لكنه خامل.

و`SidebarLeaf` الصف الطرفي: `div` بـ `role="button"`، و`tabindex="0"`، و`data-id`، و`data-active`، وأبنائه (بالإضافة إلى `secondary_label` اختيارية). وهو الصف الذي يُبلِّغ بالاختيار.

والتداخل حرّ: فكل مستوى `.hk-sidebar-item-children` إضافي يضيف 0.5rem من الإزاحة إلى إزاحة الترويسة، إلى قاعدة المستوى الرابع.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## محتوى المضيف داخل صف، وأصناف المضيف

تستبدل فتحة `content` في `SidebarItem` ترميز التسمية كلياً؛ وتجعل الورقة رابط `a` سليلاً يملأ صف الترويسة كله بتوضِيعه إزاء إزاحة الصف، فيحصل رابط المضيف على مساحة نقر بعرض كامل. و`SidebarLeaf` بلا فتحة محتوى — فأبناؤه متن الصف — فرابط هناك `<a>` خاص بالمضيف داخل الأبناء، وعلى المرساة لا على `div` يقع المؤشر.

والكوّنات الأربع كلها تأخذ `class`؛ وعلى صف تُلحَق بعد أصناف الصف نفسه، وهو خطاف التنسيق الوحيد الذي تملكه العائلة — فلا خاصية `style` في أي منها.

و`on_select` من النوع `Callback<String>`: فالمثال يعطيها واحدة تكتب المعرّف في إشارة مضيف، وهو التوصيل الذي تستخدمه صفحة حيّة. واللقطة لا تُشغّلها أبداً — فالعلامات في المثال من `active_id` وحدها.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Sidebar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**الخصائص** — `SidebarSection`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**الخصائص** — `SidebarItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**الخصائص** — `SidebarLeaf`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## إمكانية الوصول

- الحاوية `<nav>` حقيقية بـ `aria-label`، والملخّص الذي تعلنه المنطقة "Sidebar navigation" المثبَّتة — فكل نسخة في صفحة لها الاسم نفسه، ولا يستطيع المضيف إعادة تسميتها.
- والورقة وحدها في ترتيب التبويب (`role="button"`، و`tabindex="0"`)؛ والأقسام والبنود `div`s عادية بـ `onclick`، فالطيّ بالمؤشر وحده. ولا معالجة مفاتيح على الورقة أيضاً: فـ Enter وSpace لا تفعلان شيئاً، لأن شيئاً لا يحوّل ضغطة المفتاح إلى نقرة.
- والورقة تعلن نفسها زراً بنص الصف اسماً، لكن لا شيء يقول أي صف هو الحالي: فـ `data-active` سمة تقرؤها الورقة للصبغة، ولا `aria-current` ولا `aria-pressed` تُكتب.
- وأبناء القسم المطوي `display: none` مع `aria-hidden="true"`، فيغادرون القراءة وترتيب التبويب معاً — متّسق، لكن الترويسة نفسها ما زالت لا تكشف حالة تمدّد لقارئ الشاشة (`aria-expanded` تُضبط على `div` الترويسة، وليس له دور زر يحملها).
- والأسهم SVGs زخرفية من مجموعة الأيقونات بلا `aria-hidden`؛ ولا تضيف اسماً لأي صف.
- ولوحة Vue‏ [HkSidebar](./sidebar.md) تحلّ الإطار (`<aside>` بفتحتَي ترويسة وتذييل، وسكة، ودرج محمول)؛ أما صفوف تنقّلها فتأتي من القائمة التي يركّبها المضيف داخلها.

## المكوّنات ذات الصلة

- [HkSidebar](./sidebar.md) — لوحة Vue بالاسم نفسه؛ الإطار للأسطح الجديدة، وليست نظيراً لهذا المكوّن.
- [Breadcrumb (Rust)](./breadcrumb-rust.md) — مسار المسار في Rust، عندما يكون الموضع مساراً لا شجرة.
- `Anchor` — السكة داخل الصفحة فوق مستند واحد.
- [Layout](./layout.md) — إطار الصفحة القديم الذي `Aside` فيه العمود الذي تُسقط فيه هذه اللوحة عادةً.
