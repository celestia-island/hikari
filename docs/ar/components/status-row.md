---
title: StatusRow صف الحالة
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow صف الحالة

`HkStatusRow` هو صف "شيء وحالته" المعتمد في العائلة: سكة حالة بعرض 3px على الحافة اليسرى، وحبّة أيقونة، وعنوان تحته سطر حالة اختياري مكدَّس، وإجراء ختامي اختياري. وتشريح واحد يخدم كل سرد للأعضاء أو الخدمات أو بنود قائمة التثبيت، فيُقرأ سجل أعضاء معالج التسجيل ولوحة خدمات سطح المكتب بالطريقة نفسها.

- و`tone` محور الحالة الوحيد في الصف — `neutral`، و`info`، و`success`، و`warning`، و`error`. فالمضيف يربط حالات نطاقه بنبرة؛ والصف لا يخمّن نبرة أبداً.
- و`absent` المتغيّر الهادئ: حافة متقطّعة وشفافية مخفَّضة لمدخل متوقَّع وغير موجود.
- وعندما تُحتاج حياة خدمة وحدها، فذلك [HkStatusPill](./status-pill.md)؛ والصف للحالة التي تحتاج أيضاً اسماً ونثراً وربما زراً.

## الاستيراد

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## النبرات

خمس نبرات، و`neutral` افتراضياً. فالسكة والإطار وغسيل الحبّة كلها يقودها المُحدِّد من صنف النبرة، فلا تختلف القنوات الثلاث أبداً. وتتحقّق `HkStatusRow` في Vue من النبرة مقابل تلك السلاسل الخمس بالضبط؛ وتعداد Rust يرفض أي شيء آخر بدل أن يحوّله قسراً.

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## المتن وفتحة الإضافة والإجراء

`title` سطر العنوان ويُرسم دائماً؛ و`status` سطر النثر تحته ولا يُرسم إلا وهو غير فارغ (والسلسلة البيضاء وحدها تُعدّ محتوى، تماماً كفحص الصدق في Vue). وتستقرّ فتحة `extra` داخل المتن بعد سطر الحالة، وتحصل فتحة `action` على صندوقها الختامي الخاص — ولا يظهر إلا حين تمرّر شيئاً لها فعلاً.

ويأخذ نظير Rust الفتحات الثلاث كلها كخصائص `Option<Element>`: فـ Vue تبوّب غلاف الإجراء على عائد فتحة `action` بعقدة، والنسخة المطابقة تبوّبه على وجود الخاصية — وهو السؤال نفسه موجَّهاً إلى المضيف.

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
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
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `StatusRow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## إمكانية الوصول

- الصف `div` بلا دور مجموعة: فهو بطاقة بصرية، وترتيب القراءة هو ترتيب DOM — أيقونة، وعنوان، وحالة، وإضافة، وإجراء. ولا شيء فيه يُعلَن عنواناً، فالمضيف الذي يسرد صفوفاً كثيرة ينبغي أن يضع عنواناً حقيقياً فوق القائمة.
- وحبّة الأيقونة زخرفية (`aria-hidden`)، فالعنوان هو ما يسمّي المدخل. وفتحة `action` الجزء الوحيد القابل للتركيز في الصف افتراضياً — فمرّر عنصر تحكم باسمه الذي يمكن الوصول إليه.
- والنبرة لون فقط: فالكلمات في `status` هي ما يقرؤه مستخدم قارئ الشاشة ليعرف الحالة. فلا تدع النبرة أبداً الناقل الوحيد لـ "failed" أو "warning".
- و`absent` تهدئة بصرية (حافة متقطّعة، وشفافية مخفَّضة). وهي لا تخفي الصف من التقنيات المساعِدة، فأبقِ سطر `status` أميناً بشأن سبب غياب المدخل.

## المكوّنات ذات الصلة

- [HkStatusPill](./status-pill.md) — قراءة الصحة السطرية لخدمة واحدة.
- [HkIconChip](./icon-chip.md) — الحبّة المركَّبة في خانة هذا الصف البادئة.
- [HkIconButton](./icon-button.md) — المحتوى المعتاد لفتحة `action` الختامية.
