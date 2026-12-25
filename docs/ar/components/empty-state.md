---
title: حالة فارغة
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState حالة فارغة

`HkEmptyState` هو لوحة "لا شيء هنا بعد": رمز، وعنوان اختياري، وسطر نص مساند، وفتحة إجراء واحدة، مُنسَّقة إما كبطاقة صفحة محدودة الحجم أو كمنطقة تمتد لتملأ مضيفها. والمكوّن نفسه يصيّر أيضاً صيغة التحميل من تلك اللوحة.

- قائمة تضيف عنصرها التالي من داخل المحتوى تريد [HkAddTile](./add-tile.md): بلاطة متقطّعة الإطار تُظهر أين يذهب الجديد، لا لوحة كاملة تشرح الغياب.
- منطقة صار شكلها معروفاً يملؤها [HkSkeleton](./skeleton.md) أثناء تحميلها؛ وحالة الفراغ لما يعود التحميل بلا شيء.
- انتظار يستحوذ على السطح كله هو [HkLoadingVeil](./loading-veil.md)، لا حالة فراغ مضبوطة على `loading`.

## الاستيراد

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## العنوان والوصف والإجراء

`title` و`description` هما سطرا النص؛ وكلاهما اختياري، والسلسلة الفارغة لا تصيّر شيئاً، فيجوز للمضيف تمرير قيمة لم يحسبها. وفتحة الإجراء تجلس دائماً تحتهما في صندوقها الخاص — [Button](./button.md)، أو رابط، أو زوج أزرار. وفي نظير Rust تكون الفتحة خاصية عنصر اسمها `action`، ويُصيَّر الصندوق حتى حين تكون الفتحة فارغة، تماماً كما في Vue. يُحفظ سطر جديد مكتوب في `description` كسطر جديد (معيار نصوص اللوحات يكتب الوصل بشرطة كسطر جديد)، لذا يجوز للمضيف تمرير نص توضيحي من عدة أسطر دون أن ينطوي في سطر واحد.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## الملاءمة والسطح

`fit` تختار الإطار: `page` (الافتراضية) بطاقة محدودة الحجم متمركزة لسطح القراءة المكتبي، أما `fill` فتمتد لتملأ حاوية المضيف، وهو ما يريده متن جدول أو لوح تبويب. و`overlay` هو الإطار الثالث: تموضع مطلق بـ `inset: 0` فوق أقرب سلف مُتموضع، فتتمركز الحالة في جذر الصفحة دون أن يجهّز الصفحة غلافاً خاصاً — الغلاف يضمن أن حالة فراغ كل صفحة فرعية تهبط متمركزة بهذه الطريقة. الطبقة شفافة للمؤشر — فالمحتوى تحتها يحتفظ باختبار الإصابة — بينما تُعاد شجرة البطاقة إلى `pointer-events: auto` ليبقى زر خانة الإجراء قابلاً للنقر؛ الهامش الداخلي يتبع مقياس العائلة (حد أدنى 24px وسقف عمود 56rem و12px على الهاتف). و`boxed` ترسم سطح المكوّن الخاص — خلفية وإطاراً وضبابية — وهي مطفأة افتراضياً لأن معظم المضيفين يأتون بها أصلاً؛ فحالة فراغ مؤطَّرة داخل بطاقة تُقرأ طبقة عنصر نائب متداخلة ثانية. يتمركز الطبقة العلوية مقارنة بأقرب سلف مُحدَّد الموضع (جذر الصفحة بـ `position: absolute; inset: 0` أو `relative` بصندوق محدد) وتلتقي بحد عرض نسخة page، لذا `boxed` + `overlay` ترسم بطاقة متمركزة؛ وبدون سلف محدد الموضع تمتد على كامل إطار العرض، فالمضيف الذي ينسى تحديد موضع الجذر يضع الحالة فوق هيكله. تتمركز الطبقة العلوية مقارنة بأقرب سلف مُحدَّد الموضع (جذر الصفحة بـ `position: absolute; inset: 0` أو `relative` بصندوق محدد) وتتبع قاعدة عرض نسخة page (كامل العرض ناقش هامش 12px على الهاتف، والحد نفسه على سطح المكتب)، لذا `boxed` + `overlay` ترسم بطاقة متمركزة؛ وبدون سلف محدد الموضع تمتد على كامل إطار العرض، فالمضيف الذي ينسى تحديد موضع الجذر يضع الحالة فوق هيكله.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## الأيقونة وصيغة التحميل

تحلّ فتحة الأيقونة محل رمز الحزمة الافتراضي بمقاس 48px؛ في Vue هي مكوّن أيقونة أو أي عقدة قابلة للتصيير تُمرَّر عبر الفتحة، وفي Rust هي خاصية العنصر `icon`. ومع `loading` تُسقط اللوحة الرمز والنص والإجراء كلياً ولا تُظهر إلا مؤشر دوّار متمركزاً، فتصير منطقة `status` مشغولة — وهو الشكل الذي يستخدمه المضيف أثناء إعادة جلب القائمة نفسها.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `EmptyState`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## إمكانية الوصول

- صيغة التحميل منطقة `status` بـ`aria-busy="true"` وسطر نص مخصّص لقارئ الشاشة ("Loading")، لأن منطقة حيّة بلا نص لا تعلن شيئاً حين يظهر المؤشر الدوّار.
- كل صيغة أخرى محتوى عادي: العنوان فقرة لا عنواناً، فأعطِ اللوحة عنواناً خاصاً بها في الصفحة المحيطة إن كان عليها أن تظهر في مخطّط تلك الصفحة.
- فتحة الإجراء محتوى عادي قابل للتركيز؛ فأبقِ فيها إجراءً رئيسياً واحداً بالضبط كي تُقرأ اللوحة خطوةً تالية واحدة.
- الرمز الافتراضي زخرفي ولا يحمل وسماً — فحين يحتاج الغياب إلى شرح، قله في `title` أو `description` لا في الأيقونة.

## المكوّنات ذات الصلة

- [HkSkeleton](./skeleton.md) — أشكال نائبة لمنطقة ما زالت تُحمَّل.
- [HkSpinner](./spinner.md) — مؤشر الانشغال الذي تُبنى عليه صيغة التحميل.
- [HkAddTile](./add-tile.md) — أداة "إضافة" داخل المحتوى للقوائم.
- [HkLoadingVeil](./loading-veil.md) — الطبقة الحاجبة لانتظار يشمل السطح كله.
- [Button](./button.md) — الساكن المعتاد لفتحة الإجراء.
- [HkAlert](./alert.md) — شريط الرسائل لحالة لا لغياب.
