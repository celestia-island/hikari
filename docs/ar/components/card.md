---
title: Card بطاقة
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card بطاقة

`HkCard` هو السطح المعتمد: لوحة مؤطَّرة بخلفية ضبابية تجمع محتوى مترابطاً تحت ترويسة اختيارية وتذييل اختياري. وهي تملك رمز التباعد الداخلي للحاويات في المكتبة، ومع `scrollable` يصير متنها منطقة التمرير الوحيدة في البطاقة، فلا يُدخل المضيف طبقته الخاصة.

- وسطر الحالة القصير أو العدّاد الذي يسم صفاً هو [Badge](./badge.md) لا بطاقة.
- والسطح الفارغ الذي يدعو العنصر الأول — "أضف واحداً آخر" المتقطّع — بلاطة لا بطاقة.
- والبطاقة عرض فقط؛ ومعالج نقر على السطح كله من عمل المضيف، انظر ملاحظة التفاعل في هذه الصفحة.

## الاستيراد

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

شكل Rust دالة عادية، `Card(CardProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، والخاصية المحذوفة تأخذ قيمتها الافتراضية، وأبناء المكوّن يملأون فتحة المتن.

## الترويسة والمتن والتذييل

يرسم `title` عنصر `h3.hk-card-title` داخل الترويسة؛ وتستبدل فتحة `#header` محتوى الترويسة كله وتغلب `title`. والفتحة الافتراضية هي المتن. ولا تُرسم فتحة `#footer` إلا عند إعطائها، وتفصلها حافتها العلوية الخاصة.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## التباعد الداخلي

تقرأ إزاحة المتن رمز `--hk-pad` المشترك، وقيمته الافتراضية 16px التاريخية للبطاقة. وتُسقط خاصية `padding` درجة مسمّاة على ذلك الرمز — `none`، و`xs`، و`sm`، و`md`، و`lg` — و`padded={false}` تُسقط الإزاحة كلياً (صنف `hk-card-body-unpadded`). وما زالت `padding` الصريحة تُطبَّق عندما تكون `padded` خاطئة، لأن قاعدة عدم التباعد تقرأ الرمز نفسه بقيمة `0` كرجوع.

ويأخذ نظير Rust السلّم نفسه كـ `Option<HkPad>`؛ و`None` تحفظ المظهر التاريخي، تماماً كخاصية Vue غير المضبوطة. و`HkPad` تعيش في وحدة `utils` في الـ crate لا في الـ prelude، فالمثال يتهجّاها `hikari_components::utils::HkPad`.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## المتن القابل للتمرير والتحويم

مع `scrollable` تصير البطاقة عموداً: فالترويسة والتذييل يحفظان ارتفاعهما الطبيعي، ويملأ المتن الباقي ويتمرّر، وينتقل تباعد المحتوى إلى داخل منطقة التمرير فيلتصق شريط التمرير بحافة البطاقة. وتحتاج البطاقة إلى ارتفاع من سياقها — شبكة تتمدّد، أو ارتفاع أقصى، أو أب مرن — وإلا فليس هناك ما يُمرَّر. وفي نظير Rust يجب أن يكون ذلك الصندوق الغلاف: فـ `CardProps` لا تعلن حقل `style`، فالبطاقة لا ترسم ارتفاعاً لنفسها والمثال يعطي الارتفاع لـ `div` المحيط.

ويضيف الخيار `hoverable` مؤشر اليد وتأكيد الإطار: فيلمع الإطار ثم يبهت مجدداً أثناء الضغط، وتأخذ البطاقة حلقة تركيز مرئية وهي قابلة للتركيز. ولا تحويل فيها، فتحويم هذا الخيار لا يزيح جيرانه أبداً.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## التفاعل

تُطلق البطاقة `click` لضغطة في أي مكان من السطح، وهكذا تتصرف البطاقة hoverable هدفاً للسطح كله، أي سطحاً كاملاً قابلاً للنقر. ولا يقول المعالج شيئاً عن قابلية التركيز، ولا يأخذ المكوّن خاصية `tabindex` — فالسمات تمرّ إلى `<div>` الجذر، لكن أنواع JSX في Vue لا تقبل إلا خاصية يعلنها المكوّن، فعنصر غلاف هو الطريق المحمول لوضع البطاقة في ترتيب التبويب. وتنسيق `hoverable` هو النصف البصري من ذلك العقد.

ويُبلِّغ نظير Rust بالضغطة نفسها عبر `onclick`. واللقطات لا تُشغّل معالج حدث أبداً، فمثال Vue أدناه وحده تفاعلي.

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**الخصائص** — `Card`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## إمكانية الوصول

- البطاقة `<div>` عادية: فلا دور علامة معمارية ولا اسم يمكن الوصول إليه. و`title` عنوان `h3` حقيقي، فينضم إلى مخطط العناوين — فأبقِ المستويات معقولة إزاء عناوين الصفحة نفسها، واستخدم فتحة `#header` عندما لا يجب أن تكون تسمية البطاقة عنواناً.
- والبطاقة `hoverable` تبدو قابلة للنقر، فيجب أن تكون قابلة للتشغيل من لوحة المفاتيح أيضاً. ولا تعلن البطاقة خاصية `tabindex`، فالشكل المحمول غلاف قابل للتركيز (`role="button"` و`tabindex="0"` مع معالجة Enter / Space) حول البطاقة، أو زر داخل البطاقة للإجراء الحقيقي. ويشحن المكوّن حلقة التركيز على بطاقة قابلة للتركيز بنفسها، لكن بلا معالجة مفاتيح.
- والمتن القابل للتمرير هو حاوية التمرير؛ ولا يبلغها مستخدم لوحة المفاتيح إلا وهي قابلة للتركيز، فأعطها `tabindex="0"` عندما يجب أن يُمرَّر محتواها بلا مؤشر.

## المكوّنات ذات الصلة

- [Badge](./badge.md) — التسمية الصغيرة المرمّزة بالنبرة التي تجلس عادةً في ترويسة بطاقة.
- [Tag](./tag.md) — حبّة قابلة للإزالة، للتصفيات والاختيارات داخل بطاقة.
- [HkAvatar](./avatar.md) — حبّة الهوية لصف مالك البطاقة.
