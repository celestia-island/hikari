---
title: حوار متكيّف
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog حوار متكيّف

`HkAdaptiveDialog` عقد حوار واحد بصدَفين: فوق 768px يرسم [HkModal](./modal.md) — الإطار الموسّط — وتحته يرسم [HkDrawer](./drawer.md) مرسوّاً على الحافة السفلية، أي لوح الهاتف. ويمرّر المستدعي `modelValue` واحدة، وعنواناً واحداً، وتذييلاً واحداً، ومتناً واحداً، والسطح يتكيّف من تلقاء نفسه؛ فالغلاف والطبقة z وقفل تمرير المتن ومعالجة التركيز وEscape كلها تأتي من المكوّن الداخلي المركَّب، ولا يُعاد تنفيذها أبداً في الغلاف.

- استعمله حين يجب أن يكون النموذج أو الملخص نفسه صالحاً على حاسوب محمول وعلى هاتف، وحين تكون إجابة الهاتف لوحاً فعلاً لا صفحة كاملة.
- الغلاف **منتقي صدَف زائد أربعة مفاصل**، لا حواراً ثالثاً: فسلسلة إعدادات عرض الحوار، ومقبض السحب، والمتن التلقائي التتبّع، ومكدّس النوافذ، كلها ما زالت شأن المكوّنات الداخلية.
- إن كان التصميم يستدعي لوحاً جانبياً، استخدم [Drawer](./drawer.md) مباشرةً؛ وإن كان السطح هو الإطار الموسّط دائماً، فاستخدم [HkModal](./modal.md) — فنقطة الانقطاع الإضافية لا تستحق كلفتها إلا حين يختلف تخطيط الهاتف.

## الاستيراد

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

الشكل الـ Rust دالة عادية، `AdaptiveDialog(AdaptiveDialogProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية، والحوار المغلق لا يرسم شيئاً. والخاصية الوحيدة التي لا يملكها Vue هي `viewport_width` — بديل النظير عن قراءة نقطة الانقطاع الحيّة في Vue (انظر القسم الثالث).

## عقد واحد، صدَفان

الانفصال هو `useBreakpoint().isMobile`، أي `width < 768`: فـ 768px بالضبط صارت حوار سطح مكتب. والأشياء الأربعة التي يوحّدها الغلاف هي:

- **المتن** — الفتحة الافتراضية تغذّي متن الحوار أو متن الدرج؛
- **الترويسة** — في الحوار هي شريط الترويسة الفرعي تحت شريط العنوان؛ وفي الدرج يركّب الصدَف `title + slot` بنفسه، لأن فتحة ترويسة HkDrawer *تحلّ محل* عنصر `span` العنوان؛
- **التذييل** — فتحة `footer` تغلب `footerActions` في الصدَفين، وهي الأولوية نفسها التي يطبّقها HkModal بنفسه؛ وHkDrawer لا يملك خاصية `footerActions`، فيرسم الغلاف صف الأزرار الصغيرة المكافئ داخل شريط تذييل الدرج؛
- **الإغلاق** — `update:modelValue` و`afterLeave` تُمرَّران من الصدَف المركَّب أياً كان.

`mobileSize` طول الدرج على المحور المرجع، وافتراضه `70vh` — وهو أيضاً حد HkDrawer الأعلى للوح سفلي، فلوح أطول يحتاج إلى `panelClass` بـ `max-height` خاص. و`panelClass` يُطبَّق على لوح الهاتف وحده؛ والحوار على سطح المكتب لا نظير له من الخطافات (والسمات لا تصل إلى لوح منقول عبر teleport أيضاً).

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

يعرض معاينة TSX الصدَف المطابق لمساحة العرض التي يقرأ فيها، مختاراً حيّاً. وسياج Rust لا يمرّر `viewport_width`، فيأخذ افتراض الخاصية `1280.0` وترسم البطاقة أعلاه صدَف **الحوار** — `div.hk-modal-root` مع صف إجراءات التذييل الذي يرسمه `Modal` الداخلي — أياً كان ما تكون عليه نافذة الطرفية فعلاً. وهذا هو بيت القصيد في القسم التالي؛ والمثال التالي يطلب اللوح صراحةً.

تُرسم `footerActions` في الصدَفين. وفي Vue هي عناصر `HButton` داخل شريط التذييل المركَّب أياً كان. وفي Rust هي عناصر `Button` الخاصة بالـ crate، والضغطة خاملة (انظر "فروق أصغر" أدناه).

## نقطة الانقطاع خاصية على جانب Rust

**[D]** يقرأ Vue مساحة العرض حيّة: فيشترك المكوّن في `useBreakpoint()` ويعيد الرسم في الصدَف الآخر في اللحظة التي تعبُر فيها النافذة 768px. أما الشكل الـ Rust فيأخذ `viewport_width: f64` بدل ذلك ويحسمها عبر الدالة النقية `adaptive_dialog_mode` — فـ `>= 768.0` حوار، وكل ما دونه (السالب و`NaN` شاملين) لوح. ولا يوجد مستمع تغيير حجم: فالنافذة التي تعبُر نقطة الانقطاع والحوار مفتوح **لا** تُعاد إلى الصدَف الآخر — بل يقيس المضيف ويعيد الرسم بالعرض الجديد، فيلتقط الرسم التالي الصدَف الآخر. والافتراضي `1280.0`، عرض سطح مكتب عن قصد، فالمضيف الذي ينسى الخاصية يحصل على الإطار لا على لوح مفاجئ.

و`adaptive_dialog_shell_class(mode)` تُرجع الشريط الذي يرسمه كل فرع (`hk-modal-content` / `hk-drawer-panel`)، و`AdaptiveDialogMode::token()` صيغة `"modal"` / `"sheet"` — وكلاهما معاونات نقية يستطيع المضيف استخدامها لتفريع نصّه هو دون إعادة استنباط القاعدة.

`[D]` في فرع اللوح يقابل صف Rust متغيرات إجراءات Vue الخمسة كلها مباشرةً بـ `ButtonVariant`، بما فيها `outline`. أما نظير `Modal` الداخلي فيطوي `outline` في `secondary` في صف تذييله هو؛ والغلاف لا يفعل، فيمكن أن يخرج `ModalAction` نفسه بمظهر مختلف بحسب الصدَف الذي رسمه.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

تطبع بطاقة Rust الحسمين بجانب حوار مفتوح بعرض هاتف، فترسم اللوح — `div.hk-drawer-panel.hk-drawer-bottom` — بينما ترسم بطاقة TSX الصدَف الذي تحسمه مساحة عرضها أياً كان.

## فروق أصغر يجدر معرفتها

تمرّ `closable` و`footerActions` والمتن كما هي دون مساس. وما **لا** يمرّ يستحق السرد، لأن الغلاف الذي يُسقط خاصية بصمت هو خلل الحوار الكلاسيكي:

- `draggable` يصل إلى حوار سطح المكتب ويُتجاهل على الهاتف (فـ HkDrawer لا سحب له)؛ والشكل الـ Rust لا يحاكيه إطلاقاً — فنظير `Modal` لا مقبض سحب له.
- `width` في Vue شأن الحوار وحده: فالدرج يأخذ دائماً `mobileSize` على محوره المرجع، بـ `max-width: 85vw` للوح جانبي و`max-height: 70vh` للوح سفلي.
- **`afterLeave` له تحذير في Vue يوثّقه الغلاف بنفسه**: إن عبرت مساحة العرض نقطة الانقطاع بينما انتقال الخروج جارٍ، يُفكّ تركيب الانتقال الداخلي دون إطلاق خطاف ما بعد المغادرة، فتلك الضغطة الواحدة في الإغلاق لا تمرّر `afterLeave` ولا استعادة تركيز الحوار. وهو نظيف من ناحية الموارد (فمقبض المنبثقة وقفل التمرير يُحرَّران عند فك التركيب)، لكن المستدعي الذي يسند التركيز على `afterLeave` يجب ألا يعتمد عليه أثناء قلب صدَف حيّ. والشكل الـ Rust لا `afterLeave` له إطلاقاً — فلا حافة مغادرة في أي من نظيرَي الصدَفين.
- `footerActions` تصل كبيانات على جانب Rust (`label` / `variant` / `loading` / `disabled`)؛ والضغطة خاملة. والحوار الـ Rust الذي يجب أن يتصرّف تذييله يمرّر فتحة `footer`، وهي تغلب `footer_actions` في الصدَفين تماماً كما في Vue.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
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
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**الخصائص** — `AdaptiveDialog`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## إمكانية الوصول

- العقد الميسَّر هو عقد الصدَف المركَّب. فالفرع المكتبي `role="dialog"` + `aria-modal="true"` + `aria-label` من العنوان في الحوار؛ والفرع الهاتفي لوح الدرج، بـ `role="dialog"` مع `aria-modal` تابع لـ `overlay` و`aria-label` من العنوان. ولأن الغلاف لا يضبط خاصية `overlay` أبداً، يُنشأ الدرج دائماً بـ `overlay: true`، فحوار الهاتف يُعلَن دائماً حواراً نمطياً. والحوار بلا `title` له سطح **بلا اسم** في الصدَفين — فمرّر عنواناً.
- Escape و✕ والقناع ودوران Tab كلها ما يفعله المكوّن الداخلي: فالحوار يصطاد Tab ويستعيد التركيز عند الإغلاق، والدرج يصطاد Tab داخل لوحه. والغلاف لا يضيف أي معالجة مفاتيح خاصة به.
- **[D]** الغلاف لا يمرّر حشو متن مستقلاً عن `panelClass`، ولا خطاف `padding`، ولا `surfaceTitle`، إلى أي من الصدَفين: فقناة التسمية الوحيدة هي `title`، و`aria-label` للحوار وتسمية المكدّس تساويان العنوان المرئي دائماً.
- قلب الصدَف أثناء تفاعل ينقل الشجرة بأكملها؛ ولأن الغلاف يفوّض عمل التركيز إلى الصدَفين، فتحذير المغادرة وحده أعلاه هو الموضع الذي يمكن أن يُقفز فيه التركيز. فلا تبنِ تدفّق إمكانية وصول (تسليم تركيز إلى حقل، أو إعلان) على `afterLeave` ما دامت مساحة العرض قد تتغيّر تحته.
- على جانب Rust لا يشحن أي من الصدَفين مصيدة تركيز، فعلى المضيف أن يضع التركيز ويستعيده بنفسه — والغلاف يرث تلك الثغرة بالضبط.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الصدَف المكتبي، والمكوّن الذي يُستعمل حين لا يحتاج السطح إلى التكيّف.
- [Drawer](./drawer.md) — صدَف الهاتف، والمكوّن الذي يُستعمل حين يجب أن يُرسى اللوح على جانب عن قصد.
- [ConfirmDialog](./confirm-dialog.md) — تأكيد قصير يبقى الإطار المضغوط في كل عرض.
- [ProgressDialog](./progress-dialog.md) — نافذة تقدّم غير قابلة للإغلاق على الإطار نفسه.
- [Popover](./popover.md) — الطبقة المرتكزة التي تنتقل بنفسها إلى لوح هاتف.
