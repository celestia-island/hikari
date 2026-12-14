---
title: تمييز الشيفرة
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight

`CodeHighlight` **بطاقة** شيفرة: ترويسة بتسمية لغة وعنصر نسخ، وهامش أرقام أسطر اختياري، والمصدر في `pre > code` بصنف `language-<lang>` ليتمكّن مُظلِّل خارجي من تزيينه. وهو عرض كتلة شيفرة في جانب Rust، وُلد في عائلة التوثيق والمحرر قبل وجود صفحات المكوّنات.

وهو أيضاً **زوج مُصان** لا سطح مُتقاعد. حكم المستخدم (2026-12-13، وأُكِّد في 2026-12-14) أن العارضين يحفظان عقداً واحداً: *两边要对等*. ونصفه في Vue، `HkCodeHighlight`، هو ما ستنتقل إليه بطاقة الشيفرة في معالج تسجيل chest حين يصل ذلك النصف (وواجهة evernight المضمَّنة تليه)، وهذا النصف في Rust موجود ليبقى الاثنان مكوّناً واحداً حين يصل نظير Vue. أما `lagrange` — مولّد موقع التوثيق الذي كان يرسم كل بطاقة شيفرة بهذا المكوّن — فيحمل **نسخته الخاصة** من البطاقة منذ lagrange #262 ولم يعد يعتمد على هذا الـ crate؛ وعودتنا هذه لا تعتمد على ذلك الترحيل. **هذه الصفحة توثّق جانب Rust.** نظير Vue يأتي في تغيير منفصل، وعندها تنمو لهذه الصفحة سياجه TSX. ولا شيء أدناه يصف مكوّن Vue غير موجود بعد.

- **الفروق** (diff) ليست هذا المكوّن: [DiffViewer](./diff-viewer.md) يحلّل التغييرات ويطويها.
- و**الجلسة التفاعلية** هي [Terminal](./terminal.md)؛ وهذه البطاقة نص ثابت.
- والشيفرة **المسيَّجة داخل مستند معروض** من عمل [MarkdownRenderer](./markdown-renderer.md)؛ وهذه البطاقة هي الكتلة المستقلة التي يضعها المضيف بنفسه.

## الاستيراد

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` دالة عادية في جذر الـ crate، `CodeHighlight(CodeHighlightProps { … })`، و`CodeHighlightProps` في الـ prelude. أما `CodePalette` فاسم في جذر الـ crate و**ليس** في الـ prelude — استورده من `hikari_components::*` إن سمّيته. ولا يوجد استيراد TSX في هذه الصفحة لأن نصف Vue تغيير منفصل؛ وعندما يصل، يقف سياجه بجانب هذا.

## الترويسة ومجموعتاها

الترويسة اختيارية (`show_header`، الافتراضية `true`). وعند رسمها تحمل المجموعة **اليسرى** التسمية وأي علامات إضافية رَسَّاها المضيف بعدها، وتحمل المجموعة **اليمنى** أولاً `actions` المضيف ثم عنصر النسخ الخاص بالبطاقة — ترتيب إجراءات الترويسة في العائلة، بحيث يكون عنصر البطاقة نفسها أقرب إلى الزاوية.

التسمية هي `label` إن حُدِّدت، وإلا فالرمز الخام `language`. و`language` يؤدي دورين: فهو الرمز الظاهر **و**صنف `language-{lang}` على عنصر `code`، وهو نقطة التكامل مع مُظلِّل خارجي (Prism، highlight.js) — فالمكوّن نفسه لا يشحن أي مُرمِّز. و`label_extra` هو الفتحة بعد التسمية (شارات، تلميح `<kbd>`، شريحة اسم ملف).

`show_header: false` يغلق الترويسة **كلها** — فـ`actions` وعنصر النسخ يخصّان الترويسة ويزولان معها — لذا على المضيف الذي يطفئها أن يرسم بنفسه كل إجراء لا يزال يحتاجه.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

هذه البطاقة ذات السياج الواحد هي كامل الشكل الافتراضي للمكوّن. والبطاقة المرسومة تحمل `data-framed="true"`، و`data-palette="tokyonight"`، و`.hk-code-highlight-header` بتسمية `rust` وزر `Copy`، وهامشاً من ثلاثة أسطر، و`pre.hk-code-highlight-code > code.language-rust` يحمل المصدر.

## المصدر وأرقام الأسطر ووضع الإطار

`code` هو نص المصدر؛ وهامش الأرقام يرقّمه من 1 إلى `line_count`، بواحد `div.hk-code-highlight-line-number` لكل سطر، ويُتخطّى الهامش كلياً مع `line_numbers: false`. و`framed` (الافتراضية `true`) يحفظ للبطاقة حدودها ونصف قطرها وظلّها؛ أما اللوحة المضمَّنة فتمرّر `false` لتملك البطاقة الخارجية الإطار الوحيد. و`max_height` يضع `max-height` مع `overflow-y: auto` على صندوق المحتوى، وهكذا يبقى الملف الطويل داخل نافذة حوار.

`code_html` هو مخرج الطوارئ لمضيف ظلّل الشيفرة سلفاً: فـ**ترميز المصدر** المظلَّل سلفاً يتقدّم على `code` ويُحقَن كـ HTML. وسبب وجوده أن مُظلِّلاً في جهة الخادم (خط أنابيب syntect في عارض توثيق) لا يستطيع تسليم هذه البطاقة نصاً خاماً دون التخلّي عن spanاته — فعمل البطاقة هو الهيكل، وترميز الرموز ملك من يستطيع إنتاجه. ترميز موثوق فقط: فهو يُحقَن بلا تعقيم.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

تعرض البطاقة الثانية كل فتحات الترويسة دفعة واحدة: التسمية هي اسم الملف `src/main.rs` (وهي تتقدّم على رمز `rs`)، وملاحظة "readonly" تركب في `label_extra`، وزر "Raw" الخاص بالمضيف يجلس **قبل** عنصر النسخ في المجموعة اليمنى، والمحتوى محدود بـ `12rem` وله تمريره الخاص، و`palette: CodePalette::GithubLight` يقلب سمة `data-palette` إلى `github-light`. ويظل `language` يصل إلى عنصر `code` كـ `language-rs` وإن كانت التسمية الظاهرة لم تعد تُظهره — فالدوران مستقلان.

## اللوحة والنسخ والتغذية الراجعة الأمينة

تختار `palette` واحدة من ست مجموعات رموز مكتفية بذاتها — `TokyoNight` (الافتراضية)، و`Catppuccin`، و`Gruvbox`، و`Nord`، و`OneDark`، و`GithubLight` — كل منها منشورة كقيمة `data-palette` ومن ثمّ كمجموعة متغيّرات CSS صريحة. وجذر البطاقة **المرسومة** يحمل المجموعة الافتراضية دائماً (فالمكوّن يُصدر `data-palette` دائماً، وقواعد الرموز تعتمد عليه)، فحتى عدم الاختيار يرسم رموزاً مقروءة؛ والمجموعات الست تُشحن كمحتوى كي لا يحتاج مضيف Rust إلى مزوّد سمة. **وكل قاعدة في ورقة البطاقة محدودة تحت `.hk-code-highlight`**، بما في ذلك مطابقة الرموز إلى المتغيّرات لكل من مفردات Prism (`.token-*`) وsyntect (`.comment`، `.keyword`، …): فالورقة تُسجَّل في حزمة المضيف عبر `register_all()`، والمحدِّدات العارية مثل `.label` / `.tag` / `.number` كانت ستعيد صبغ مستند المضيف نفسه. ومضيف لا يرسم بطاقة قطّ لا ينال قواعد ولا خصائص `:root` مخصّصة. (ومسار الشيفرة المسيَّجة غير المتعلق بهذا في جانب Vue، [MarkdownRenderer](./markdown-renderer.md)، يظلّل عبر `hljs` عالمي يوفّره المضيف؛ والاثنان لا يتشاركان مفردات لوحة.)

و`copyable` (الافتراضية `true`) تضيف عنصر النسخ؛ و`copy_as_icon` (الافتراضية `false`) ترسمه كـ `IconButton` القياسي في العائلة بدل زر نصي، و`copy_icon_size` تختار درجته. وتسمية عنصر النسخ نفسه تقرأ `components.hk.code.copy`، ونتيجته تقرأ `components.hk.code.copyOk` / `components.hk.code.copyFailed` (هجاء كتالوج مكوّنات الـ crate؛ والمضيف يوفّر الترجمات عبر حزمته). أما **وجه العنصر فثابت** — فلا ينقلب إلى «Copied»، ولا يوجد مؤقّت إعادة ضبط — ونتيجة الكتابة الفعلية تُدفع إلى مخزن التنبيهات الخاص بالـ crate تحت `components.hk.code.copyOk` / `components.hk.code.copyFailed`: فمضيف يرسم `ToastComponent` في العائلة يرى «Copied» أو «Copy failed»، ومضيف بلا واحد منها لا يسمع شيئاً إطلاقاً. فالنقرة صامتة والزر لا يكذب أبداً.

<!-- api:start -->
## API

### Rust

**الخصائص** — `CodeHighlight`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## إمكانية الوصول

- عنصر النسخ `<button>` حقيقي بعنوانَي `aria-label` و`title` من مفتاح i18n نفسه (`components.hk.code.copy`)، فيتفق التلميح والاسم الذي يمكن الوصول إليه، والكلمة المرئية "Copy" ابن للزر لا اسمه الوحيد. ونسخة الأيقونة تحتفظ بالسمتين نفسيهما وتخفي رمزها.
- تسمية الترويسة `<div>` عادية، لا عنواناً: فبطاقة شيفرة لا تضيف مدخلاً في المخطط. والصفحة التي تحتاج الكتلة في مخططها تغلّفها بـ `SectionCard` عنوانه عنوان.
- أرقام الأسطر `div`s بأرقامها نصاً وبلا دور؛ فيقرأ قارئ الشاشة الهامش كأرقام متداخلة مع الشيفرة، ولهذا يستحق `line_numbers: false` الضبط داخل مستند معروض تكون فيه الأرقام ضجيجاً.
- `code_html` يُحقَن كـ HTML موثوق و**غير** مُعرَّق — فكل ما يمرّره المضيف يصير جزءاً من DOM، بما في ذلك أي سمات. فمرّر ترميزاً أنتجته أنت، ولا تمرّر إدخال مستخدم أبداً.
- نتيجة النسخ لا تُعلَن إلا عبر مخزن التنبيهات: فمضيف بلا `ToastComponent` لا يعطي مستخدم قارئ الشاشة أي تغذية راجعة لنسخ ناجح أو فاشل، وثبات وجه الزر لا يعطي تغذية بصرية أيضاً. فادفع إعلانك إن كان ذلك يهمّ.
- لا يوجد فخّ لوحة مفاتيح ولا إدارة تركيز: فالمحطات الوحيدة هي `actions` الخاصة بالمضيف وعنصر النسخ، بترتيب الرسم.

## مكوّنات ذات صلة

- [Terminal](./terminal.md) — السطح الحيّ الذي يُكتَب فيه؛ الوجهة الطبيعية لكتلة شيفرة تكفّ عن كونها ثابتة.
- [MarkdownRenderer](./markdown-renderer.md) — مسار الشيفرة المسيَّجة داخل المستندات المعروضة.
