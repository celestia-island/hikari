---
title: IconChip حبّة أيقونة
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip حبّة أيقونة

`HkIconChip` هي حبّة الأيقونة البادئة المعتمدة: مربّع صغير مستدير الحواف مصبوغ بصبغة 12% من لون نبرة، وبالنبرة نفسها حبراً للرمز. وهي التشريح الذي كان يُنسخ ويُلصق كأنماط سطرية في صفوف السجلات وترويسات البطاقات وأشرطة الإحصاءات — والآن مكوّن واحد ولوحة واحدة. والحبّة زخرفية بالعقد: فجذرها `aria-hidden="true"`، فعلى النص المجاور أن يحمل معنى الرمز.

- ولوحة النبرات هي لوحة بطاقة الإحصاء (`primary` / `info` / `success` / `warning` / `error` / `muted`)، فحبّة داخل بطاقة إحصاء تطابق دائماً لون صحة تلك البطاقة.
- وعندما يكون الرمز *هو* الإجراء، فعنصر التحكم هو [HkIconButton](./icon-button.md)؛ فالحبّة لا تستقبل التركيز ولا تُطلق حدثاً أبداً.
- والرمز الذي يحتاج اسمه الذي يمكن الوصول إليه ينتمي إلى عنصر تحكم مسمّى لا إلى الحبّة: فالحبّة متخطّاة من التقنيات المساعِدة بالقصد.

## الاستيراد

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## النبرات

ست نبرات، و`primary` افتراضياً. والنبرة تدفع القناتين معاً: فالخلفية غسيل 12% من لون النبرة والرمز مرسوم بذلك اللون، فلا تُقرأ الحبّة أبداً كصندوق رمادي بعلامة ملوّنة. وخاصية `icon` في Vue تأخذ مكوّناً (تصدير من lucide)؛ وخاصية Rust هي `MdiIcon` مرمّزة.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## الأحجام

درجتان للصندوق: `md` (الافتراضية) مربّع 28px برمز 15px، و`sm` مربّع 24px برمز 13px — الدرجة التي تتّسع داخل صف جدول كثيف. والرمز يقايسه المكوّن لا المستدعي، فتبقى الدرجتان متناسبتين.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**الخصائص** — `IconChip`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## إمكانية الوصول

- يحمل جذر الحبّة `aria-hidden="true"`، فالرمز لا يصل أبداً إلى شجرة إمكانية الوصول كصورة بلا اسم. والنص المجاور — عنوان الصف، أو تسمية البطاقة — هو ما يسمّي الشيء.
- ولا شيء داخل الحبّة قابل للتركيز والحبّة لا تُطلق أحداثاً، فلا تضيف محطة إلى ترتيب التبويب ولا تسرق نقرة من صفها أبداً.
- والنبرة قناة لونية فقط: لا ترمّز نصاً للتقنيات المساعِدة. وعندما يجب إعلان حالة، فضع الكلمات في النص المجاور لا في حبر الحبّة.

## المكوّنات ذات الصلة

- [HkIconButton](./icon-button.md) — النظير القابل للنقر عندما يكون الرمز نفسه الإجراء.
- [HkStatusRow](./status-row.md) — الصف الذي يركّب حبّة في خانته البادئة ويظلّلها بنبرة الصف نفسها.
- [HkStatusPill](./status-pill.md) — قراءة الصحة المضغوطة، عندما تحتاج الحالة نقطة وكلمات لا أيقونة.
