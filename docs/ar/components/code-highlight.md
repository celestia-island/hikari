---
title: تظليل الشيفرة
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight تظليل الشيفرة

`CodeHighlight` **بطاقة** شيفرة: ترويسة بتسمية لغة وعنصر نسخ، وهامش أرقام أسطر اختياري، والمصدر في `pre > code` بصنف `language-<lang>` ليتمكّن مُظلِّل خارجي من تزيينه. وهو عرض كتلة شيفرة في جانب Rust، وُلد في عائلة التوثيق والمحرر قبل وجود صفحات المكوّنات.

توثّق هذه الصفحة **سطح ترحيل قديم**. فلا يوجد `HkCodeHighlight` في `packages/vue/src` ولا نظير في Vue إطلاقاً: فعرض الشيفرة في Vue هو الكتل المسيَّجة داخل `HkMarkdownRenderer` (تظليل عبر بنية `useHighlight` الكسولة) و`HkToolBlock`، ولا يحاكي أياً منهما مظهر هذه البطاقة. ويُوثَّق مكوّن Rust ليبقى بمقدور مضيف Rust استخدامه، وليكون للبديل المقبل عقدٌ صريح يهاجر منه؛ **فاعتبرها هيئتها مجمَّدة، لا النمط المعتمد لواجهة شيفرة جديدة.**

- فعندما جاء بديل شريط التبويبات كان الاتجاه معاكساً: فـ [Terminal](./terminal.md) وعارض Markdown يملكان الأسطح *الحيّة*، والمضيف الذي يحتاج اليوم بطاقة شيفرة يبنيها من `SectionCard` + `MarkdownRenderer` بدل شحن هذا المكوّن إلى موضع جديد.
- و**الفروق** (diff) ليست هذا المكوّن: [DiffViewer](./diff-viewer.md) يحلّل التغييرات ويطويها.
- و**الجلسة التفاعلية** هي [Terminal](./terminal.md)؛ وهذه البطاقة نص ثابت.

## الاستيراد

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` دالة عادية في جذر الـ crate، `CodeHighlight(CodeHighlightProps { … })`، و`CodeHighlightProps` موجودة في الـ prelude. و`CodePalette` اسم في جذر الـ crate **ليس** في الـ prelude — استورده من `hikari_components::*` إن سمّيته. ولا يوجد استيراد TSX على هذه الصفحة لأنه لا يوجد شيء على جانب Vue يُستورد.

## الترويسة وعنقوداها

الترويسة اختيارية (`show_header`، الافتراضية `true`). وعندما تُرسم، يحمل العنقود **الأيسر** التسمية وأي علامات إضافية رستها بعدها من المضيف، ويحمل العنقود **الأيمن** `actions` الخاصة بالمضيف أولاً ثم عنصر النسخ الخاص بالبطاقة — وهو ترتيب إجراءات الترويسة في العائلة، مع عنصر البطاقة نفسه أقرب إلى الزاوية.

والتسمية هي `label` إن وُضِعت، ورمز `language` الخام في غير ذلك. و`language` تؤدّي دورين: فهي الرمز المرئي **و** صنف `language-{lang}` على عنصر `code`، وهو نقطة التكامل مع مُظلِّل خارجي (Prism، highlight.js) — فالمكوّن نفسه لا يشحن أي مُحلِّل رموز. و`label_extra` هي الفتحة بعد التسمية (شعارات، أو تلميح `<kbd>`، أو حبّة اسم ملف).

و`show_header: false` تُغلق **الترويسة كاملة** — فـ `actions` وعنصر النسخ محصوران بالترويسة ويختفيان معها — فالمضيف الذي يطفئها عليه أن يرسم كل إجراء ما زال يحتاجه.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

هذه البطاقة المسيَّجة الواحدة هي الشكل الافتراضي كله للمكوّن، وهي مسيَّجة واحدة عن قصد: **فلا نظير في Vue يقترن بها**، وكتابة توأم TSX مزيف هو الشيء الوحيد الذي يجب على صفحة قديمة ألا تفعله. وتحمل البطاقة المرسومة `data-framed="true"`، و`data-palette="tokyonight"`، و`.hk-code-highlight-header` بتسمية `rust` وزر `Copy`، وهامشاً من ثلاثة أسطر، و`pre.hk-code-highlight-code > code.language-rust` يحمل المصدر.

## المصدر وأرقام الأسطر ونمط الإطار

`code` هو نص المصدر؛ ويرقّمه الهامش من 1 إلى `line_count`، بـ `div.hk-code-highlight-line-number` لكل سطر، ويُتجاوز الهامش كله بـ `line_numbers: false`. و`framed` (الافتراضية `true`) تُبقي إطار البطاقة واستدارتها وظلها؛ ولوحة مضغوطة تمرّر `false` فتكون للبطاقة الخارجية وحدها الإطار. و`max_height` تضبط `max-height` مع `overflow-y: auto` على صندوق المحتوى، وهي طريقة بقاء ملف طويل داخل حوار.

و`code_html` مخرج النجاة لمضيف ظلّل مسبقاً: فـ **ترميز المصدر** المظلَّل مسبقاً يغلب `code` ويُحقَن كـ HTML. ووجود ذلك لأن مُظلِّلاً على جهة الخادم (خط أنابيب syntect في عارض توثيق) لا يستطيع تسليم هذه البطاقة نصاً عادياً دون إسقاط امتدادات ترميزه — فعمل البطاقة المظهر، وترميز الرموز يخصّ من يستطيع إنتاجه. وتُقبل الترميزات الموثوقة وحدها: فالحقن غير مُهرَّب.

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

تُظهر البطاقة الثانية كل فتحات الترويسة في وقت واحد: فالتسمية اسم الملف `src/main.rs` (وهو يغلب رمز `rs`)، وملاحظة «readonly» في `label_extra`، وزر «Raw» الخاص بالمضيف **قبل** عنصر النسخ في العنقود الأيمن، والمحتوى محدوداً بـ `12rem` بتمريره الخاص، و`palette: CodePalette::GithubLight` تحوّل سمة `data-palette` إلى `github-light`. و`language` ما زالت تصل إلى عنصر `code` كـ `language-rs` رغم أن التسمية المرئية لم تعد تُظهرها — فالدوران مستقلّان.

## اللوحة والنسخ والتغذية الراجعة الأمينة

تختار `palette` واحدة من ست مجموعات رموز مكتفية بذاتها — `TokyoNight` (الافتراضية)، و`Catppuccin`، و`Gruvbox`، و`Nord`، و`OneDark`، و`GithubLight` — كل منها منشورة كقيمة `data-palette` ومن ثمّ كمجموعة متغيّرات CSS صريحة. وعدم الاختيار يُبقي `data-palette` على قيمتها الافتراضية ولا تخترع البطاقة CSS لوحة، وذلك بالقصد: فخلافاً لـ `HkToolBlock` في جانب Vue (الذي يقرأ عائلة `--code-*` من سمة المضيف)، تشحن هذه البطاقة لوحاتها كمحتوى فيحصل مضيف Rust على كتلة شيفرة مقروءة بلا مزوّد سمة.

و`copyable` (الافتراضية `true`) تضيف عنصر النسخ؛ و`copy_as_icon` (الافتراضية `false`) ترسمه كـ `IconButton` القياسي في العائلة بدل زر نصي. وكلاهما يقرأ المفتاح نفسه `hikari.code.copy`. أما **وجه العنصر فثابت** — فلا ينقلب إلى «Copied»، ولا يوجد مؤقّت إعادة ضبط — ونتيجة الكتابة الفعلية تُدفع إلى مخزن التنبيهات الخاص بالـ crate: فمضيف يرسم `ToastComponent` في العائلة يرى «Copied» أو «Copy failed»، ومضيف بلا واحد منها لا يسمع شيئاً إطلاقاً. فالنقرة صامتة والزر لا يكذب أبداً.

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

- عنصر النسخ `<button>` حقيقي بعنوانَي `aria-label` و`title` من مفتاح i18n نفسه (`hikari.code.copy`)، فيتفق التلميح والاسم الذي يمكن الوصول إليه، والكلمة المرئية "Copy" ابن للزر لا اسمه الوحيد. ونسخة الأيقونة تحتفظ بالسمتين نفسيهما وتخفي رمزها.
- تسمية الترويسة `<div>` عادية، لا عنواناً: فبطاقة شيفرة لا تضيف مدخلاً في المخطط. والصفحة التي تحتاج الكتلة في مخططها تغلّفها بـ `SectionCard` عنوانه عنوان.
- أرقام الأسطر `div`s بأرقامها نصاً وبلا دور؛ فيقرأ قارئ الشاشة الهامش كأرقام متداخلة مع الشيفرة، ولهذا يستحق `line_numbers: false` الضبط داخل مستند معروض تكون فيه الأرقام ضجيجاً.
- `code_html` يُحقَن كـ HTML موثوق و**غير** مُعرَّق — فكل ما يمرّره المضيف يصير جزءاً من DOM، بما في ذلك أي سمات. فمرّر ترميزاً أنتجته أنت، ولا تمرّر إدخال مستخدم أبداً.
- نتيجة النسخ لا تُعلَن إلا عبر مخزن التنبيهات: فمضيف بلا `ToastComponent` لا يعطي مستخدم قارئ الشاشة أي تغذية راجعة لنسخ ناجح أو فاشل، وثبات وجه الزر لا يعطي تغذية بصرية أيضاً. فادفع إعلانك إن كان ذلك يهمّ.
- لا يوجد فخّ لوحة مفاتيح ولا إدارة تركيز: فالمحطات الوحيدة هي `actions` الخاصة بالمضيف وعنصر النسخ، بترتيب الرسم.

## المكوّنات ذات الصلة

- [Terminal](./terminal.md) — السطح الحيّ المكتوب فيه؛ الوجهة الطبيعية لكتلة شيفرة تكفّ عن كونها ثابتة.
