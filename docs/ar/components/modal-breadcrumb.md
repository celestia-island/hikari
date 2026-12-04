---
title: ModalBreadcrumb مسار النوافذ
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb مسار النوافذ

`HkModalBreadcrumb` مسار **النوافذ** المفتوحة لا الصفحات: شريط متمركز فوق ترويسة التطبيق يسرد مكدّس الطبقات — كل حوار ودرج، زائد أي سطح من نوع القائمة المنسدلة يحجب الصفحة حالياً كما تفعل النافذة — ويتيح للمستخدم الخروج منه بالرجوع خطوة خطوة. وهو لا يرسم شيئاً إطلاقاً حتى يبلغ المكدّس طبقتين، إذ لا شيء لنافذة واحدة تتنقّل فيه بينه وبين غيره.

- طبقات الشريط هي مكدّس طبقات المنبثقات لا الموجّه: فلمسار عبر المسارات استعمل مسار روابط عادياً، ولمعرفة الأسطح التي تكوّن ذلك المكدّس انظر `HkModal` و`HkDrawer` و`HkPopover`.
- كل فتاتة تعرض اسم طبقة واحدة (مقصوصاً على ميزانية تسمية)؛ والمكدّس كاملاً، الأعلى أولاً وبأسماء كاملة، يعيش في قائمة "…" — فالشريط معين تنقّل لا جرد كامل.
- والشريط زخرفة لا حوار: لا يفتح نافذة خاصة به، وطلب إغلاق الطبقات فوق اختيار ما طلبٌ — فالطبقة التي لم يسجّل مالكها قناة إغلاق تبقى ببساطة في موضعها.

## الاستيراد

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

الصيغة في Rust دالة عادية، `ModalBreadcrumb(ModalBreadcrumbProps { … })`. وكل خاصية تقبل الإغفال داخل `rsx!`؛ و`layers` المُغفَلة مكدّس فارغ يرسم لا شيء — كبوابة `visible` في Vue نفسها.

## المكدّس وفتاتاته

يرتّب الشريط الطبقات المعطاة له بحسب `z_index` — ترتيب طلاء المكدّس، فالنافذة العليا هي الفتاتة الأخيرة — ويُبقي أنواع النوافذ (`modal` و`drawer`) بلا شرط، زائد أي نوع آخر ما دام `blocking`. وراية الحجب هي ما يحمله سطح من نوع القائمة المنسدلة ما دام مرسىً لوحاً سفلياً؛ أما قائمة سطح مكتب مرتكزة فرابط غير حاجب ولا يظهر هنا أبداً. وكل طبقة باقية تصير فتاتة واحدة، والحالية (العليا) تأخذ صنف اللكنة كي تستقرّ العين حيث يوجد المستخدم فعلاً؛ والفتاتات يفصلها سهم.

والطبقة التي لا تحمل اسماً لا تُترك بلا اسم: فهي ترجع إلى ملاذ أخير مترجم — "Window" لنوع نافذة، و"Menu" لسطح من نوع القائمة المنسدلة — فالنافذة بلا اسم تُقرأ نافذةً لا "Layer 3" مجرّدة. والعنوان *الفارغ* يأخذ الملاذ نفسه كذلك، لأن `title || fallback` في Vue اختبار صدق لا اختبار null.

و`max_label_units` هو أقصى ما قد ترسمه تسمية ما، بوحدات الرموز عريضة العرض (رمز CJK واحد = 1، ورمز لاتيني = 0.5)، وعلامة الحذف تُحتسب داخل تلك الميزانية. والتسمية التي تتّسع تُرسم بايتاً ببايت؛ وما لا يتّسع يُقص ويصير فتاتة قابلة للنقر تكشف الاسم كاملاً (انظر القسم الأخير).

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

نصفا هذا الزوج غير متناظرين، والسبب هو مصدر المكدّس. فـ Vue لا يملك خاصية `layers` إطلاقاً: بل يقرأ سجل المنبثقات في التطبيق، فسبيله الوحيد لمنح الشريط ما يعرضه هو فتح نوافذ حقيقية، وهو ما يجب ألا تتركه صفحة توثيق خلفها. ولذلك يرسم نصف TSX المكوّن بلا مكدّس، وهو *أيضاً* الوصف الصادق لحالته الافتراضية — لا شيء إطلاقاً. ونصف Rust يأخذ المكدّس خاصيةً وهو شريط ثلاثي الطبقات كامل قائم بذاته.

## الطيّ والمشغّل والقائمة

حين يكون المكدّس أعرض من الشريط تنطوي الطبقات **الرائدة** خلف مشغّل "…"؛ ويبقى الذيل يُرسم عادياً، ويبقى المشغّل مركَّباً كلما كانت قائمته مفتوحة. وأي بادئة تنطوي يُقرَّر من عرض مقيس في Vue ومن الرياضيات البحتة في Rust، لكن الجواب واحد في الحالتين: أطول ذيل مرئي هو الذي يفوز، والطبقة الأخيرة لا تُطوى أبداً — فإن فاضت حتى الطبقة الحالية وحدها احتفظت بالشريط وبعلامة حذفها الخاصة.

و`hidden_count` هو عدد الطبقات الرائدة خلف المشغّل، ويُقيَّد بحيث يحتفظ الذيل بالطبقة الحالية على الأقل. والمشغّل `<button>` حقيقي بـ `aria-haspopup="dialog"` و`aria-expanded` يتبع القائمة؛ والقائمة التي يفتحها تسرد كل الطبقات، الأعلى أولاً، بأسماء كاملة لا يبلغها قيد الشريط أبداً. واختيار صف يطلب من المضيف إغلاق كل ما استُكدّس فوق تلك الطبقة.

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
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
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**الخصائص** — `ModalBreadcrumb`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

الشريط المطوي أعلاه صيغة Rust وحدها؛ ونظيره في TSX هو `<HkModalBreadcrumb />` الفارغ نفسه الوارد في الزوج السابق، وهو لا يرسم شيئاً بلا مكدّس من السجل.

## ما تختلف فيه الصيغتان

Vue يقيس DOM الحيّ: فنسخة خارج الشاشة من كل فتاتة هي مسطرة الشريط، وترويسة التطبيق تمنحه خطّ منتصفه، و`ResizeObserver` يعيد تقرير الطيّ حين تحرّك تبديلة خط وب تأليف صندوقاً، ودقّة بطيئة تعيد اشتقاق الأعلى. والشريط ينتقل كذلك إلى جذر الطبقة العلوية، وينشر نطاقه الأعلى على `<body>` لعائلة الألواح، ويملك Escape لمنبثقتيه.

**[D]** ونظير Rust **بلا واجهة قياس**: فـ `hidden_count` و`strip_top_px` و`max_width_px` يزوّدها المضيف، و`None` يرسم على الهندسة الاحتياطية (فراغ واحد فوق الشريط زائد نصف ارتفاعه البالغ 43px)، والنسخة ما زالت تُرسم كي يحصل المضيف الذي يقيسها على المسطرة نفسها. والرياضيات التي تحوّل القياسات إلى تلك القيم مُصدَّرة دوالَّ عادية — `modal_breadcrumb_fold_count` و`modal_breadcrumb_content_budget` و`modal_breadcrumb_strip_top` و`modal_breadcrumb_sheet_band`.

**[D]** ولا انتقال ولا جذر طبقة علوية ولا سجل منبثقات: فالشريط يُرسم حيث يوضع، وقائمة الطبقات تصل خاصيةَ `layers`، ولذلك لا تستطيع القائمة إسقاط لوحها المسجَّل الخاص كما تفعل قائمة Vue — فالمضيف الذي تُسجّل منبثقة قائمته طبقةً حاجبة عليه أن يستبعد ذلك المعرّف من `layers` بنفسه. **[D]** وEscape يملكه `Popover` المنظير للوحته هو؛ والمضيف الذي يحتاج الشريط داخل سلسلة Escape أوسع يركّبه هناك. وصفوف كل الطبقات خطافات DOM في `HkMenuPanel` / `HkMenuActionItem` (`hk-menu-list` و`hk-menu-action-item`) يرسمها هذا المكوّن، لا نُسخاً من تلك المكوّنات.

## إمكانية الوصول

- الشريط `<nav>` مسمّى "Window layers" بـ `aria-live="polite"`: فانضمام طبقة أو مغادرتها يُعلَن تحديثاً لمنطقة لا تغيّراً صامتاً تحت المستخدم. وأبقِ المكدّس ضحلاً — فالمكدّس العميق يجعل كل فتح انفجار إعادة إعلان.
- والتسمية `hikari::modal.stackLabel` على جانب Vue و`components.hk.modalBreadcrumb.stackLabel` على جانب Rust — الحرفي الإنجليزي نفسه تحت مساحَي أسماء مختلفتين — فترجمة تُضاف إلى قاموس واحد وحده تترك الصيغتين تتكلّمان لغتين مختلفتين.
- ونسخة القياس `aria-hidden="true"`، فيسمع مستخدم قارئ الشاشة كل طبقة مرة واحدة لا مرتين: فالمسطرة نسخة كاملة من كل فتاتة بعرضها الطبيعي، ولولا السمة لضاعفت الشريط في شجرة إمكانية الوصول.
- والتسمية المقصوصة `<button>` اسمه الميسَّر هو اسم الطبقة **الكامل** لا السلسلة المقصوصة؛ والتسمية غير المقصوصة نص عادي بلا موقف تركيز. فالفتاتة المقصوصة قابلة للبلوغ بلوحة المفاتيح، وتفعيلها يفتح سطح الكشف.
- ومشغّل "…" `<button>` بـ `aria-label` "All layers" و`aria-haspopup="dialog"` و`aria-expanded`، فتُعلَن حالته قبل ظهور القائمة؛ والقائمة نفسها `role="menu"` من صفوف `role="menuitem"` والطبقة الحالية معلّمة محدَّدة.
- والخروج من القائمة أو سطح الكشف أو اللوح بـ Escape شغلُ `Popover` المنظير على جانب Rust؛ وعلى جانب Vue يستمع الشريط لـ Escape ما دام أي من السطحين مفتوحاً.

## المكوّنات ذات الصلة

- [DockBar](./dock-bar.md) — قطعة الزخرفة الأخرى التي تعوم فوق حافة صفحة؛ وهذه تمتد عبر الأعلى.
- `HkModal` — طبقة النافذة التي تحمل فتاتةٌ اسمها.
- `HkDrawer` — الطبقة الجانبية التي تنضم إلى المكدّس مثل الحوار بالضبط.
- `HkPopover` — يملك صيغة المرتكز-أو-اللوح التي تستعملها القائمة وسطح الكشف كلاهما.
