---
title: ترويسة صفحة
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader ترويسة صفحة

`HkPageHeader` ترويسة الهيكل المشتركة داخل الصفحة لصفحات الإدارة والخوادم الخلفية: عنوان `h1` كبير بعنوان فرعي ومقدّمة وزيادة عنوان اختيارية على اليسار، وصف أدوات محاذى لليمين في فتحة `actions`. **الصفحات تملك إجراءاتها** — فشريط التطبيق الأعلى يحمل الهوية والتنقّل وحده، وهذا النطاق يحمل أدوات الصفحة نفسها. ولا تحمل الترويسة أيقونة مقدَّمة: فالأيقونة تنتمي إلى `SectionCard` وترويسات الأقسام، لا إلى عنوان الصفحة أبداً.

- اطلبها أعلى كل صفحة إدارة فرعية كي يبقى التشريح واحداً في الكونسول كله: عنوان واحد، وعنوان فرعي اختياري واحد، ومجموعة أدوات واحدة.
- وصيغة `dense` هي الشكل المضغوط للصفحات التي لديها سلفاً زخرفة كثيرة فوق المحتوى.
- وصفحة قائمة تُركّب ترويسة سلفاً هي [AdminTablePage](./admin-table-page.md)؛ وشريط عنوان الحوار للحوار نفسه.

## الاستيراد

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

الصيغة في Rust دالة عادية، `PageHeader(PageHeaderProps { … })`. و`title` خاصية مطلوبة في Vue وسلسلة `String` عادية (افتراضياً `""`) في Rust، لأن ماكرو الخصائص يجعل كل حقل تامّاً؛ وداخل `rsx!` يجوز إغفال كل خاصية أخرى.

## العنوان والعنوان الفرعي وصيغة `dense`

العنوان `h1.hk-page-header-title` حقيقي يحمل نص العنوان في `span.hk-page-header-title-text`، وفتحة `lead` تركَب **قبل** النص (إمكانية رجوع عادةً) مع بقائها داخل العنوان كي تنجو دلالات العنوان. وافتتاح الصفحة لا يتكوّن إلا من العنوان وعنوان فرعي اختياري: فالأيقونة تنتمي إلى ترويسة القسم، لا إلى عنوان الصفحة أبداً.

و`subtitle` فقرة `p` تحت العنوان، تُرسم فقط حين تكون غير فارغة. و`dense` يُلحق `hk-page-header-dense` — عنوان أصغر بتباعد أضيق — وهو الصيغة الوحيدة.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### الاختلاف الوحيد في DOM

**[D]** span العنوان في Rust يحمل `title="{title}"`، فيبقى عنوان تقتطعه الورقة (`text-overflow: ellipsis; white-space: nowrap`) بالغاً عند التحويم. وVue يشحن القصّ نفسه بـ **لا** تلميح. وذلك التلميح هو اختلاف DOM الوحيد في المكوّن، وهو عن قصد — وترويسة النظير تسجّله بوصفه `[D]`.

## صف الإجراءات والمقدّمة وزيادة العنوان

`actions` مجموعة الأدوات المحاذاة لليمين: أزرار ومشغّل فائض وقراءة عدّ الصفحة الخاصة. وهي تُرسم فقط حين تحمل الفتحة محتوى، فمجموعة مُسقَطة بـ `v-if` لا تترك نطاقاً فارغاً. وفي Vue الفحص `slots.actions` (فيظهر الغلاف لفتحة مقدَّمة لكنها فارغة)؛ وفي Rust عقدة فارغة — الافتراضي `Element` أو جزء فارغ أو نص فارغ — تُعدّ **غائبة**، لأن vnode لا يميّز "فتحة مقدَّمة لكن فارغة" من "لا فتحة".

و`titleExtra` يجلس بعد نص العنوان داخل `h1`: حبّات مضمَّنة، أو شعار حالة، أو معرّف أحاديّ السعة. و`lead` عنصر التحكّم الرائد الموصوف أعلاه. وكلاهما `Option<Element>` على جانب Rust للسبب نفسه الذي في `actions`.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## صنف التساقط

و`class` على جانب Rust يُلحق **أخيراً**، بعد الصنف الأساسي ومعدّل dense — أما Vue فيدمج صنف التساقط بنفسه. وتلك هي منفذ الفرار لتباعد ترويسة واحدة على نحو مختلف دون تفريع الورقة.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            dense: false,
            class: "members-header".to_string(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `PageHeader`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding at the start of the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## إمكانية الوصول

- العنوان `h1` حقيقي، فكل صفحة تركّب هذه الترويسة لها عنوان أعلى واحد بالضبط — وتلك هي المساهمة الرئيسة للمكوّن في إمكانية الوصول، ولهذا تكون `title` مطلوبة في Vue.
- و`lead` و`titleExtra` يجلسان **داخل** `h1`، فزر رجوع يوضع في `lead` يصير جزءاً من المحتوى النصي للعنوان. فأعطِ ذلك العنصر `aria-label` (كما يفعل المثال) وأبقِ نصه المرئي خارج تدفّق العنوان.
- وغلاف `actions` لا يُرسم إلا حين تحتوي الفتحة محتوى، فصف أدوات فارغ لا يُنشئ منطقة بلا تسمية ولا موقف تبويب شارداً.
- و`subtitle` فقرة `p` لا عنواناً ثانياً — فالصفحة التي تحتاج `h2` تحت العنوان تكتبه في الجسم.

## المكوّنات ذات الصلة

- [AdminTablePage](./admin-table-page.md) — صفحة القائمة التي تركّب هذه الترويسة وقراءة عدّها وحالات الجسم الثلاث في وحدة واحدة.
