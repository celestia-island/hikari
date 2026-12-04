---
title: ContextMenuProvider مزوّد قائمة السياق
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider مزوّد قائمة السياق

`HkContextMenuProvider` هو مضيف قائمة السياق في التطبيق: يُركَّب مرة واحدة. لفّ التطبيق فيه، وسيصير كل نقر بالزر الأيمن (أو ضغط مطوّل) لم يطالب به أحد قائمةً عند موضع المؤشر؛ فالمزوّد يرسم شجرة التطبيق الفرعية زائد سطح قائمة **واحداً** بالضبط، ولا شيء غير ذلك أبداً.

- استعن به مرة واحدة، قريباً من جذر التطبيق. القوائم الخاصة بكل صفّ ليست من مهامه: العنصر الذي يجب أن تكون له قائمته الخاصة يربطها محلياً (`useContextMenuTrigger()` في Vue)، ويبقى المزوّد هو السطح الوحيد الذي تصله كل هذه الطلبات.
- إنه **مضيف، لا قائمة**: الصفوف والمستويات والقوائم المتتالية ولوحة أسفل الشاشة على الهاتف تخصّ القائمة التي يستضيفها. وفي Vue تلك القائمة هي `HkMenu` (بصيغة المنبثقة)؛ أما في Rust فقواعد القائمة هي فتحة المحتوى التي يقدّمها المضيف، لأن `HkMenu` ليست لها نظير في Rust. ومساهمة المزوّد نفسه ثلاثة أشياء — الحالة، وهندسة المؤشر، ومساري الإغلاق.
- قارنه بـ [Popover](./popover.md) (لوحة تتعلّق بمُشغِّل) و[SelectPanel](./select-panel.md) (قائمة منسدلة لحقل اختيار): هذا السطح **بلا مُشغِّل خاص به** — فهو يُفتح حيث كان المؤشر، لذا يعدّ كلُّ ما خارجه "خارجه".

## الاستيراد

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

صيغة Rust هي `ContextMenuProvider(ContextMenuProviderProps { … })`؛ وشجرة التطبيق الفرعية هي `children: Element` (الفتحة الافتراضية)، والقائمة هي `menu: Option<Element>`. وداخل `rsx!` يمكن كتابة شجرة التطبيق الفرعية مباشرةً كأبناء للمكوّن. وفي الحالة المغلقة — أو المفتوحة بلا `menu` — يرسم المزوّد شجرة التطبيق الفرعية ولا شيء غيرها.

## الربع هو ما يحدّد جهة النمو

تُفتح القائمة **بعيداً عن أقرب حوافّ المؤشر**: `bottom-start` في النصف الأعلى الأيسر، و`bottom-end` أعلى اليمين، و`top-start` أسفل اليسار، و`top-end` أسفل اليمين. والنصفان يقسمان *منفذ المنبثقة* — النافذة ناقص شريط هيكل التطبيق المحجوز في المضيف (`popupViewportRect()` في Vue) — لذا تنمو القائمة المفتوحة فوق شريط محجوز في هيكل سطح مكتب في المساحة القابلة للاستخدام بدل أن تنمو تحته. وبلا منفذ إطلاقاً (لا DOM في Vue؛ ولا خاصية `viewport` في Rust) يكون الجواب `bottom-start`.

هندسة اللوحة هي هندسة لوحة الاختيار المشتركة مطبَّقة على **مرساة ذات حجم صفري عند المؤشر** (`pointAnchor` في Vue، ومستطيل بـ `width: 0, height: 0` في Rust)، مع إزاحة المرساة الافتراضية 6px في `HkMenu` لدى Vue. هذا هو سبب وقوع قائمة السياق في الموضع نفسه بالضبط الذي تقع فيه أي منبثقة أخرى من العائلة، بدل إحداثيات مخصّصة.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

البطاقتان **ليستا** الصورة نفسها، وهذه هي المقارنة الأمينة. بطاقة TSX هي الشيء الحقيقي: المزوّد في Vue لا يرسم أي سطح حتى يصل طلب، فتكون حالته الساكنة هي شجرة التطبيق الفرعية العارية — انقر على البطاقة بالزر الأيمن فتظهر القائمة عند المؤشر. أما بطاقة Rust فلا قناة طلبات فيها (فلا `provide`/`inject` ولا `useContextMenu`)، لذا *تكون* حالتها هي الخصائص: `open` مع `x`/`y` و`viewport` ومع `menu` ترسم السطح المفتوح ساكناً، وهنا قائمة `bottom-start` على 6px تحت المؤشر عند (120, 96) — `left:120px;top:102px` — بصفوف كتبها المضيف بنفسه (رمز عبر `Icon` من الحزمة، ثم تسمية).

> **ملاحظة عن اللقطة.** سطح Rust هو `div.hk-select-popout-host[data-side][data-align]` (قماش HkSelectPanel، المُصرَّف بواسطة نظير `Select` — فهذا المكوّن لا يملك ورقة أنماط) يلفّ `div.hk-select-popout[aria-label]`، ثم يأتي `menu` من المضيف. وترسم Vue القواعد النحوية نفسها عبر `HkMenu` و`HkSelectPanel`. لا شيء هنا يُنقل بعيداً (teleport) في جانب Rust، فيرسم السطح حيث هو مكتوب.

## الطلب المتحكَّم فيه، ومساري الإغلاق

تحفظ Vue `open` و`request` و`menuEpoch` في refs، وتكشف `open(request)` / `close()` عبر `provide(CONTEXT_MENU_KEY)`. وكل فتح يزيد الـ epoch، مما **يعيد تركيب** نسخة `HkMenu` — فالقائمة البديلة تبدأ بمستويات تتابع نظيفة، وحارس رجوع نظيف، وبلا قائمة فرعية محوَّم عليها، دون تسابق مع تبديل إغلاق-ثم-إعادة-فتح عبر المُجدوِل.

ونظير Rust ليس فيه حالة مكوّن لكل نسخة ولا قناة provide/inject، لذا هو **متحكَّم فيه** بالكامل: المضيف يملك `open`، ويورّد المُشغِّل `x`/`y` (مع `viewport` الاختيارية)، و`title` ومحتوى `menu`، ويسمع طلب إغلاق عبر `on_close`. ولا شيء يُخزَّن. وقناتا الإغلاق هما Escape على اللوحة ونقرة خارج السطح؛ وكلتاهما تستدعي الكاتب نفسه، مرة واحدة بالضبط لكل فتح.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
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
| `defaults` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `ContextMenuProvider`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

النصف الأسفل من المنفذ نفسه 720×420 هو الربعان الآخران. مؤشر بطاقة Rust عند (400, 320) يقع تحت المنتصف الرأسي، فتنمو القائمة **إلى أعلى** — `data-side="top" data-align="start"` — وهذا هو الشيء الوحيد الذي لا يستطيع المثال الأول إظهاره. وتسلك بطاقة TSX المسار الآخر: تركّب `defaults` النظام العام للتطبيق (مستمع `contextmenu` على مستوى النافذة يتنازل للارتباطات على مستوى العنصر، ويستشير المساهمين المسجّلين — فقائمة الحافظة المدمجة تطالب بالعناصر القابلة للتحرير — ويكبت قائمة المنصّة في كل مكان آخر).

> **ثغرة Rust — لا نظام افتراضي.** لا توجد خاصية `defaults` في جانب Rust ولا نظير لـ `registerContextMenuDefault(...)`: فالنظير يرسم ما يعطيه المضيف ولا يستمع على النافذة أبداً. وتطبيق Rust يريد أن تكون "النقرة اليمنى ملكنا دائماً" يصل مستمع `contextmenu` الخاص به ويمرّر الطلب.

`[D]` **لا epoch ولا حالة نسخة.** إعادة تركيب `menuEpoch` في Vue موجودة لكي تبدأ قائمة جديدة نظيفة؛ أما نظير Rust فلا يرسم أي حالة نسخة قائمة أصلاً (فالمستوى/الصفوف محتوى من المضيف)، فلا شيء يُصفَّر — ولا شيء *يمكنه* تصفير قائمة متتالية في المضيف بين فتحين. ومضيف Rust ينفّذ التتابع عليه أن يمسحه بنفسه عند إعادة الفتح.

`[D]` طلب فتح **بلا محتوى** لا يرسم شيئاً في Rust (`context_menu_surface_shown(open, has_menu)` هي البوابة، وهي مصدَّرة للمضيفين الذين يريدون السؤال). ولا ترسم `HkMenu` المغلقة في Vue أي سطح أيضاً، لكن طلب Vue في حالة *الفتح* بمصفوفة `items` فارغة يرسم مع ذلك صندوق مستوى فارغ. وإن كان على الجانبين أن يبدوا متطابقين لطلب منحلّ، فليُصفِّ المضيف الطلب قبل تمريره.

> **خلل في المصدر (Rust).** يتحول `title` إلى `aria-label` للوحة (`aria-label={title}`، ويُسقط حين يكون فارغاً)، لكن اللوحة **لا تحمل `role="menu"`** — فهذا الدور والصفوف داخله من نصيب عنصر `menu` لدى المضيف. ومضيف Rust ينسى الدور يشحن منبثقة بلا تسمية وفيها أزرار قابلة للتركيز؛ أما Vue فيحصل على الدور من `HkMenu`. وسطر `role="menu"` في المثال أعلاه ليس زخرفة اختيارية.

> **خلل في المصدر (Vue).** تُوثَّق `close(announce)` بأنها تُطلق `onClose` "مرة واحدة بالضبط لكل فتح"، ويوجد علم `justSelected` أحادي الطلقة لإيقاف `update:open(false)` التابع للتحديد من إطلاقه مرة ثانية. وهذا العلم **قيمة منطقية واحدة مشتركة بين المزوّد كلّه**، و`onSelect` يضبطه بينما يُفرغ `request` أيضاً؛ فقائمة يفتحها معالج التحديد في الأثناء ترث العلم المتقادم، ويُبتلع إغلاقها الخاص بلا أي خطّاف إطلاقاً. أما نظير Rust فله كاتب إغلاق واحد فقط (Escape والنقرة الخارجية كلتاهما تستدعي `on_close`)، فلا يمكنه إعادة إنتاج النداء المكرّر أو المفقود — ولهذا على تطبيق Vue يفتح قائمة من `onSelect` أو `onClose` ألا يعدّ الخطّاف إشارة موثوقة على "إغلاق بلا تحديد".

## إمكانية الوصول

- يُسمّى السطح بـ `title` (`aria-label`)، و**دور القائمة مسؤولية المضيف**: ضع `role="menu"` على المستوى و`role="menuitem"` على الصفوف. ولا شيء يمرّر ذلك الدور من المزوّد في جانب Rust؛ وفي Vue يأتي من `HkMenu`.
- يغلق Escape القائمة **من اللوحة**، فيجب أن تحمل اللوحة التركيز ليصلها المفتاح. تُركّز `HkSelectPanel` في Vue عند الفتح؛ أما نظير Rust فلا يفعل — وعلى المضيف نقل التركيز إلى القائمة عند فتحها وإعادته إلى العنصر الذي فتحها.
- يرفض الجانبان النقر خارج السطح (`click`): فـ `HkMenu` في Vue يثبّت مستمع `document` في طور الالتقاط على حدث `click`؛ ودرع Rust يستمع لنقر الصفحة. لذا فالنقرة التي تبدأ داخل القائمة وتُفلت خارجها **لا** ترفضها في أي من الجانبين.
- النقر بالزر الأيمن ليس متاحاً لكل المستخدمين. فكل ما تقدّمه قائمة السياق يجب أن يكون قابلاً للوصول أيضاً من عنصر مرئي (زر قائمة لاحق في الصف، أو شريط الأدوات). قائمة السياق مُسرِّع، وليست المسار الوحيد أبداً.
- يصل مستخدمو لوحة المفاتيح إلى قائمة السياق عبر Shift+F10 / مفتاح قائمة السياق، الذي يُطلق `contextmenu` على العنصر المركَّز — والنظام الافتراضي في Vue (`defaults`) يوجّه ذلك أصلاً؛ أما مضيف Rust فعليه معالجة المفتاح بنفسه.
- `[D]` تفتح `HkMenu` في Vue لوحة أسفل الشاشة بعرض كامل مع حارس رجوع تحت 768px. أما مزوّد Rust فـ**لا لوحة فيه**: فالمحبوبة تُرسم عند كل عرض. والمضيف الذي يريد قواعد اللوحة عليه تركيب واحدة.
- `[D]` لا انعكاس تلقائي ولا تتابع ولا تنقّل بأسهم في صفوف نظير Rust — فهي عقود وقت تشغيل في `HkSelectPanel` / `HkMenu` (صناديق مقيسة، ولوحات لكل مستوى، ومستمعات على المستند). والربع *تفضيل* على الجانبين: في Vue لا تزال اللوحة تنعكس بعدها إن لم يستطع الجانب المختار استضافتها؛ وفي Rust لا شيء يفعل.

## المكوّنات ذات الصلة

- [Popover](./popover.md) — السطح المرتكز على المحتوى الذي يتعلّق بمُشغِّل.
- [SelectPanel](./select-panel.md) — قماش القائمة المنسدلة الذي يستعيره هذا السطح (`hk-select-popout*`) وهندسة اللوحة التي يثبّتها عند المؤشر.
- [PopupSelect](./popup-select.md) — محدّد بشكل حقل، حين تختار "القائمة" قيمة بدل تنفيذ فعل.
- [FloatingLayer](./floating-layer.md) — الهيكل الذي يجب أن يعيش أطول من النوافذ؛ ولا شيء على هذه الصفحة يطفو فوق حوار.
