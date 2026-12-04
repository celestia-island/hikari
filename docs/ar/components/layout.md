---
title: Layout تخطيط
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout تخطيط

`Layout` هو هيكل التطبيق الخاص بـ Rust وحده: خلفية ثابتة، ورأس بعرض كامل، وصف جسم يحمل لوحة جانبية ومنطقة رئيسية قابلة للتمرير، وتذييل بعرض كامل. والأجزاء الأربعة التي يضعها — `Header` و`Aside` و`Content` و`Footer` — لا صفحات خاصة بها؛ فتوثّقها هذه الصفحة مع الإطار الذي يرتّبها.

توثّق هذه الصفحة **سطح هجرة قديماً**. فـ `Layout` استقرّ في حزمة Rust قبل أن توجد صفحات المكوّنات، ولا تشحن `packages/vue/src` أي `HkLayout`، فلا توأم في Vue ولا نظير لملف الأنماط المشترك. فاعتبر شكله مجمّداً، لا النمط المعتمد. وللعمل الجديد يحلّ محله هيكل صفحة يملكه المضيف (قشرة CSS grid أو flex حول مناطق الصفحة الحقيقية): فالمكوّن يثبّت صندوق `100vh`، وجسماً `calc(100vh - 60px)` رغم رأس بارتفاع 64px، وطبقة `Background` في كل شجرة، وهذا يصارع صفحة تملك تخطيطها أصلاً — بينما يظل `Header` / `Aside` / `Footer` صالحين للاستخدام وحدها داخل تلك القشرة.

- الشريط العائم فوق صفحة أو لوحة هو [DockBar](./dock-bar.md)؛ وهيكل الصفحة هو ترميز المضيف نفسه.
- بعد الإطار، المحتوى أقسام عادية: `Section` لكتلة معنونة، و`Space` للفواصل، و[Divider](./divider.md) للخطوط.
- نظام الأعمدة المتجاوب هو [Grid](./grid.md).

## الاستيراد

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

كلٌّ منها دالة عادية تأخذ خصائصها مباشرة: `Layout(LayoutProps { … })`، و`Header(HeaderProps { … })`. و`Layout` / `Header` / `Content` / `Aside` معلَنة بقوائم معاملات مضمّنة، فبُنى `*Props` الخاصة بها لا يعيد الـ prelude تصديرها — استوردها صراحةً إن احتاج مضيف إلى تسمية النوع. و`Footer` هو التي تعلن `FooterProps`، وهي في الـ prelude؛ ويتبع `Grid` / `Row` / `Col` التقسيم نفسه (انظر [Grid](./grid.md)). وداخل `rsx!` يجوز حذف كل خاصية عدا فتحة `children` المطلوبة، التي لا قيمة افتراضية لها في أي من الخمسة (فحذفها يُفشل التشغيل (panic) بالرسالة: `` `children` is required but was not provided ``). وفي هذه الأمثلة يُكتب `children` كـ `children: Some(rsx! { … })` على `Layout` و`Header` و`Aside` — وهو الشكل الذي تقبله العقدة هنا — وكـ `children: rsx! { … }` العاري الذي تقبله كتلتا `Footer` و`Content`؛ و`header` و`aside` و`right_content` فتحات `Option` تُكتب `Some(rsx! { … })`.

## الإطار (Layout وHeader وAside وFooter)

لـ `Layout` ثلاث خصائص فتحة وفتحة افتراضية واحدة: `header` يُرسم بعرض كامل في الأعلى، و`aside` يصير الشريط الجانبي ويشغّل صنف `hk-layout-has-sidebar` (عمود ثابت بعرض 260px بجانب المنطقة الرئيسية)، و`footer` يُرسم بعرض كامل في الأسفل، والأبناء يملأون `<main class="hk-layout-content">`، منطقة التمرير الوحيدة في الإطار. و`glassmorphism` و`background_color` معلَنتان لكن ملف الأنماط يتجاهلهما: فالجذر `transparent` و`hk-layout-light` يتجاوز خلفيته الخاصة، فالشيء الوحيد المرسوم خلف الإطار هو عنصر `Background` الذي يُصدره المكوّن دائماً أولاً.

الإطار `height: 100vh` مع `overflow: hidden`، فيطالب النافذة كلها أينما رُكِّب؛ وداخل مثال مستند فهو يملأ المسرح بدل أن يُحاط به.

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header وAside

`Header` هو الشريط العلوي اللاصق: بارتفاع 64px، و`position: sticky` عند `top: 0`، و`z-index: 100`، وحد سفلي حتى يبدّله `bordered: false` إلى المتغيّر الشفاف. وأبناؤه الكتلة الأمامية؛ و`right_content` عنصر لاحق مثبّت على الحافة المقابلة. و`show_menu_toggle` يضيف زر القائمة (الهامبرغر)، وهو `display: none` فوق 768px ولا يصير في المتناول إلا على النوافذ الضيقة، و`on_menu_toggle` معالج المضيف له.

`Aside` هو عمود الشريط الجانبي: `width` إحدى `sm` / `md` / `lg` (200 / 260 / 320px بقيم الملف المضيف نفسها — و`Layout` يثبّت 260px للعمود الذي يرتّبه)، و`variant` إما `light` أو أي شيء آخر لأجل `dark`، و`header` / `footer` فتحتا عنصر اختياريتان تؤطران منطقة المحتوى الممرَّرة. و`rtl` يتجاوز اتجاه تخطيط السمة لهذا المثيل. وخاصيتان معلَنتان لكنهما خاملتان: `collapsible` و`initial_open` تبذران `use_signal` محلياً لا تقرأه قاعدة في الملف المضيف، فالدرج لا ينغلق حول اللوحة فعلاً أبداً — والمضيف الذي يحتاج الطيّ يحفظه في جانبه.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content وFooter

`Content` هو غلاف المنطقة الرئيسية: `background_color` افتراضياً `var(--hi-background, #f5f5f5)`، و`padding` افتراضياً السلسلة `"p-6 lg:p-10"` — يكتبها المكوّن في `style="padding: …"` حرفياً، فالقيمة الافتراضية لا تصلح إعلان حشو إلا كقيمة CSS، والمضيف الذي يريد الحشو المقصود يمرّر طولاً حقيقياً. و`scrollable` (الافتراضية) تضيف `overflow-y-auto`.

`Footer` شريط موسَّط بحشو 24px وحد عليا؛ وأبناؤه المحتوى الوحيد. ويجلس `Header` و`Aside` داخل صف جسم الإطار، بينما `Content` هو الغلاف الذي تتناوله حين تكون المنطقة الرئيسية ليست `<main>` الخاصة بالإطار.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Layout`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**الخصائص** — `Aside`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**الخصائص** — `Content`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**الخصائص** — `Header`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**الخصائص** — `Footer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- يرسم الإطار عناصر `header` و`main` و`footer` حقيقية، فتحصل التقنية المساعدة على معلمَي `banner` و`contentinfo` من أسماء الوسوم — لكن فقط حين يكون الإطار تخطيط الصفحة الأعلى؛ أما تداخله داخل article/section آخر فيحوّل تلك المعالم إلى معالم مقصورة.
- يرسم `Aside` عنصر `<aside>` عارياً، وهو معلم تكميلي فقط حين يُسمّى؛ فأعطِ فتحة رأسه عنوناً حقيقياً (`h2`) حتى يمكن تخطي العمود بقفزة معلم أو عنوان.
- منطقة التمرير هي `<main class="hk-layout-content">`؛ ولا يبلغها مستخدم لوحة المفاتيح كصندوق تمرير قابل للتركيز إلا حين تُركَّز، فأبقِ المحتوى المركَّز داخلها بدل الاعتماد على المنطقة نفسها كمحطة.
- زر قائمة التحرير الذي يمكن أن يرسمه `Header` له `aria-label="Toggle menu"` مثبّتة ورقمية، ويُخفيه CSS فوق 768px؛ وتوجيه `on_menu_toggle` إلى درج يُبقي الزر صادقاً فقط ما دام ذلك الدرج موجوداً.
- يرسم `Layout` عنصر `Background` في كل شجرة ولا يمنحه نصاً؛ فهو زخرفي ولا يحمل اسماً.

## المكوّنات ذات الصلة

- [DockBar](./dock-bar.md) — الشريط العائم لأرصفة تعيش فوق صفحة أو لوحة لا داخل إطار.
- [Grid](./grid.md) — نظام الأعمدة الذي يستطيع المضيف به بناء هيكله الخاص.
- `Section` — كتلة محتوى معنونة، مع `Spacer` للفواصل.
- `Container` — غلاف متجاوب بعرض أقصى لمحتوى الصفحة.
- [Divider](./divider.md) — الخط الفاصل بين مناطق هيكل مبنيّ يدوياً.
