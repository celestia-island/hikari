---
title: منبثقة
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover منبثقة

`HkPopover` هو السطح المرتكز العام في المكتبة: لوحة مرساة على مشغّل، منقولة آنياً خارج تدفّق DOM، على أي من المواضع الاثني عشر، بخلفية معتّمة للصفحة خلفها على سطح المكتب وشكل ورقة سفلية على الهواتف. وهو يملك السطح ولا شيء غيره — فالمحتوى فتحة المضيف — ومن هنا يُبنى كل تفاعل من نوع "افتح شيئاً بجانب عنصر التحكم هذا".

- استخدمه عندما ينتمي محتوى إلى مشغّل ويجب أن يكون قابلاً للإغلاق: لوحة تصفية من زر ترويسة، أو بطاقة تفاصيل من صف، أو نموذج مضغوط من فعل في شريط أدوات. ولتلميح تحويم استخدم [Tooltip](./tooltip.md) — فقاعة لا تحمل عناصر تحكم؛ ولقائمة اختيارات استخدم [SelectPanel](./select-panel.md) أو [PopupSelect](./popup-select.md).
- **هذا هو مفصل المجموعة.** فـ [PopupSelect](./popup-select.md) يركّبه لطبقته القائمة (والنظير في Rust يرسم حرفياً `Popover` متداخلة)؛ و[Tooltip](./tooltip.md) شقيقه الخفيف على نطاقات مدير المنبثقات نفسه؛ و[ContextMenuProvider](./context-menu-provider.md) و[SelectPanel](./select-panel.md) يستعيران *قواعد السطح* في العائلة (لوحة `.hk-select-popout*` والهندسة السطرية `position: fixed`) لا هذا المكوّن. و[FloatingLayer](./floating-layer.md) و[AmbientLayer](./ambient-layer.md) هما النطاقان الدائمان، لا سطحان مرتكزان.
- والمشغّل ملكُ المضيف: فلا يرسم هذا المكوّن زراً أبداً، ولا يقلب نفسه، ولا يقرّر متى يُفتح. و`modelValue` / `open` متحكَّم بهما على الجانبين.

## الاستيراد

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

شكل Rust هو `Popover(PopoverProps { … })`؛ والمحتوى حقل `children: Element`. وداخل `rsx!` يجوز كتابة محتوى اللوحة **مباشرةً** كأبناء للمكوّن (وهو نظير الفتحة الافتراضية)، ويجوز حذف كل خاصية — إلا `open`، وقيمتها الافتراضية `false`، فالمنبثقة المغلقة لا ترسم شيئاً إطلاقاً. وفي افتراضي Rust تكون `backdrop` مساوية لـ `true` و`placement` لـ `bottom`.

> **قيمة `open` الافتراضية في Rust هي `false`؛ وفي Vue خاصية مطلوبة.** فـ Vue تجعل `modelValue` بـ `required: true`، فلا "حالة افتراضية" لتختلف فيها — والتباعد لا يؤذي إلا مضيف Rust ينسى `open: true`. ويعني ذلك أيضاً أن **كل مثال في هذه الصفحة يمرّر في Rust `open: true` صريحة**: فلوحة مرتكزة غير مرئية للقطة في غير ذلك، وحتى مفتوحة تُرسم من هندسة سطرية لا من وقت تشغيل تفاعلي.

## التوضيع والهندسة وذراع الورقة

يكشف المثيل أيضًا `reposition()`، الذي يعيد قياس المرساة واللوحة في إطار الرسم التالي. استدعه بعد حركة تخطيط لا تراها المراقبات — تغيّر transform في سلف (مثل تكبير العارض) يحرّك المرساة دون تغيير حجمها.

المواضع الاثنا عشر هي `side` × `start | center | end`؛ والجوانب العارية (`top`، و`bottom`، و`left`، و`right`) تعني *الوسط*. وتقيس Vue عنصر المرساة كلما فُتحت اللوحة أو تحرّك منفذ العرض ثم تقلب وتقيّد داخل هامش منفذ العرض. أما شكل Rust فيأخذ **مستطيلاً** — `PopoverAnchorRect { x, y, width, height }`، يقيسه المضيف بـ `platform::get_bounding_client_rect` أو `anchor_rect_from_element_id("<id>")` — والدالة الخالصة `popover_position_style(placement, anchor, offset)` تكتب `left` / `top` (أو `bottom` / `right` للجوانب `Top*` / `Left*`) مع `transform` محاذاة. وتباعد الجانب 4px افتراضياً على الجانبين.

وذراع الورقة يشتغل على `sheet_on_mobile` + عرض منفذ العرض الحيّ (`< 768px`) في Rust وعلى `useBreakpoint().isMobile` في Vue. وفي ذراع الورقة تحمل اللوحة `role="dialog"`، و`aria-modal="true"`، و`tabindex="-1"`، ومقبضاً، ونطاق عنوان، وزر إغلاق؛ أما الذراع المرتكزة فلها `role="dialog"` ولا شيء حوارياً غير ذلك.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

تأخذ `padding` تعداد الإزاحة المشترك في الـ crate — سلّم `HkPad` نفسه الذي تقرؤه كل حاوية. وهو في `hikari_components::utils`، **لا** في الـ prelude ولا في جذر الـ crate، فالسياج الثاني في Rust أعلاه يحمل سطر `use hikari_components::utils::HkPad;` الخاص به: فغلاف السياج في المحرّك لا يستورد إلا glob الجذر والـ prelude. وأغمض `padding` فلا تحتاج ذلك السطر أبداً.

وترسم البطاقتان اللوحة المفتوحة نفسها بالمُعدِّلات نفسها: `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content` مع `role="dialog"` و`aria-label="Details"`. وبطاقة TSX تتصرف كمنبثقة حقيقية — اضغط المشغّل، وانقر في أي مكان آخر، واضغط Escape؛ وبطاقة Rust تصريح ثابت للإطار المفتوح، بـ `backdrop: false` لأنها تجلس في مسرح مؤطَّر وستعتّم البطاقة كلها في غير ذلك.

> **ملاحظة اللقطة.** لا تُركَّب منبثقة Vue إلا بعد حافة فتحها (`machine.mounted`)، فتظهر في لقطة ثابتة فقط لأن `open` تبدأ `true` هناك. أما نظير Rust فيرسم من أول رسم كلما كانت `open: true` — فلا آلة حركة لينتظرها، وهذا أيضاً سبب عجز بطاقة Rust عن إظهار انتقال خروج.

`[D]` **لا قلب تلقائي ولا تقييد في Rust.** فالنسخة المطابقة تستخدم الجانب/المحاذاة الموضوعين حرفياً — وهو مسار `autoFlip: false` في Vue — لأن القلب والتقييد يحتاجان صندوق اللوحة **المقيس**، والـ crate لا يملك ازدواج مرجع + قياس. عملياً: لوحة Rust قريبة من حافة منفذ العرض قد تفيض؛ فالمضيف يختار توضيعاً يتّسع.

## الإغلاق: الدرع والمضيف وما لا وجود له

تنصّب Vue مستمع نقر بمرحلة الالتقاط على `document` ما دامت اللوحة مفتوحة؛ و`closeOnBackdrop` تبوّبه، وينطبق سواء عتّمت الخلفية الصفحة أم لا. وهو يستثني المرساة (`anchorRef.contains(target)`) و — وهذا حاسم — يستثني طبقة منبثقة *أعلى* حتى لا يُغلق اختيارٌ داخل منبثقة متداخلة لوحةَ الأب.

ويحفظ نظير Rust القاعدة نفسها ويعيد استخدام درع النقر الخارجي على مستوى الصفحة في الـ crate (`overlay::outside_click`): فما دام الفرع المرتكز مفتوحاً، تطلب نقرة خارج مضيف الطبقة وخارج `anchor_selector` من المضيف الإغلاق عبر `on_open_change(false)`. **ومرّر محدد المشغّل في `anchor_selector`** — وإلا فإن نقرة على المشغّل تُغلق اللوحة قبل أن تجري قلبة المشغّل نفسه، فتفتحها من جديد.

و`popover_shields(close_on_backdrop, sheet_branch)` هي التصريح الخالص للبوابة: الفرع المرتكز وحده، وحين تسمح `closeOnBackdrop` فقط. وأما فرع الورقة فيُغلق عبر ستاره.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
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
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**الخصائص** — `Popover`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

تُظهر البطاقتان شكل "الإغلاق ملك المضيف": على جانب TSX بـ `backdrop={false}` (بلا تعتيم للصفحة) — ثم انقر خارج اللوحة المفتوحة وشاهدها تُغلق، لأن منبثقة بلا خلفية ما زالت تُغلق بنقرة خارجية إلا أن تقول `closeOnBackdrop` غير ذلك. وبطاقة Rust تعطّل ذلك المسار كلياً وتمرّر إضافةً `anchor_selector`، وهي *الطريق الوحيد* لإخبارها أي عنصر هو المشغّل. ولا ترسم بطاقة Rust‏ `#details-trigger` أبداً: فاللقطة لا مشغّل لترسمه، والمحدد خامل بلا صفحة تُستمع عليها (انظر الملاحظة التالية).

> **ما لا تستطيع اللقطة إظهاره (Rust).** فـ `outside_click::arm` تعيد `false` على منصّة الخادم/الأصلية — فلا مستند يُستمع عليه — فمضيف الطبقة ببساطة **لا** يحمل سمة `data-hk-outside` في لقطة مرسومة. والسلوك موجود في بناء المتصفح؛ والترميز المعروض هنا هو الإطار الثابت الأمين. فلا تقرأ السمة الغائبة كأنها "الدرع لا يعمل".

> **خلل في المصدر (Rust).** لا حارس `defaultPrevented` لمعالجة Escape في `Popover`، خلافاً لـ `onPanelKeydown` في Vue — فـ Vue تُسلّم المفتاح قصداً إلى عنصر تحكم داخل الفتحة استهلكه أصلاً (قاعدة الأسبقية في `HkModal` / `HkDrawer`)، ونظير Rust يُغلق بلا شرط. فلوحة تستضيف معالجة Escape الخاصة بها (منتقٍ متداخل، أو بحث بالكتابة) ستُغلق المنبثقة **وتشغّل** المعالج الداخلي في الضغطة نفسها. وإلى أن يُصلح ذلك، تجنّب تنضيد عناصر تحكم مالكة لـ Escape داخل `Popover` في Rust بمستوى واحد.

> **خلل في المصدر (Rust).** يُصدر النظير `aria-modal="true"` في نمط الورقة تماماً كما تصدرها Vue، لكن لا شيء في نظير Rust يحبس التركيز أو ينقله إلى الورقة (`tabindex="-1"` يُطبع، والتركيز لا يُوضع أبداً). فسطح معلَّم حواراً ويبقى تركيزه على المشغّل تناقض سيلاحظه مستخدم التقنيات المساعِدة. وشكل Vue يركّز اللوحة عند الفتح؛ وعلى مضيف Rust أن يفعل.

## إمكانية الوصول

- اللوحة المرتكزة `role="dialog"` وعنوانها `aria-label` (تمرّر Vue‏ `title || undefined`، وRust تُسقط العنوان الفارغ). وهي **غير حوارية**: فلا تُضاف `aria-modal` و`tabindex` إلا في ذراع الورقة. فأعطها عنواناً — فمنبثقة بلا عنوان بلا اسم يمكن الوصول إليه إطلاقاً.
- وذراع الورقة تضيف `aria-modal="true"` وتأخذ التركيز (`tabindex="-1"`)، ومقبضاً يُغلقها، وصف عنوان بزر ✕ مسمّى بـ "Close" المترجمة. وعلى الهاتف تكون المنبثقة *هي* طبقة نافذة؛ فلا تضع داخلها حواراً ثانياً. وفي Rust لا يحدث نصف التركيز — انظر خلل المصدر أعلاه.
- و`closeOnBackdrop` تحكم *إيماءة إغلاق* عرضية لا قابلية الإغلاق: فـ Vue لا تشاورها أبداً عندما يُغلق فتات المسار في كومة الحوارات الورقةَ، والورقة ترسم ✕ الخاصة بها دائماً. فلا تعِد استخدامها كمفتاح "حوار".
- وEscape يُغلق اللوحة **إلا أن يكون عنصر تحكم داخلها استهلك المفتاح أولاً** (تفحص Vue‏ `defaultPrevented`). وتلك الأسبقية هي ما يتيح لمنتقٍ متداخل أن يُغلق وحده.
- وتكتم المنبثقة تلميحات `title` الأصلية على المرساة وأبنائها ما دامت مفتوحة (في Vue)، فلا يشتغل تلميح تحويم فوق السطح المفتوح. أما العناوين المضافة إلى الشجرة *بعد* الفتح فلا تُكتم — فقصدها أن تكون محتوى.
- في Rust: لا إدارة تركيز. فعلى المضيف نقل التركيز إلى اللوحة عند الفتح، وإعادته إلى المشغّل عند الإغلاق، وإغلاق اللوحة بـ Escape حين يستضيف السطح داخل نافذة أكبر.
- `[D]` تُطلق `mouseenter` / `mouseleave` في Vue على اللوحة كلها، فيستطيع المضيف تنفيذ نيّة التحويم بين المشغّل واللوحة دون حلقة فتح ← مغادرة ← إغلاق ← دخول. ولا زوج لذلك في نظير Rust.

## المكوّنات ذات الصلة

- [PopupSelect](./popup-select.md) — المنتقي المبني على هذه الطبقة.
- [Tooltip](./tooltip.md) — الشقيق الخاص بالتحويم لتلميحات النص.
- [SelectPanel](./select-panel.md) — سطح القائمة المنسدلة الذي يستعير اللوحة والهندسة نفسيهما.
- [FilterTrigger](./filter-trigger.md) — أداة ترويسة تستضيف لوحة في منبثقة.
- [FloatingLayer](./floating-layer.md) — مظهر صفحة يعيش أطول من كومة النوافذ، بدل لوحة مشغّل.
