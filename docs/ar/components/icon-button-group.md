---
title: IconButtonGroup مجموعة أزرار أيقونات
icon: columns-3
component:
  layer: layer1
  group: buttons
  order: 30
  vue: HkIconButtonGroup
  rust: IconButtonGroup
---

# IconButtonGroup مجموعة أزرار أيقونات

`HkIconButtonGroup` هو العضو الأيقوني وحده في عائلة مجموعة الأزرار: صف من أزرار الأيقونات يشكّل عنصر تحكّم واحداً. وله ثلاثة أنماط تحدّد معنى المجموعة — `buttons`، وهو شريط إجراءات؛ و`single`، وهو مجموعة أزرار اختيار؛ و`multiple`، وهو مجموعة تبديل — وثلاث معالجات بصرية مستقلة عن المعنى: `track` (الافتراضية)، و`plain`، و`slider`.

- الإجراءات المستقلة التي لا تجمعها سوى صف واحد هي [HkIconButton](./icon-button.md) منفصلة، لكل منها إطارها وتباعدها. أما المجموعة فمحدِّد، أو شريط أدوات تنتمي أوامره إلى بعضها.
- للنسخة النصية من الشريط نفسه انظر عائلة التبويبات؛ فهذا المكوّن هو القواعد النحوية نفسها بلا عنونات.

## الاستيراد

```tsx
import { HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButtonGroup, IconButtonGroupMode, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, HkIconButtonGroupOption
```

## شريط إجراءات

في النمط الافتراضي `buttons` لا تحمل المجموعة أي تحديد: فكل ضغطة تُطلق `select` بمفتاح الخيار `key`. وكل عنصر يأخذ تلميحه من `label` الخاص به، وذلك النص هو أيضاً الاسم المفيد للزر الأيقوني — ولهذا هو مطلوب.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const actions: HkIconButtonGroupOption[] = [
  { key: "copy", label: "Copy", icon: <HkIcon name="Copy" size={20} /> },
  { key: "rename", label: "Rename", icon: <HkIcon name="Pencil" size={20} /> },
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
];

export default () => <HkIconButtonGroup options={actions} aria-label="File actions" />;
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("File actions".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("copy", MdiIcon::ContentCopy, "Copy"),
            HkIconButtonGroupOption::new("rename", MdiIcon::Pencil, "Rename"),
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
        ],
    }
}
```

## التحديد المفرد

مع `mode="single"` تكون المجموعة مجموعة أزرار اختيار: مفتاح نشط واحد، و`v-model` يحمله، والضغط على العنصر النشط أصلاً لا يفعل شيئاً. ومعالج `slider` يضع مقبضاً منزلقاً خلف العنصر النشط؛ وهو موجود في هذا النمط وحده.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={views} mode="single" variant="slider" modelValue="table" aria-label="View" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("View".to_string()),
        mode: IconButtonGroupMode::Single,
        variant: IconButtonGroupVariant::Slider,
        value: Some("table".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
            HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
            HkIconButtonGroupOption::new("timeline", MdiIcon::ViewColumn, "Timeline"),
        ],
    }
}
```

## التحديد المتعدد

مع `mode="multiple"` ينقلب كل عنصر مستقلاً و`v-model` هو مصفوفة المفاتيح النشطة؛ وينشر كل عنصر `aria-pressed`. وهنا اثنان من الثلاثة نشطان.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const marks: HkIconButtonGroupOption[] = [
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
  { key: "watch", label: "Watch", icon: <HkIcon name="Bell" size={20} /> },
  { key: "tag", label: "Label", icon: <HkIcon name="Tag" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={marks} mode="multiple" modelValue={["star", "watch"]} aria-label="Marks" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("Marks".to_string()),
        mode: IconButtonGroupMode::Multiple,
        values: vec!["star".to_string(), "watch".to_string()],
        options: vec![
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
            HkIconButtonGroupOption::new("watch", MdiIcon::Bell, "Watch"),
            HkIconButtonGroupOption::new("tag", MdiIcon::Tag, "Label"),
        ],
    }
}
```

## المعالجات والأحجام والعناصر المعطّلة

`track` هو الشريط المؤطَّر المغمور، و`plain` يُسقط الإطار ويتيح لكل عنصر أن يصبوغ حالته النشطة بنفسه، و`slider` يضيف المقبض. والأحجام الثلاثة — `sm`، و`md` (الافتراضي)، و`lg` — أطول بدرجة واحدة من زر الأيقونة. ويمكن أن يكون خيار واحد `disabled` بينما يبقى جيرانه أحياء؛ وخاصية `disabled` الخاصة بالمجموعة تقفل كل عنصر.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", alignItems: "flex-start" };
const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  {
    key: "timeline",
    label: "Timeline",
    icon: <HkIcon name="LayoutDashboard" size={20} />,
    disabled: true,
  },
];

export default () => (
  <div style={column}>
    <HkIconButtonGroup options={views} mode="single" variant="plain" modelValue="table" aria-label="View, plain" />
    <HkIconButtonGroup options={views} mode="single" variant="track" modelValue="board" aria-label="View, track" />
    <HkIconButtonGroup options={views} mode="single" variant="track" size="lg" modelValue="table" aria-label="View, large" />
    <HkIconButtonGroup options={views} mode="single" disabled aria-label="View, locked" />
  </div>
);
```

```hikari rust
let views = || {
    vec![
        HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
        HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
        HkIconButtonGroupOption {
            key: "timeline".to_string(),
            icon: MdiIcon::ViewColumn,
            label: "Timeline".to_string(),
            tooltip: None,
            disabled: true,
        },
    ]
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;align-items:flex-start",
        IconButtonGroup {
            aria_label: Some("View, plain".to_string()),
            mode: IconButtonGroupMode::Single,
            variant: IconButtonGroupVariant::Plain,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, track".to_string()),
            mode: IconButtonGroupMode::Single,
            value: Some("board".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, large".to_string()),
            mode: IconButtonGroupMode::Single,
            size: IconButtonGroupSize::Lg,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, locked".to_string()),
            mode: IconButtonGroupMode::Single,
            disabled: true,
            options: views(),
        }
    }
}
```

## التفاعل

`update:modelValue` يبلّغ عن القيمة التالية — سلسلة في نمط `single`، ومصفوفة في نمط `multiple` — ويُطلق `select` بعدها مباشرةً بالمفتاح الذي ضُغط. والمجموعة مُتحكَّم فيها: فالمضيف يملك القيمة. والمثال يبدّل العرض؛ ونظير Rust مُتحكَّم فيه بالطريقة نفسها (`value` / `values` مع `on_value_change`)، فلا مقتطف منفصل له هنا.

```hikari tsx
import { ref } from "vue";
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];
const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => {
  const view = ref("table");
  return (
    <div style={row}>
      <HkIconButtonGroup
        options={views}
        mode="single"
        variant="slider"
        modelValue={view.value}
        onUpdate:modelValue={(value) => {
          view.value = String(value);
        }}
        aria-label="View"
      />
      <span>Current view: {view.value}</span>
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
| `options` | `asPropType<HkIconButtonGroupOption[]>(Array)` | — | ✓ |
| `modelValue` | <code>[String, Array] as PropType&lt;string &#124; string[] &#124; null&gt;</code> | `null` | — |
| `mode` | <code>String as PropType&lt;"buttons" &#124; "single" &#124; "multiple"&gt;</code> | `"buttons"` | — |
| `variant` | <code>String as PropType&lt;"track" &#124; "plain" &#124; "slider"&gt;</code> | `"track"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `tooltipPlacement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `tooltipDelay` | `Number` | `300` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | <code>string &#124; string[]</code> |
| `select` | `string` |

### Rust

**الخصائص** — `IconButtonGroup`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `options` | `Vec<HkIconButtonGroupOption>` | `[]` | The items, in render order. |
| `value` | `Option<String>` | `None` | The active key — read in `single` mode only (`None` = nothing active). |
| `values` | `Vec<String>` | `[]` | The active keys — read in `multiple` mode only (empty = nothing active). |
| `mode` | `IconButtonGroupMode` | `IconButtonGroupMode::Buttons` | The semantic mode (radiogroup / toggle set / plain action strip). |
| `variant` | `IconButtonGroupVariant` | `IconButtonGroupVariant::Track` | The visual treatment, orthogonal to `mode`. |
| `size` | `IconButtonGroupSize` | `IconButtonGroupSize::Md` | The size step (also picks the glyph size). |
| `disabled` | `bool` | `false` | Kill the whole group: every item renders disabled and no click fires (Vue: `disabled`). |
| `tooltip_placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Where the per-item tooltip is anchored (Vue: `tooltipPlacement`). |
| `tooltip_delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds before the tooltip appears (Vue: `tooltipDelay`, 300 — the same default the mirrored `Tooltip` carries). |
| `aria_label` | `Option<String>` | `None` | The group's accessible name. |
| `class` | `String` | `""` | Extra class appended to the root class list (Vue: class fallthrough). |
| `on_select` | `Option<EventHandler<String>>` | `None` | An item was activated (or toggled). |
| `on_value_change` | `Option<EventHandler<IconButtonGroupValue>>` | `None` | The v-model ring: fires BEFORE `on_select`, with the value Vue's `update:modelValue` would carry for this mode. |

<!-- api:end -->

## إمكانية الوصول

- كل خيار يحتاج إلى `label`: فهو الاسم المفيد للزر الأيقوني ونص تلميحه الافتراضي. و`tooltip` فارغة على خيار تكبت التلميح، ولا تكبت الاسم أبداً.
- ينشر نمط `single` الخاصية `role="radiogroup"` و`aria-checked` على العناصر؛ وينشر `multiple` الخاصية `aria-pressed`.
- كل العناصر قابلة للتنقل بـ Tab في كل الأنماط — فلوحة المفاتيح تصل إلى كلٍّ منها، لكن المجموعة لا تطبّق tabindex متجولاً.

## المكوّنات ذات الصلة

- [HkIconButton](./icon-button.md) — زر الأيقونة المفرد الذي تُبنى منه المجموعة.
- [Button](./button.md) — الزر النصي في العائلة نفسها.
- [HkFab](./fab.md) — زر عائم سرعة اختياره شريط عمودي من إجراءات معنونة.
