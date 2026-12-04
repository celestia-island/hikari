---
title: PersistentToast تنبيه مستمر
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast تنبيه مستمر

`HkPersistentToast` هي حبّة الحالة الدائمة لأشرطة المظهر: أيقونة نبرة (أو مؤشر انشغال) مع تسمية تُقتطع ولا تلتفّ، و✕ اختيارية بجانبها، و — عندما توجد فتحة `detail` — بطاقة غنية تُفتح تحت الحبّة عند التحويم أو التركيز ويمكن تثبيتها بنقرة. وهي لا تختفي تلقائياً أبداً: فالمضيف يركّبها ما دام شرط قائماً (تحميل جارٍ، أو انقطاع في المنبع) ويفكّ تركيبها عندما يزول الشرط.

- استخدمها عندما تنتمي الحالة إلى **الشريط** لا إلى محتوى الصفحة — حبّة تحميل في شريط العنوان، أو مؤشر عطل في شريط حالة — ويستحق التفصيل أكثر من تلميح.
- والرسالة العابرة التي يجب أن تزول من نفسها هي [Toast](./toast.md)؛ والسؤال الذي ينتظره التدفّق [BlockingToast](./blocking-toast.md)؛ وصف من هذه الحبّات بفيض "+N" هو [PersistentToastGroup](./persistent-toast-group.md).
- وبلا فتحة `detail` تكون الحبّة `span` عادية — نص حالة بأيقونة، لا شيء للتحويم ولا للتركيز عليه.

## الاستيراد

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

يُصدَّر مكوّن Vue باسمين، `HPersistentToast` المهجور و`HkPersistentToast` — استورد كتابة `Hk`. وشكل Rust هو `PersistentToast(PersistentToastProps { … })`.

وخارج السياج تُستدعى الحبّة مباشرةً — `PersistentToast(PersistentToastProps { … })`. وداخل كتلة `rsx!` لا تُترجم `PersistentToast { … }` إلا عندما لا تُمرَّر `detail`: فالبطاقة تُفتح عندما يبلغ المؤشر الحبّة، وذلك المسار يستدعي `use_portal()`، التي تعمل `expect()` على `PortalProvider` فوق الحبّة. فسياج بلا مزوّد يفشل في وقت التشغيل بـ `called \`Option::unwrap()\` on a \`None\` value` (وموضع الذعر هو `use_context::<PortalContext>().expect("PortalContext not found")`).

## النبرات والتسمية و✕

تعلن Vue خمس نبرات؛ وRust يعلن أربعاً — فـ `loading` ترسم مؤشر الانشغال في CSS بالورقة، و`warning` / `error` مثلث التنبيه، و`info` رمز المعلومات. والتسمية تُقتطع ولا تلتفّ أبداً — فالحبّة مظهر، ونص طويل يجب ألا يعيد تدفّق شريط عنوان. و`iconOnly` تُسقط span التسمية كلياً وتنقل التسمية إلى اسم الحبّة الذي يمكن الوصول إليه، للأشرطة الضيّقة. و`dismissible` ترسم ✕ كزر **شقيق** للحبّة، لا ابناً أبداً (فزر داخل زر ترميز ميت)، وتُطلق `dismiss`.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

الحبّات الأربع نفسها في البطاقتين: مؤشر انشغال، ورمزا معلومات، ومثلث تنبيه — و✕ على الحبّتين القابلتين للإغلاق. واضغط ✕ في بطاقة TSX فلا يحدث شيء للحبّة: فالإغلاق قرار **المضيف** (`dismiss` يخبره أن المستخدم طلب)، وصفحة التوثيق بلا مضيف.

## بطاقة التفصيل: التحويم والتثبيت وEscape

مع فتحة `detail` تصير الحبّة **زراً**. فتحويمها لمدّة `openDelay` (150 ms) أو تركيزها يفتح البطاقة المرساة تحت الحبّة محاذاةً للطرف؛ ونقل المؤشر إلى البطاقة يُلغي مؤقّت الإغلاق، ومغادرتها تعيد تسليح `closeGrace` (250 ms). والنقرة **تثبّت** البطاقة: فالبطاقة المثبَّتة تتجاهل الخروج بالتحويم ولا تُغلق إلا بـ Escape الخاصة بها، أو نقرة على الحبّة، أو نقرة خارجية. ويحمل الغلاف `role="status"` + `aria-live="polite"`، فتعلن تسمية متغيّرة دون سرقة التركيز — وهي الخاصة التي تعتمد عليها حبّة تحميل في شريط عنوان.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

تُظهر البطاقتان **الوجه المغلق** — الحبّة مع ✕ — لأن حالة فتح البطاقة تفاعل لا ترميز: فحوّم أو انقر حبّة TSX لترى البطاقة، وتلك البطاقة تُرسم من فتحة `detail`. وبطاقة Rust تُبقي `detail` في المستند نفسه؛ واللقطة لا تستطيع فتحها.

> **اختلافات Rust، معلنة في المصدر.** يوضّع النظير البطاقة بـ CSS بدل قراءة تخطيط: فالغلاف `position: relative` والبطاقة `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`، فيبقى فراغ 6px المحاذي للطرف دون `getBoundingClientRect`، ويضيع تقييد منفذ العرض بـ 8px ومستمع التحجيم. وتبقى البطاقة داخل غلاف الحبّة بدل الانتقال آنياً إلى جذر التراكب، فيُدخَل `div` في `span` الغلاف. ولا **تماس مستمع على مستوى المستند**، فالبطاقة المثبَّتة تُغلق بنقرة على الحبّة، أو بـ Escape ما دامت الحبّة مركَّزة، أو بخروج التركيز من الحبّة — لا بنقرة خارجية. وتحفظ البطاقة صنف `hii-dropdown-content` من Vue لكن لا السطح الزجاجي الذي يسمّيه (فذاك الورق على جانب Vue)، فترسم بهندسة هذه الورقة وحدها. ورمز الحبّة لا يحمل `aria-hidden` كما يفعل svg الخاص بـ lucide.

> **فجوات في Rust.** صفوف `rsx!` التي تضبط حقول `.to_string()`/التعداد فقط (الحبّات أعلاه وأدناه) تُبنى؛ والصف الذي يمرّر `detail:` أيضاً يُترجم، لكن بطاقته غير قابلة للوصول إلا أن يجلس `PortalProvider` فوق الحبّة. و`PersistentToastTone` بلا متغيّر `Success` — فـ `tone="success"` في Vue (رمز صحّ وقاعدة `hk-persistent-toast--success`) بلا توأم في Rust، فحبّة النجاح تُرسم بـ `Info` هناك. وحالة التفاعل تعيش في سجل وحدة مفتاحه `instance_key` (بالرجوع إلى `tone|label`)، لأن إشارة لكل عرض ستُصفّر الحالة التي أطلقت العرض نفسه. فحبّتان في شريط واحد بالنبرة **و** التسمية نفسيهما تتشاركان حالة الفتح/التثبيت، وحبّة تتغيّر تسميتها وبطاقتها مفتوحة تفقد حالة فتحها — فمرّر `instance_key` عندما يمكن أن يحدث ذلك. كما لا نظير لـ `icon_only` في `PersistentToast`: فـ `iconOnly` خاصية في Vue وحدها.

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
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
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `dismiss` | — |

### Rust

**الخصائص** — `PersistentToast`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

حبّتان بالنبرة والتسمية نفسيهما، يفصلهما `instance_key` — فبلاها كان تحويم الأولى سيفتح البطاقتين. وليس في Vue ذلك التماس لأن كل حبّة تملك نسخة مكوّنها.

## إمكانية الوصول

- الغلاف منطقة حيّة (`role="status"`، و`aria-live="polite"`): فتسمية تتغيّر وحبّة تجلس في شريط تُعلَن مرة واحدة، بأدب، دون تحريك التركيز.
- والحبّة التفاعلية `button` حقيقية بـ `aria-expanded`، و`aria-haspopup`، و`aria-controls` تشير إلى معرّف البطاقة، فنوع عنصر التحكم وحالة الفتح والمنبثقة التي يملكها كلها معلنة. والحبّة غير التفاعلية `span` — وغير قابلة للتركيز كما ينبغي.
- وفي نمط `iconOnly` تنتقل التسمية إلى `aria-label`، فتحتفظ الحبّة باسم وهي لا تُظهر إلا رمزها.
- و✕ زر أيقونة شقيق باسم `Dismiss` من i18n؛ والبطاقة `role="group"` اسمها `detailLabel` (عند إعطائها) — مجموعة لا حواراً، لأنها لا تحبس التفاعل أبداً.
- والبطاقة تُفتح بالتحويم **و** بالتركيز، والنقرة تثبّتها، فيحصل مستخدمو لوحة المفاتيح واللمس على البطاقة نفسها التي يحصل عليها مستخدم الفأرة.
- ورمز النبرة زخرفي؛ والتسمية تحمل المعنى. فلا تعتمد على النبرة وحدها: قل ما هو الشرط في التسمية.

## المكوّنات ذات الصلة

- [PersistentToastGroup](./persistent-toast-group.md) — صف من هذه الحبّات بفيض "+N".
- [Toast](./toast.md) — الكومة العابرة للرسائل التي تُقيل نفسها.
- [BlockingToast](./blocking-toast.md) — المطالبة التي تنتظر جواباً.
- [IconButton](./icon-button.md) — ✕ الشبح التي يركبها الإغلاق.
