---
title: عارض markdown
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer عارض markdown

`HkMarkdownRenderer` يحوّل نصّ Markdown إلى نثر مرسوم: عناوين، وفقرات، وقوائم، واقتباسات، وجداول، وشفرة مسيّجة، وروابط، مُطهَّرة قبل وصولها إلى DOM. وهو النصف الخاص بالقراءة فقط في عائلة Markdown ولوحة المعاينة في [MarkdownEditor](./markdown-editor.md)؛ فهو ينتمي إلى ذلك المكوّن المركّب.

وهو أيضاً المصيّر المتدفّق: فالردّ الذي يصل شظيةً بعد شظية يدمج تحليلاته، فلا يدفع متن ينمو رمزاً بعد رمز تحليلاً كاملاً لكل شظية. وسجلّ محادثة، أو أثر وكيل، أو تقرير قيد التجميع، كلّها تستعمل المكوّن نفسه.

### متى تستعمله

- استعمله كلما كان لدى المضيف نصّ Markdown وأراد النتيجة المصيّرة — متن رسالة، أو عارض مستند، أو سلسلة تعليقات.
- النصف الخاص بالتحرير هو [MarkdownEditor](./markdown-editor.md)؛ أما هذه الصفحة فالتصيير وحده.
- يصير سياج `` ```mermaid `` مخطّطاً حيّاً عبر [MermaidDiagram](./mermaid-diagram.md) حين يسجّل المضيف محرّكاً؛ وبدونه يُصيَّر كتلة شفرة عادية.

## الاستيراد

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` مطلوبة وهي المدخل الوحيد الذي يقود المخرَج. `[D]` الجانبان **لا** يشتركان في محلّل واحد. فـ Vue تحمّل `marked` تحميلاً متأخراً (GFM مفعّلة، و`breaks: true`)، وتتجاوز مصيّري الشفرة والجداول فيها، وتطهّر النتيجة بـ DOMPurify زائد مسحة بعد التطهير للقيم الخطرة في `href` / `src`. أما crate Rust فلا يجوز لها إضافة تبعيات، فيشحن النظير مُمَرِّك ومصيّر **مجموعة فرعية** حتمية من GFM خاصّاً به — وانظر القسم الثاني لمعرفة البنى التي يغطيها بالضبط.

## ما يتعامل معه مصيّر Vue

تُصيّر Vue GFM كاملة: عناوين، وفقرات، وقوائم متداخلة، وجداول، واقتباسات، وشفرة مسيّجة، وتأكيداً مضمّناً، مع `breaks: true`، فيصير السطر الجديد الواحد `<br>`. وتحصل الشفرة المسيّجة على إبراز الجملة من المضيف إن ثبّت المستهلك `highlight.js` على أنها متغيّر عالمي — وهي العادة نفسها التي يستعملها محرّك mermaid — وإلا فكتلة `<pre>` مهرَّبة.

وثمة تجاوزان فوق `marked`. فالروابط التي هدفها مخطط خطر تُصيَّر `<span>` خاملاً بلا `href` إطلاقاً، فلا شيء يُعترَض ولا شيء يُفتح؛ وبعد التطهير تمسح مسحة ثانية كل `href` في المراسي وكل `src` في الصور في HTML النهائي، لأن HTML الخام المكتوب مباشرةً في Markdown لا يمرّ قط عبر تجاوز رمز الرابط. وكل ما يُصيَّر في متن يُنشَّط عبر منسّق روابط واحد، والمشهد الشبكي نفسه لا ينتقل أبداً.

و`linkContext` وسم معتم لكل سطح يُحمل مع كل تنشيط رابط — فمنسّق المضيف يضبط نطاق حسمه به. وhikari لا تفسّره أبداً.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` وسمُ سطحٍ معتمٌّ يُحمل مع كل تفعيل رابط — منسّق الروابط في المضيف يحدّ به نطاق حلّه، وhikari لا يفسّره أبدًا.

### الصور وروابط الوسائط

صورةٌ في المتن، أو رابطٌ يُقرأ هدفه كملف وسائط من امتداده (png/jpg/gif/webp/avif/svg/bmp، mp4/webm/mov/m4v/mkv، mp3/wav/ogg/m4a/aac/flac، pdf/docx/doc/pptx/ppt/xlsx/xls)، تُطلق `mediaActivate` مع `{ kind, src }` حين يستمع المضيف — مدخل الوسائط في التقرير يفتحها في عارضٍ أو نافذة مرفقاتٍ أو حيثما يقرّر المضيف. بلا مستمعٍ لا يتغيّر شيء: الصورة المجردة لا سلوك افتراضي لها، والصورة داخل رابطٍ ورابط الوسائط يعودان إلى مسار الرابط العادي، والرابط العادي يمرّ دائمًا عبر المنسّق. يُحكم على النوع بالامتداد فقط؛ ولا يجلب المُصيّر الهدف أبدًا.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## المجموعة الفرعية في Rust وما تتركه

الكتل المدعومة في النظير هي عناوين ATX من `#` إلى `######`، والشفرة المسيّجة بسلسلة معلومات (` ``` ` أو `~~~`)، وجداول GFM بصفّ ترويسة وصفّ فاصل، وقوائم `-` / `*` / `+` و`1.`، واقتباسات `>`، وأشكال الفواصل الثلاثة، والفقرات. والمضمّن المدعوم هو `**strong**` و`*em*` و`~~strike~~` و`` `code` `` و`[text](href)` و`![alt](src)` والسطر الجديد المجرّد كـ `<br>`.

وما لا يفعله عن قصد: تأكيد الشرطة السفلية (لا يُخمَّن أبداً، فتبقى `snake_case` حرفية)، والكتل المتداخلة داخل بنود القائمة (فالعلامة المُزاحة تبدأ بنداً شقيقاً)، وعناوين setext، وروابط المرجع، والحواشي، وقوائم المهام، وتمرير HTML (يُهرَّب ولا يُحلَّل أبداً)، وتلوين highlight.js (لا محرّك قواعد — لكن صنف `hljs` ما يزال يُصدَر ليُلوّنه CSS المضيف). وعلامات محاذاة الجداول تُحلَّل لكن لا تُصدَر.

والأمان يختلف في الآلية لا في القصد: فالنظير لا يشغّل مطهّراً لأنه لا يُصدر أبداً ترميزاً يتحكّم به المستدعي — فكل نصّ مستدعٍ يمرّ بـ `md_escape`، ولغات السياجات مسموح بها بقاعدة Vue نفسها `[a-zA-Z0-9+#._-]{1,32}`، وكل هدف رابط وصورة يمرّ بـ `markdown_sanitize_url`، الذي يرفض المخططات النشطة (`javascript:` و`vbscript:` و`data:` و`file:` و`blob:`) بعد طيّ المسافات البيضاء وحالة الأحرف. والهدف المرفوض يُصيَّر نصّاً حرفياً، لا مرساة أبداً.

وإن كتبت لقطة Rust تعتمد على بنية خارج تلك المجموعة الفرعية فلن تتطابق المعاينتان؛ والجدول أعلاه هو القائمة التي تُقابل بها.

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## التدفّق والتحميل والنمط العادي

المتن الذي يصل على شظايا هو حالة التدفّق، وهي حيث لا يكون مكوّن Vue مجرّد `innerHTML` رقيق. فكانت كل شظية تُجري خطّ الأنابيب كلّه — التحليل، والتطهير، ومسحة عناوين URL، واستبدال innerHTML، وإعادة تركيب mermaid كاملة — وهو عمل بمقدار O(n·L) لنصّ مرئي بمقدار O(L). أما الشظايا التي تهبط داخل نافذة 50 ms فتنطوي الآن إلى تحليل واحد مقابل أحدث الخصائص: فالحافّة الأمامية تصيّر فوراً حين يكون المصيّر خاملاً، والتغيير داخل النافذة يُؤجَّل إلى نهايتها، والحافّة الخلفية تضمن أن الشظية الأخيرة تُصيَّر دائماً. وتحليل أحدث يغلب دائماً تحليلاً أقدم ينتهي متأخراً.

وتنجو مخطّطات Mermaid من إعادة التحليل بـ **إعادة استعمالها** لا إعادة بنائها: فسياج لم يتغيّر نصّه يسلّم مخطّطه المركَّب الحيّ إلى المتن الجديد، فلا يُعيد متنٌ نمت فيه فقرة لاحقة تخطيط كل مخطّط فوقه.

و`loading` تُسقط حجاب مؤشّر انتظار فوق المتن. و`plain` تتخطّى Markdown كلياً وتُهرّب المصدر كلّه إلى `<pre>` واحد — وهو النمط الصحيح لسجلّ أو حمولة خام.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**الخصائص** — `MarkdownRenderer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- المخرَج نثر عادي في عناصر كتل — فالعناوين تبقى عناوين، والقوائم تبقى قوائم، والجداول تبقى جداول — فيتنقّل مستخدم قارئ الشاشة في المتن المصيّر بالعناوين وبالجداول لا بالموضع.
- يعترض منسّق الروابط كل تنشيط مرساة، بما في ذلك النقرات المعدّلة؛ وتحتفظ المراسي بـ `href`، فلا تزال التقنية المساعِدة تعلنها روابط وتعرض «open in new tab»، والمنسّق هو من يقرّر إلى أين تذهب فعلاً.
- الهدف الخطر ليس مرساة إطلاقاً: بل `span` يحمل نصّ الرابط و`title` يقول إن الرابط أُزيل، فلا يضيع النصّ ولا يُعرض الفعل غير الآمن.
- كتل الشفرة وشرائط تمرير الجداول تأخذ أشرطة التغطية المتبعة، وهي لا تسرق ترتيب Tab؛ والجدول العريض يتمرّر داخل إطاره بدلاً من دفع الصفحة جانباً.
- تُصيّر `loading` حجاب مؤشّر انتظار فوق المتن بينما يبقى المحتوى في DOM، فلا يومض النصّ خارجاً بين الشظايا؛ `[D]` ويُصيّر نظير Rust الحجاب نفسه لكن محتواه تمريرة حتمية واحدة، فلا شيء ليتدفّق.
- السياج mermaid بلا محرّك مسجَّل — وكل سياج تحت نظير Rust — `<pre><code>` عادية تُعلَن كشفرة، وهو الارتداد الأمين لا إطار فارغ.

## المكوّنات ذات الصلة

- [MarkdownEditor](./markdown-editor.md) — المحرّر ذو اللوحتين الذي تُركّب لوحة معاينته هذا المصيّر.
