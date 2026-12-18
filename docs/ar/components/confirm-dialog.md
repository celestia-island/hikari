---
title: حوار تأكيد
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog حوار تأكيد

`HkConfirmDialog` هو التأكيد القصير: رسالة، وفعل أساسي، وفعل إلغاء، في الإطار المدمج 24rem لا في حوار نصف فارغ. وهو تركيب رقيق فوق [HkModal](./modal.md) — فالإطار والخلفية المعتمة وحصر التركيز ومسارَي Escape والطبقة العلوية كلها للحوار — وعقده الخاص يدور على معنى *القرار*: أي مسار يتخذه غلاف النافذة، وأي الحدثين يبلغ المستدعي.

- استعمله حين يكون الجواب ثنائياً والجملة قصيرة: "Delete these 3 rules?" — فعل وإلغاء.
- استخدم [Modal](./modal.md) حين يكون للسطح نموذج أو حقول عدة أو متناً يجب أن يقرأه المستخدم قبل أن يعمل؛ ولقرار أطول بمربّع اختيار أو تأكيد مكتوب، يكون الحوار كذلك المضيف الصحيح.
- للتأكيد المرفوع أمراً من موضع نداء لا يرسم مكوّنات، استخدم [MessageBox](./message-box.md)، النظير بأسلوب الأمر الذي يستضيف الزوج نفسه من الأزرار.

## الاستيراد

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

شكل Rust دالة عادية، `ConfirmDialog(ConfirmDialogProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية، والمغلق لا يرسم شيئاً. ولاحظ اسم علم الفتح على جانب Vue: هذا المكوّن يستخدم `open` / `update:open`، **لا** `modelValue`.

## قرار، وزرّان، ومسار إلغاء واحد

يعيش الزوج في شريط التذييل في الحوار: **الإجراء الأساسي أولاً**، والإلغاء ثانياً — وهو ترتيب صندوق الرسائل المشترك مع بقية العائلة. والصف صف بصري خالص، فينعكس تحت `dir="rtl"` دون أي منطق إعادة ترتيب. والرسالة تجلس فوقه في المتن، موسَّطة رأسياً قياساً إلى حد أدنى 4rem كي لا يبدو تأكيد من سطر واحد مضغوطاً.

يختار `confirmVariant` لون التأكيد: `danger` (الافتراضي — فالتأكيد عادةً عن شيء لا رجعة فيه) أو `primary`. وزر الإلغاء دائماً `secondary`. وكلا التسميتين ترجع إلى `hikari::confirmDialog.confirm` المحلية ("Confirm") و`hikari::confirmDialog.cancel` ("Cancel") حين تكون الخاصية فارغة، فلا تشحن صفحة زراً فارغاً غير مترجم أبداً.

يقفل `loading` القرار: فيختفي ✕ (فيُرسم الحوار بـ `closable: false`)، ويصير زر الإلغاء `disabled`، ويُظهر زر التأكيد حالة انشغاله. وهو الشكل الذي يريده المستدعي وهو ينتظر الإجراء خلف التأكيد — فلا يمكن الإجابة مرتين.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

ترسم البطاقتان الإطار نفسه بعرض 24rem مع شريط عنوانه وزوج التذييل. وفي لقطة الشاشة لا يفعل أي زر شيئاً؛ فوصّل الأحداث الثلاثة على جانب Vue والمعالجين `on_*` على جانب Rust.

## ما يفعله غلاف النافذة — ولماذا ليس عديم الأثر أبداً

`open` **مملوك للمستدعي** في الشكلين، فالإلغاء طلب فحسب: يُبلغ المكوّن المستدعي بأن يغلق، ويظل يرسم إلى أن يكتب المستدعي العلم مرة أخرى. والمهم هو *أي* قناة يسير فيها الإلغاء.

**[D]** تختلف Vue وRust على معنى غلاف النافذة، وسلوك Vue هو الذي يحتاجه المنتج:

- **Vue** — يفحص `onModalUpdate` طلب الحوار. فـ `true` يُمرَّر كـ `update:open`؛ و`false` يمرّ عبر `onCancel()`، وهو يُطلق `cancel` **و**تطلق `update:open(false)`. فالـ ✕ وضغطة الطبقة العلوية وEscape كلها **إلغاء**: فيُحسم وعد المستدعي المنتظر الجواب، وينزل الحوار. وهذا متعمَّد — فالسلوك الأسبق كان يمرّر الإغلاق كـ `update:open` وحده، فترك الحوار على الشاشة ووعد المستدعي معلّقاً حتى إزالة التركيب (حادثة 2026-09-11).
- **Rust** — يُوجَّه إلغاء غلاف النافذة **داخلياً إلى `on_close` في الحوار، ويوصله النظير إلى المعالج نفسه الذي يوصله `on_cancel`**. فينطلق `on_cancel`، و`on_open_change` **لا** يأخذ `false`. و`ConfirmDialogProps` لا تعرض `on_close` خاصة بها؛ فالمضيف الذي يستمع إلى `on_open_change` وحده يرى ✕ يبدو عديم الأثر إلى أن يعالج `on_cancel` أيضاً.

`loading` منقول بأمانة على الجانبين: `closable: false` على الحوار، وزر إلغاء معطَّل، وزر تأكيد منشغل. وفي Vue يختفي ✕ في تلك الحالة، فيُغلق مسار غلاف النافذة كلياً.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

إطار الانشغال: لا ✕ في شريط العنوان (فالحوار يُرسم غير قابل للإغلاق)، وزر إلغاء معتم، وتأكيد دائر. والبطاقتان الحالة نفسها، ولا واحدة منهما تحوّلها — فـ `loading` خاصية، لا شيء ينهيه المكوّن بنفسه.

## أوسع مما يبدو: ما لا يُمرَّر

يرسم الغلاف مجموعة ثابتة من سطح الحوار، وهذه المجموعة هي العقد كله: `title`، و`closable`، وإعداد العرض `24rem`، زائد الرسالة والزوج. وكل ما عدا ذلك في HkModal بعيد المنال — والمُنفّذان كذلك يتوقفان عن الاتفاق على *أين* يذهب الزوج:

- **[D] أين يُرسم الزوج.** تستضيف Vue زوج التأكيد في فتحة `footer` في HkModal (نقلة 2026-11-05، الفتحة نفسها التي يستخدمها [MessageBox](./message-box.md))، فتجلس الأزرار في شريط التذييل المؤطَّر. أما نظير Rust فيمرّر الرسالة *و*صف `hk-confirm-dialog-actions` كابنين لمتن `Modal`، فيُرسم الزوج **داخل المتن**، فوق حشوة الإطار السفلية ودون شريط فاصل. والأصناف متطابقة (`hk-confirm-dialog` و`hk-confirm-dialog-message` و`hk-confirm-dialog-actions` و`hk-confirm-dialog-btn`) والورقة المشتركة تحجّم الصف في الحالتين؛ والشريط هو ما يختلف.
- **مُصيّر الأزرار.** تستخدم Vue `HButton` (`size="md"`)؛ ويستخدم نظير Rust `Button` الخاص بالحزمة بـ `ButtonSize::Md`. وكلاهما يطلق عقد الأصناف نفسه (`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`)، فالصف يبدو متطابقاً؛ فاعتبره الزر نفسه لا ميزة ثانية.
- لا يعرض أي من الشكلين `width` أو`padding` أو`surfaceTitle` ولا أي من خصائص الحوار وقت التشغيل: فتلك القرارات مغلقة. وإن احتاج التأكيد واحداً منها فلم يعد تأكيداً — ابنِه بـ [HkModal](./modal.md).
- `title` اختيارية، وحذفها له كلفة. فرأس الحوار يُرسم حين يوجد عنوان، أو فتحة ترويسة، **أو** `closable`، فالترويسة موجودة دائماً هنا — والتأكيد بلا عنوان يرسم شريطاً يحوي **`h2` فارغاً** و✕، واسمه المتاح فارغ كذلك. فمرّر عنواناً لأي شيء سيلاقيه قارئ شاشة.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**الخصائص** — `ConfirmDialog`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

تأكيد برسالة وحدها مع زوج التسميتين الافتراضي: "Confirm" و"Cancel" يأتيان من حزمة i18n على الجانبين، فسياج الشيفرة نفسه يرسم أزراراً محلية في أي صفحة. أما ترميز Rust المرسوم لهذا السياج فهو `aria-label=""` على الإطار، و`<h2 class="hk-modal-title"></h2>` فارغ في الترويسة، والزوج داخل المتن — وهذا بالضبط سبب حاجة هذا الشكل إلى `title` قبل شحنه.

## إمكانية الوصول

- السطح سطح الحوار: `role="dialog"`، و`aria-modal="true"`، ودورة Tab محصورة، وتركيز يُعاد إلى الفاتح عند الإغلاق. وإطار التأكيد بعرض `24rem`؛ وعلى عروض اللمس ينمو الزرّان إلى هدف بحد أدنى 44px، ويأخذ كل زر حجمه من نصه — فيبقى لنصّ التأكيد الطويل حشوه الداخلي بدل أن يُلصق بالحواف.
- الاسم المتاح يأتي من `aria-label` في الحوار، وهو `title`. فالتأكيد بلا عنوان حوار بلا اسم، ونص الرسالة *محتوى* لا اسماً — فمرّر `title` دائماً.
- الفعل الأساسي أولاً في الـ DOM، تطابقاً مع عائلة صندوق الرسائل. و`confirmVariant="danger"` الإشارة الوحيدة التي يحملها المكوّن بنفسه — وهي لون فحسب؛ وصياغة الكلمات ("Delete" بدل "OK") عمل المستدعي، وهي ما يقوله قارئ الشاشة فعلاً.
- التسميتان الافتراضيتان محليتان عبر `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel`، فالتأكيد الذي لا يمرّر تسميات يُعلن ما زال بلغة الصفحة؛ والتسمية المخصّصة تستبدل ذلك الاحتياط بصمت، فترجمها من جانبك.
- **[D]** إطار Rust يكتب `aria-label` بلا شرط، فالتأكيد بلا عنوان يرسم `aria-label=""` بدل حذف السمة كما تفعل Vue. وفي الحالتين الحوار بلا اسم — والفرق فقط في وجود السمة.
- أثناء `loading` يكون زر الإلغاء `disabled` و✕ لا يُرسم إطلاقاً — فالحوار طريق مسدود حقيقي إلى أن يزيل المستدعي العلم. احرص على أن يحسم العمل المنتظر الحالة دائماً (`loading: false` عند الفشل أيضاً، أو إغلاق الحوار)، وإلا بقي المستخدم مع مفتاح Escape لم يعد يغلق.
- **[D]** يبلغ غلاف النافذة في Rust `on_cancel` عند إلغاء بلوحة المفاتيح أو بالطبقة العلوية لكنه لا يستدعي `on_open_change(false)` أبداً، فالمضيف الذي يعامل `on_open_change` قناة الإلغاء الوحيدة لن يرى الحوار يُغلق. عالج `on_cancel` للإلغاء؛ والمضيف الذي يحتاج قلب علم الفتح كذلك لا يحصل عليه من هذا المكوّن — فابنِ الحوار من `Modal` نفسه إن وجب أن يكون العلم حاكماً.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار الذي بُني عليه هذا المكوّن، ومضيف القرارات الأطول.
- [MessageBox](./message-box.md) — النظير بأسلوب الأمر الذي يستضيف زوج التذييل نفسه.
- [AdaptiveDialog](./adaptive-dialog.md) — حوار يتكيّف صدفه، حين يختلف التدفق على الهواتف.
- [Drawer](./drawer.md) — سطح مرسوّ على الحافة بدل مقاطعة موسَّطة.
- [ProgressDialog](./progress-dialog.md) — نافذة الانشغال غير القابلة للإغلاق، حين يكون الجواب "انتظر" لا "اختر".
