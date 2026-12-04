---
title: Label تسمية
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label تسمية

`HkLabel` هي غلاف التسمية/النص الموحَّد: `span.hk-label.hk-label-{size}` واحد تصبّ فيه كلماتها كل أداة تُظهر تسمية: صفوف مربّعات الاختيار، وصفوف دوائر الاختيار، وصفوف المفاتيح، وسطر الموافقة تحت نموذج الدخول. فالنص العادي يمرّ عبر `text`؛ وأي شيء أغنى (رابط داخل موافقة، أو أيقونة، أو تأكيد مختلط) يمرّ عبر الفتحة الافتراضية. وكلاهما يستقرّ في الغلاف نفسه، فتقرأ "Remember login" العادية وموافقة تحوي رابطاً قابلاً للنقر بالخط والحجم واللون نفسها.

- والتسمية *فوق الحقل* هي خاصية `label` في الحقل نفسه — انظر [HkInput](./input.md)؛ أما `HkLabel` فهي نص عنصر تحكم يملك صندوقه أصلاً.
- والتسمية التي تسمّي محتوى لوحة كاملة عنوان لا هذا الغلاف.
- وحبّة الإزالة هي [Tag](./tag.md)؛ فالغلاف لا يحمل أداة إغلاق.

## الاستيراد

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

شكل Rust دالة عادية، `Label(LabelProps { … })`. ومثل شكل Vue لا يرسم شيئاً إطلاقاً حين لا يكون له `text` ولا محتوى فتحة، والفتحة تغلب `text` عند وجودهما معاً.

ويجلس الشكلان في جذر الـ crate والـ prelude، فتُترجم الأمثلة باستيرادات glob الخاصة بالمكتبة دون سطر استيراد إضافي.

## الأحجام

ثلاث درجات تحملها `hk-label-sm` / `hk-label-md` / `hk-label-lg`: فـ `sm` درجة الورقة الصغرى جداً، و`md` (الافتراضية) الدرجة الأساسية، و`lg` الدرجة المتوسطة. والحجم يغيّر حجم الخط وحده — فارتفاع السطر والحبر يبقيان من القاعدة الأساسية، فيحتفظ صف بأحجام مختلطة على سطر واحد بخط قاعدة مشترك.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## نص أو فتحة

`text` المسار النصي العادي: يُهرَّب ويُكتب داخل الغلاف، فتدخل سلسلة ترجمة أو اسم مستخدم دون تحليل ترميز. والفتحة الافتراضية المسار الغني: روابط، وأيقونات، ومقاطع عدة بتأكيدات مختلفة — ويحتفظ الغلاف بمطبوعه في الحالين، وهذا هو المقصود كله من وجود مكوّن تسمية واحد.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

الرابط في الكتلة الثانية هو العنصر الغني المسموح الوحيد: فالورقة تلوّن المراسي بالتأكيد الأساسي وتسطّرها عند التحويم والتركيز، فرابط الموافقة تفاعلي بوضوح بلا CSS من المضيف. وفي Rust، الكتلة التي لها فتحة فقط بلا `text` تمرّر فراغاً بنمط `empty_vnode()` عبر فحص "غائب ولا موجود" نفسه — فيُرسم الغلاف حين يوجد محتوى.

## الحالة الفارغة

بلا `text` ولا محتوى فتحة لا يرسم المكوّن **شيئاً**: فترجع Vue‏ `null` من دالة عرضها ويعيد نظير Rust vnode فارغاً. وذلك بالقصد — ففتحة تسمية يملأها الأب شرطياً (بنمط `v-if`) لا تترك صندوقاً فارغاً ولا هامشاً شارداً ولا `<span>` بلا اسم ليحسبه التخطيط.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**الخصائص** — `Label`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

السلسلة الفارغة تُعدّ غائبة على الجانبين (تختبر Vue‏ `!!props.text`، وتختبر النسخة المطابقة `!text.is_empty()`)، فـ `text=""` وغياب `text` كلياً يتصرفان تصرفاً واحداً.

## إمكانية الوصول

- الغلاف `<span>`: ليس عنصر تسمية ولا قابلاً للتركيز. وهو لا يجعل مربّع اختيار أو مفتاحاً قابلاً للنقر، و**ليس** مرتبطاً بعنصر التحكم المجاور. فعنصر التحكم الذي يجب أن يسمّيه نصه يحتاج `<label>` حقيقياً (أو `aria-labelledby` خاصاً بك يشير إلى الغلاف) حول الغلاف أو بجانبه — وعناصر تحكم نظام التصميم تتولّى ذلك التوصيل في مكوّنها.
- فأبقِ النص المرئي اسم عنصر التحكم: فقرّاء الشاشة يقرأون النص داخل الغلاف بترتيب المستند، فرابط داخل موافقة يُوصل إليه ويُعلَن رابطاً بينما يُقرأ بقية الجملة نصاً.
- ولا تستخدم الغلاف لعنوان أو تسمية علامة معمارية: فهو لا يحمل دور عنوان، فالصفحة المبنية من تسميات وحدها بلا مخطط. استخدم عنواناً حقيقياً ودع المطبوع يتبع الصفحة.
- والحجم بصري وحده؛ فالدرجات الثلاث تُقرأ بأحجامها، فـ `sm` ما زالت اسماً كاملاً — لكن صف `sm` على سطح لمس يعطي هدف نقر أصغر لعنصر التحكم الذي يسمّيه. فاقرن `sm` بارتفاع صف كريم لا بعنصر تحكم صغير.

## المكوّنات ذات الصلة

- [HkInput](./input.md) — الحقل الذي تسميته `<label>` حقيقية، والتقابل مع ما لا يفعله هذا الغلاف.
- [HkIcon](./icon.md) — رمز يركب داخل فتحة تسمية.
- [HkKbd](./kbd.md) — تلميح الاختصار الذي يجلس في آخر الصفوف نفسها.
- [Tag](./tag.md) — حبّة، للرموز لا لنص التسمية.
