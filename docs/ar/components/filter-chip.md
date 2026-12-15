---
title: حبّة تصفية
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip حبّة تصفية

`HkFilterChip` هو عضو الفصائل في عائلة الترشيح: زناد حبّة يفتح منبثقة (ورقة سفلية على الهاتف) تحمل مجموعة حبّات اختيار متعدّد — بدائل فئة واحدة، كلها في موضع واحد. ونص الحبّة نفسه يعكس التحديد، فتقرأ الصفحة حالة ترشيحها دون فتح أي شيء.

- لجأ إليه حين ترشّح صفحة ببضعة فصائل **معدودة** جنباً إلى جنب — مزوّد، أو فئة، أو منطقة — حيث كل واحدة مجموعة قيم معروفة والاختيارات داخل المجموعة تتجمّع بـOR. وللشروط الحرة استخدم [FilterTrigger](./filter-trigger.md) و[FilterPanel](./filter-panel.md)؛ ولصف ظاهر دائماً استخدم [FilterBar](./filter-bar.md).
- الحبّة ليست `toggle`: فـ`toggle(value)` تبلّغ عن **خيار واحد** مقلوب، و`all()` تبلّغ عن حبّة الكل؛ و**المضيف** يقرّر هل تعني "الكل" المحو أم اختيار كل شيء. والقيم المحددة لا تتغيّر هنا أبداً — فـ`selected` مصدر الحقيقة الوحيد.
- مجموعة الحبّات نفسها هي [PillToggleGroup](./pill-toggle-group.md)؛ وهذا المكوّن يضيف الزناد ونظير الوسم والمنبثقة.

## الاستيراد

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` **ليست تصديراً في برميل الجذر** — فالاستيراد المسمّى من جذر الحزمة يفشل (`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`)، والاستيراد من المسار الفرعي أعلاه هو التهجئة التي تُحلّ. والصيغة في Rust هي `FilterChip(FilterChipProps { … })`؛ ونوع خيارها `FilterChipOption` (`value` و`label` و`icon` و`trailing`). وداخل `rsx!` يجوز حذف `options` و`selected` و`hint` ومفاصل الرموز الثلاثة والمعالجات؛ و`label` و`all_label` مطلوبتان.

## نظير الوسم وحبّة الكل

نص الحبّة هو `allLabel` حين لا شيء منتقى، وإلا فعناوين الوجهات المختارة **بالترتيب المعياري للخيارات** (لا ترتيب نقرها)، موصولةً بفواصل ومحدودةً بثلاثة مع ذيل ` +N` — ففصيلة باثني عشر اختياراً يجب ألا توسّع الشريط. و`chipText` تتجاوز النظير كلياً للمضيفين الذين تقول حبّتهم شيئاً آخر (ممرّ نطاقي يقرأ "VI – ★")؛ والاسم المتاح يتبع القاعدة نفسها: `label` وحدها بلا اختيارات، و`label: chipText` متى اشترك تحديد أو تجاوز، فالحالة المرئية لا يحجبها اسم فئة عارٍ أبداً. و`icon` تحوّل الزناد إلى زر **مرساة أيقونة**: فالحبّة المطويّة ترسم ذلك الرمز — vnode مبنيّة سلفاً (`h('svg', …)`) — بدل نصّها، على زر شريط أدوات شبحي (درجة الأيقونة 28px في العائلة)، والحالة المنتقاة تركب وجه `--on` الخاص بهذا البديل. و`label` تبقى الاسم المتاح، فالزر لا يُقرأ أبداً رمزاً بلا اسم، ونظير التحديد يبلغ ذلك الاسم وإن لم تعد العين تراه.

حبّة "الكل" البادئة تلبس الصبغة النشطة بالضبط حين لا شيء منتقى — فـ"الكل" حالة لا فعل. والضغط عليها يُطلق `all()` ولا يغيّر شيئاً بذاته.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

الاختيارات الأربعة كلها منتقاة، فالبطاقتان تقرآن **DeepSeek, OpenAI, Anthropic +1** وتلبس الحبّة وجهها النشط. اضغط الحبّة في بطاقة TSX لتفتح مجموعة الحبّات؛ وبطاقة Rust لقطة مغلقة — فلا منبثقة تُفتح هناك.

## المنبثقة والتلميحات ومفاصل المضيف

داخل المنبثقة كل حبّة زر بلا `role` بـ`aria-pressed` (والمجموعة `role="group"` مسمّاة بـ`label`)، ويجوز لكل حبّة رمز بادئ (`icon`) ورمز لاحق (`trailing` لكل خيار، و`allTrailing` لحبّة الكل). و`hint` تُضيف سطراً واحداً تحت المجموعة — فدلالات الفصيلة ("multi-select" أو "clears the others") حكاية المضيف يحكيها لا حكاية المكوّن. و`chipText` تتجاوز النظير كما وُصف.

مفاصل المضيف موجودة للشؤون على مستوى الشريط التي ليست من عمل هذا المكوّن: سفهم الفرز/الاتجاه (`renderChipTrailing` على الزناد، و`renderPillTrailing(value)` على كل حبّة)، وإزاحة محتوى المنبثقة (`padding`، افتراضياً `lg` لأن المنبثقة تحمل محتوى لا أصوات قائمة)، والإغلاق الخارجي (`closeOnBackdrop`) للأشرطة التي تملك إغلاقها.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

هنا نص الحبّة هو التجاوز الصريح `This month`، وسطر التلميح يجلس تحت الحبّات. والبطاقتان تعرضان هذا الإطار **المفتوح** — بطاقة TSX لأن مرجع `open` فيها يبدأ صحيحاً، وبطاقة Rust لأن `open: true` هو السبيل الوحيد إلى فتحها في لقطة. أغلق حبّة TSX لترى الزناد المطويّ بنص التجاوز نفسه.

## الفصائل المفردة وثغرات Rust والنبرة

الفصيلة التي يجب أن تسلك **اختياراً مفرداً** قاعدةُ المضيف لا المكوّن: اقرأ `onToggle` ثم أعد بناء `selected` بالقيمة الواحدة تلك (كما يفعل المثال أعلاه). فمجموعة الحبّات متعدّدة الاختيار بالبناء.

> **ثغرات Rust.** للنظير أربع — خصائص ومفاصل تخصّ Vue وحدها، لا نواقص في هذا الجانب: `selected` هي `Vec<String>` لا `Set` (والعضوية كل ما يحتاجه التعاقد، وVec يحفظ الخاصية قابلةً للمقارنة)؛ و`icon` فتحة `Element` لا مكوّناً أو اسماً تحلّه المجموعة؛ و**لا نمط مرساة أيقونة** — فالزناد يرسم النصّ دائماً، و`icon` هنا تسمّي الرمز البادئ لحبّة (`FilterChipOption::icon`)؛ و**لا قناة نبرة** — فـ`options[].tone` / `data-tone` في Vue (صبغة اللون لكل مسار) لا نظير لها، فيصدر النظير `data-active` وحدها. وقواعد النبرة في الورقة المضمّنة خاملة في صيغة Rust لا خاطئة.

ولا فرع ورقة سفلية هاتفية في Rust: فـ`sheetOnMobile` عرض تحصل عليه Vue من وقت تشغيل منبثقته، ويحفظ النظير الطبقة المرتكزة بينما يقرّر المضيف شكل العامل.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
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
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**الخصائص** — `FilterChip`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

لا شيء منتقى: تقرأ الحبّة "All tiers" بوجهها الساكن، وحبّة الكل ستكون المصبوغة في الداخل. وبطاقة Rust لا تحمل `padding` — فالإزاحة شأن منبثقة Vue؛ ومتن النظير صندوق الورقة نفسه.

## إمكانية الوصول

- الزناد زر حقيقي بـ`aria-haspopup="dialog"` و`aria-expanded` حيّة؛ واسمه المتاح (`label` وحدها، أو `label: chipText`) يحوي دائماً النص الذي تراه العين متى اشترك تحديد، فالحالة لا يحجبها اسم الفئة. و`title` تحمل الفئة العارية، وهي التلميح الذي تحتاجه حبّة طويلة.
- الزناد **لا يصيّر سهم كشف**: فالكشف يُعلَن بـ`aria-expanded`، ولهذا ليست تلك السمة زينة اختيارية. لا تنسّق الحبّة بحيث تكون حالة الكشف بصرية فقط.
- مجموعة الحبّات `role="group"` مسمّاة بـ`label`. وكل حبّة زر مقلّب بـ`aria-pressed`؛ وحبّة الكل جزء من المجموعة نفسها، فحالتها المضغوطة ("كل شيء معروض") معلنة بالمفردات نفسها.
- سطر التلميح نص عادي تحت المجموعة — بلا دور. فإن كانت دلالات الفصيلة (الاختيار المتعدّد، أو محو الآخرين) ركناً حاملاً، قللها في `hint` أو في سياق المجموعة كي يسمعها مستخدم قارئ الشاشة.
- طبقة Rust لا إدارة تركيز فيها ولا إغلاق بالنقر الخارجي: فالمضيف يفتحها (بكتابة `open`)، ويركّز على الحبّة الأولى، ويغلقها بـEscape أو بنقرة خارجها، ويعيد التركيز إلى الحبّة.

## المكوّنات ذات الصلة

- [PillToggleGroup](./pill-toggle-group.md) — الاختيار المتعدّد الذي تلفّه هذه المنبثقة.
- [FilterBar](./filter-bar.md) — الشريط الذي تجلس فيه هذه الحبّات.
- [FilterTrigger](./filter-trigger.md) — البديل ذو الشروط المهيكلة، للمرشّحات التي ليست مجموعة خيارات معروفة.
- [FilterPanel](./filter-panel.md) — صفوف الشروط خلف الزناد، حين لا تكفي فصيلة واحدة.
- [SearchTrigger](./search-trigger.md) — أداة الكلمة المفتاحية التي تتشارك الترويسة مع هذه الحبّات.
