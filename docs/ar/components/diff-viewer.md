---
title: عارض الاختلافات
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer عارض الاختلافات

يُرسم `HkDiffViewer` اختلافاً موحّداً كـ **كتل مجمَّعة قابلة للطيّ**. يحلّل الاختلاف إلى كتل، ويرسم كل كتلة بطاقة قابلة للطيّ، ويطوي المناطق غير المتغيّرة بين الكتل إلى صفوف توسيع — فيُرى التغيير دائماً في سياقه لا كـ `<pre>` مسطّح من أسطر مصبوغة.

المحتوى غير المتغيّر ليس جزءاً من الاختلاف، فالتوسيع غير متزامن في جانب Vue: مرّر `loadContext(start, count)` (بترقيم يبدأ من 1 على الجانب الجديد) فيجلب المكوّن الأسطر المخفية عند الطلب عبر أي ناقل يركبه المضيف. وبلاها تُرسم صفوف التوسيع كفواصل ساكنة. وتُرسم حالات الفشل مضمَّنة، والنقرة التالية تعيد المحاولة.

- مثال الكود هو [MarkdownRenderer](./markdown-renderer.md)؛ والاختلاف تغيير، وهذا المكوّن وحده يحلّل تغييراً.
- العرض جنباً إلى جنب ليس ميزة Vue: فالنظير يشحن `diff_split_rows` كامتداد في جانب Rust يقرن كل سلسلة حذف بسلسلة الإضافة التي تستبدلها.
- تشترك الصيغتان في دلالات المحلّل نفسها (`parse_unified_diff` / `compute_gaps` منقولان مباشرةً من `diffParse.ts`)، فالاختلاف الذي يُحلَّل في إحداهما يُحلَّل في الأخرى.

## الاستيراد

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` هو التصدير الافتراضي للبرميل عن الوحدة. و`DiffViewer` دالة عادية في جذر الحزمة، `DiffViewer(DiffViewerProps { … })`؛ و`DiffViewerProps` في التمهيد، بينما أشكال الصفوف/الأسطر (`DiffLineKind`، `DiffContextLine`) أسماء في جذر الحزمة.

## الكتل والفجوات والاحتياط الخام

يمرّ نصّ الاختلاف عبر `parseUnifiedDiff`: تُتجاوز ترويسات الملفات، وتُحلَّل ترويسات الكتل (`@@ -a,b +c,d @@` مع قسم اختياري)، ويُصنَّف كل سطر متن كسياق أو إضافة (`+`) أو حذف (`-`). وتُتابع أرقام الأسطر القديمة والجديدة باستقلال وتبدأ من 1؛ ومرساة كتلة بعدد صفري تتبع قاعدة الاختلاف الموحّد المعتادة؛ ويُتحمَّل CRLF؛ والكتلة التي تصادف سطراً مجهولاً تنتهي هناك بدل أن تُفشل المستند كلّه.

من الكتل المحلَّلة يستنبط `computeGaps` **المناطق غير المتغيّرة** بينها، و`totalLines` (عدد أسطر الجانب الجديد الحالي) هو ما يجعل الفجوة الأخيرة موجودة أصلاً — وبلاها لا توجد منطقة لاحقة. وكل فجوة تعرف الكتلة التي تسبقها، وهل ترتكز في بداية تلك الجوار أو نهايته، وكم سطراً تحمل.

وإن لم يُنتج المدخل **أي كتلة إطلاقاً**، فلا يرسم المكوّن لا شيء، بل ينحدر إلى `pre.hk-diff-viewer__raw` يحتوي الاختلاف حرفياً، فيبقى اللصق غير القابل للتحليل نصّاً مقروءاً بدل صندوق فارغ.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

ترسم البطاقتان رأس الكتلة نفسه (`@@ -1,3 +1,4 @@` مع إحصاءي `+2` / `−1`)، والأسطر الخمسة نفسها بمساري أرقامها وبعلامات `+` / `−` / فراغ، والفاصل اللاحق نفسه `5 unchanged lines` — لأن `total_lines` / `totalLines` هو `9` والكتلة تغطّي أربعة منها. والفاصل اللاحق هنا `div` **ساكن** (لم يُمرَّر معالج توسيع)، وهو الافتراضي الأمين.

## الطيّ والتوسيع وخريطة التمرير

`contextChunk` (افتراضياً 40) هو عدد الأسطر التي تكشفها نقرة توسيع واحدة. وآلة حال الفجوة في Vue هي `idle` ← `loading` ← إمّا مزيد من الصفوف المكشوفة (أو `failed`، التي تُرسم مضمَّنة وتجعل النقرة التالية تعيد المحاولة). ورؤوس الكتل أزرار: فالضغط على أحدها يطوي متن كتلته أو يفتحه، والرأس هو الهيكل الوحيد في الكتلة — ولا يحمل امتداداً في المستند.

و`scroll-map` يُطلَق في جانب Vue على وجه التحديد ليمكن للاختلاف أن يقود حاوية تمرير بأمانة: فوحدات خريطته في المستند هي **أسطر الجانب الجديد في الملف** (الصفوف المحذوفة لا تملك أي سطر — فهي غير موجودة في الملف الحالي)، ووحداتها في DOM بكسلات مقيسة من الصفوف المرسومة، والإجمالي **لا يتأثر بالطيّ**، فتوسيع منطقة ينقل امتدادها من درجة الفاصل إلى صفوف حقيقية دون تغيير المستند. اربطها بـ `mapSegments` في حاوية تمرير فيبقى شريط التمرير خريطة للملف كلّه مهما كان المطويّ.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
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
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**الخصائص** — `DiffViewer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

بطاقة Rust المرسومة تحمل كتلتين وفاصلَي فجوة تفاعليين (`37 unchanged lines` بينهما، و`39 unchanged lines` بعد الثانية، و`total_lines: 80` يجعلها موجودة) — وتعرض البطاقتان نصفي التفاعل. تمرّر بطاقة Rust `collapsed: Some(vec![1])`، فـ**كتلتها الثانية مطويّة**: لا يُرسم إلا الرأس، بـ `aria-expanded="false"`، وتبقي الكتلة الأولى متنها بـ `aria-expanded="true"`. وتوصّل أيضاً `on_toggle_hunk` و`on_expand_gap`، وهو ما يجعل فاصلَي فجوتها عناصر `button` حقيقية بـ `data-state="idle"` بدل divs ساكنة. أما بطاقة TSX فتعرض النصف غير المتزامن: وجود `loadContext` يعني أن الفواصل نفسها قابلة للضغط والمكوّن يجلب عند الطلب.

**[D] حالة الطيّ خاصية في Rust و`Set` في Vue، والجلب يصير قائمة.** تحفظ Vue `collapsedHunks` في `ref<Set<number>>` وتملك دورة حياة الجلب (وحالتا `loading` / `failed` تنتميان إلى الذهاب والعودة). والنظير بلا حالة إشارة، فـ `collapsed: Option<Vec<usize>>` هي حالة الطيّ (`None` = كل كتلة مفتوحة)، و`on_toggle_hunk` يبلّغ عن الفهرس المطلوب قلبه، والجالب غير المتزامن مع `contextChunk` يستبدلهما **قائمة `revealed` متحكَّم فيها**: فالمضيف يجلب ويردّ الأسطر كـ `DiffContextLine { new_no, text }`، ويقرّر النظير أين يرسمها بحسب رقم سطرها على الجانب الجديد داخل كل فجوة. لذا لفاصل الفجوة حالتان فقط — `idle` (تفاعلي، ويوجد معالج `on_expand_gap`) و`static`؛ وحالتا `loading` و`failed` بلا معنى بلا ذهاب وعودة. والفجوة التي غطّى المضيف مداها بأسطر `revealed` تفقد فاصلها كلياً وترسم تلك الأسطر كصفوف سياق عادية.

**[D] لا تلوين نحوي في Rust.** `language` خاصية في Vue وحدها؛ والنظير بلا محرّك قواعد ولا يمثّلها، فنصّ السطر عقدة نصّ عادية (مهرَّبة بواسطة tairitsu، ولا `innerHTML` أبداً). أما Vue فيلوّن بتكاسل عبر البنية المشتركة `useHighlight` ويعيد تلوين الصفوف مرة أن تصل القواعد، بذاكرة مفتَّحة بـ `(language, text)` تُسقط عند وصول وحدة wasm.

**[D] لا `scroll-map` في Rust.** الإطلاق خريطة *بكسلات مقيسة* لحاوية تمرير؛ وبلا محرّك تخطيط لا شيء يُقاس. ومضيف Rust يحتاج شريط تمرير نسبياً يبنيه من `total_lines` ونطاقات الكتل.

**[D] لا `annotations` في Rust.** شريط الحاشية تفاعلي للمستهلك الذي يملك نموذج مناقشة (أي الأسطر تحمل خيوطًا وكم وأيها يحتاج انتباهًا)؛ المرآة تعرض diff وليس لديها نموذج كذا تستشيره. مضيف Rust يحتاجه يركّب الشريط خارج المرآة.

## إمكانية الوصول

- رأس الكتلة `<button>` بـ `aria-expanded` — `"true"` والمتن مفتوح، و`"false"` والكتلة مطويّة — ومحتواه نصّ النطاق مع إحصاءي `+n` / `−n`، فيُقرأ الاسم المعلَن مثل `@@ -1,3 +1,4 @@ +2 −1`. فحالة الطيّ مُعلنة، لا مرسومة فحسب.
- يتبع السهم الحالة (إلى أسفل عند الفتح، وإلى اليمين عند الطيّ) وهو زخرفة؛ ولا شيء يعتمد على رؤيته.
- أرقام الأسطر عناصر `<span>` عادية، واحد للجانب القديم وواحد للجانب الجديد، مع span فارغ حيث لا يوجد رقم لجانب (فالحذف بلا سطر جديد). وتُقرأ نصّاً بترتيب المستند، فقارئة الشاشة تسمع `2`، *(فارغ)*، `−`، `println!("old");` لحذف ما — ومسار العلامات هو ما يحمل المعنى.
- فواصل الفجوات أزرار `<button>` حين تكون تفاعلية و`<div>` حين تكون ساكنة. والتسمية هي النصّ الوحيد (`5 unchanged lines`)، فالفاصل القابل للتنفيذ يُعلن عدده ولا شيء عن أثر الضغط عليه؛ أبقِ السياق المحيط ("load more context") في المضيف إن كان هذا التمييز مهماً. والأيقونة داخله زخرفية.
- الاحتياط للمدخل غير القابل للتحليل `<pre>` بالاختلاف الخام — بلا أدوار وبلا عناصر تفاعلية، ومقروء كاملاً كنصّ عادي.
- رؤوس الكتل وفواصل الفجوات التفاعلية وكل شريط تعليق قابلة للتركيز؛ والصفوف نفسها ليست محطات، فملف طويل عدد محطاته معقول لا واحدة لكل سطر. قارئ الشاشة يسمع عنوان الشريط بين رقم السطر والعلامة.
- خريطة التمرير (Vue) قناة بيانات لا ميزة إتاحة: فهي تحسّن أمانة شريط التمرير للمبصرين ولا تضيف شيئاً إلى شجرة إمكانية الوصول.

## المكوّنات ذات الصلة

