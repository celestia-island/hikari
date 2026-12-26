---
title: منتقي منبثق
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect منتقي منبثق

`HkPopupSelect` منتقٍ متحكَّم به: مشغّل بشكل حقل مع قائمة منبثقة مرتكزة، وورقة سفلية على الهواتف. وهو موجود للصفوف الكثيفة التي تبدو ضخمة كـ `<select>` عادية — قيمة شرط تصفية، أو وحدة في شريط أدوات، أو مالك خلية جدول — وهو أصغر مكوّن في هذه المجموعة يُعدّ *عنصر تحكم كاملاً* لا سطحاً.

- استخدمه حيث لا يستطيع `<select>` أصلي أن يحمل تشريح الصف (سطر وصف ثانٍ، أو علامة تحديد، أو سقف تمرير) وحيث يكون الصف المحيط قد سمّى الحقل أصلاً (`hideLabel`). ولحقل نموذج عادي استخدم [Select](./select.md)؛ ولوحة محتواها ليس قائمة قيم استخدم [Popover](./popover.md).
- **وهو يستهلك بقية هذه المجموعة.** ففي Vue يرسم `HkPopover` للطبقة (`placement="bottom"`، و`offset: 4`، و`backdrop: false`، و`sheetOnMobile`، وتسمية الحقل عنواناً للورقة) و`HkScrollContainer` لمنفذ التمرير. وفي Rust يركّب `Popover` المنعكسة بتلك الخصائص بالضبط — والهندسة المرتكزة تأتي من `feedback::popover::popover_position_style` عبر ذلك النظير — فسلوك السطح في هذه الصفحة سلوك [Popover](./popover.md)، وسلوك الحقل خاص بها.
- وصفوف القائمة تحمل قواعد `data-highlighted` / `data-select-index` / `data-checked` نفسها التي في [SelectPanel](./select-panel.md)؛ والمكوّنان شقيقان، لا طبقتان إحداهما للأخرى.

## الاستيراد

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

شكل Rust هو `PopupSelect(PopupSelectProps { … })`. وتأخذ Vue فتحة افتراضية من `HkPopupSelectOption`s بالإضافة إلى خاصية `options`؛ ونظير Rust يرسم `options` وحده. يحصل الصف المخصّص في تلك الفتحة على نطاق `HkPopupSelectSlot` عند كل رسم — `select(value)` يُصدر القيمة ويغلق، و`close()` يغلق فقط، و`highlight(i)` مع `active(i)` ينقل مؤشر لوحة المفاتيح ويرسمه — الوصلات نفسها التي تحملها الصفوف الجاهزة. والمرساة `PopoverAnchorRect` (وVue تقيس `triggerRef` الخاصة بها) وتُمرَّر إلى `Popover` المعاد استعمالها.تدور مفاتيح الأسهم المؤشر وفق `options.length`، لذا فإن صفاً يضيفه الموضع بعد `options` لا يُبلغ إلا بالمؤشر؛ ويُحاذى التمرير على `data-select-index` للصف.

## المشغّل: ما يقوله، وكيف يدرج

نص المشغّل هو العنصر النائب ما دام النموذج فارغاً، وإلا تسمية الخيار المطابق، وإلا القيمة الخام — و`popup_select_display_label` هي التصريح المصدَّر لتلك السلسلة الاحتياطية، وتضيف `popup_select_trigger_value` الحارس الأخير (فالتسمية المحلولة الفارغة ترجع إلى العنصر النائب مرة أخرى). والسهم 16px عند `md` و14px عند `sm`، وتُبلِّغ `data-state` بـ `open` / `closed`.

والمفاتيح، معبَّراً عنها بـ `popup_select_key_action(key, open)` الخالصة:

- `Enter` / Space — تبديل.
- `ArrowDown` / `ArrowUp` و**الإغلاق** — فتح (ثم تعيد Vue بذر المؤشر من النموذج عبر مراقب؛ و`popup_select_open_highlight` هو ذلك البذر).
- `ArrowDown` / `ArrowUp` و**الفتح** — درج المؤشر بالالتفاف.
- `Escape` والفتح — إغلاق **واستهلاك**، فيحتفظ سطح يستضيف هذا المنتقي بـ Escape الخاصة به؛ والفتح مغلقاً — لا فعل هادئ يواصل الانتشار.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

تُظهر البطاقتان **عنصر التحكم المغلق**: `div.hk-popup-select-wrapper` ← `label.hk-popup-select-label` ← `button.hk-popup-select-trigger[data-state="closed"]` مع `span.hk-popup-select-value` يقرأ "Inbox" والسهم. وذلك ليس قيداً في مثال Rust — بل الافتراضي الأمين، لأن `open` تساوي `false` على الجانبين إلى أن يفتحها أحد. وبطاقة TSX حيّة: اضغطها، وادرج بالأسهم، واختر صفاً؛ وبطاقة Rust ترسم الإطار الذي تصفه خصائصها وتُبلِّغ بالقيمة المختارة عبر `on_value_change`.

> **فجوة مصدر (Rust).** لا Teleport في `Popover` المعاد استعمالها، فترسم الطبقة في موضعها بهندسة سطرية `position: fixed` مشتقة من `anchor`. فأعطِ `PopupSelect` في Rust `anchor` صريحاً (كما يفعل المثال الثاني أدناه) وإلا رجعت المنبثقة إلى صندوق الورقة الافتراضي — وفي عرض ثابت تكون سمة الدرع `data-hk-outside` غائبة (فلا صفحة تُستمع عليها)، وهو متوقَّع لا معطوب.

## الإطار المفتوح وتشريح الصف

الخيار الذي له `description` ينمو متناً من سطرين (`span.hk-popup-select-item-body` ← `-label` + `-desc`)؛ والخيار بلا وصف يحفظ الصف المخزني **بالضبط** — span تسمية عارٍ، بلا غلاف، وبلا إزاحة بصرية. وذلك التباين مقصود في المنبع (عقد R2): فلا يجوز أن يرشح التشريح الموصوف إلى صفوف لا شيء لتصفه.

و`open` و`highlighted_index` و`anchor` متحكَّم بها على جانب Rust (بكتّابَي `on_open_change` / `on_highlight_change`)، لأن الـ crate لا يخزّن شيئاً؛ وVue تحفظ الثلاثة في محليات وتنسّق النسخ عبر مفردة على مستوى الوحدة `activePopupId` فلا تُفتح إلا منبثقة واحدة في وقت واحد.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

بطاقة Rust هي الإطار **المفتوح**، مكتوباً كخصائص: `open: true`، والمؤشر على الصف 1، ومستطيل مرساة — لأن اللقطة لا تستطيع ضغط مشغّل. وما ترسمه هو طبقة المنبثقة المعاد استعمالها (`div[data-hk-popout-layer]` ← `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`) وداخلها `div.hk-popup-select-viewport` و`div.hk-popup-select-item` لكل خيار، و`data-highlighted` على الثاني و`data-checked` على الأول. وبطاقة TSX تبدأ مغلقة — اضغطها لترى الطبقة نفسها حيّة، بالصف ذي السطرين والصفوف المخزنية جنباً إلى جنب.

`[D]` **لا مفردة عابرة للنسخ.** فـ `activePopupId` في Vue تُغلق كل منبثقة مفتوحة أخرى عند فتح واحدة. ونظير Rust لا يخزّن شيئاً، فالمضيف الذي يريد "واحدة مفتوحة في وقت واحد" يحفظ معرّف فتح مشتركاً في حالته ويرسم الباقيات مغلقة.

`[D]` **لا `scrollIntoView`.** فـ Vue تستعلم `[data-select-index="…"]` وتمرّر المؤشر إلى العرض؛ ويُصدر النظير خطاف `data-select-index` نفسه ليستطيع المضيف ذلك، لكن المؤشر نفسه يتحرّك فقط.

`[D]` **لا `HkScrollContainer`.** فلا نظير لهذا المكوّن في Rust، فـ `.hk-popup-select-viewport` يُرسم مباشرةً بوظيفتي الحاوية مكتوبتين سطرياً (`popup_select_viewport_style()`: عمود flex، وفراغ `--space-2` وإزاحته، و`overflow-y: auto` فيتمرّر سقف اللوحة 240px بدل أن يقتطع). وغائب مظهر شريط التمرير التراكبي بالقاعدة نفسها.

## الحجم والتسمية والخطأ والنسخة بلا تعليق

`size` درجة الكثافة: فـ `md` مخزون حقل النموذج (مشغّل 2.5rem) و`sm` المضغوط (2rem) للصفوف الكثيفة — وهو التقسيم نفسه الذي تحمله `DatePicker` و`Input`. و`error` تلوّن المشغّل (`data-error` تحفظ نص الرسالة حرفياً) وترسم سطر `p.hk-popup-select-error` تحت عنصر التحكم. و`required` تُلحق علامة `*` داخل التسمية.

و`hideLabel` تكتم التسمية مع إبقاء `label` **دلالية**: فيأخذها المشغّل `aria-label`، وتحفظها الورقة عنواناً. وهذا هو الشكل الذي تحتاجه شبكة `[field | operator | value]` في [FilterPanel](./filter-panel.md) — فالحقل مسمّى أصلاً في الصف، فتسمية ثانية فوق عنصر التحكم تُقرأ تكراراً.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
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
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `PopupSelect`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

ترسم البطاقتان عنصر التحكم بلا تسمية والمعطوب: لا `label.hk-popup-select-label`، بل `aria-label="Scope"` على المشغّل بدلاً منها، و`data-error="Pick a scope before saving."` عليه أيضاً، وسطر الرسالة تحته. ولاحظ ما تفعله `required` حالما تكون `hideLabel` مفعّلة: فـ `*` تعيش داخل التسمية، فلا تسمية تُعلَّم — وعلم `required` **لا أثر مرئي له** في هذا الشكل على أي من الجانبين. فإن وجب أن يقول الشكل "required"، فقلها في العنصر النائب أو في نص الخطأ.

`[D]` **ترميز المشغّل يختلف تحت درجة sm.** فـ Vue ترسم `class={["hk-popup-select-trigger", ""]}` لـ `md` (مدخل مصفوفة فارغ)؛ ونظير Rust تُسقط الدرجة الفارغة فلا تُسلسل قائمة الأصناف أبداً مسافة مزدوجة. تجميلي، لكنه يعني أن مقارنة سلسلة `class="…"` صارمة بين الشجرتين ستختلف لكل منتقٍ `md`.

`[D]` **سمة التعطيل تُسلسل بشكل مختلف.** فـ Vue ترسم `disabled` المنطقية العارية؛ ونظير Rust يكتب `disabled=""`. وكلتاهما HTML صالح وكلتاهما تطابق `[disabled]`، لكن المضيف الذي يستعلم أو يؤكّد على السلسلة الحرفية للسمة سيرى تفاوتاً. فاختبر بـ `[disabled]`، لا بـ `[disabled="true"]`.

## إمكانية الوصول

- المشغّل `button type="button"` حقيقي؛ وعندما تُخفى التسمية يُسمّى بـ `aria-label={label}`، فـ `hideLabel` لا تكلّف عنصر التحكم اسمه أبداً. فأبقِ `label` مضبوطة حتى وأنت تخفيها.
- والمنبثقة منبثقة [Popover](./popover.md): لوحة `role="dialog"` مسمّاة بتسمية الحقل، ترسو كورقة حاجبة على الهواتف بمقبض و✕. والصفوف نفسها divs عادية تحمل علامات `data-*` — فعنصر التحكم هذا صندوق قائمة في المظهر وحده، ولا يُصدر `role="listbox"` / `aria-activedescendant` على أي من الجانبين. فإن احتاجت صفحة دلالات صندوق قائمة، وفّرها المضيف حول عنصر التحكم.
- ومفاتيح الأسهم تحرّك ظلاً هو مؤشر بصري لا الاختيار: فالقيمة تتغيّر فقط عند ضغط صف أو استخدام `Enter`، و`Escape` تُغلق طبقة واحدة فقط.
- ويُرسم `error` نصاً **و** `data-error` على المشغّل؛ والرسالة غير موصولة بـ `aria-describedby` أو `aria-invalid` على أي من الجانبين. فإن وجب إعلان فشل تحقّق، فعلى حقل النموذج المحيط أن يحمله.
- و`required` بصرية: فلا `aria-required` على المشغّل، وفي شكل `hideLabel` لا تُرسم العلامة إطلاقاً.
- والمشغّل المعطَّل لا يُفتح بنقرة ولا بأي مفتاح (`popup_select_key_action` لا يُستشار إلا وهو غير معطَّل) — لكن التسمية ما زالت مرسومة، فيحتفظ الحقل المعطَّل باسمه.

## المكوّنات ذات الصلة

- [Popover](./popover.md) — الطبقة التي يركّبها هذا العنصر.
- [SelectPanel](./select-panel.md) — سطح القائمة المنسدلة الآخر، لمحتوى مخصّص بدل قائمة قيم.
- [Select](./select.md) — الحقل المخزني، عندما يكفي عنصر تحكم بمظهر أصلي.
- [FilterPanel](./filter-panel.md) — شبكة الصفوف التي صُمّم `hideLabel` من أجلها.
