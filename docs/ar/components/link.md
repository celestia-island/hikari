---
title: رابط
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link رابط

`Link` هو ذرّة الرابط الخاصة بـ Rust وحدها: عنصر `<a>` بصنف `hk-link`، و`href` من المضيف، و`target` اختياري، والأبناء نصّه — وقواعد الحالة المشحونة تضيف تسطيراً وإزاحة عند التحويم، وحلقة تركيز، وحالة ضغط، وحبراً للمزار. وهو المكان الوحيد الذي يسمّي فيه الـ crate رابطاً، فيمدّ مضيف Rust يريد المرساة المعتمدة يده إليه بدل كتابة `<a>` باليد.

توثّق هذه الصفحة **سطح ترحيل قديم**. `Link` أحد المكوّنات التي استقرّت في crate الخاص بـ Rust قبل وجود صفحات المكوّنات، وليس لنظام التصميم نظير في Vue — فـ `packages/vue/src` لا يشحن `HkLink`، ومن ثمّ لا يصدّر شيء في barrel الخاص بـ Vue واحداً، ولا نظير هنا لنظير ورقة الأنماط المشتركة الذي تصفه الصفحات الأخرى. ويُوثَّق المكوّن ليبقى بمقدور مضيف Rust استخدامه، وليكون للبديل المقبل عقدٌ صريح يهاجر منه؛ فاعتبرها هيئته مجمَّدة، لا النمط المعتمد لروابط جديدة.

- أقرب بديل هو عنصر `<a>` أصلي: فـ `a { href: "https://example.com", class: "hk-link", "Read the handbook" }` يحصل على مظهر هذا المكوّن مع دلالات العنصر القياسية، و`Icon` بجانب النص ينوب عن علامة بادئة.
- لا يُضبط من الخصائص إلا `href` و`target`؛ وكل ما يحتاجه الرابط عادةً غيرهما — `rel` و`hreflang` و`download` و`aria-*` — لا يكشفه المكوّن، فتلك الروابط `<a>` خاص بالمضيف.
- أحجام الورقة (`hk-link-xs` … `hk-link-lg`) وألوانها (`hk-link-secondary`، و`-danger`) وأصنافها `-underlined` و`-ghost` و`-external` ليست خلفها أي خاصية: ولا يُوصل إليها إلا بتمرير نص الصنف عبر `class`.

## الاستيراد

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` دالة عادية، `Link(LinkProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `Link { … }` ويجوز حذف كل خاصية — فـ `href` المحذوفة ترسم `href="#"`، أي الصفحة الحالية. لا تقرأ لغة خصائص DSL إلا الشكل بين قوسين `#[default(expr)]`؛ أما صيغة علامة يساوي `#[default = "#"]` فتُحلَّل زوجًا من اسم وقيمة وتُهمَل بصمت، وهكذا ظل هذا الرابط يعرض `""` بينما يقول مصدره `"#"`؛ والمصدر الآن يعلن القيمة الافتراضية بالشكل الذي يفهمه الماكرو. مرّر `String` التي تقصدها، ومرّر أبناء — فهي النص، والورقة لا ترسم أي عنصر نائب.

<!-- MUT:P1 — إذا صارت لغة خصائص DSL تقبل `#[default = expr]` فستكذب هذه الجملة والقيمة الافتراضية التي تعلنها معًا — يعود `href` المرسوم إلى `""` ويصير `props_default_form_tests.rs::the_link_renders_its_documented_default_href` أحمر. MUT:P2 — متى جعل الماكرو في المصدر الأعلى علامة يساوي خطأً انقضت مقدمة MUT:P1 — أعد كتابة هذه الجملة ولا تحذف المرساة. -->

## Href و target

تُكتب `href` على المرساة حرفياً؛ ولا يطبّعها المكوّن ولا يتحقّق منها، فالسلسلة الفارغة رابط إلى الصفحة الحالية. وتُحذف `target` عندما تكون فارغة — فـ `target` الفارغة مثل غياب `target`، لا `target="_blank"`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## خطافات الأصناف

تُلحَق `class` بعد `hk-link`، وتُكتب `style` على المرساة. وتشحن الورقة أصناف المُعدِّلات التي لا يضبطها المكوّن بنفسه أبداً، فالمضيف الذي يريد رابطاً مسطَّراً أو هادئاً أو مدمّراً يمرّر اسم الصنف لا خاصية.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## الموضع السطري

المرساة `display: inline-flex`، فتصرف كصندوق سطري داخل النثر — وكصندوق inline-flex، تحتفظ بخط قاعدة وبمحاذاة خاصين بها، قد تدفع بها جملة تمهيدية إلى سطر شارد أعلى. فأبقِ `Link` في سطرها أو داخل صف flex قصير عندما يكون التخطيط المحيط ضيّقاً.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `Link`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## إمكانية الوصول

- الاسم يأتي من الأبناء ولا يوجد `aria-label`؛ فرابط نصّه «Open» مكرَّراً على امتداد صف يُقرأ كعدة روابط متطابقة، فاجعل النص يقول إلى أين يذهب.
- يُطبَّق `target="_blank"` بلا `rel`: فلا يحصل التبويب الجديد على `noopener`. ولا يكشف المكوّن `rel`، فالرابط الخارجي المحتاج إليه `<a>` خاص بالمضيف.
- ترسم الورقة مخطط `focus-visible` (`2px`، إزاحة `2px`)، فالمرساة قابلة للوصول ومرئية من لوحة المفاتيح؛ وحالة الضغط تُصغّر المرساة أيضاً، وكتلة الحركة المخفَّفة في الورقة تُطفئ ذلك.
- لحالة المزار حبر خاص (`--hi-secondary`) — مفيد في النثر، مضلِّل لرابط بشكل زر. ولا شيء يُعلن حالة المزار لقارئ الشاشة؛ فالنص اللوني هو المؤشر الوحيد.
- `hk-link-underlined` موجودة لأن الرابط الافتراضي لا يُسطَّر إلا عند التحويم: والرابط الذي يحمل معنى في كتلة نص ينبغي أن يمرّرها بدل الاعتماد على اللون وحده.

## المكوّنات ذات الصلة

- [Typography](./typography.md) — ذرّة النص، للنثر الذي يجلس فيه الرابط.
- [Arrow](./arrow.md) — مؤشر الاتجاه، عندما يحتاج الرابط إلى علامة بعد نصه.
- [HkQuote](./quote.md) — كتلة النثر المقتبس، عندما يكون الرابط مخرجاً من رسالة معلَنة.
