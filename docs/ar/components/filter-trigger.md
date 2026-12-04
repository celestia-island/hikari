---
title: FilterTrigger مشغّل التصفية
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger مشغّل التصفية

`HkFilterTrigger` هو أداة الترشيح في الترويسة: زر أيقونة شبحّي على سلّم إجراءات الكروم (ghost/32 على الشاشات العريضة، وghost/28 الضيقة) يرتكز إليه [FilterPanel](./filter-panel.md) في منبثقة على سطح المكتب وورقة سفلية على الهاتف، ويلبس نقطة خضراء في زاويته السفلية اليمنى ما دام أي شرط يحمل قيمة. وهو الشقيق المطويّ لـ[FilterBar](./filter-bar.md): اللوحة نفسها والحالة نفسها، لكن الصفحة لا تعرض إلا زراً موسوماً إلى أن يسأل أحد.

- لجأ إليه حين لا يجب أن تحتلّ المرشّحات جزءاً من الصفحة — صف إجراءات الترويسة، بجوار أداة البحث. ولجأ إلى [FilterBar](./filter-bar.md) حين تكون الحقول تفاعل الصفحة الرئيسي.
- توأمه [SearchTrigger](./search-trigger.md): الدرجة نفسها من الكروم، والنقطة الزاوية نفسها، وتفاعل اللوحة الواحدة نفسه، وبفارق رمز واحد. وتحمل الصفحة عادةً كليهما، جنباً إلى جنب في صف إجراءات الترويسة، والترشيح قبل البحث.
- دلالات التطبيق مقصودة: **سطح المكتب لا زر تأكيد فيه** (فالتحريرات تلتزم حيّة وتُغلق اللوحة بالنقر خارجها)؛ و**الهاتف فيه زر تأكيد واحد بالضبط** يغلق الورقة. ولا إلغاء، ومحو شرط يعني إعادة فتح اللوحة وتفريغ قيمته.

## الاستيراد

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

الصيغة في Rust هي `FilterTrigger(FilterTriggerProps { … })`. وهي تأخذ خصائص اللوحة (`fields` و`model_value` و`disabled` و`label`) إضافةً إلى خصائصها (`placement` و`narrow` و`open`)، وتمرّر أزواج الحالة المُتحكَّم بها الثلاثة للوحة مباشرةً (`add_menu_open` / `add_highlight` / `open_row` ومعالجاتها). وداخل `rsx!` يجوز حذف كل خاصية عدا مدخلي اللوحة، وهما يؤولان افتراضياً إلى الفارغ.

## النقطة النشطة وسلّم الكروم واللوحة

النقطة مشتعلة بالضبط حين يحمل شرط واحد على الأقل قيمة غير فارغة — بما فيه شرط على حقل لم تعد الصفحة تعلنه، فالحالة المتقادمة تُقرأ مع ذلك "هذه الصفحة مرشَّحة". وهي علامة لا فعل: تسكن في صيغة النقطة من شعار الزاوية (بنبرة `success`، أسفل اليمين، بإزاحة 1px)، و`aria-hidden`، ولا تعترض شيئاً.

درجة الزر هي سلّم الكروم المشترك (`ghost/32` عريضاً و`ghost/28` ضيقاً — الدرجة نفسها التي لزرّي البحث والإعدادات)، فتُقرأ عنقود الترويسة صفاً واحداً. وتلك الدرجة، لا شيء غيرها، هي ما تغيّره خاصية `narrow` في Rust في جانبها: فالنظير ينفق `narrow` على درجة الكروم **وعلى** تذييل التأكيد الهاتفي، الذي تشتقّه Vue من `useBreakpoint()`.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

تعرض البطاقتان الزناد المغلق ونقطته مشتعلة. وبطاقة TSX تفتح منبثقة حقيقية عند النقر؛ وبطاقة Rust لا تصيّر إلا ما تقوله خاصية `open` فيها — فالمنبثقة/اللوحة حالة لا تفاعل هنا.

## `open` واحدة مُتحكَّم بها، وأثران

تحفظ Vue `open` في مرجع محلي وتسلّم القيمة المنطقية نفسها لمنبثقته. والصيغة في Rust تأخذ `open` خاصيةً وتُطلق `on_open_change`، فيوصل المضيف قيمة منطقية واحدة بالزناد وبالطبقة معاً؛ وحالة اللوحة المُتحكَّم بها تسير معها سالمةً (`on_value_change` هي كتابة الحالة، وهي تعمل حيّةً كما على سطح المكتب تماماً).

ويختلف إطار `open` بحسب شكل العامل: فالطبقة في الشكل الضيق تحمل تذييلاً بزر "Apply" أساسي واحد، وApply يغلق الورقة — فالتحريرات ملتزمة أصلاً. وفي الشكل العريض لا تذييل البتة.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

زنادا Rust هما اللوحة نفسها مفتوحةً على كل شكل عامل: الأيسر عريض (بلا تذييل)، والأيمن `narrow` (زر ghost/28 مع تذييل Apply) وموضَّع فوق مرتكزه كي تبقى اللوحة المفتوحة داخل الإطار. وبطاقة TSX تبدأ مغلقة: اضغط القمع لترى الإطار المفتوح العريض. ووقت تشغيل Vue وحده يعرف متى يصير شكل العامل ضيقاً، فالتذييل الهاتفي يظهر هناك دون خاصية — وهو الشكل الوحيد الذي لا يمكن جعل بطاقة TSX تعرضه في معاينة سطح مكتب.

`aboveChrome` خاصية خاصة بـVue (توجّهها مضيفات `isNative()`): ترفع اللوحة فوق شريط تعليق النافذة. أما طبقة Rust فجسم موضَّع بإحداثيات مطلقة يضعه `filter_popup_layer_style` أمام `position: relative` الخاصة بالزناد، فلا وعي لشريط التعليق لديها ولا تأخذ خاصية كهذه.

## المعطّل والموضع وما يملكه المضيف

تبلغ `disabled` زر الزناد، وزر Apply في التذييل، وكل عنصر تحكم داخل اللوحة (وهي `disabled` نفسها). ويحفظ الزناد نقطته إن كانت الحالة ما زالت نشطة — فزر ترشيح معطّل في صفحة مرشَّحة يجب أن يقول مع ذلك إن الصفحة مرشَّحة.

`placement` هي علاقة الارتكاز (`bottom-end` افتراضياً في الجانبين). وطبقة Rust شكل هندسي سطري: بلا قياس ولا انقلاب تلقائي ولا حصر في منفذ العرض ولا إغلاق بالنقر الخارجي — فالمضيف يملك الإغلاق (نقر خارجي، أو Escape، أو تغيير المسار) ويمرّر موضعاً من نوع `Top*` حين يجلس الزناد في شريط سفلي. أما Vue فتنال ذلك كله من وقت تشغيل منبثقته.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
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
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**الخصائص** — `FilterTrigger`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

زناد معطّل: الزر يحمل `disabled`، واللوحة داخله خاملة، وحالة نشطة تُشعل النقطة مع ذلك — وبطاقة Rust تعرض ذلك بالضبط (معطّل ونقطة مشتعلة). أما بطاقة TSX فمعطّلة ولا شيء نشط بعد. اضغطها في بطاقة TSX فلا يُفتح شيء؛ وهذا هو تعاقد التعطيل كله.

## إمكانية الوصول

- الزناد زر حقيقي موسوم بـ`label` ("Filters")، بـ`aria-haspopup="dialog"` و`aria-expanded` حيّة. مرّر اسماً يقول ما يرشّحه حين يكون للصفحة أكثر من سطح ترشيح واحد.
- النقطة النشطة زينة `aria-hidden`. ولا شيء في شجرة إمكانية الوصول يقول "المرشّحات نشطة" إلا إن قالت صفحتك ذلك في موضع آخر — تلميح عدّاد نشط في وسم الزناد، أو سطر "showing N of M" الخاص بالقائمة.
- يحفظ صف إجراءات الترويسة ترتيباً ثابتاً — إجراء الإنشاء، فزر الترشيح، فأداة البحث — فلا يتبادل المدخلان موضعيهما بين الصفحات. وذلك الترتيب من كروم الصفحة لا من هذا المكوّن.
- على سطح المكتب تُغلق اللوحة بالنقر خارجها وتلتزم حيّة؛ ولا زر تأكيد يُعلَن. وعلى الهاتف زر Apply الوحيد هو فعل الإغلاق. لا تُضف زر إلغاء — فغيابه هو التصميم.
- اللوحة نفسها [FilterPanel](./filter-panel.md) وتحمل تعاقد إمكانية الوصول الخاص بصفحتها (مجموعات معاملات موسومة، وحالات مضغوطة، ونمط قائمة المنتقي).
- طبقة Rust لا إدارة تركيز فيها: فعلى المضيف أن ينقل التركيز إلى اللوحة عند فتحها ويرجعه إلى الزناد عند إغلاقها، وأن يغلقها بـEscape.

## المكوّنات ذات الصلة

- [SearchTrigger](./search-trigger.md) — الأداة التوأم: الدرجة نفسها من الكروم، والنقطة نفسها، ولوحة كلمات مفتاحية بدل الشروط.
- [FilterPanel](./filter-panel.md) — صفوف الشروط التي يعرضها هذا الزناد.
- [FilterBar](./filter-bar.md) — الشريط الظاهر دائماً، حين تستحق المرشّحات صفاً خاصاً بها.
- [FilterChip](./filter-chip.md) — زناد حبّة لفصيلة واحدة، لشريط فصائل بجوار إجراءات الترويسة.
