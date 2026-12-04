---
title: Anchor مرتكز تنقّل
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor مرتكز تنقّل

`Anchor` هو شريط التنقّل داخل الصفحة الخاص بـ Rust وحده: قائمة من `AnchorItem` تُرسم كأزرار، يتبعها محتوى المضيف — الأقسام التي تشير إليها. والضغطة تعلّم ذلك العنصر نشطاً، وتُمرّر الصفحة في هدف متصفحي إلى القسم الذي يسمّيه.

توثّق هذه الصفحة **سطح ترحيل قديم**. فـ `Anchor` استقرّ في crate الـ Rust قبل وجود صفحات المكوّنات، و`packages/vue/src` لا يشحن `HkAnchor`، فلا نظير له في Vue ولا مرآة ورقة أنماط مشتركة. وشكله ضيق — سكة جانبية ثابتة من أزرار نصية عادية زائد محتوى المضيف — وسلوك التمرير الأملس يوجد فقط حين يُجمَّع الـ crate لهدف `wasm32`: وأي هدف آخر فتقتصر فيه معالجة الضغطة على تحريك علامة النشاط. وللعمل الجديد، البديل هو ترميز جدول المحتويات الخاص بالمضيف؛ فقائمة عناوين داخل بطاقة، مع `scroll-behavior: smooth` على حاوية التمرير، تغطّي الأرض نفسها دون التموضع الثابت والتمرير المقيد بالهدف.

- صُنعت السكة لمستند طويل: كل `href` مقطع (`"#section-id"`) وكل هدف عنصر يحمل ذلك `id` في مكان ما من المستند نفسه.
- والقائمة التي تتنقّل بين صفحات لا داخل صفحة واحدة هي `Menu` أو [Sidebar (legacy)](./sidebar-legacy.md).
- وشريط الخطوات الذي يُظهر الموضع في تسلسل، بلا روابط، هو [Stepper](./stepper.md).

## الاستيراد

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

يعلن `Anchor` خصائصه معاملاتِ دالة لا قائمة حقول بنية، و`#[component]` يبني البنية منها: فالمعامل بلا `#[props(default = …)]` يصير حقلاً `Option<T>` يملؤه الباني بـ `Some`. لذا `items` و`children` مطلوبان في البنية وعلى الكتلة أن تكتبهما `Some(…)` — `items: Some(vec![…])` و`children: Some(rsx! { … })` — بينما تُكتب `items` مجرّدة فقط في المستندات الأخرى التي تنادي الدالة مباشرةً. و`position` و`offset` و`class` تحمل افتراضاتها فتُكتب مجرّدة. و`AnchorItem` بنية الـ crate ذات الحقلين — `{ href: String, title: String }` — وتعيش في `hikari_components` لا في الـ prelude.

## السكة وعناصرها

يصير كل عنصر عنصر `<button class="hk-anchor-link">`. وأصناف السكة تأتي من باني الأدوات في اللوحة — عمود flex، وفجوة 0.5rem، وحشو 0.75rem — فتجلس فوقها قواعد ورقة كل زر (حشو 8px / 12px، ومنع الالتفاف، وصبغة تحويم). والعنصر النشط هو الذي ضُغط `href` الخاص به، وهو الذي يحمل `hk-anchor-active`.

و`position` هي `"right"` افتراضاً وتختار `hk-anchor-right`؛ وأي قيمة أخرى تعود إلى `hk-anchor-left` — فالسلسلة `"left"` هي الوحيدة التي ليست الافتراضي. والصنفان `position: fixed` ووموسّطان رأسياً، فالسكة منفصلة عن التدفق وتطفو فوق الصفحة على مسافة 20px من تلك الحافة.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## فتحة المحتوى والإزاحة

المحتوى هو الأقسام، و`Anchor` يرسمه حرفياً داخل الغلاف نفسه الذي يحوي السكة — ولا ينظر إليه أبعد من `href`s. والسكة ثابتة، فلا تشغل عرضاً في ذلك الغلاف: فالمضيف يبقي عمود أقسامه في التدفق بينما تطفو الأزرار بجانبه.

و`offset` من نوع `i32` بالبكسل، وافتراضه `20`. وفي هدف متصفحي تحسب الضغطة `rect.y - offset - scrollY` لعنصر الهدف وتطلب من طبقة المنصّة التمرير بها بسلوك `smooth`، فيستقر أعلى القسم على بعد `offset` بكسل من أصل مساحة العرض. والمساحة المحجوزة لترويسة صفحة لاصقة هي بالضبط ما يخدمه هذا الرقم؛ والثابت نفسه لا يُضاف إلى أي شيء آخر.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## من أين يأتي التمرير

معالجة الضغطة وحدها هي المقيدة بالهدف. أما معاون المكوّن `use_scrollspy` — الخطّاف الذي كان يجعل علامة النشاط تتبع موضع التمرير — فهو أيضاً معلَن تحت `#[cfg(target_arch = "wasm32")]`، فلا البناء غير المتصفحي يجمّعه ولا يصدّره. ومعاونات التمرير المصدَّرة خلف الضغطة (`get_element_rect_by_id` و`get_scroll_y` و`scroll_to_with_options`) دوال عادية في وحدة المنصّة مع بديل لا يفعل شيئاً، فالمثال أعلاه يُرسم ويُجمَّع على أي هدف؛ وما يخسره هدف غير متصفحي هو الحركة الفعلية وحدها.

وذلك الانفصال يستحق المعرفة حين يُرسم السكة من بناء ساكن: فاللقطة تُظهر كل عنصر، دون العلامة على أي منها، لأن العلامة تبدأ فارغة والضغطة وحدها تملؤها.

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `Anchor`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## إمكانية الوصول

- السكة `div` من عناصر `<button>` بلا دلالات قائمة ولا اسم مجموعة: فيلقى قارئ الشاشة أزراراً منثورة، لا "في هذه الصفحة". فغلّف المجموعة في `nav` بـ `aria-label` في ترميز المضيف حين تكون السكة معلماً حقيقياً.
- `title` محتوى الزر الوحيد، فالاسم الميسَّر هو نص العنصر؛ و`href` لا يُرسم رابطاً ولا يُوصف أبداً، وهذا حسن ما دامت التسميات تُقرأ كعناوين، ومضلّل حين لا تكون.
- لا شيء يكشف أي عنصر نشط. فـ `hk-anchor-active` صنف بتغيّر خلفية فقط — لا `aria-current` ولا حالة مضغوطة — فلا يستطيع مستخدم قارئ الشاشة أن يعرف موضعه من السكة.
- الأزرار أزرار حقيقية: يصل إليها Tab بالترتيب ويُنشّطها Enter / Space. والتمرير الذي تُطلقه تمرير `smooth`، وقد تكبته قواعد الحركة في المتصفح.
- السكة `position: fixed` ووموسّطة رأسياً: في مساحة عرض قصيرة يمكن لقائمة `items` طويلة أن تتجاوز الحدين، لأن الورقة لا تضبط ارتفاعاً أعلى ولا تمريراً خاصاً بها.

## المكوّنات ذات الصلة

- [Sidebar (legacy)](./sidebar-legacy.md) — شجرة التنقّل في Rust، حين تذهب الروابط إلى صفحات أخرى بدل عناوين أخرى.
- [Stepper](./stepper.md) — شريط التسلسل، حين يهمّ الموضع ولا يهمّ أي رابط.
- [Layout](./layout.md) — الإطار القديم الذي يحوي عادةً أقسام المستند.
