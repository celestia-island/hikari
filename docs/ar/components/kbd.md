---
title: Kbd مفتاح
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd مفتاح

يرسم `HkKbd` اختصاراً بلوحة المفاتيح: فيصير النص `Ctrl+K` عنصر `<kbd>` يحوي `<span>` لكل مفتاح وفاصلاً `+` بينها، فيستطيع المضيف تنسيق كل غطاء مفتاح والفاصل كلٌّ على حدة. وهو المكوّن الوحيد في المكتبة الذي لا يشحن **أي ورقة أنماط** — فـ `.hk-kbd` و`.hk-kbd-{size}` و`.hk-kbd-sep` و`.hk-kbd-key` خطافات دلالية، والمظهر (الإطار، والاستدارة، والخلفية، وظلّ غطاء المفتاح) شأن المضيف.

- تلميح الاختصار في آخر صف أمر هو هذا المكوّن؛ أما الصف نفسه فزخرفة تنقّل، لا مكوّن مطبوع.
- الرمز الواحد الذي ينوب عن مفتاح هو [HkIcon](./icon.md) مع `aria-hidden`، بنموذج الظهور نفسه الذي يستخدمه هذا المكوّن.
- الحبّة الشبيهة بالوسم التي تسمّي رمزاً لا مفتاحاً هي [Tag](./tag.md).

## الاستيراد

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Kbd(KbdProps { … })`، ويرسم الشجرة نفسها: `kbd.hk-kbd.hk-kbd-{size}` مع `aria-hidden="true"`، و`span` لكل مفتاح، و`span.hk-kbd-sep` قبل كل مفتاح إلا الأول، و`span.hk-kbd-key` لكل مفتاح. ومثل شكل Vue يشحن ورقة أنماط فارغة، فكلاهما يحتاج إلى CSS المضيف لمظهر غطاء المفتاح.

ويجلس الشكلان في جذر الـ crate والـ prelude، فتُترجم الأمثلة باستيرادات glob الخاصة بالمكتبة دون سطر استيراد إضافي.

## الأحجام

درجتان: `sm` و`md` (الافتراضية). وهما صنف ولا شيء غير ذلك — فـ `HkKbd` لا ورقة أنماط يربط بها حجماً، فـ `hk-kbd-sm` و`hk-kbd-md` هما الخطّافان اللذان يبني المضيف عليهما قواعد حجمه.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## التقسيم والفاصل

تُقسم `keys` عند `+` ويُشذَّب كل جزء، فيُعرض `"Ctrl+K"` و`"Ctrl + K"` بالتطابق (مفتاحان)، بينما يُعرض `"Ctrl+Shift+K"` ثلاثة. ويُبقى الجزء الفارغ: فـ `"A++B"` يرسم غطاء مفتاح فارغاً بين `A` و`B` — فعلامة `+` المزدوجة الشاردة في نص اختصار مرئية لا مُبتلعة بصمت. والفاصل يرسمه المكوّن (`+`، في `span.hk-kbd-sep`)، ولا يُكتب في `keys` أبداً.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

الكتلتان الأوليان مختلفتان بالبايت وتُرسمان الشجرة نفسها — والتشذيب هو ما يجعل نص اختصار من ملف إعداد أو كتالوج ترجمة آمناً للمرور دون تغيير.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**الخصائص** — `Kbd`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## إمكانية الوصول

- الـ `<kbd>` كله `aria-hidden="true"`. فيُعامَل الاختصار كأداة **بصرية** تكرّر شيئاً تقوله الواجهة المحيطة أصلاً: صف قائمة اسمه الذي يمكن الوصول إليه هو الأمر، أو تلميح نصّه يسمّي الحركة. فلا تعتمد على `HkKbd` لإعلان أي شيء.
- ولأنه مخفي عن التقنيات المساعِدة، فالمكوّن مكان خاطئ لوضع *النسخة الوحيدة* من ضغطة مطلوبة. فإن كان مسار لوحة المفاتيح وحده هو الطريق الوحيد لفعل شيء، فقل ذلك في نص (أو في الوصف الذي يمكن الوصول إليه لعنصر التحكم)، لا في أغطية المفاتيح وحدها.
- لا شيء قابل للتركيز داخله: فالمفاتيح `span`s، والمكوّن لا يستقبل معالجات. وأداة «اضغط هذا المفتاح» التي يجب أن تكون قابلة للتشغيل هي زر، ويمكن لتسميته أن تذكر الاختصار.
- التشذيب راحة في الرسم، لا أداة تطبيع: فأبقِ `keys` بترتيب قانوني واحد (`Ctrl+Shift+K`، المعدِّلات أولاً) حتى لا تبدو كتابتان للحركة نفسها مختلفتين على شاشتين.

## المكوّنات ذات الصلة

- [HkIcon](./icon.md) — رمز واحد، صديق لـ `aria-hidden` أيضاً وبلا تنسيق افتراضي أيضاً.
- [Label](./label.md) — الغلاف النصي المشترك للصف الذي يجلس الاختصار في آخره.
- [Tag](./tag.md) — حبّة لرمز أو تصفية أو كلمة سمة مفتاحية، لا لضغطة مفتاح.
