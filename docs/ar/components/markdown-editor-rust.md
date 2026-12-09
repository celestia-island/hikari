---
title: محرر markdown (Rust)
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust) محرر markdown (Rust)

`MarkdownEditor` مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير): محرّر Markdown الأقدم في crate Rust — حاوية محدودة بإطار مع شريط أدوات اختياري، ومفتاح نمط (Edit / Preview / Split)، ومصيّر مبسّط. وهو يُبقي صفحات Rust القائمة قابلة للبناء، ولا ينتمي إلى المكوّن المركّب markdown-editor إلا بالاسم.

وهو **ليس** نظيراً لـ [MarkdownEditor](./markdown-editor.md). فـ `HkMarkdownEditor` في Vue مكوّن مختلف بتشريح مختلف: محرّر بلوحتين إجراءات شريط أدواته تحويلات محضة للتحديد الحالي، ومعاينة حيّة عبر [MarkdownRenderer](./markdown-renderer.md)، وعنصر تحكّم بالعرض بثلاثة أوجه، وقناة تبليغ بإسقاط الصور. ولا شيء في هذا الملف مشترك معه.

### متى تستعمله

- استعمله أثناء ترحيل صفحة Rust تُصيّر هذا الشكل بالفعل؛ وللعمل الجديد استعمل [MarkdownEditor](./markdown-editor.md) في Vue.
- لا جانب Vue له: فـ `packages/vue/src/index.ts` لا تصدّر `MarkdownEditor`، بل `HkMarkdownEditor` وحده.
- الشقيق الخاص بـ Rust وحده ذو الصدفة المشابهة هو [RichTextEditor](./rich-text-editor.md)، وهو أقل سلوكاً حتى منه.

## الاستيراد

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

يقع المكوّن في `hikari_components::production` ويُعاد تصديره في جذر الحزمة، فيكفي السطران المعتادان — وهذه الصفحة النادرة من عائلة theme التي لا مشكلة نطاق فيها. وكلاهما دالة عادية تأخذ خصائصها مباشرة: `MarkdownEditor(MarkdownEditorProps { … })`. ولكل حقل قيمة افتراضية، فيجوز حذف كل خاصية داخل `rsx!`؛ أما المضيف الذي يبني `MarkdownEditorProps` بيده فينبغي أن يستوردها من `hikari_components::production` كما تفعل اختبارات الـ crate نفسها.

لا تحمل `mode` و`size` سمة `#[default(...)]` في تصريح الخصائص، فيملؤهما ماكرو `#[define_props]` من `Default` الخاصة بالتعدّد نفسه — `Edit` و`Medium` — تماماً كالحقول التي تحمل سمة. ومن ثمّ لكل حقل في البنية قيمة افتراضية و`MarkdownEditorProps::default()` صالح دائماً.

## شريط الأدوات والمصيّر المبسّط

مع `toolbar: true` (الافتراضية) يُصيّر المكوّن صفّاً من تسعة أزرار تنسيق زائد فاصلاً وثلاثة أزرار أنماط. وأزرار التنسيق هي Bold وItalic وHeading وCode Block وLink وImage وList وNumbered List وQuote؛ وأزرار الأنماط هي Edit وPreview وSplit، ويحمل النشط منها صنفاً إضافياً.

`[D]` كل زرّ تنسيق يلفّ **القيمة الحالية كاملة** لا التحديد الحالي: فضغط Bold على `abc` ينتج `**abc**`، وLink ينتج `[abc](url)`، وCode Block يلفّ النصّ كلّه في كتلة مسيّجة. ودلالات التحديد في محرّر Vue لا تُطبَّق هنا، وهذا خلل قياساً إلى معيار العائلة لا خيار تصميمي — فالأزرار تُقرأ كإجراءات تحديد وتتصرّف كإجراءات على المستند كلّه.

المعاينة هي `render_markdown_simple`، تمريرة استبدال نصّي لا محلّل Markdown: فهي تُهرّب `<` و`>` و`&`، وتحوّل `\n# ` إلى عناوين، وتنفّذ `**` / `*` / `` ` `` إلى `<strong>` / `<em>` / `<code>` باستبدال أعمى، ثم تحوّل كل سطر جديد إلى `<br>`. فالتهريب يجري أولاً والاستبدالات بعده، فتعيش الوسوم الصادرة، لكن النتيجة ترميز غير متوازن لأي مستند واقعي — فـ `**` منفردة تنتج `<strong>` يتيمة. فاعتبر المعاينة توضيحية فقط.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## الأنماط والتحجيم وتجاوز الارتفاع

`mode` النمط الابتدائي لا ارتباطاً حيّاً: فالمكوّن ينسخه إلى حالته الداخلية عند التركيب، وأزرار الأنماط في شريط الأدوات تعدّل تلك الحالة الداخلية. والمضيف الذي يعيد التصيير بـ `mode` مختلفة لن يحرّك المحرّر — وهذا عدم التطابق بين المضبوط وغير المضبوط على جانب Rust والجدير بالمعرفة قبل توصيله.

و`size` تكتب واحداً من ثلاثة أصناف بارتفاع أدنى — `150px` أو `250px` أو `400px` — و`height` تُسبق تصريح `height: …;` خاماً على الستايل المضمّن للجذر، فيغلب الحدّ الأدنى. و`class` تُلحَق بعد صنف الحاوية وهي مخرج الطوارئ لمضيف يريد تحجيمه الخاص.

الحاوية عمود flex: فيحتفظ شريط الأدوات بارتفاعه الطبيعي وتأخذ منطقة المحتوى `flex: 1`، فالجذر مقصود أن يحُدّه المضيف. وما لم يُحدّ ينمو إلى ارتفاع المحتوى.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## المحتوى والتبليغ بالتغيير وما لا مقابل له

`value` تبذر إشارة المحتوى؛ و`on_change` تُطلق **قيمة الحقل كاملة** بعد كل إدخال، لا الشظية التي أدرجتها الضغطة — فالمضيف الذي يريد اختلافاً عليه أن يحتفظ بالقيمة السابقة بنفسه. والتحرير يجري في منطقة نصّ عادية، أي أن سجلّ التراجع ومؤشّر الإدخال والتمرير سلوك المتصفح، على خلاف استعادة التحديد التي يقودها شريط الأدوات في محرّر Vue.

و`placeholder` تذهب إلى منطقة النصّ. ولا `disabled`، ولا نمط للقراءة فقط، ولا قناة لإسقاط الصور، ولا عنصر تحكّم بالعرض منفصل عن أزرار الأنماط، ولا رابط إلى المصيّر الذي تستعمله بقية العائلة. و`line_numbers` مصرَّحة في الخصائص لكن **لا مسار شيفرة يقرأها** — فإضافتها لا تغيّر شيئاً.

`[D]` السطح كلّه باتجاه واحد: فـ crate Rust يصيّر الترميز ويبلّغ عبر `on_change`؛ ولا آلية للمضيف لتحريك نمط المحرّر الداخلي أو محتواه بعد التركيب سوى إعادة تركيبه.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `MarkdownEditor`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- أزرار الأنماط عناصر `<button>` عادية بنصّ مرئي («Edit» و«Preview» و«Split»)، فتسمّيها تسميتها؛ أما النمط النشط فيُنقَل بصنف وحده، **بلا `aria-pressed`** — فلا يستطيع مستخدم قارئ الشاشة معرفة النمط الحالي.
- أزرار التنسيق التسعة عناصر `<button>` بلا تسمية واسمها الوحيد `title` أصلي («Bold» و«Italic» و«Heading» و«Code Block» و«Link» و«Image» و«List» و«Numbered List» و«Quote»)؛ وثلاثة منها تعرض محرفاً نصّياً (`H` و`Link` و`"`) وستة تعرض أيقونة. والـ `title` هو الاسم الذي يُنطق به في الممارسة، وهو تلميح المتصفح أيضاً.
- تحمل منطقة النصّ `placeholder` لكن **بلا اسم يُنطق به** — لا label ولا `aria-label` — فالمضيف الذي يحتاجه عليه لفّ المكوّن أو توفير نصّه الخاص.
- منطقة المعاينة `div` عادية بـ `dangerous_inner_html`: فعناوينها وتأكيداتها تصل شجرة إمكانية الوصول كترميز، لكن لا دور منطقة، ولا اسم، ولا إعلان حيّ عند تغيّر المحتوى.
- التركيز غير مُدار: فتبديل الأنماط وضغطات شريط الأدوات تعيد تصيير الشجرة الفرعية دون تحريك التركيز، فيبقى مستخدم لوحة المفاتيح حيث يتركه المتصفح لا حيث يُنقَل إلى منطقة النصّ.

## المكوّنات ذات الصلة

- [MarkdownEditor](./markdown-editor.md) — محرّر Vue ذو اللوحتين الذي يشترك هذا المكوّن معه في الاسم؛ فضّله للعمل الجديد.
