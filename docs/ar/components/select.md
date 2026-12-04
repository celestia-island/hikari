---
title: Select قائمة منسدلة
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select قائمة منسدلة

`HkSelect` هو حقل الاختيار المنسدل: تسمية، ومشغّل زر يعرض تسمية الخيار المختار (أو العنصر النائب ما دام لم يُنتقَ شيء) وسهماً، و — بمجرد أن يُفتح — قائمة الخيارات. وعلى الحاسوب تكون القائمة لوحة خارجة مرتكزة؛ وتحت 768px تصير ورقة سفلية بدلاً منها. فاستخدمه عندما تخرج قيمة واحدة من قائمة ثابتة مرتَّبة وتكون المجموعة كاملة أطول من أن تُعرض دفعة واحدة.

- والمجموعة القليلة التي تتّسع كلها في الصفحة خيرٌ لها أن تكون عنصر تحكم لكل منها: [HkRadio](./radio.md) لاختيار واحد، و[HkCheckbox](./checkbox.md) لعدة.
- والقرار الثنائي تشغيل/إيقاف [HkSwitch](./switch.md)، والقيمة على مسار متصل [HkSlider](./slider.md) — وكلاهما يقول حالته بلا فتح سطح.
- وحقل تصفية يضيّق قائمة أثناء الكتابة هو [HkSearchInput](./search-input.md).

## الاستيراد

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

شكل Rust دالة عادية، `Select(SelectProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، والخاصية المحذوفة تأخذ قيمتها الافتراضية. وشكل Vue متحكَّم به (`modelValue` + `update:modelValue`)؛ وشكل Rust لقطة ساكنة، فأمثلته تمرّر القيمة التي يحملها الحقل. وكلا الشكلين يُبقيان حالة الكشف — وفي Rust الصف المظلَّل — خارج المكوّن؛ انظر [الفتح والتظليل](#opening-and-highlighting).

## الخيارات والحالات

`options` القائمة: فكل مدخل يحمل `value` (ما يُطلق)، و`label` (ما يقرؤه الصف والمشغّل)، و`disabled` اختيارية. ويعرض المشغّل تسمية الخيار المطابق لـ `modelValue`؛ وعندما لا يطابق شيء تُعرض القيمة الخام، وما دامت `modelValue` فارغة ينهض `placeholder` مقامها. ويرسم `label` التسمية، وتُلحق `required` علامة `*`، و`error` تحوّل المشغّل إلى الأحمر وتطبع سطراً تحته، و`disabled` تعتّم الحقل كله وتُخرجه من ترتيب التبويب.

واللوحة ليست في اللقطة: فلقطة شاشة لهذه الصفحة تُظهر كل مرحلة أدناه بمشغّلها فقط، مغلقة. أما المرحلة الأولى في القسم التالي فتُظهر اللوحة الخارجة المفتوحة بدلاً منها — فالصورة الثابتة لا تستطيع ضغط زر، فذلك المثال يضغط المشغّل بنفسه بعد تركيب الحقل.

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## السطح المفتوح

ضغط المشغّل يقلب السطح. وعلى الحاسوب لوحة خارجة مرتكزة على المشغّل، و`placement` تقرّر الجانب والمحاذاة — `bottom-start` (الافتراضية)، و`bottom-center`، و`bottom-end`، و`top-start`، و`top-center`، و`top-end` — وتنمو صعوداً للقيم `top-*`، وهو ما يحتاجه حقل مثبَّت في أسفل منفذ العرض. وتحت 768px ترسو القائمة نفسها كورقة سفلية بمقبض وعنوان و✕، أيّاً قال `placement`. و`panelTitle` تسمّي السطح المفتوح دون رسم تسمية على الحقل نفسه، فالحقل المسمّى بصف معنون حوله ما زال يسجّل السطح باسم.

ومثال Vue يضغط مشغّله بعد التركيب، وهي الطريقة الوحيدة التي تستطيع بها صورة ثابتة إظهار اللوحة المفتوحة: فالبطاقة الخارجة مرتكزة على الحقل، وتسرد الخيارات نفسها والحالي معلَّم، وكل صف `div` عادي — وضغط المشغّل على الصفحة الحيّة يقلب السطح.

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## الفتح والتظليل

الكشف داخلي في Vue: فالمكوّن يملك `isOpen`، وضغط المشغّل يقلبه. ولا نظير لكل نسخة في Rust لتحفظ شيئاً، فالعلم نفسه هناك زوج خصائص — `open` + `on_open_change`، يُبلِّغ بالحالة المطلوبة لضغط مشغّل أو تثبيت صف أو Escape أو نقرة خارج الحقل، ويكتبها المضيف عائدةً. والمستدعي في Vue يقرأ القيمة المختارة من `update:modelValue`؛ ولا يحتاج إلى ربط `open`.

والتظليل زوج ثانٍ، وهو الفرق الحقيقي الوحيد بين الشكلين. فـ Vue تحفظ `highlightedIndex` في مرجع محلي، وتبذره بالاختيار الحالي عند فتح اللوحة، وتحرّكه بمفاتيح الأسهم والمؤشر. أما نظير Rust فلا نظير لكل نسخة يحفظ شيئاً، فالفهرس هو `highlighted_index` + `on_highlight_change`: يستوره المضيف ويمرّره عائداً، وترسم الصفوف `data-highlighted` من آخر ما سجّله المضيف. وفي اللوحة الخارجة على الحاسوب تُبلِّغ الصفوف أيضاً بتحويم المؤشر عبر القناة نفسها.

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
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
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `Select`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## إمكانية الوصول

- المشغّل `<button type="button">` حقيقي: فـ Enter وSpace يفتحان الحقل، ومفاتيح الأسهم تدرج التظليل، وEnter تُثبّت الصف المظلَّل — والصف المعطَّل يرفض التثبيت بصمت.
- وإEscape تُغلق اللوحة المفتوحة وتوقف الانتشار، فضغطة واحدة لا تُغلق القائمة والحوار الذي يجلس فيه معاً. والحقل المغلق يمرّر Escape إلى مضيفه.
- و`required` تُرسم علامة `*` على التسمية لا كسمة `aria-required`؛ فمرّر الشرط في النص المحيط أيضاً إن وجبت أن تسمعه التقنيات المساعِدة.
- والتسمية `<label>` عادية بلا `for` في أي من الشكلين، والمشغّل لا يحمل `aria-labelledby`. فأبقِ اسم الحقل قصيراً وكرّره في عنوان السطح (`panelTitle`) عندما تعيش تسمية الحقل في ترويسة صف.
- والسطح المفتوح يحمل `aria-label` من `panelTitle` (أو `label`)؛ والورقة المحمولة `role="dialog"` بـ `aria-modal`، فيعلن قارئ الشاشة القائمة لا حالة المشغّل.
- والصف ليس عنصر تحكم أصلياً: فاقرأ حالته عبر التسميات التي تمرّرها، لا عبر أدوات اختيار.

## المكوّنات ذات الصلة

- [HkRadio](./radio.md) — اختيار واحد من قائمة قصيرة، كل خياراتها مرئية.
- [HkCheckbox](./checkbox.md) — اختيارات عدة لا تحتاج سطحاً.
- [HkSwitch](./switch.md) — حالة تشغيل/إيقاف لا تشغل حيّزاً.
- [HkSlider](./slider.md) — قيمة على مسار متصل.
- [HkSearchInput](./search-input.md) — حقل يصفّي قائمة أثناء الكتابة.
- [HkFormField](./form-field.md) — الغلاف المشترك لتسمية وعنصر تحكم وسطر رسالته.
