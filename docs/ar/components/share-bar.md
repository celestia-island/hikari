---
title: ShareBar شريط النسب
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar شريط النسب

`HkShareBar` شريط نسب أفقي: تسمية صف، ومسار بملء عرضه `value / total`، وتعليق هو القيمة الخام إلا أن تمرّر نصاً منسَّقاً مسبقاً. وهو صف "X من Y" في جدول استخدام، أو لوحة حصة، أو أي قائمة تفصيل — الشكل الذي يجيب عن "كم من الكل هذا السطر".

- والنسبة المئوية هي الشيء الوحيد الذي يرسمه الشريط: فـ `percentOverride` تضبطها مباشرةً (0–100) عندما يكون الرقم الذي يحمله المضيف حصة أصلاً؛ وإلا فهي `value / total`، و`total` غير الموجبة تُقرأ 0.
- والكمية المحدودة المرسومة شريطاً بتسمية وحالة هي [HkProgressBar](./progress-bar.md)؛ وشريط النسب دائماً سطر واحد من مقارنة.
- والرقم الواحد بلا مجموع ينتمي إلى [HkRollingNumber](./rolling-number.md) أو [HkPrice](./price.md)؛ فالشريط موجود ليُقرأ إزاء جيرانه.

## الاستيراد

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Vue غير متحكَّم به وبلا حالة: فكل رقم مشتق من الخصائص في كل عرض، فـ `value` متغيّرة تعيد رسم الملء ببساطة. وشكل Rust يشتقّ الهندسة نفسها من الخصائص نفسها.

## الحصة من المجموع

`value` البسط، و`total` المقام، وعرض الملء النسبة المقيَّدة مع الإبقاء على الكسر (`1 / 3` يملأ `33.333…%` لا `33%`) — فالورقة تحرّك العرض، فقيمة مدوَّرة كانت ستُخرج الملء عن التعليق بمرئي. والتعليق هو `value` الخام عبر `toLocaleString()`، ومن هنا التجميع في `8,231`.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## التعليقات واللون

`caption` نص منسَّق مسبقاً ويغلب الرقم الخام، وهو ما يريده جدول استخدام يعرض `41%` بدل `8,231`. و`color` ترسم الملء بأي لون CSS بدل الأساسي في الورقة؛ فاتركها لتحفظ حبر السمة. وكلتاهما عرض فقط — فالإعلان يستخدم التسمية والحصة العشرية الواحدة دائماً.

ويرسم نظير Rust رقم التعليق الاحتياطي بالصيغة المجمَّعة en-US، لأن الـ crate لا جدول لغة يستشيره؛ ومضيف Vue بلا لغة يطبع الأرقام نفسها.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## تجاوز النسبة المئوية

تتجاوز `percentOverride` القسمة كلياً وتُقيَّد في 0–100: فاستخدمها عندما يحمل المضيف حصة أصلاً (`41.2`) ولا يكون زوج `value` / `total` الخام الرقم الذي يجب أن يرسمه الشريط. وتجاوز سالب أو فوق 100 يُقيَّد بدل الرسم خارج المسار.

ويوسّع نظير Rust الشريط بمسار نسخ اختياري (`on_copy`): فتمرير معالج يحوّل الصف سطح تنشيط يُطلق بنص الشريط نفسه الذي يمكن الوصول إليه عند النقر أو Enter أو Space. وشريط Vue لا يملك أداة نسخ، فلا توأم للخاصية في Vue.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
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
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**الخصائص** — `ShareBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## إمكانية الوصول

- الجذر `role="img"` بـ `aria-label="<label>: <share>%"`، بخانة عشرية واحدة (`glm-5.2: 41.2%`)، فيُعلَن الشريط رقماً واحداً لا ثلاث spans شارية.
- وتسمية الصف نص عادي بـ `title`، فتبقى التسمية المقتطعة مقروءة عند التحويم؛ والتعليق نص خفيض بأرقام جدولية.
- ولا شيء في العقدة المعتمدة قابل للتركيز ولا يُطلق حدث، فالشريط لا يضيف محطة إلى ترتيب التبويب.
- وامتداد `on_copy` في Rust يبدّل الدور إلى `button` ويضيف `tabindex="0"`: فيجيب الصف Enter وSpace، والحمولة التي يُطلقها هي السلسلة نفسها التي في `aria-label`، فعقد النسخ لا ينحرف عن الإعلان أبداً. فاستخدمه فقط حيث يُقصد أن يكون الصف قابلاً للتنشيط.
- واللون زخرفي: فالحصة في النص، ولا تُنقل بالملء وحده أبداً.

## المكوّنات ذات الصلة

- [HkRollingNumber](./rolling-number.md) — قراءة حيّة تتدحرج أرقامها عندما تتغيّر القيمة.
- [HkPrice](./price.md) — مبلغ واحد، منسَّق بدقة عملته.
- [HkProgressBar](./progress-bar.md) — كمية محدودة معنونة بدلالات حالتها.
- [Comment](./comment.md) — كتلة التعليق للنص بجانب صف تفصيل.
