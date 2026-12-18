---
title: ترقيم الصفحات
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# ترقيم الصفحات

`HkPagination` هو شريط ترقيم الصفحات: سهمَي السابق/التالي، سلسلة الصفحات المطوية (الصفحة الأولى، نافذة حول الحالية، الأخيرة، علامة حذف عند كل مقطع مطوي)، بالإضافة إلى عدّاد الإجمالي ومحدّد حجم الصفحة الاختياريين. وُجد ليتوقف قوائم مقسّمة إلى صفحات عن استعارة ذيل «حمّل المزيد» حين يعرف المُنتِج عدد الصفحات مسبقًا، ولكي تُظهر كل صفحة قائمة الشكل ذاته للمُرقّم.

- هذا مكوّن **مُتحكَّم** ولا يخزّن شيئًا: `page` يدخل وكل طلب يخرج كما هو عبر `update:page` (وحدث `change`) — بلا مقاصّ ولا نسخة محلية. القيمة يملكها المُضيف؛ مُضيف يتجاهل الطلب يحتفظ بصفحته.
- `pageCount` قسمة المُضيف نفسه، ولا تُشتق هنا أبدًا: مُنتِج يعرف حجم النافذة والإجمالي يحسب صفحاته ويرسل العدد. الشريط يرسم ما قيل له.
- لقائمة طولها مجهول فعلًا (تدفق، ذيل ينمو) استخدم [LoadMore](./load-more.md) — المُرقّم يحتاج عدد صفحات موثوقًا.

## الاستيراد

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

الشكل Rust دالة عادية `Pagination(PaginationProps { … })`؛ داخل `rsx!` الشكل العنصري `Pagination { … }` وكل خاصية ما عدا `page` / `page_count` يمكن إسقاطها. زوج `update:page` + `change` في Vue هو هناك `on_page_change` وحيد، والسلسلة `size` هي عدّاد `PaginationSize` — `Small` و`Medium` (الافتراضي) و`Large`.

## سلسلة الصفحات المطوية

تُظهر السلسلة الصفحة 1، نافذة بعرض `siblings` حول الحالية، الصفحة `pageCount`، وعلامة `…` عند كل موضع طُوي فيه مقطع صفحات غير مُدرَجة. المرساة تحمل الحافتَين دائمًا: صفحة نافذة هي الحافة نفسها فهي المرساة ذاتها، والمربع لا يُرسم مرتين أبدًا. `siblings` افتراضه `1`، فيبقي خمسة مربعات وسهمين في سلسلة طويلة — الشكل الذي يعدّه المستخدم بنظرة. `pageCount` متدهور (`<= 1`) يرسم مربع الصفحة الأولى وحده بلا حذف.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## عدّاد الإجمالي ومحدّد الحجم

`showTotal` يرسم السطر المترجم «البداية–النهاية من الإجمالي» ويحتاج `total` و`pageSize` معًا — غياب أيٍّ منهما يُسقط السطر بدل طباعة مقام مُخمَّن. `showSizer` يرسم `<select>` الحجم بالقائمة الافتراضية التاريخية (`10 / 20 / 50 / 100`) زائد حجم المُضيف حين يخلو القائمة؛ اختيارٌ ما يُصدر `update:pageSize` + `sizeChange`، ومن يعيد حساب `pageCount` هو **المُضيف** (الشريط لا يعيد القسمة ولا المقاصّ أبدًا).

## وصله بصفحة

الشريط يبلّغ النية، وملكية البيانات للصفحة: احفظ `page` في ref (أو نموذج بيانات surface)، أعد الاستعلام عند `change`، وارسم النافذة المُعادة. `disabled` يرفض كل عنصر تحكم في الشريط — الأسهم والمربعات والمحدّد — لقطةٍ لا يجوز أن يتنقل.

## إتاحة الوصول

- الشريط معلم `<nav>` مع `aria-label` («ترقيم الصفحات»)، فيسمّيه قارئ الشاشة ويستطيع المستخدم القفز بين شرائط مستند طويل.
- المربع الحالي يحمل `aria-current="page"` — الحالة يعلنها الزر نفسه لا غلاف خارجي.
- السهمان زران حقيقيان بـ`aria-label` مترجم («الصفحة السابقة» / «الصفحة التالية») ويرسمان `disabled` عند طرفيهما؛ السهم المعطَّل يخرج من ترتيب Tab بدل أن يُعلَن معطلًا.
- علامات `…` هي spans بـ`aria-hidden`: الصفحات المطوية ليست عناصر تحكم قابلة للوصول، وعلامة الحذف ليست زرًا — إعلانها يعني الإيحاء بفعلٍ غير موجود.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**الخصائص** — `Pagination`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## مكوّنات ذات صلة
