---
title: حوار
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal حوار

`HkModal` هو إطار النافذة في المكتبة: حوار موسَّط فوق خلفية معتّمة ضبابية، بشريط عنوان، ومتن يتمرّر، ونطاق تذييل اختياري، وكومة طبقة النوافذ كاملة خلفه — فخّ تركيز، وإغلاق بـ Escape وبالتراكب، ومدخل سجل يستهلكه زر الرجوع، وترتيب z إزاء الأسطح الأخرى، وتحوّل ارتفاع يقوده المحتوى. وكل حوار في المكتبة ليس تنبيهاً مبنيّ على هذا الإطار.

- استخدمه كلما وجب أن يكتمل عمل قبل أن تعود الصفحة ذات معنى: نموذج، أو لوحة إعدادات، أو اختيار مدمّر. وكل ما يمكن قراءته والصفحة صالحة للاستعمال مكانه منبثقة لا هذا.
- وعلى الهواتف يرسو الإطار نفسه كورقة سفلية (تحت 768px)، فيغطي مكوّن واحد الشكلين؛ و[Drawer](./drawer.md) اللوحة الجانبية المقصودة، و[AdaptiveDialog](./adaptive-dialog.md) الغلاف الذي يختار بين هذا الإطار ودرج حسب عرض منفذ العرض.
- و`Modal` في Rust عقد الطبقتين — قناع وإطار — مرسوم **في موضعه** لا منقولاً آنياً، وبلا آلة الكومة والتركيز والحركة. والقسم الثالث يسرد بالضبط ما يتركه للمضيف.

## الاستيراد

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

شكل Rust دالة عادية، `Modal(ModalProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، والافتراضي المغلق لا يرسم شيئاً إطلاقاً. و`HkPad` نوع الخاصية الوحيد الذي يعيش خارج glob الـ crate — فهو في `hikari_components::utils` لا في الـ prelude، فالمضيف الذي يضبط `padding: Some(HkPad::Lg)` يحتاج سطر الاستيراد الثالث ذاك.

## الفتح المتحكَّم به، ومعنى الإغلاق

`modelValue` هي الحالة الوحيدة. ولا يُغلق المكوّن نفسه أبداً: فالـ ✕ (المخفي عندما تكون `closable` خاطئة)، وضغطة على التراكب، ومفتاح Escape كلها تُطلق `update:modelValue` بـ `false`، ويبقى الحوار على الشاشة إلى أن يكتب المستدعي الخاصية عائدةً. وأيّاً كان السطح الطالب، فالقناة واحدة هي `update:modelValue` — لا حدث `close` منفصل.

والضغطة داخل الإطار لا تبلغ التراكب أبداً (فالإطار يوقف الانتشار)، فنقر حقل نموذج ليس إغلاقاً. ويُقرأ Escape عند الجذر، ويحتفظ به عنصر تحكم متداخل استهلكه أصلاً (`event.defaultPrevented`): فمنتقٍ داخل الحوار يستطيع أن يملك Escape دون أن تُغلق النافذة تحته.

و`surfaceTitle` الاسم الذي يمكن الوصول إليه للحوار (`aria-label`) وتغلب `title`؛ ونافذة بلا ترويسة — عارض صور، أو مخطط — تمرّرها ليبقى للسطح اسم. وتملأ `title` أيضاً الـ `h2` المرئي. **[D]** والاسمان ليسا متطابقين في الأثر: ففي Vue تسمّي `surfaceTitle` أيضاً طبقة مدير المنبثقات التي يسردها فتات كومة الحوارات؛ وشكل Rust بلا كومة، فلا تبلغ فيه إلا `aria-label`.

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

تُظهر البطاقتان الإطار المفتوح ساكناً — فاللقطة لا تُشغّل مسارات الإغلاق أبداً، فيُرسم ✕ هناك فقط. وفي بطاقة TSX لا شيء يجيب الضغطة ما دامت اللقطة معروضة؛ فوصل `onUpdate:modelValue` بـ `ref` (انظر مثال التفاعل أدناه) فيُغلقها ✕ والقناع وEscape جميعاً.

## العروض والتباعد ونطاق التذييل

تقبل `width` إعداداً مسبقاً مسمّى — `xs` ‏20rem، و`sm` ‏32rem (الافتراضي)، و`md` ‏40rem، و`lg` ‏56rem، و`xl` ‏72rem — أو أي قيمة `max-width` في CSS (`"560px"`، و`"50%"`). ويحلّ الشكلان الإعداد أولاً ثم يقيّدان النتيجة عند `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`، فلا يمتدّ الإطار من حافة إلى حافة أبداً؛ وقاعدة الورقة ≤767px تتجاوز السقف إلى العرض الكامل، وهو تخطيط الهاتف المقصود. والقيمة التي ليست إعداداً ولا طولاً (`"wide"` شاردة) تُمرَّر حرفياً — فيُسقطها المتصفح ويمتدّ الإطار على منفذ العرض؛ وتحذّر Vue من ذلك مرة في بناءات التطوير، وشكل Rust يبقى صامتاً.

و`padding` تعيد ضبط **المتن** وحده: فتكتب رمز `--hk-pad` المشترك (`none` / `xs` / `sm` / `md` / `lg`)، وهو يتجاوز تباعد المتن 1.5rem في الورقة. وعلى جانب Rust تكون الخاصية `Some(HkPad::Sm)` والنوع يُستورد منفصلاً (انظر أعلاه)؛ والمثال أدناه يُغفلها ليبقى السياج داخل الـ prelude. ويحتفظ شريط العنوان والتذييل برموز سمتهما، فلا يستطيع المضيف إسقاط الترويسة مصادفةً بتضييق المتن.

`bodyFill` يغيّر معنى ارتفاع المتن. وهو مطفأ (الافتراضي) يتحدّد حجم المتن بمحتواه ويتمرّر بعد تجاوز `max-height: 70vh`. وعند تشغيله يصبح ارتفاع المتن **ميزانية يتقاسمها المحتوى**: تتحوّل حاوية التمرير والداخلية إلى عمودين flex، فيأخذ ابن يحمل `flex: 1 1 auto; min-height: <floor>` كل متّسع للمتن ويعيده حين يقصر الإطار — ولا يتمرّر المتن إلا بعد جلوس كل ابن على حدّه الأدنى. والغرض منه نافذة محتواها سطح بحجم منفذ العرض (عارض صور، محرّر) لا يجب أن يتمرّر ما دام السطح ما يزال قابلاً للانكماش؛ وكل نافذة أخرى تحتفظ بمتن بحجم المحتوى. ويتكامل `windowed` معه — فأغلفة الصفوف تحتفظ بارتفاعها والمتن هو الذي يتمرّر. المتن المملوء عمود flex، حيث لا تُدمج الهوامش أبدًا: إيقاع التكديس العاري (قاعدة الهامش `> * + *`) لا يزال ينطبق، والمستهلك الذي يضع هوامش خاصة بين الأشقاء يراها تُضاف إليه (المتن المملوء المعتاد سطح واحد).

والتذييل أحد أربعة أشياء، بترتيب أسبقية: ففتحة `footer` تُرسم حرفياً؛ وإلا `footerActions` تُرسم أزراراً صغيرة بالترتيب المعطى؛ وفتحة `footerLead` تجلس عند البداية السطرية للصف نفسه، والإجراءات مثبَّتة عند النهاية السطرية؛ وبلا أي منها لا نطاق تذييل إطلاقاً (لا شريطاً فارغاً مؤطَّراً). و`variant` لإجراء التذييل ترجع إلى `secondary` وتقبل `primary` / `danger` / `ghost` / `outline`، بالإضافة إلى `loading` و`disabled` الخاصين به.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## الترويسة: عنوان يتقلّص، وبياناته الوصفية، والإجراءات

العنوان لا يدفع شيئًا خارج الترويسة أبدًا: فهو عنصر flex يحمل `min-width: 0`، فيتقلّص الاسم الطويل وينتهي بعلامة حذف بينما يبقى الإجراء و✕ مثبّتين عند النهاية السطرية. وتُوقف `headerMeta` الحبوب التي تصف العنوان — نوع الملف وحجمه — ملاصقة له، كحافة النهاية السطرية لمجموعة العنوان، فتُقرأ المجموعة كوحدة واحدة (`title [image/png] [4.7 MiB] …… [actions] [✕]`). وتبقى `headerActions` (أزرار أيقونة، حبوب الحالة) عند النهاية السطرية قبل زر الإغلاق مباشرة، وتجلس `headerLead` قبل العنوان. ولا تُرسم الترويسة إلا حين يملأها شيء: `title` أو `closable` أو أي من فتحات الترويسة ما عدا `headerActions` (فهي تزيّن ترويسة معروضة أصلًا).

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## وقت التشغيل الذي يحمله الإطار، والجزء في Rust

فيما يتجاوز الترميز، يشغّل إطار Vue آلة طبقة النوافذ: نطاق z في مدير المنبثقات (التراكب تحته، والإطار فوقه، وكلاهما يُعاد ترقيمه كلما تكدّست الأسطح)، وفخّ تركيز على Tab بأول عنصر قابل للتركيز مركَّزاً عند الفتح والتركيز مستعاداً إلى الفاتح عند الإغلاق، ومدخل سجل `backGuard` فيُغلق زر الرجوع في المتصفح النافذة بدل أن يغادر الصفحة، وحجز محتوى عبر انتقال الخروج، وتحوّل حجم ينمّي الإطار ويقلّصه مع المحتوى بدل الانقضاض، و`afterLeave` عند انتهاء حركة الخروج. و`backGuard` ترجع افتراضياً إلى true ولا معنى لها إلا مع `closable`: فنافذة ترفض Escape ترفض أيضاً ابتلاع زر الرجوع.

وخياران للمحتوى في Vue وحدهما. فـ `draggable` تحوّل الترويسة مقبض سحب يحرّك إطار الحاسوب (وورقة الهاتف لا تُسحب أبداً)؛ و`windowed` + `overscanScreens` يرسمان الأبناء القريبين من منفذ العرض فقط داخل المتن المتمرّر، و`autoFollow` تُبقي متناً متدفقاً مثبَّتاً في الأسفل — بعرض حبّة "Auto" مترجمة ما دام يتبع، وFAB للعودة إلى الأسفل بمجرد أن يمرّر المستخدم بعيداً.

**[D]** نظير `Modal` في Rust يعكس عقد الإطار (أصناف `.hk-modal-*` نفسها، والورقة نفسها المترجمة من `HkModal.scss`) وليس فيه شيء من ذلك الوقت. وهو يرسم في موضعه بـ `position: fixed` وبلا `<Teleport>`، فعلى المضيف إبعاده عن السلفاء المحوَّلين أو المحتويين بـ `contain`؛ ولا يحمل نطاق z، فترتيب DOM وسياق تراكب المضيف يقرّران ما يرسم فوق. وEscape مربوط على `.hk-modal-root` تماماً كما في Vue — لكن بلا فخّ تركيز لا يبلغ الحوار المفتاح إلا وشيء داخله يحمل التركيز، فمضيف Rust إما يركّز الإطار (`tabindex="-1"`) أو يوصل Escape بنفسه. ولا `afterLeave` (فلا مدير خروج)، ولا حارس رجوع، ولا سحب، ولا نافذية، ولا اتباع تلقائي.

و`footerActions` على جانب Rust بيانات بـ `on_click` اختياري: فيُوصل المعالج في `Button` المنعكسة، لكن اللقطة لا تُنفّذه. و`on_close` مشترك بين ✕ وضغطة التراكب وEscape.

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

الضغطة تضبط الإشارة على `false`؛ والإطار المعاد فتحه يرسم vnode الفارغ إلى أن يكتب المضيف `true` عائدةً، وهو العقد نفسه المملوك للمستدعي في Vue. وفي لقطة ثابتة لا شيء يعمل، فترسم البطاقة الإطار المفتوح حول زر "Reopen" فيها.

## التفاعل

يحفظ المثال التفاعلي `modelValue` في `ref`: فـ ✕ والقناع وEscape كلها تُطلق `false`، ويكتبها المضيف عائدةً، فيُفكّ تركيب الإطار بعد خروجه. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه؛ واللقطة لا معالج لها تشغّله.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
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
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**الخصائص** — `Modal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## إمكانية الوصول

- الإطار `role="dialog"` مع `aria-modal="true"` ويأخذ `aria-label` من `surfaceTitle` أولاً و`title` ثانياً. وحوار بلا أي منهما **بلا اسم يمكن الوصول إليه** — فمرّر أحدهما، حتى لنوافذ المظهر وحده.
- وتحبس Vue‏ Tab داخل الإطار، وتنقل التركيز إليه عند الفتح وتعيده إلى ما كان مركَّزاً قبل الإغلاق؛ ويحدث ذلك الاستعادة عند حافة الإنهاء، أي بعد حركة الخروج. أما إطار Rust فيشحن سمات `role` / `aria-modal` / `aria-label` و`tabindex="-1"` لكن بلا فخّ وبلا إدارة تركيز: فعلى المضيف وضع التركيز واستعادته.
- وEscape لا تُغلق إلا و`closable` صحيحة. وتقرأ Vue المفتاح عند الجذر، وتبتلعه عندما تعالجه (فلا ترى مستمعات Escape على مستوى الصفحة إجراءً ثانياً)، وتخضع لعنصر تحكم متداخل استدعى `preventDefault` أصلاً؛ ويعكس إطار Rust معالجة الضغط على الجذر، لكنه بلا فخّ لا يرى Escape إلا والتركيز داخل الحوار.
- و✕ زر حقيقي مسمّى بمفتاح i18n‏ `hikari::modal.close` ("Close")؛ وتقبل Vue إضافةً `closeLabel` لصياغة أدق ("Dismiss message"). وشكل Rust يستخدم الافتراضي المترجم دائماً.
- والتراكب `div` عادي، لا عنصراً قابلاً للتركيز: فهو إغلاق بالمؤشر فقط، والمسار اللوحي إلى النتيجة نفسها هو Escape. وضغطات التراكب مبوَّبة على `closable`، فلا تُغلق نافذة غير قابلة للإغلاق بنقرة شاردة.
- وما دامت مفتوحة تدفع Vue مدخل سجل (`backGuard`) فيُغلق زر رجوع النظام أعلى نافذة؛ ويُحرَّر عند الإغلاق ويُتجاوز للنوافذ غير القابلة للإغلاق، التي يجب ألا تبتلع إيماءة لا تستطيع الوفاء بها.

## المكوّنات ذات الصلة

- [AdaptiveDialog](./adaptive-dialog.md) — العقد نفسه، لكنه يرسم درجاً بدل هذا الإطار على الهواتف.
- [ConfirmDialog](./confirm-dialog.md) — تأكيد بـ 24rem مبني على هذا الإطار، بمسار إغلاق موصول بالإلغاء.
- [Drawer](./drawer.md) — النافذة المرساة على الحافة، عندما يجب أن يأتي السطح من جانب لا من الوسط.
- [ProgressDialog](./progress-dialog.md) — نافذة تقدّم غير قابلة للإغلاق يقودها خدمة مفردة.
- [MessageBox](./message-box.md) — واجهة التأكيد الأمرية لمواضع استدعاء لا ترسم مكوّناً.
- [Popover](./popover.md) — الطبقة المرتكزة للأسطح التي تبقى الصفحة صالحة خلفها.
