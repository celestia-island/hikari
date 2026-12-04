---
title: Quote اقتباس
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote اقتباس

`HkQuote` هو كتلة المعلومات بنمط الاقتباس من Markdown: شريط تأكيد عمودي على الحافة الابتدائية السطرية بلون النبرة، والرسالة مركَّبة كنثر مقتبس بجانبه، وصف إجراءات اختياري تحت النثر. وهي القواعد المعتمدة لسطح له ما يقوله لا ما يُظهره، وهي بلا مظهر بطاقة بالقصد — فلا أيقونة، ولا خلفية، ولا استدارة، ولا ظل. فالشريط *هو* المظهر.

- ولمقطع نثر جارٍ ليس رسالة، فاضبطه مباشرة؛ فالاقتباس تصريح له نبرة، لا متغيّر مطبوع.
- وغطاء مفتاح في النثر هو [HkKbd](./kbd.md)، والعلامة الاتجاهية السطرية رمز بنمط [Arrow](./arrow.md) — وليس أي منهما اقتباساً.
- والاقتباس ليس بطاقة حالة فارغة: فهو لا يحمل رسمة ولا ملئاً. وعندما تحتاج الرسالة أن تملأ متناً، فمرّر `fit="fill"` ودع الكتلة تتوسط نفسها في المضيف بدل أن تنمّي مظهراً.

## الاستيراد

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` لا تحمل حالة خاصة بها: فـ `title` السطر المقدَّم، و`description` النثر التالي، والفتحة الافتراضية تضيف مزيداً من متن المحتوى، وفتحة `action` صف الأزرار الهادئ. وهي منطقة `role="note"` افتراضياً، والخصائص التي لا تعلنها — `role`، و`class`، و`aria-*` — تمرّ إلى عنصر الجذر.

## العنوان والوصف

`title` هو التصريح المقتبس نفسه — عريض، بحبر أساسي، سطر لكل فقرة. و`description` التابع الخفيض الأصغر الذي يقول ما يعنيه أو إلى أين يُذهب بعد ذلك. وكل منهما يُرسم فقط حين يكون غير فارغ، فالاقتباس من سطر واحد `title` بلا وصف ولا يترك أي من النصين صفاً فارغاً.

والفتحة الافتراضية تجلس تحت كليهما، في عمود المتن نفسه، لإضافة رابط أو قائمة قصيرة أو رقم مكبَّر لا تستطيع الخاصيتان التعبير عنه.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## النبرات

تختار `tone` لون الشريط ولا شيء آخر: `primary` (الافتراضية)، و`neutral`، و`danger`، و`warning`، و`success`، كل منها تناظر رمز لون معتمد واحد، بينما يحتفظ النص بخانتَي الأساسي والثانوي المعتادتين في كل نبرة. فالنبرة بالتالي تصريح عن ثقل الرسالة، لا إعادة تصميم.

ولرسالة خطأ، فدور المكوّن الافتراضي `note` منطقة سلبية لا إعلاناً؛ و`role` ليست خاصية معلنة، فموضع الاستدعاء الذي يحتاج أن تُقرأ الرسالة عند ظهورها يمرّر `role="alert"` كسمة ويفوز تمرير Vue على الافتراضي المرسوم. وفي TSX لا نوع لتلك السمة: فـ `vue-tsc` يرفض `<HkQuote role="alert" …>` بـ TS2322، فمضيف Vue الذي يحتاج الإعلان يرسم المكوّن عبر `h(HkQuote, { …, role: "alert" })` أو قالب غلاف بدلاً من ذلك.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## الملاءمة والإجراءات

تحدد `fit` ما يفعله الصندوق الخارجي، لا كيف تبدو الكتلة أبداً: فـ `fill` (الافتراضية) تجعل الصندوق يأخذ عرض المضيف وارتفاعه كاملين وتوسط كتلة الاقتباس داخله، وهي حالة "متن لوحة فارغ"؛ و`page` تُبقي الكتلة في سطرها، محدودة بمقاس مريح على الشاشات الواسعة ومركَّزة أفقياً، لملاحظة مستقلة في عمود محتوى.

وترسم فتحة `action` صفاً يلتفّ من أزرار هادئة تحت النثر — "Edit panel" و"Retry" — وهي شقيقة للمتن، فتحتفظ بتباعد العلامة نفسه لا بالفراغ الأضيق داخل المتن.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## إمكانية الوصول

- الجذر منطقة `role="note"`، فالاقتباس يُوصل إليه كحاشية لا كنص متن؛ و`note` ليست منطقة حيّة، فالرسالة التي يجب أن تقاطع تحتاج `role="alert"` ممرَّرة في موضع الاستدعاء (انظر النبرات — فالسمة بلا نوع في TSX).
- وشريط التأكيد زخرفة وكل نبرة تحتفظ بأحبار النص المعتادة، فاللون ليس الشيء الوحيد الذي يحمل الرسالة أبداً — فقل الثقل في `title`.
- والشريط يُقرأ باتجاه الكتابة (`border-inline-start`)، فالاقتباس يتبع `dir` المحيط بدل أن يثبّت نفسه يساراً.
- و`fit` تغيّر التخطيط وحده: فلا عنصر قابل للتركيز يُضاف، واقتباس بلا فتحة `action` بلا محطة في ترتيب التبويب.
- وصف الإجراءات ترميز المستدعي نفسه، فالأسماء والأدوار وحلقة التركيز لأزراره من شأن الأزرار؛ و`HkQuote` لا تباعدها إلا.

## المكوّنات ذات الصلة

- [HkKbd](./kbd.md) — ذرّة غطاء المفتاح، لاختصار مذكور داخل رسالة مقتبسة.
- [Typography](./typography.md) — ذرّة النص في Rust التي تضبط النثر الذي يحمله الاقتباس عادةً.
- [Comment](./comment.md) — كتلة التعليق، لرسالة مسلسلة بمؤلف وطابع زمني.
