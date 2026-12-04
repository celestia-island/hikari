---
title: FilterBar شريط تصفية
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar شريط تصفية

`HkFilterBar` هو شريط الترشيح المعياري لصفحات القوائم والجداول، في شكليه المعياريين: `inline` هو الصف العاري — سطح واحد، وصف حقول محاذى في الفتحة الافتراضية، وعمود إجراءات لاحق يحمل عدّاد المرشّحات النشطة وفعل Reset؛ و`popover` هو الشكل المطويّ — زر زناد واحد (أيقونة + وسم + عدّاد) يرتكز إليه الحقول نفسها مع تذييل Apply/Reset. والشريط يملك الكروم والعدّاد والفعلين؛ **والحقول لك.**

- المرشّحات التي *هي* تفاعل الصفحة الرئيسي (سجل كثيف) تكون `inline`؛ أما المرشّحات التي تضيّق صفحة فحسب فتكون `popover`، وهي الوضع الافتراضي — فشريط الترشيح لا يجب أن يحتلّ جزءاً من الصفحة احتلالاً دائماً.
- جاران يتّخذان موقفاً معاكساً: [FilterTrigger](./filter-trigger.md) يضع اللوحة نفسها خلف زر أيقونة في الترويسة، و[SearchTrigger](./search-trigger.md) يفعل ذلك بكلمة مفتاحية. استخدم هذا الشريط حين تكون الحقول ظاهرة دائماً أو بعمق صف واحد؛ واستخدم الزناد حين يجب أن تعرض الصفحة أداة موسومة فقط.
- صفوف الشروط التي ستضمّها لوحة هذا الشريط داخل سطح أضيق هي [FilterPanel](./filter-panel.md)؛ والاختيار المتعدّد لفصيلة واحدة يُفتح من حبّة هو [FilterChip](./filter-chip.md).

## الاستيراد

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

الصيغة في Rust هي `FilterBar(FilterBarProps { … })`؛ و`mode` هي `FilterBarMode::{Inline, Popover}`، و`label` هي `Option<String>` يعود `None` فيها إلى "Filters" المترجَم، والحقول هي فتحة `children`. وداخل `rsx!` يجوز حذف كل شيء؛ والوضع الافتراضي `Inline` والتذييل مطفأ افتراضياً.

## Inline: صف واحد وعدّاد وفعل Reset

يصيّر شكل inline `role="search"` بـ`aria-label` من `label`، وخلية `.hk-filter-bar-fields` تحمل عناصر تحكمك، وعموداً `.hk-filter-bar-actions`. وحبّة العدّاد (شعار `sm` أساسي) تُصيَّر **فقط ما دام شيء نشطاً**؛ وزر Reset شبحّي/صغير و**معطّل عند الصفر** لا مخفيّاً — فتبقى الأداة في موضعها بالضبط. وReset تُطلق `reset` ولا تغيّر أي حالة بنفسها: فحقولك تحدد ماذا يعني المحو.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

الحقلان أعلاه بديلان خاملان — فهذه الصفحة عن كروم الشريط، وبطاقة Rust لقطة ساكنة. وهما يرسمان الإطار الذي تبدأ به بطاقة TSX: منطقة واحدة مختارة (EU)، ومالك فارغ، والعدّاد النشط على 1. استبدل بهما مكوّنات الحقول الحقيقية لشريط حيّ.

## Popover: الشكل المطويّ وتذييله

يلفّ الشكل المطويّ زراً ثانوياً/صغيراً موسوماً بـ`label` (برمز الترشيح وحبّة العدّاد داخله)، ويفتح لوحة `.hk-filter-bar-panel` تحمل الحقول، وما دام `showFooter` مطفأً لا يظهر، تذييل Apply/Reset. وفعل Apply يغلق اللوحة **ثم** يُطلق `apply` — والترتيب مقصود (`open = false` ثم `emit("apply")`)، فالمضيف الذي يعيد الجلب عند `apply` يكون قد تجاوز الإغلاق أصلاً؛ وReset داخل التذييل يُطلق `reset` نفسها كما في شكل inline. أبقِ التذييل مطفأً فقط حين تلتزم الحقول من نفسها حيّةً.

حالة الفتح الخاصة بالمنبثقة هي حالة Vue (تبدأ مغلقة و`update:modelValue` في Vue تقودها)؛ والصيغة في Rust تأخذ `open` خاصيةً مُتحكَّم بها مع `on_open_change` مخرجاً. **واللقطة لا تستطيع فتح منبثقة**، فمثال Rust أدناه يمرّر `open: true` ليصيّر الإطار المفتوح ساكناً — فتلك هي الحالة لا التفاعل.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

شريط Rust الأول هو الإطار المطويّ (`aria-expanded="false"`، ولا لوحة في DOM)؛ والثاني هو المفتوح — لوحة وحقول وتذييل. وبطاقة TSX تبدأ مطويّة: اضغط الزناد لترى الإطار المفتوح نفسه، وApply لإغلاقه. ولا سبيل إلى كتابة "مفتوح" خاصيةً في TSX، لأن Vue تملك ذلك المرجع.

**[D]** في Vue تشترك حبّة العدّاد في الزناد ولوحة في المنبثقة الخاصة بالزناد؛ أما في Rust فلا وقت تشغيل للمنبثقة البتة — فاللوحة موضَّعة بإحداثيات مطلقة أمام جذر الشريط ذي `position: relative` عبر `filter_popup_layer_style`، فـ`placement` على شريط Rust تأخذ `PopoverPlacement` وتضع الطبقة سطرياً، بلا قياس ولا انقلاب ولا حصر في منفذ العرض. أما `placement` في Vue فتبلغ popper الحقيقي. الموضع نفسه على الشاشة للوحة bottom-start، والآلة مختلفة — فالارتكاز داخل سلف قابل للتمرير أو للقصّ قد يختلف.

## المعطّل وتعاقد العدّاد وترتيب الفعلين

تبلغ `disabled` ثلاثة مواضع: فعل reset (دائماً)، وفعل Apply في التذييل، وزناد المنبثقة. وهي لا تعطّل حقولك أبداً — فتلك عناصر تحكمك، والشريط لا يستطيع معرفة معنى "معطّل" عندها. والعدّاد **رقم توفّره أنت** (`activeCount`)؛ والشريط لا يتفقّد الحقول، فالشريط الذي يعرض `3` يقول لك إن ثلاث حالات حيّة، ومهمتك أن تُبقي ذلك صادقاً.

قاعدة العدّاد مشتركة في عائلة الترشيح كلها: [FilterTrigger](./filter-trigger.md) يحوّل عدّاداً غير صفري إلى نقطة زاوية بدلاً منه، و[FilterPanel](./filter-panel.md) يعدّ قيم الشروط غير الفارغة، و[FilterChip](./filter-chip.md) يعدّ تحديداً. اختر قاعدة عدّ واحدة لكل صفحة كي تتفق العلامات.

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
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
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**الخصائص** — `FilterBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

عند صفر مرشّحات نشطة يكون Reset في شكل inline معطّلاً (لا زائلاً)، وحبّة العدّاد لا تُصيَّر البتة، وزناد المنبثقة يحمل `disabled`؛ وشريط Rust المفتوح يُظهر حالة الزناد نفسها مع تعطيل فعلَي التذييل. و`class` على شريط Rust تُضاف إلى الجذر؛ وجانب Vue يأخذ صنفاً عادياً بالتسريب.

## إمكانية الوصول

- شكل inline **معلم بحث**: `role="search"` مسمّى بـ`label`. مرّر وسماً يقول ما يجري ترشيحه ("Ledger filters") لا "Filters" عامّاً، كي تكون قائمة المعالم قابلة للتنقّل.
- زناد المنبثقة زر حقيقي موسوم بـ`label`، ويحمل `aria-haspopup="dialog"` و`aria-expanded` حيّة، فحالة الكشف معلنة دائماً. وفي صيغة Rust تركب السمات نفسها الزر؛ ولا `aria-controls` في أي جانب (فاللوحة لا معرّف ثابت لها) — وأعطِ اللوحة عنواناً موسوماً إن احتاجت واحداً.
- حبّة العدّاد نص (`2`) داخل الزناد أو عمود الإجراءات؛ ولا وسم لها خاصاً بها، فقل "2 filters active" في `label` الخاص بالزر إن كان الرقم وحده غامضاً.
- فعل Reset `disabled` عند الصفر لا مخفيّاً — فعنصر تحكم يظهر ويزول أصعب في الإيجاد من عنصر يشيخ. أبقِ هذا السلوك إن صنعت عمود الإجراءات بيدك.
- تذييل Apply/Reset يخصّ شكل المنبثقة وحده؛ وشكل inline لا تذييل له، فشريط inline يلتزم حيّاً لا يحتاج فعلاً إضافياً.
- الحقول داخل الشريط لك: سمّها (`ariaLabel` على حقول المكتبة)، وأبقِ ترتيب DOM للحقول هو ترتيب القراءة الذي تريده.

## المكوّنات ذات الصلة

- [FilterTrigger](./filter-trigger.md) — اللوحة نفسها خلف زر أيقونة في الترويسة، بنقطة زاوية بدل عدّاد.
- [FilterPanel](./filter-panel.md) — صفوف الشروط التي يستطيع شريط inline ضمّها في فتحة حقوله.
- [FilterChip](./filter-chip.md) — زناد حبّة لفصيلة واحدة، لشريط فصائل بجوار الشريط.
- [SearchTrigger](./search-trigger.md) — توأم الزناد للكلمات المفتاحية، للصفحات التي تبحث أيضاً.
- [Table](./table.md) — القائمة التي يضيّقها الشريط.
