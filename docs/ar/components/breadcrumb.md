---
title: مسار التنقّل
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb مسار التنقّل

`HkBreadcrumb` هو المسار في أعلى الصفحة: قائمة تسميات يكون كل عنصر فيها غير الأخير رابطاً صاعداً في الهرمية، ويسمّي آخرها الصفحة التي عليها القارئ. وهو يرسم `<nav>` يغلّف قائمة مرتَّبة، فيكون المسار علامة معمارية ويكون العمق في الترميز لا في التخطيط وحده.

- يصف المسار موضعاً في هرمية — مساحة عمل، ثم مجموعة، ثم سجل. أما كومة الطبقات المفتوحة، فالشريط الذي يسرد سلسلة النوافذ هو [ModalBreadcrumb](./modal-breadcrumb.md)، لا هذا المكوّن.
- وداخل صفحة لها أصلاً لوحات نظيرة عدة، فالتبديل بينها شريط تبويبات لا مسار: ففتات المسار يشير إلى سلف، والتبويب إلى شقيق.
- وهذه الصفحة في Vue وحدها. فـ crate الخاص بـ Rust لا يشحن نظيراً لـ `HkBreadcrumb`؛ و`Breadcrumb` عنده مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير)، موثَّق في [Breadcrumb (Rust)](./breadcrumb-rust.md)، وليس ترجمةً لهذا.

## الاستيراد

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## العناصر

`items` مطلوبة: مصفوفة من `{ label, to? }`. والعنصر بلا `to` يُرسم `<span>` بدل `<a>`، فيستطيع مسار أن يسمّي مستوى وسطاً ليس له صفحة خاصة به دون أن يتظاهر بأنه رابط — ولا تعطي الورقة مؤشر اليد ولا ملء التحويم ولا تغذية الضغط إلا لفتات المسار الرابط فعلاً (`&[href]`)، فلا يُقرأ span ميت أبداً كرابط مكسور.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## الأحجام

تختار `size` درجة من ثلاث — `sm`، و`md` (الافتراضية)، و`lg` — تضبط معاً حجم الخط والفراغ بين فتات المسار والتباعد الداخلي للفتات وحجم السهم. وتغيّر الحجم المقياس وحده؛ فالبنية وترتيب العناصر متطابقة في الثلاث، ولا قاعدة `md` منفصلة لأن `md` *هي* الإيقاع الأساسي.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## الفتات الحالي والفاصل

العنصر الأخير هو الحالي: فترفعه الورقة إلى لون النص الأساسي، وتعطيه وزناً متوسطاً وتوهّجاً ناعماً، وتجعله غير تفاعلي (بلا أحداث مؤشر) حتى وهو يحمل `to`. فالمسار يستطيع بالتالي كتابة مدخله الأخير تماماً كغيره؛ فيُقرأ كالصفحة لا كرابط.

و`separator` معلنة كخاصية نصية، لكن المكوّن لا يقرأها أبداً: فالسهم بين فتات المسار ترميز ثابت من lucide، يُرسم بين كل زوج ويُنعكس تحت `[dir="rtl"]`. فتمرير سلسلة لا يغيّر شيئاً، وفاصل مختلف ببساطة غير متاح عبر هذا المكوّن — فغلّف المسار، أو ارسم قائمتك، عندما يجب أن يختلف الفاصل.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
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
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

كلا المسارين أعلاه يرسمان السهم نفسه: فقيمة `separator` لا تُستعمل.

## إمكانية الوصول

- الجذر `<nav>`، وهي علامة معمارية مسمّاة من جدول ترجمة المكتبة (`hikari::breadcrumb.label`، أي "Breadcrumb"). والاسم غير قابل للضبط لكل نسخة، فمستند فيه مسارات عدة يحصل على علامات معمارية عدة بالاسم نفسه.
- والعناصر قائمة مرتَّبة، فالعمق متاح للتقنيات المساعِدة بدل أن تُستنبط من الأسهم.
- والفتات الحالي `<span>` لا رابطاً، ولا يحمل `aria-current`. فيُقرأ كتسمية عادية: ولا شيء يخبر مستخدم قارئ الشاشة أن هذا الفتات يسمّي صفحته. وعندما يهمّ ذلك التمييز، سمِّ الصفحة في العنوان المحيط أيضاً.
- وروابط الفتات وحدها قابلة للتركيز، وتنفّذ الورقة حلقة التركيز المزدوجة في المكتبة لـ `:focus-visible`. والأسهم رموز زخرفية ولا تضيف محطة تركيز.
- والقائمة تلتفّ (`flex-wrap`)، فيبقى المسار الطويل مقروءاً في عمود ضيّق بدل أن يفيض؛ والمسار الملتفّ يُقرأ بالترتيب نفسه، من أعلى إلى أسفل.

## المكوّنات ذات الصلة

- [NavItem](./nav-item.md) — صف وجهة واحد؛ التنقّل العمودي الذي يجلس عليه المسار عادةً.
- [NavSidebar](./nav-sidebar.md) — نطاق تنقّل كامل مبني من تلك الصفوف.
- [ModalBreadcrumb](./modal-breadcrumb.md) — الشريط المركزي الذي يسرد كومة نوافذ مفتوحة.
- [Sidebar](./sidebar.md) — اللوحة القابلة للتمرير للهرمية الطويلة، عندما يجب أن يُظهر المسار العمق لا مساراً واحداً.
