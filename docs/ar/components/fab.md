---
title: Fab زر عائم
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab زر عائم

`HkFab` هو زر الإجراء العائم: زناد دائري مرتكز للإجراء الرئيسي الوحيد في سطح، مع اتصال سريع اختياري من إجراءات صغيرة موسومة تتفرّع منه. ويُحدَّد موضعه بـ CSS وحده — `positioning` و`corner` تختاران زاوية أقرب سلف ذي إحداثيات محدّدة (أو منفذ العرض)، و`offsetX` / `offsetY` تصقلان الإزاحات.

- إجراءات الصفحة العادية مكانها شريط أدواتها أو تذييلها [Button](./button.md)؛ والزر العائم محفوظ للإجراء الواحد المتاح من أي موضع على السطح.
- إجراء بأيقونة وحده داخل صف هو [HkIconButton](./icon-button.md)، وهو غير مرتكز ولا اتصال له.

## الاستيراد

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## المقاسات والمتغيّرات

ثلاثة مقاسات — `sm` و`md` (الافتراضي) و`lg` — وحبران: `glass`، السطح الشفاف الافتراضي، و`primary`، مملوءاً باللون الأساسي. وكل مسرح أدناه صندوق ذو إحداثيات محدّدة، فيرتكبز الزر العائم بالمسرح لا بالصفحة.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px" };
const stage: CSSProperties = {
  position: "relative",
  height: "180px",
  flex: "1 1 0",
  minWidth: "140px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="sm" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="lg" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" variant="primary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px",
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Sm }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string() }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Lg }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), variant: FabVariant::Primary }
        }
    }
}
```

## الزوايا والإزاحات

`corner` واحدة من `bottom-right` (الافتراضية) و`bottom-left` و`top-right` و`top-left`؛ و`offsetX` و`offsetY` أطوال CSS تُضاف إلى إزاحة الزاوية. ومع `positioning="fixed"` يكون المرتكز منفذ العرض لا السلف — وهو الخيار المعتاد لزر عائم على مستوى التطبيق، وغير معروض هنا لأنه سيترك المسرح.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Add" corner="bottom-left" />
    <HkFab icon="Pencil" aria-label="Compose" corner="top-right" offsetX="24px" offsetY="24px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), corner: FabCorner::BottomLeft }
        Fab {
            icon: Some(MdiIcon::Pencil),
            aria_label: "Compose".to_string(),
            corner: FabCorner::TopRight,
            offset_x: Some("24px".to_string()),
            offset_y: Some("24px".to_string()),
        }
    }
}
```

## الاتصال السريع

مع `actions` يقلب الزر الرئيسي اتصالاً: كل إجراء زر مصغّر برمز ووسم ظاهر، و`expandDirection` تقول في أي اتجاه تتفرّع (`up` افتراضياً). الضغط على الزر الرئيسي يُطلق `click` ثم `toggle` بحالة الفتح المطلوبة؛ والضغط على إجراء يشغّل `onClick` الخاص به ويغلق الاتصال. وEscape وضغطة مؤشر في الخارج يغلقانه أيضاً. وفي مثال Vue يُفتح الاتصال حين تضغط الزر.

نظير Rust لا يحفظ حالة خاصة به: `open` خاصية يقلبها المضيف من `on_open_change`، فاللقطة أدناه تُظهر الاتصال مفتوحاً.

```hikari tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const actions: HFabAction[] = [
  { key: "doc", label: "New document", icon: "FileText" },
  { key: "upload", label: "Upload", icon: "Upload" },
];
const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Create" actions={actions} corner="bottom-right" expandDirection="up" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab {
            icon: Some(MdiIcon::Plus),
            aria_label: "Create".to_string(),
            corner: FabCorner::BottomRight,
            expand_direction: FabExpandDirection::Up,
            open: true,
            actions: Some(vec![
                FabAction {
                    key: "doc".to_string(),
                    label: Some("New document".to_string()),
                    icon: Some(MdiIcon::FileEdit),
                    ..Default::default()
                },
                FabAction {
                    key: "upload".to_string(),
                    label: Some("Upload".to_string()),
                    icon: Some(MdiIcon::Upload),
                    ..Default::default()
                },
            ]),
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
| `icon` | `String` | `""` | — |
| `ariaLabel` | `String` | `""` | — |
| `positioning` | `String as PropType<FabPositioning>` | `"absolute"` | — |
| `corner` | `String as PropType<FabCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `size` | `String as PropType<FabSize>` | `"md"` | — |
| `variant` | `String as PropType<FabVariant>` | `"glass"` | — |
| `disabled` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HFabAction[]>` | `undefined` | — |
| `expandDirection` | `String as PropType<FabExpandDirection>` | `"up"` | — |
| `layer` | `String as PropType<FabLayer>` | `"host"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**الخصائص** — `Fab`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The main glyph (Vue: a registry name string; the Rust primitive is typed). |
| `aria_label` | `String` | `""` | Accessible label for the main button (Vue: `ariaLabel`). |
| `positioning` | `FabPositioning` | `FabPositioning::Absolute` | — |
| `corner` | `FabCorner` | `FabCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-fab-offset-x` override (Vue: `offsetX`). |
| `offset_y` | `Option<String>` | `None` | `--hk-fab-offset-y` override (Vue: `offsetY`). |
| `size` | `FabSize` | `FabSize::Md` | — |
| `variant` | `FabVariant` | `FabVariant::Glass` | — |
| `disabled` | `bool` | `false` | — |
| `actions` | `Option<Vec<FabAction>>` | `None` | Speed-dial entries; empty = a plain round icon button. |
| `expand_direction` | `FabExpandDirection` | `FabExpandDirection::Up` | — |
| `open` | `bool` | `false` | The dial's open flag (Vue owns this internally; the mirror is controlled — see the header delta). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a main-button press (before any toggle request). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (main press with actions, or an action press closing the dial). |
| `on_action` | `Option<EventHandler<String>>` | `None` | Fired for an activated speed-dial entry (with the entry key). |

<!-- api:end -->

## ملاحظات

- `layer="top"` تُطفئ الزر العائم فوق كل نافذة عبر الطبقة العائمة، فيبقى اتصاله بلوغاً ما دام حوار أو درج مفتوحاً؛ وحينها تملك الطبقة الزاوية والإزاحات. ولا طبقة كهذه في صيغة Rust، وهي تصيّر في الشجرة.
- مرّر `aria-label` دائماً: فالزر الرئيسي بأيقونة وحده. وحين يوجد الاتصال ينشر أيضاً `aria-expanded`.
- لا يُبلغ الإجراءات المصغّرة بلوحة المفاتيح إلا ما دام الاتصال مفتوحاً، وكل واحد منها مسمّى بـ`label` (أو بـ`key` حين لا وسم).

## المكوّنات ذات الصلة

- [Button](./button.md) — الإجراءات التي تسكن شريط أدوات أو تذييلاً.
- [HkIconButton](./icon-button.md) — إجراء بأيقونة وحده داخل صف.
- [HkAddTile](./add-tile.md) — أداة "إضافة" متقطّعة الإطار داخل المحتوى، للقوائم لا للصفحات.
