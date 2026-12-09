---
title: محرر markdown
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor محرر markdown

`HkMarkdownEditor` هو محرّر Markdown القياسي ذو اللوحتين في العائلة. على اليسار منطقة نصّ؛ وفوقها شريط أدوات كل إجراء فيه تحويل نصّي محض على التحديد الحالي؛ وعلى اليمين تصيير حيّ لذلك المصدر عبر [MarkdownRenderer](./markdown-renderer.md). وعنصر تحكّم مقسّم في الطرف الأيمن من شريط الأدوات يختار اللوحتين المعروضتين — المصدر وحده، أو كلتيهما، أو التصيير وحده.

لا يملك المحرّر عن قصد لا نموذج مستند ولا استمرارية ولا مسار رفع. فإسقاط الصور ولصقها *يُبلَّغ* عنهما (حدث `imageDrop` واحد لكل ملف) ولا يُدمَجان ولا يُرفعان أبداً: فالمضيف يملك الرفع ويُدرج علامته الخاصة.

هذا مكوّن **مركّب**. ولكل من أبنائه الأربعة صفحة:

- [MarkdownRenderer](./markdown-renderer.md) — المصيّر الذي يرسم لوحة المعاينة.
- [MermaidDiagram](./mermaid-diagram.md) — سطح المخطّطات الذي يصير إليه سياج ` ```mermaid ` حين يسجّل المضيف محرّكاً.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — المحرّر الأقدم الخاص بـ Rust وحده بالاسم نفسه، وبلا شيفرة مشتركة.
- [RichTextEditor](./rich-text-editor.md) — هيكل شريط الأدوات الخاص بـ Rust وحده، مكوّن مختلف بلا جانب Vue.

### متى تستعمله

- استعمله حين يكتب المستخدم Markdown ويريد رؤية النتيجة دون مغادرة الحقل؛ محرّر قوالب، أو محرّر رسائل، أو متن تقرير.
- التصيير للقراءة فقط هو [MarkdownRenderer](./markdown-renderer.md) وحده — أما هذا المكوّن فهو نصف التحرير.
- سلوك اللوحات الثلاث ليس نمطاً يختاره المستخدم في نموذج البيانات: فـ `view` خاصية وعنصر التحكّم يُطلق `update:view`، فيقرّر المضيف هل يُحفظ الاختيار.

## الاستيراد

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

يمرّر الجانبان خصائص عادية. `[D]` الاسمان يصفان **مكوّنين مختلفين** لا تهجئتين لمكوّن واحد: فتصدير Vue هو `HkMarkdownEditor` (وهو المكوّن المركّب وصفحته الرئيسية)، بينما `MarkdownEditor` في جذر الحزمة هو المحرّر الأقدم الأصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير) الموثّق باسم [MarkdownEditor (Rust)](./markdown-editor-rust.md). ولا نظير في Rust لـ `HkMarkdownEditor`؛ وناقل Rust في أمثلة هذه الصفحة هو ذلك الأصل، وكل اختلاف موسوم أدناه.

أما المساعدتان المحضتان اللتان تصدّرهما هذه الوحدة — `applyWrap` و`applyLinePrefix` — فقابلتان للاستعمال وحدهما من مضيف يريد دلالات التحديد نفسها في شريط أدواته.

## اللوحتان والعروض الثلاثة

`view` واحدة من `"text"` أو `"both"` (الافتراضية) أو `"preview"`. وتبقى لوحة المصدر **مركَّبة** وتكتفي بالاختفاء في عرض المعاينة، لأن إلغاء تركيب منطقة النصّ سيرمي سجلّ التراجع ومؤشّر الإدخال وموضع التمرير في كل رحلة ذهاب وعودة؛ أما لوحة المعاينة فبلا حالة وتُركَّب فقط ما دامت معروضة.

والهندسة عقد هنا: الجذر `overflow: hidden` وكل غلاف لوحة عنصر flex بـ `min-height: 0`. فالمضيف الذي يحدّ الجذر — سلسلة `flex: 1` + `min-height: 0`، أو ارتفاع صريح — يحصل على لوحتين تتمرّران في داخلهما تحت شريط التغطية المتبع في العائلة، فلا يُنمّي تصيير طويل المحرّر قط خارج مضيفه. أما المضيف الذي يترك الجذر بحجم محتواه فيحصل على أرضية 12 rem وقد ينمو المحرّر مع التصيير.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## شريط الأدوات وتحويلات التحديد المحضة

كل إجراء تنسيقي دالة محضة لـ `(source, selectionStart, selectionEnd)` تعيد المصدر المعاد كتابته زائد التحديد الذي يُستعاد: `applyWrap` للعريض `**` والمائل `*` والمشطوب `~~` والشفرة المضمّنة، و`applyLinePrefix` لأسطر التعداد النقطي والمرقّم والعنوان والاقتباس. والقائمة المرقّمة ترقّم أسطرها من 1 صعوداً. وإجراء **الرابط** هو اللفّ الوحيد الذي ينقل المؤشّر خارج النصّ الملفوف: فيصير التحديد نصّ الرابط ويركن المؤشّر دائماً في خانة الرابط الفارغة.

ويُعطَّل الإجراء ما دامت لوحة المصدر مخفية، لأن إجراء تنسيق بلا تحديد مرئي يُقرأ كلا شيء. وبعد الإجراء تأخذ منطقة النصّ التركيز والتحديد المستعاد، بعد رقعة واحدة، فتقع الضغطة التالية حيث يتوقّع المستخدم.

`[D]` شريط الأدوات على جانب Rust (أصل ما قبل النظير) كائن مختلف: فإجراءاته تلفّ **القيمة الحالية كاملة** لا التحديد — فضغط العريض على `abc` ينتج `**abc**`، لا زوجاً من العلامات حول مقطع مظلّل — ولا قاعدة لمؤشّر خانة URL الخاصة بالرابط. ودلالات التحديد في شريط أدوات Vue هي معيار العائلة؛ أما الأصل فمحفوظ كما هو.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## عنصر التحكّم بالعرض والصور والحالة المعطَّلة

عنصر التحكّم بالعرض هو شريط حبّات الاختيار الواحد في العائلة: يُظهر المنتقي حبّة واحدة من ثلاث والضغطة تستبدل التحديد وتُطلق `update:view`. أما إرسال ارتباط متقادم (مثل `view="split"` المتقاعد) فيُفشل مصادِق الخاصية في التطوير بدلاً من أن يُصيّر صامتاً بلا أي حبّة نشطة.

و`imageDrop` (مفعّلة افتراضياً) تُبلّغ عن ملفات الصور المسحوبة والمُلصقة بحدث `imageDrop` واحد لكل ملف. والمكوّن لا يُدمج ولا يرفع أبداً: فهو لا يستحوذ إلا على حمولات الصور، ويدع كل شيء آخر يمرّ إلى السلوك الافتراضي في المتصفح، ويوسم لوحة المصدر ما دام سحب فوقها. فيستمع المضيف، ويرفع، ويُدرج علامته الخاصة.

و`disabled` تنتقل إلى منطقة النصّ وإجراءات التنسيق وحبّات العرض معاً، فيُقرأ المحرّر كلّه خاملاً لا كحقل بشريط أدوات حيّ. و`placeholder` تذهب إلى منطقة النصّ، لكن منطقة النصّ تحمل اسمها الذي يُنطق به بنفسها بدلاً من الاعتماد على الـ placeholder.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- تحمل منطقة النصّ اسماً صريحاً يُنطق به («Message body»)، تسمية حقيقية بلا `<label>` تُجدي مع قارئ الشاشة، والـ `placeholder` استشاري فحسب.
- لوحة المعاينة `role="region"` باسم «Preview»، فيستطيع مستخدم قارئ الشاشة القفز إلى النتيجة المصيّرة بدلاً من التنقّل خلالها بنصّ سائب.
- إجراءات التنسيق أزرار أيقونية بأسماء يُنطق بها («Bold» و«Italic» و«Strikethrough» و«Inline code» و«Link» و«Heading» و«Bullet list» و«Ordered list» و«Quote»)؛ وأيقونتها `aria-hidden`، فالاسم هو الإعلان الوحيد.
- حبّات العرض حبّات `role="group"` بـ `aria-pressed`؛ والحبّة النشطة هي المضغوطة وحدها، فالعرض الحالي معلن لا مُستدل عليه من الموضع.
- التعطيل جماعي: منطقة النصّ `disabled` أصلياً والأزرار والحبّات تحمل سمة التعطيل، فلا يبقى شيء في شريط الأدوات قابلاً للبلوغ ما دام الحقل خاملاً.
- تمييز الإسقاط سمة لا إشارة لونية وحدها، وإسقاط صورة ينتج حدثاً على مستوى المضيف دون تغيير في DOM المحرّر نفسه — فلا تغيّر حالة صامت يراه المبصر ويفوته قارئ الشاشة.
- `[D]` المحرّر الأصيل في Rust يُصيّر أزرار `<button>` بلا تسمية عنوانها `title` هو الاسم الوحيد («Bold» و«Italic» و…)، وأزرار أنماطه («Edit» و«Preview» و«Split») بلا `aria-pressed`؛ ومنطقة نصّه لها placeholder بلا اسم يُنطق به. فمضيف Rust وحده عليه أن يوفّر الأسماء بنفسه.

## المكوّنات ذات الصلة

- [MarkdownRenderer](./markdown-renderer.md) — مصيّر المعاينة الذي يركّبه هذا المحرّر، والمكوّن الذي يُستعمل حين يكون المحتوى للقراءة فقط.
