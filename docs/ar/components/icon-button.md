---
title: IconButton زر أيقونة
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton زر أيقونة

`HkIconButton` هو الزر المربّع الأيقوني وحده الذي يستخدمه كل صف من صفوف الواجهة: أشرطة الأدوات، ورؤوس الصفحات، وصفوف القوائم، ورؤوس الحوارات. ويأتي بستة أحجام صندوق من 16px إلى 40px وبخمسة أحبار، ويستطيع حمل نقطة حالة خاصة به.

- عدة أزرار أيقونات مترابطة تعمل كعنصر تحكّم واحد — مبدّل عرض، أو مجموعة تبديل، أو شريط أدوات مضغوط — مكانها [HkIconButtonGroup](./icon-button-group.md)، الذي يضيف التلميح والمسار المشترك.
- الزر النصي الذي لا يحمل إلا محرفاً ينطوي إلى المربّع نفسه؛ وأبقه [Button](./button.md) حين يمكن أن تعود العنونة.

## الاستيراد

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## المتغيّرات

المتغيّر هو الحبر: `ghost` (الافتراضي) يرسم المحرف وحده، و`primary` و`secondary` و`danger` و`success` تملأ المربّع. وزر الأيقونة يحتاج دائماً إلى اسم مفيد — مرّر `aria-label`.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Plus" aria-label="Add" />
    <HkIconButton icon="Plus" variant="primary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="secondary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="danger" aria-label="Remove" />
    <HkIconButton icon="Plus" variant="success" aria-label="Approve" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Plus), aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Primary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Secondary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Danger, aria_label: Some("Remove".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Success, aria_label: Some("Approve".to_string()) }
    }
}
```

## الأحجام

ست درجات للصندوق بالبكسل: 16، و24، و28، و32 (الافتراضية)، و36، و40. ودرجة 28px تطابق زخرفة الرأس؛ والمحرف يكبر مع الصندوق. وفي صيغة Vue تكون `icon` اسم سجل (اسم تصدير lucide مثل `"Search"`)؛ وفي صيغة Rust تكون أيقونة `MdiIcon` مطبوعة النوع.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Search" size={16} aria-label="Search" />
    <HkIconButton icon="Search" size={24} aria-label="Search" />
    <HkIconButton icon="Search" size={28} aria-label="Search" />
    <HkIconButton icon="Search" size={32} aria-label="Search" />
    <HkIconButton icon="Search" size={36} aria-label="Search" />
    <HkIconButton icon="Search" size={40} aria-label="Search" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S16, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S24, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S28, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S32, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S36, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S40, aria_label: Some("Search".to_string()) }
    }
}
```

## نقطة الحالة والعنوان والحالة المعطّلة

`dot` يرسم علامة حالة صغيرة داخل صندوق الزر نفسه، في الزاوية اليمنى السفلى؛ ويختار `dotVariant` نبرتها. والنقطة زخرفة ما لم تسمّها `dotLabel`. وسِمة `title` الأصلية تضيف تلميحاً عند التحويم — وهي ليست اسماً مفيداً، فهي تكمل `aria-label` ولا تحلّ محله. وفي صيغة Rust تكون `title` خاصية صريحة؛ وفي صيغة Vue لا تُدرج في الخصائص المعلَنة للمكوّن، ولهذا يتركها مثال TSX.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Bell" aria-label="Notifications" dot dotLabel="3 unread" />
    <HkIconButton icon="Bell" aria-label="Alerts" dot dotVariant="error" />
    <HkIconButton icon="Pencil" aria-label="Rename" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Notifications".to_string()),
            dot: true,
            dot_label: Some("3 unread".to_string()),
        }
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Alerts".to_string()),
            dot: true,
            dot_variant: IconButtonDotVariant::Error,
        }
        IconButton { icon: Some(MdiIcon::Pencil), aria_label: Some("Rename".to_string()), disabled: true }
    }
}
```

## محرف من عندك

الفتحة الافتراضية تتقدّم على خاصية `icon`، فيستطيع أي محرف قابل للرسم أن يجلس في المربّع — SVG مخصّص، أو مكوّن صورة، أو أيقونة من مجموعة أخرى.

```hikari tsx
import { HkIcon, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <HkIconButton aria-label="Information">
    <HkIcon name="Info" size={20} />
  </HkIconButton>
);
```

```hikari rust
rsx! {
    IconButton {
        aria_label: Some("Information".to_string()),
        children: rsx! { Icon { icon: MdiIcon::Information, size: 20 } },
    }
}
```

## التفاعل

`click` يحمل `MouseEvent` الأصلية. والمثال مبدّل كتم: المحرف والحبر والاسم المفيد كلها تتبع حالة واحدة.

```hikari tsx
import { ref } from "vue";
import { HkIconButton } from "@celestia-island/hikari";

export default () => {
  const muted = ref(false);
  return (
    <HkIconButton
      icon={muted.value ? "VolumeX" : "Volume2"}
      variant={muted.value ? "primary" : "ghost"}
      aria-label={muted.value ? "Unmute" : "Mute"}
      onClick={() => {
        muted.value = !muted.value;
      }}
    />
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**الخصائص** — `IconButton`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The glyph (Rust: a typed MDI icon — Vue passes a name string through `HIcon`). |
| `variant` | `IconButtonVariant` | `IconButtonVariant::Ghost` | Ink (`hk-icon-button-{variant}`). |
| `size` | `IconButtonSize` | `IconButtonSize::S32` | Box step (`hk-icon-button-{size}`). |
| `disabled` | `bool` | `false` | Native `disabled`. |
| `dot` | `bool` | `false` | Button-owned status dot (`.hk-icon-button-dot`), laid out INSIDE the button's own box so the mark and the control read as one silhouette. |
| `dot_variant` | `IconButtonDotVariant` | `IconButtonDotVariant::Success` | Tone of the status dot. |
| `dot_label` | `Option<String>` | `None` | Accessible name for the dot. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the button itself (Vue: `attrs['aria-label']`). |
| `title` | `Option<String>` | `None` | Native `title` (Vue: `attrs.title`). |
| `aria_expanded` | `Option<bool>` | `None` | Disclosure state (Vue: `attrs['aria-expanded']`). |
| `aria_describedby` | `Option<String>` | `None` | id of the element describing this button (Vue: `attrs['aria-describedby']`). |
| `icon_slot` | `Option<Element>` | `None` | Named `icon` slot: wins over the default slot and the `icon` prop (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | Default slot: a natural `<HIconButton><Icon/></HIconButton>` composition. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `class` | `String` | `""` | Extra class appended after the size/variant classes. |
| `style` | `String` | `""` | Host `style` attribute; omitted when empty. |
| `button_type` | `Option<String>` | `None` | `type` attribute passthrough. |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## إمكانية الوصول

- مرّر `aria-label` دائماً: فالمحرف وحده لا يسمّي شيئاً، وتلميح `title` لا يُحتسب اسماً مفيداً.
- الزر `<button>` حقيقي و`type="button"` افتراضياً، فلا يُرسل نموذجاً محيطاً بالخطأ أبداً.
- نقطة الحالة زخرفة `aria-hidden` ما لم يمنحها `dotLabel` اسماً؛ وصف في تلك التسمية الحالة التي تمثّلها النقطة.
- سمات مثل `aria-expanded` و`aria-describedby` تتسرب إلى عنصر الزر؛ وفي صيغة Rust هي خصائص صريحة.

## المكوّنات ذات الصلة

- [HkIconButtonGroup](./icon-button-group.md) — محدِّد أو شريط إجراءات من أزرار أيقونات.
- [Button](./button.md) — الزر النصي في العائلة نفسها.
- [HkHoverRevealAction](./hover-reveal-action.md) — يُبقي أزرار أيقونات الصف مخفية حتى يُحوَّم على الصف.
