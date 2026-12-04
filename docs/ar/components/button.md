---
title: Button زر
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button زر

`HkButton` هو الزر المعياري في نظام التصميم: عنصر `<button>` أصلي بخمسة أنماط دلالية، وأربع درجات حجم، ورسم اختياري سابق أو لاحق، وحبّة اختصار لوحة مفاتيح، وحالة انشغال، واسم متاح. استعمله كلما شغّل المستخدم إجراءً — إرسال نموذج، أو تذييل حوار، أو أمر في شريط أدوات.

- لزر أيقوني خالص داخل صف غلاف كثيف، استخدم [HkIconButton](./icon-button.md): العائلة نفسها بمساحة مربّعة.
- للإجراء العائم الأساسي الواحد في الصفحة، استخدم [HkFab](./fab.md).
- لأداة "إضافة واحدة أخرى" المتقطّعة الحدود، استخدم [HkAddTile](./add-tile.md).

## الاستيراد

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

شكل Rust دالة عادية، `Button(ButtonProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية — والخاصية المحذوفة تأخذ قيمتها الافتراضية — وأبناء المكوّن يملؤون فتحته الافتراضية. وأمثلة الصفحة أدناه تحذف الاستيرادات التي عرضتها الصفحة للتوّ.

## الأنماط

يختار النمط اللون والملء: `primary` (الافتراضي) للإجراء الرئيسي الواحد في سطح، و`secondary` لمرافقي الإجراء الأساسي، و`outline` لإجراء أهدأ مؤطَّر، و`ghost` لإجراء يجلس داخل محتوى آخر، و`danger` لإجراء مدمِّر.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## الأحجام

أربع درجات، `xs` / `sm` / `md` / `lg`؛ و`md` الافتراضية. والدرجة تحدّد الحشوة والارتفاع الأدنى وحجم الخط؛ ويبقى الرسم 16px في كل درجة.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## الرسوم والتسميات والاختصارات

يضع `icon` و`suffix` رسماً بحجم 16px قبل العنوان النصي وبعده، ويرسم `shortcut` حبّة `kbd` في النهاية. والزر الذي يحمل رسماً بلا نص ينكمش إلى المربّع نفسه الذي يكون عليه زر أيقوني. ومرّر `label` بدل الفتحة الافتراضية حين يجب أن يخدم العنوان النصي الاسمَ المتاح أيضاً — وهو ما يجب مع `collapseLabel`، نقطة الانقطاع التي تختفي تحتها التسمية المرئية.

في شكل Vue يكون `icon` و`suffix` اسمين في سجل (أسماء تصدير lucide مثل `"Plus"`)، وفي شكل Rust فتحتيه عنصريتين، ومن ثمّ يمرّر المثال `Icon` الخاص بالحزمة.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## الحالات

يستبدل `loading` الرسم بحلقة، ويضبط `aria-busy`، ويعطّل الزر مع إبقائه مركَّباً؛ و`disabled` هي حالة التعطيل الأصلية؛ و`block` يمدّ الزر إلى العرض الكامل لحاويته.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## التفاعل

يحمّل حدث `click` كائن `MouseEvent` الأصلي. والمثال يعدّ الضغطات؛ ولا لقطة شاشة هنا في شكل Rust لأن اللقطة سكون — فما تشغّل معالج حدث أبداً. و`onclick` هي خاصية Rust التي تستقبل الحدث نفسه.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**الخصائص** — `Button`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## إمكانية الوصول

- الزر عنصر `<button>` حقيقي: قابل للتركيز ويستجيب لـ Enter وSpace. واسمه المتاح هو خاصية `ariaLabel`، وإلا فخاصية `label`، وإلا فنص الفتحة الافتراضية.
- الزر الأيقوني الخالص يحتاج `ariaLabel` صريحاً — فالرسم وحده لا يسمّي شيئاً.
- أثناء `loading` ينشر الزر `aria-busy="true"` وسمة `disabled` الأصلية، فتعلن التقنيات المساعدة حالة الانشغال بدل اختفاء أداة.
- مع `collapseLabel` تختفي التسمية المرئية تحت نقطة الانقطاع، و`label` تبقى الاسم المتاح.

## المكوّنات ذات الصلة

- [HkIconButton](./icon-button.md) — العضو المربّع الأيقوني الخالص من العائلة.
- [HkFab](./fab.md) — زر الإجراء العائم، مع قرص سرعة اختياري.
- [HkAuthSubmitButton](./auth-submit-button.md) — زر ممتد ينفّذ دورة حياة تحدي تسجيل الدخول.
- [HkSupplementInset](./supplement-inset.md) — سطح زر مع أداة ثانوية تكشفها التحويم.
