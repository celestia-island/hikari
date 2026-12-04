---
title: AddTile رصيف الإضافة
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile رصيف الإضافة

`HkAddTile` هو الرصيف المتقطّع الإطار الذي يدعو إلى إجراء — الحالة الفارغة لقائمة أو لوحة، وصف "أضف واحداً آخر" في آخر قائمة، ومنطقة الإفلات للملفات. وهو عنصر واحد بثلاثة أشكال: الكتلة الموسّطة (الافتراضية)، والصف النحيف `compact`، ومنطقة `droppable` التي تقبل سحب الملفات أيضاً.

- الإجراء الأساسي في الصفحة هو [Button](./button.md) أو [HkFab](./fab.md)؛ أما رصيف الإضافة فلتنمية المحتوى الموجود على الشاشة بالفعل.
- لقائمة فيها عدة أشياء تُضاف، استخدم زراً بقائمة؛ فالرصيف يحمل إجراءً واحداً.

## الاستيراد

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

يُشحَن هذا المكوّن في مكتبة Vue وحدها؛ ولا نظير له في Rust.

## الحالة الفارغة

الرصيف الافتراضي كتلة موسّطة — الرمز فوق التسمية — والرصيف كله هدف النقر. و`disabled` يوقفه كلياً.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## نهاية القائمة

يحوّل `compact` الرصيف إلى صف نحيف محاذى للبداية يُقرأ كالعضو الأخير في قائمة، لا كزر يطفو تحتها.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## التفاعل

يُطلَق `click` من الرصيف كله. والمثال يضيف صفاً عند كل ضغطة.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## منطقة الإفلات

يقبل `droppable` سحب الملفات: فيكتسب الرصيف غمر السحب فوقه ما دامت الملفات فوقه، والإفلات بملف واحد على الأقل يُطلق `drop-files` مع `File[]` والحدث الأصلي. والإفلاتات بغير الملفات تُتجاهل، فالحدث يحمل دائماً ملفاً واحداً على الأقل. والمضيف يقرّر ماذا تعني الملفات. ولاحظ اسم المعالج: الحدث معلَن باسم `drop-files`، فخاصيته في TSX هي `onDrop-files`.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## إمكانية الوصول

- الرصيف عنصر `<button type="button">` حقيقي: فهو قابل للتركيز ويستجيب لـ Enter وSpace؛ والتسمية هي اسمه الميسَّر.
- الرصيف المعطّل يرفض السحب كما يرفض النقر — فلا يلغي `dragover` أبداً، فيحظر المتصفح الإفلات.
- يأخذ `icon` مكوّناً (بنمط lucide)؛ وفتحة `icon` تستبدل الرمز الافتراضي بأي عقدة قابلة للرسم.

## المكوّنات ذات الصلة

- [Button](./button.md) — إجراء غير مرتبط بقائمة.
- [HkFab](./fab.md) — إجراء "الإنشاء" على مستوى الصفحة.
