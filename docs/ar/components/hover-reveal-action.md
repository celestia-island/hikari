---
title: HoverRevealAction إجراء يظهر عند التحويم
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction إجراء يظهر عند التحويم

`HkHoverRevealAction` يُبقي الإجراءات الثانوية للصف بعيداً عن النظر حتى تُطلب: فمحتوى المضيف يجلس في الفتحة الافتراضية كما كان دائماً، وفتحة امتداد — كتلة مضمّنة من أزرار أيقونات — تنزلق بجانبه حين يُحوَّم على الصف أو يُضغط أو يُركَّز. وفي وضع السكون لا شيء من الامتداد مرئي أو قابل للنقر.

- عنصر تحكّم ثانٍ يدفع عنصر التحكّم الرئيسي جانباً داخل سطح زر واحد هو [HkSupplementInset](./supplement-inset.md)؛ هذا المكوّن يغطي امتداده على كل ما يلي المضيف.
- الإجراءات المرئية دائماً هي [HkIconButton](./icon-button.md) عادية.

## الاستيراد

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## التحويم للكشف

الفتحة الافتراضية هي المضيف؛ وفتحة `extension` هي الكتلة التي تظهر. والعنصر الجذر `span` ما لم تسمِّ `as` وسمًا آخر. حوّم على الصف — أو انتقل إليه بـ Tab — فينزلق الإجراءان من اليمين؛ وحرّك المؤشر بعيداً فيغادران بعد تأخير قصير. وصيغة Rust ترسم صورة ساكنة، لذا تستخدم الأمثلة التي تعرض الامتداد السمة `forceRevealed` أدناه.

## الموضع

`placement` يختار الجهة التي ينزلق منها الامتداد: `right` (الافتراضية)، و`left`، و`top`، و`bottom`. و`forceRevealed` يثبّت الامتداد: فما دام مضبوطاً لا يعمل مؤقّت الإخفاء أبداً، فتبقى الكتلة بمجرد ظهورها. والمقتطف الخاص بـ Rust يطبّقه عند الرسم ويُظهر الامتدادات الأربعة مفتوحة؛ وفي معاينة Vue، حوّم على صف لترى اتجاهه. وفي صيغة Vue تتلقى فتحة `extension` أيضاً `{ revealed }`، إن احتاجت الكتلة إلى معرفة ما إذا كانت على الشاشة.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## التوقيت واللمس

`hideDelay` هو مدة بقاء الامتداد بعد مغادرة المؤشر (140ms افتراضياً). وعلى جهاز لمس لا تحويم: فعنـد `touchRevealMode="tap"` يكشفه أي لمس ويبقى مدة `touchHideDelay`؛ وعند `"longpress"` يجب أن يستقرّ الإصبع أولاً مدة `longPressDelay`، فلا يومض الإجراءان في اللمسات العابرة والسحبات.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**الخصائص** — `HoverRevealAction`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## ملاحظات

- يبلّغ `revealChange` عن كل انتقال بحالته الجديدة، من أجل مضيف يحتاج إلى معرفة متى تكون الكتلة على الشاشة.
- في صيغة Vue تُطبَّق `forceRevealed` عند تغيّرها، لا عند تركيب المكوّن بها: فصف يُركَّب مثبّتاً يكشفه أول تحويم ويبقى مفتوحاً من ثمّ.
- يُبقي نظير Rust حالته على عقدة DOM لا في الخصائص، ولا يربط سوى عائلة الفأرة: فمقابض اللمس يقرؤها مضيف يقود آلة اللمس المُصدَّرة بنفسه.
- الامتداد `pointer-events: none` حتى يُكشف، فلا يقع نقرة أبداً على إجراء غير مرئي.

## إمكانية الوصول

- يحصل مستخدمو لوحة المفاتيح على الامتداد عبر `:focus-within`: فالتنقل بـ Tab إلى المضيف يكشفه قبل أن ينتقل التركيز داخله.
- لا تخفِ السبيل الوحيد للوصول إلى إجراء خلف التحويم: على شاشة لمس لا تحويم، فاعرض الإجراءات نفسها في قائمة أيضاً، أو أبقِ `touchRevealMode="tap"`.

## المكوّنات ذات الصلة

- [HkIconButton](./icon-button.md) — المحتوى المعتاد لفتحة الامتداد.
- [HkSupplementInset](./supplement-inset.md) — عنصر تحكّم تكميلي داخل سطح زر واحد.
