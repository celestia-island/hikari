---
title: محرر نص منسَّق
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor محرر نص منسَّق

`RichTextEditor` حاوية منسَّقة خاصة بـ Rust تشبه محرر نص منسَّق: إطار مؤطَّر مع شريط أدوات اختياري من ثلاثة أزرار (B / I / U) ومنطقة محتوى تعرض النص الحالي. وهو ينتمي إلى مركّب محرر markdown كشقيق محرر Rust، وهو أنحل مكوّن في تلك المجموعة.

وترويسة المكوّن نفسه تقولها صراحةً: إنه **تنفيذ أساسي** يوفّر حاوية منسَّقة بواجهة شريط أدوات، وعلى المضيف الذي يريد تحرير نص منسَّق حقيقياً — `contenteditable`، و`execCommand`، ونموذج تحرير — أن يدمج ProseMirror أو Tiptap أو Quill بدلاً منه. والأزرار لا تحمل معالجات.

### متى تستخدمه

- فاستخدمه فقط إن كانت صفحة Rust تركّبه أصلاً والغلاف البصري كل ما تحتاجه؛ فلا شيء هنا يحرّر.
- والمحرران العاملان [MarkdownEditor](./markdown-editor.md) (Vue، بلوحتين) وشقيقه القديم في Rust [MarkdownEditor (legacy)](./markdown-editor-legacy.md).
- ولا جانب Vue: فـ `packages/vue/src/index.ts` لا يصدّر `RichTextEditor`، ولا وجود لـ `HkRichTextEditor`.

## الاستيراد

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` في `hikari_components::production` ويُعاد تصديره عند جذر الـ crate. ولكل حقل قيمة افتراضية — فـ `content` و`placeholder` سلسلتان فارغتان، و`toolbar` مفعّلة، و`height` و`class` و`style` فارغة — فـ `RichTextEditorProps::default()` يرسم دائماً مكوّناً صالحاً.

## الإطار وشريط الأدوات

الجذر حاوية `.hk-rich-text-editor`: مؤطَّرة، مستديرة، بتظليل `:focus-within`. وهي كتلة عادية لا عموداً مرناً، فارتفاع المحتوى الطبيعي يحدّد الصندوق إلا أن تُعطى `height`.

و`toolbar` (مفعّلة افتراضياً) ترسم صفاً من ثلاثة أزرار مسمّاة `B` و`I` و`U`. وهي خاملة: لا `onclick`، ولا حالة، ولا أثر على المحتوى. وهي موجودة ليُقرأ الهيكل محرراً، وترويسة المكوّن صريحة أن هذه حاوية منسَّقة لا محرراً عاملاً.

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## المحتوى والارتفاع ومخرج النمط الاحتياطي

تُنسخ `content` إلى إشارة داخلية عند التركيب وتُطبع نصاً لمتن المحرر. ولا قناة تغيير، ولا عنصر إدخال، ولا سطح تحرير: فالمتن `div` نصّه المحتوى، ومضيف يعيد العرض بـ `content` مختلفة لا يحرّكه، لأن الإشارة بُذرت مرة واحدة.

و`height` تُقدَّم على نمط الجذر السطري كـ `height: …;` و`style` تُلحق حرفياً بعدها، فيتركّبان: فمضيف يريد صندوقاً ثابتاً مع تباعده يمرّر الاثنين. و`placeholder` معلنة في الخصائص لكن **لا مسار كود يقرؤها** — فقاعدة CSS التي كانت ستعرض عنصراً نائباً لحالة الفراغ عبر `attr(data-placeholder)` تحتاج سمة لا يكتبها المكوّن أبداً، فضبطها لا يغيّر شيئاً.

ولأن `style` سلسلة خام تُكتب في سمة نمط الجذر، فهذا المكوّن المكان الوحيد في العائلة الذي يدخل فيه نص CSS للمضيف إلى الترميز مباشرةً؛ فاعتبر ذلك مسؤولية المضيف نفسه.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## الصنف والتنسيق وما هو غائب

تُلحق `class` بعد صنف الحاوية، فيستطيع المضيف استهداف الإطار دون تفريعه. والورقة المترجمة تنسّق الحاوية وشريط الأدوات والأزرار الثلاثة (بما فيها حالة تحويم تصبغ اللون الأساسي) وهوامش فقرة المتن.

وكل ما يحتاجه المحرر يتجاوز الغلاف غائب: فلا مؤشر، ولا تحديد، ولا تراجع، ولا معالجة لصق، ولا حالة تنسيق، ولا معالجة صور، ولا نمط للقراءة فقط، ولا حدث. وقواعد CSS للفقرات (`.hk-rich-text-editor-editor p`) وعنصر النائب لحالة الفراغ تصف DOM لا ينتجه هذا المكوّن أبداً — فهو يكتب نصاً، ولا يكتب عناصر فقرة أبداً، ولا سمة `data-placeholder` — فتلك القواعد تبقى معتمة لأي مستهلك.

`[D]` ولصفحة Rust تحتاج التحرير فعلاً، فالمحرر القديم [MarkdownEditor (legacy)](./markdown-editor-legacy.md) هو المكوّن الذي فيه textarea وقناة تغيير؛ وهذا لا يملك أياً منهما.

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `RichTextEditor`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## إمكانية الوصول

- الحاوية `div` عادي **بلا دور ولا اسم ولا tabindex**: فلا تُعلَن محرراً ولا صندوق نص ولا منطقة، ولا يستطيع مستخدم لوحة المفاتيح تركيزها. وما تعرضه من نص يُقرأ نصاً سائباً بترتيب المستند.
- وأزرار شريط الأدوات الثلاثة عناصر `<button>` حقيقية لكنها تحمل `B` / `I` / `U` المرئي اسماً لها وحده — ولا `aria-label` ولا `title` ولا `aria-pressed` — فيسمع مستخدم قارئ الشاشة "B" و"I" و"U" بلا إشارة إلى أنها تعني عريضاً ومائلاً وتسطيراً لو فعلت شيئاً.
- وهي أيضاً يُوصل إليها في ترتيب التبويب رغم أن تنشيطها لا يفعل شيئاً، وهو أسوأ تركيب: محطات تركيز تَعِد بفعل ولا تسلّم شيئاً.
- ولا منطقة حيّة ولا حقل تحرير ولا إعلان تغيير، لأن لا تحرير: فالمحتوى نص ساكن بمجرد التركيب.
- ومضيف يحتاج سطح تحرير يمكن الوصول إليه لا ينبغي أن يستخدم هذا المكوّن؛ فالمحرر القديم في Rust فيه `<textarea>` حقيقية على الأقل، ومحرر Vue يسمّي حقل نصه ومنطقة معاينته.

## المكوّنات ذات الصلة

- [MarkdownEditor (legacy)](./markdown-editor-legacy.md) — محرر Rust بـ `<textarea>` حقيقية وقناة تغيير، عندما تحتاج صفحة Rust إدخالاً فعلاً.

