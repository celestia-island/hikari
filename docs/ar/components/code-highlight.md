---
title: تمييز الشيفرة
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` **بطاقة** شيفرة: ترويسة فيها وسم اللغة وزر النسخ، ومسطرة أرقام أسطر اختيارية، والشفرة المصدرية في `pre > code` يحمل صنف `language-<lang>` كي يزيّنه مُبرِز خارجي. وهي موجودة في طرفي المكتبة — `CodeHighlight` في Rust و`HkCodeHighlight` في Vue — بعقد بصري وسلوكي واحد.

وهو **زوج مُصان** لا سطح مُتقاعد: البطاقة نفسها في الطرفين، بعقد واحد. حكم المستخدم (2026-12-13، وأُكِّد في 2026-12-14) أن العارضين يبقيان متكافئين — *两边要对等* — وقد أصبح الطرفان موجودين الآن. يرسم `CodeHighlight` في Rust و`HkCodeHighlight` في Vue من **ورقة أنماط واحدة** (`HkCodeHighlight.scss`، وهي الأصل في حزمة Vue ويُصرِّف الـ crate نسختها المنسوخة vendored)، بأسماء الأصناف نفسها، ومجموعتي الترويسة نفسيهما، والمسطرة نفسها وجسم `pre > code` نفسه، وزر النسخ نفسه، ومجموعات رموز اللوحات الست نفسها. بطاقة الشيفرة في معالج التسجيل في chest هي أول مستهلك في Vue: ترسم أوامر تثبيت من سطر واحد (PowerShell / CMD / Bash) وتعتمد على زر النسخ الخاص بالبطاقة في الزاوية العلوية اليمنى. أما `lagrange` — مولّد موقع التوثيق الذي كان يرسم كل بطاقة شيفرة عبر مكوّن Rust هذا — فقد حمل **نسخته الخاصة** من البطاقة في lagrange #262 ولم يعد يعتمد على هذه الـ crate؛ وتلك الهجرة مستقلة عن هذا الزوج. الطرفان موثّقان هنا، ويعرض قسم الـ API كل خاصية مقابل نظيرها.

- **الفروق** (diff) ليست هذا المكوّن: [DiffViewer](./diff-viewer.md) يحلّل التغييرات ويطويها.
- و**الجلسة التفاعلية** هي [Terminal](./terminal.md)؛ وهذه البطاقة نص ثابت.
- والشيفرة **المسيَّجة داخل مستند معروض** من عمل [MarkdownRenderer](./markdown-renderer.md)؛ وهذه البطاقة هي الكتلة المستقلة التي يضعها المضيف بنفسه.

## الاستيراد

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` دالة عادية في جذر الـ crate، `CodeHighlight(CodeHighlightProps { … })`، و`CodeHighlightProps` في الـ prelude. أما `CodePalette` فاسم في جذر الـ crate و**ليس** في الـ prelude — استورده من `hikari_components::*` إن سمّيته. وأما صيغة Vue فهي مكوّن يُصدَّر من برميل الحزمة، ويأخذ الحقول نفسها بإملاء Vue: `codeHtml` بدل `code_html`، و`lineNumbers` بدل `line_numbers`، و`showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` بدل نظيراتها بالشرطة السفلية، و`labelExtra` / `actions` كـ slots مُسمّاة — مع القيم الافتراضية نفسها في الطرفين.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

هذه البطاقة ذات السياج الواحد هي كامل الشكل الافتراضي للمكوّن. والبطاقة المرسومة تحمل `data-framed="true"`، و`data-palette="tokyonight"`، و`.hk-code-highlight-header` بتسمية `rust` وزر `Copy`، وهامشاً من ثلاثة أسطر، و`pre.hk-code-highlight-code > code.language-rust` يحمل المصدر. و`wrap` (افتراضياً `false`) ينتقل إلى الالتفاف اللين: قاعدة `.hk-code-highlight-wrap` في الورقة تعطي الشيفرة `white-space: pre-wrap` مع `overflow-wrap: anywhere`، فيبقى أمر التثبيت ذو السطر الواحد والمئات من المحارف مقروءاً بدل أن يمتد خارج الحدّ الأيمن لعمود الشيفرة — وهو شكل أوامر معالج chest بالضبط.

البطاقة نفسها في Vue — مثال حيّ لكل طرف، بالشكل نفسه:

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

تعرض البطاقة الثانية كل فتحات الترويسة دفعة واحدة: التسمية هي اسم الملف `src/main.rs` (وهي تتقدّم على رمز `rs`)، وملاحظة "readonly" تركب في `label_extra`، وزر "Raw" الخاص بالمضيف يجلس **قبل** عنصر النسخ في المجموعة اليمنى، والمحتوى محدود بـ `12rem` وله تمريره الخاص، و`palette: CodePalette::GithubLight` يقلب سمة `data-palette` إلى `github-light`. ويظل `language` يصل إلى عنصر `code` كـ `language-rs` وإن كانت التسمية الظاهرة لم تعد تُظهره — فالدوران مستقلان.

## اللوحة والنسخ والتغذية الراجعة الأمينة

تختار `palette` واحدة من ست مجموعات رموز مكتفية بذاتها — `TokyoNight` (الافتراضية)، و`Catppuccin`، و`Gruvbox`، و`Nord`، و`OneDark`، و`GithubLight` — كل منها منشورة كقيمة `data-palette` ومن ثمّ كمجموعة متغيّرات CSS صريحة. وجذر البطاقة **المرسومة** يحمل المجموعة الافتراضية دائماً (فالمكوّن يُصدر `data-palette` دائماً، وقواعد الرموز تعتمد عليه)، فحتى عدم الاختيار يرسم رموزاً مقروءة؛ والمجموعات الست تُشحن كمحتوى كي لا يحتاج مضيف Rust إلى مزوّد سمة. **وكل قاعدة في ورقة البطاقة محدودة تحت `.hk-code-highlight`**، بما في ذلك مطابقة الرموز إلى المتغيّرات لكل من مفردات Prism (`.token-*`) وsyntect (`.comment`، `.keyword`، …): فالورقة تُسجَّل في حزمة المضيف عبر `register_all()`، والمحدِّدات العارية مثل `.label` / `.tag` / `.number` كانت ستعيد صبغ مستند المضيف نفسه. ومضيف لا يرسم بطاقة قطّ لا ينال قواعد ولا خصائص `:root` مخصّصة. (ومسار الشيفرة المسيَّجة غير المتعلق بهذا في جانب Vue، [MarkdownRenderer](./markdown-renderer.md)، يظلّل عبر `hljs` عالمي يوفّره المضيف؛ والاثنان لا يتشاركان مفردات لوحة.)

و`copyable` (الافتراضية `true`) تضيف عنصر النسخ؛ و`copy_as_icon` (الافتراضية `false`) ترسمه كـ `IconButton` القياسي في العائلة بدل زر نصي، و`copy_icon_size` تختار درجته. وتسمية عنصر النسخ نفسه تقرأ `components.hk.code.copy`، ونتيجته تقرأ `components.hk.code.copyOk` / `components.hk.code.copyFailed` (هجاء كتالوج مكوّنات الـ crate؛ والمضيف يوفّر الترجمات عبر حزمته). أما **وجه العنصر فثابت** — فلا ينقلب إلى «Copied»، ولا يوجد مؤقّت إعادة ضبط — ونتيجة الكتابة الفعلية تُدفع إلى مخزن التنبيهات الخاص بالـ crate تحت `components.hk.code.copyOk` / `components.hk.code.copyFailed`: فمضيف يرسم `ToastComponent` في العائلة يرى «Copied» أو «Copy failed»، ومضيف بلا واحد منها لا يسمع شيئاً إطلاقاً. فالنقرة صامتة والزر لا يكذب أبداً.

وفي طرف Vue الوجهان نفسهان: زر نصّي، وعند `copyAsIcon` زر `HkIconButton` الشبحاني من العائلة يحمل رمز النسخ، بمقاس يحدده `copyIconSize`. ويأتي اسمه الميسَّر وتلميحه من مفاتيح موجودة في الكتالوج (`hikari::protocol.copy` للوجه النصّي و`hikari::clipboard.clickToCopy` للوجه الأيقوني)، ويمرّ الكتابة عبر `useClipboardWithToast(useToast())`، فتكون النتيجة تنبيه العائلة المشترك (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`) لا سطحاً محلياً للبطاقة. والوجه هناك ثابت أيضاً: لا يتحوّل إلى «Copied» ولا مؤقّت إعادة ضبط.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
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
- في طرف Vue الوجه الأيقوني زر `<button>` حقيقي، ويأتي `aria-label` و`title` من `hikari::clipboard.clickToCopy`، والرمز يقيم في صندوق أيقونة الزر ولا يحمل اسماً ميسَّراً خاصاً به.

## مكوّنات ذات صلة

- [Terminal](./terminal.md) — السطح الحيّ الذي يُكتَب فيه؛ الوجهة الطبيعية لكتلة شيفرة تكفّ عن كونها ثابتة.
- [MarkdownRenderer](./markdown-renderer.md) — مسار الشيفرة المسيَّجة داخل المستندات المعروضة.
