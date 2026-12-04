---
title: Textarea منطقة نص
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea منطقة نص

`HkTextarea` هو المحرر متعدد الأسطر المستقل: `<textarea>` أصلي في غلاف رقيق، بعدد أسطر، وتمدّد تلقائي اختياري، وسقف `maxLength` أصلي، وسطر `count / max` تحته. ولا يحمل تسمية ولا زوائد ولا سطر رسالة — فذلك المظهر يخصّ فرع منطقة النص في [HkInput](./input.md).

- لتسمية أو زائدة أو سطر خطأ، استخدم [HkInput](./input.md) بـ `type="textarea"`.
- لإدخال من سطر واحد، استخدم [HkInput](./input.md).
- ولنثر طويل يجب أن يُعدّ محارفه مقابل حدّ معلن، فهذا هو المكوّن: `showCount` مع `maxLength`.

## الاستيراد

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Textarea(TextareaProps { … })`. وقيمة `rows` الافتراضية فيه 4 — وفرع منطقة النص في `HkInput` يرجع إلى 3 — فيبدأ المحرر المستقل أعلى بصف واحد من المتغيّر المؤطَّر.

## الأسطر والتمدّد التلقائي

يضبط `rows` الارتفاع المرئي؛ ويترك `autoGrow` المحرر ينمو مع محتواه. وفي Vue يُقاس الارتفاع بعد كل إدخال وعند تغيّر العرض (`scrollHeight` عبر `ResizeObserver`)؛ ونظير Rust لا يستطيع إلا تشغيل وجه التمدّد التلقائي في الورقة (`resize: none; overflow: hidden`)، فالمضيف الذي يريد حقلاً ينمو يثبّت الارتفاع بنفسه.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## العدّاد والحد

مع `maxLength` و`showCount` يرسم الغلاف `count / max` تحت المحرر، ويصير العدّ أحمر بمجرد أن تتجاوز القيمة الحدّ. والعدّ هو `String.length` للقيمة في الشكلين — أي وحدات شيفرة UTF-16، فمحرف نجمي مثل إيموجي يُعدّ 2.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

## التعطيل

المحرر المعطَّل معتَّم ولا يمكن تركيزه ولا تحريره، لكن نصه يبقى مقروءاً وقابلاً للتحديد؛ ويحمل الغلاف علامة `hk-textarea-disabled` التي تعتمد عليها الورقة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `Textarea`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## إمكانية الوصول

- المحرر `<textarea>` أصلي، فيأخذ التركيز بـ Tab ويقبل كل اختصارات النص في المنصّة. و`value` الخاصة به تركب سمة `value` للعنصر في الشكلين، فتقرار التقنيات المساعِدة ما سلّمه المضيف.
- ولا يرسم هذا المكوّن تسمية، فأعطه اسماً من المضيف: `<label>` بجانبه (بـ `for` و`id` مطابق)، أو `ariaLabel` على العنصر — ومرّر `label` عبر [HkInput](./input.md) عندما تنتمي التسمية إلى مظهر الصندوق.
- والعدّاد نص عادي في `div` شقيق، لا منطقة حيّة: فلا شيء يُعلَن أثناء الكتابة، وهذا يمنع لصقاً طويلاً من المقاطعة. فأعلن الحد بنفسك إن كان سقفاً صلباً يهمّ.
- وشريط التمرير الأصلي محفوظ بالقصد — فمؤشر كتابة حيّ وتركيب IME وتحديد بالسحب تحتاج ممرّر المتصفح نفسه.

## المكوّنات ذات الصلة

- [HkInput](./input.md) — الحقل المؤطَّر، بـ `type="textarea"` لمحرر متعدد الأسطر بتسمية.
- [HkSearchInput](./search-input.md) — حقل البحث من سطر واحد.
- [HkOtpInput](./otp-input.md) — الحقل الآخر الذي ينشر حافة اكتمال.
