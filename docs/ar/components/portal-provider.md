---
title: PortalProvider مزوّد البوابة
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider مزوّد البوابة

`PortalProvider` هو طبقة البوابة في Rust: يملك عملية تكديس المداخل العائمة (القوائم المنسدلة، والتنبيهات، والتلميحات) فوق الصفحة، ويرسمها عبر `PortalRender`، وهو العضو الذي يرسم طبقة واحدة لكل مدخل. وهو نصف المزوّد لواجهة سبقت مكوّنات المنبثقة المنعكسة، وهو القطعة التي يقرؤها `use_portal()` — فعدد من الأدوات الأقدم (بينها قائمة اقتراحات البحث) يبلغ جذر التراكب عبره.

و`PortalRender` لا صفحة خاصة به: فهو الراسم الذي يركّبه `PortalProvider` في نهاية مخرجه، والطريق الوحيد لبناء المضيف له مباشرةً هو `Signal<Vec<PortalEntry>>` صريحة (انظر "رسم المداخل" أدناه).

- فامدد يدك إليه من سطح **قديم** في Rust كوده الخاص للمنبثقة يستدعي `use_portal()` أصلاً فقط. فكود المنبثقة الجديد ينبغي أن يستخدم المكوّنات المنعكسة ([Popover](./popover.md)، و[Menu](./menu.md)، و[Tooltip](./tooltip.md))، وهي تحمل طبقيتها.
- والمزوّد **مضيف** الطبقة: ينشر السياق، ويفتح الجذر المثبَّت، ويرسم ما دُفع فيه. وهو لا يوضّع القوائم المنسدلة، ولا يضع التلميحات، ولا ينسّق البطاقات بنفسه — فراسمو المداخل في `PortalRender` يفعلون.
- والأسطح على شكل حوار **ليست** مداخل بوابة بعد الآن: فمتغيّرا `PortalEntry::Modal` / `Popover` القديمان تقاعدا مع عائلتَي `Modal` / `Popover` المنعكستين. وثلاثة أنواع مداخل تبقى: `Dropdown`، و`Toast`، و`Tooltip`.

## الاستيراد

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

**لا مكوّن Vue على هذا الجانب**: فـ `packages/vue/src` لا يشحن `HkPortalProvider`. ففي Vue البوابة عمل وقت التشغيل نفسه (فكل منبثقة أو تنبيه أو تلميح ينقل نفسه آنياً إلى جذر التراكب — `ensureOverlayRoot()` — ويسجّل نطاقه مع `usePopupManager()`)؛ ولا مكوّن مزوّد لتركيبه، فهذه صفحة خاصة بـ Rust.

و`PortalRender` يُوصل إليه كـ `hikari_components::portal::render::PortalRender` وعبر `use hikari_components::*` في برميل الجذر (فهو يعيش في `pub mod render`)، بينما لا يحمله الـ prelude؛ و`PortalContext` يُعاد تصديره من `hikari_components::portal` صراحةً.

## ما يفعله المزوّد

ينشئ قائمة مداخل واحدة (`Signal<Vec<PortalEntry>>`)، وينشرها `PortalContext` — `entries`، و`add_entry`، و`remove_entry`، و`clear_all` — ويرسم أبناءه يتبعهم `PortalRender` مربوط بالقائمة نفسها. ويقرأ `use_portal()` ذلك السياق ويستنسخ المقبض، فيستطيع ودجت أن يدفع مدخلاً (`portal.add_entry.call(entry)` — استدعِ حقل `Callback` لا البنية)، أو يُسقط واحداً (`portal.remove_entry.call(id)`)، أو يمسح الطبقة (`portal.clear_all.call(())`).

وترتيب المداخل هو ترتيب الرسم، وهو ترتيب التراكب أيضاً: فـ `PortalRender` يرقّم المداخل `10000 + index` داخل جذر مثبَّت بـ `z-index: 9999`. و`remove_entry` تحتفظ بكل ما معرّفه يختلف عن المعطى؛ و`clear_all` تفرّغ القائمة.

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

وقد جُرّب الاثنان في مثال حيّ في مساحة عمل التوثيق هذه وفشل كلاهما وقت الترجمة (ولم يُنتَج أي ثنائي): فـ `rsx!` يبحث عن بنية `<Name>Props` التي كانت الماكرو ستولّدها، ولا واحدة من الدالتين تعلنها. و`PortalProvider` لا تُستدعى مباشرةً كذلك — فوسيطها `Element` عارٍ، بينما أعاد الماكرو كتابة الشكل القابل للاستدعاء إلى بنية خصائص غير موجودة، فـ `PortalProvider(children_element)` يفشل بتفاوت نوع و`PortalProvider(PortalProviderProps { … })` بخطأ بنية مفقودة. و`PortalRender` هي التي لها شكل مباشر: `PortalRender(Some(signal))` يُترجم خارج كتلة `rsx!`. ولا واحدة منهما تصلح جسم سياج، فلا مثال Rust حيّ في هذه الصفحة؛ فاعتبر المقتطفات أدناه أشكال مواضع استدعاء.

## رسم المداخل

يأخذ `PortalRender` قيمة `entries: Option<Signal<Vec<PortalEntry>>>` (الافتراضية `None`، وهي لا ترسم شيئاً إطلاقاً — لا جذر ولا `div`) ويُسقط كل مدخل على أحد ثلاثة راسمين:

- **`Dropdown`** — تراكب `position: fixed` يغطّي منفذ العرض، بـ `pointer-events: auto`، بوجه التراكب المعتَّم أو الشفاف في الورقة (`mask_mode`)، ثم سطح القائمة المنسدلة الموضَّع بـ `strategy` للمدخل: فـ `Fixed(x, y)` يضعه عند تلك الإحداثيات، و`TriggerBased { placement }` يحسبه من `trigger_rect`، و`MouseBased` يهبط أيضاً على مسار `TriggerBased`. والنقرة على التراكب تُغلق المدخل؛ ومع `close_on_select` تُغلق نقرة على `.hk-menu-item` داخله أيضاً.
- **مدخل `Toast`** — صندوق `position: fixed` (`hk-toast`) مثبَّت على واحدة من ستة مواضع بـ `position` (`TopLeft` … `BottomRight`، والافتراضية `BottomRight`)، على 16 px من حافة منفذ العرض.
- **مدخل `Tooltip`** — فقاعة توضَّع من `trigger_rect` و`placement` (الاثنا عشر اتجاهاً)، مقيَّدة 8 px داخل منفذ العرض، بعنصر سهم اختياري.

وتتحرّك المداخل على مرحلتين — `Appearing` ← `Visible` عبر طلب إطار رسم، و`Disappearing` ← الإزالة بعد 200 ms — فالسطح الذي يُفتح ويُغلق بحركة لا يُزال فجأة. وعلى مضيف غير wasm يُترجم فرع الحركة خارجاً ويرسم المدخل في حالته الهدف؛ كما يسجّل `use_animated_portal_entry` كل مرحلة، ولهذا لا تستخدم النظائر في أماكن أخرى هذه الطبقة.

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## أنواع المداخل

`PortalEntry` عقد المدخل؛ والمتغيّرات الثلاثة تحمل ما يحتاجه كل راسم.

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` —  و`trigger_rect` هي `(x, y, width, height)` بإحداثيات منفذ العرض، و`children: Element`.
- `Toast { id, position, children }` —  و`position: ToastPosition`، و`children: Element`.
- `Tooltip { id, trigger_rect, placement, content, arrow }` —  و`content` **`String`**، فالتلميح عبر هذه الطبقة نص عادي بالبناء.

و`PortalContext` تحمل `entries` و`add_entry` و`remove_entry` و`clear_all` فقط — ولا مساعد `add_toast` / `add_dropdown` / `add_tooltip` **إطلاقاً**. فكل دفع يبنيه المستدعي كأحد متغيّرات `PortalEntry` الثلاثة.

و`generate_portal_id()` تمنح معرّفات فريدة في العملية (`portal-0`، `portal-1`، …) من `PORTAL_ID_COUNTER`، فالمضيف الذي يدفع مداخل لا يحتاج إلى اختراع مفاتيح.

<!-- api:start -->
## API

### Rust

**الخصائص** — `PortalProvider`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**الخصائص** — `PortalRender`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- جذر البوابة `div` مثبَّت بـ `pointer-events: none` و`z-index: 9999`؛ ولا يضيف دوراً ولا علامة معمارية ولا اسماً، فلا شيء داخله يُعلَن مختلفاً لأنه بوابة.
- والتركيز غير مُدار. فدفع مدخل قائمة منسدلة أو تنبيه لا ينقل التركيز ولا يحبسه ولا يعيده عند الإزالة — والمضيف الذي يحتاج دورة تركيز (عقد "فُتح من هنا، والإغلاق يعيده هناك") عليه تنفيذها حول المدخل نفسه.
- وتراكب `Dropdown` يُغلق بالنقر لكنه ليس حواراً: فلا `role="dialog"` ولا `aria-modal` ولا معالجة Escape. فقائمة منسدلة عبر البوابة لا تعلن نفسها حواراً للتقنيات المساعِدة.
- ومدخل التلميح يضع فقاعة لكنه لا يربط `aria-describedby` بالمشغّل ولا يعطي المحتوى `role="tooltip"`؛ فمستخدم قارئ الشاشة لا يسمع منه شيئاً. فمرّر الجملة نفسها عبر [Tooltip](./tooltip.md) حقيقية عندما يكون النص حاملاً لمعنى.
- وراسم مدخل التنبيه هو `ToastPortalEntry` الخاصة (صندوقها `div.hk-toast`)؛ وهي ليست مكوّناً عاماً، فلا مضيف يؤلّفها مباشرةً، والمنطقة الحيّة يجب أن تأتي من محتوى التنبيه داخلها.
- وEscape وقفل التمرير وعودة التركيز كلها للمضيف: فالطبقة لا تقرأ إدخال لوحة مفاتيح أبداً.

## المكوّنات ذات الصلة

- [Popover](./popover.md) — الطبقة المرتكزة المنعكسة التي ينبغي للكود الجديد أن يستخدمها.
- [Tooltip](./tooltip.md) — فقاعة التحويم المرتكزة بطبقيتها الخاصة.
- [Menu](./menu.md) — عائلة القوائم المنسدلة التي سبقها مدخل `Dropdown`.
- [Toast](./toast.md) — كومة الزاوية على جانب المكوّن من حكاية التنبيه.
