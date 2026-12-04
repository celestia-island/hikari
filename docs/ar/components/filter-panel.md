---
title: FilterPanel لوحة تصفية
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel لوحة تصفية

`HkFilterPanel` هو قائمة صفوف الشروط داخل أداة الترشيح، والموضع الوحيد الذي تعرّف فيه المكتبة **نموذج شرط الترشيح**. فالشرط هو `{ key, op, value }` — أي حقل، وأي معامل، وأي نص — والحقل هو `{ key, label, kind, options?, operators?, placeholder? }`. وتعرض اللوحة صفاً واحداً لكل شرط (`[field label | operator toggles | value control | remove]`) وفعلاً واحداً للنمو، "Add condition"، يفتح منتقي الحقول المعلنة.

- هذا هو النصف المقترن بمنبثقة [FilterBar](./filter-bar.md) وزر الترويسة في [FilterTrigger](./filter-trigger.md): فتلك المكوّنات تملك *السطح*، وهذا يملك *الشروط*. ووضعه في فتحة حقول شريط أو خلف الزناد هو التأليف كله.
- أما الفصيلة الواحدة التي بدائلها معروفة مقدماً (قائمة مزوّدين، أو مجموعة حالات) فلا تحتاج صفوفاً البتة — وتلك [FilterChip](./filter-chip.md). والكلمة المفتاحية [SearchTrigger](./search-trigger.md).
- وتُصدَّر الدلالات أيضاً دوالَّ نقية (`hkFieldMatches` و`hkConditionMatches` و`sanitizeNumberInput`): فتستطيع صفحة ترشيح صفوفها بالقاعدة نفسها التي تصفها اللوحة، ويستطيع خادم أن يُحاسَب على القاعدة نفسها بدل إعادة اختراعها.

## الاستيراد

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

الصيغة في Rust هي `FilterPanel(FilterPanelProps { … })`؛ ونوع الحالة `FilterState = Vec<FilterCondition>` في الجانبين. وداخل `rsx!` لا يهمّ إلا `fields` و`model_value` — أما `disabled` و`label` وخصائص الحالة المُتحكَّم بها الثلاث والمعالجات الثلاثة فكلها تؤول افتراضياً إلى "مغلق / لا شيء".

## نموذج الشرط: المعاملات لكل نوع، وكيف تتجمّع

يقدّم كل نوع حقل مجموعة معاملات ثابتة: `text` → `approx` / `napprox` (يحوي / لا يحوي)، و`number` → `lt` / `lte` / `eq` / `gte` / `gt`، و`select` → `eq` / `ne`، و`date` → `gte` / `lte`. و`operators` على الحقل تتجاوز المجموعة — وتجاوز بـ`[]` يبقى فارغاً (`??` لا يسقط إلا على `undefined`)، فيجوز لحقل ألا يقدّم أي معامل.

وقد يحمل الحقل نفسه **عدة** شروط: فالحالة مصفوفة مرتّبة لا خريطة. وهي تتجمّع في صنفين — صنف *المطابقة* (`approx`؛ وزائد `eq` بالنسبة إلى `select`) يتجمّع بـOR، فـ`≈banana` و`≈apple` يطابقان الصفوف الحاوية أيّهما؛ وكل شرط آخر يجب أن يتحقق منفرداً (AND)، فـ`≥10` و`≤50` يشكّلان نطاقاً و`≉draft` يستثني. والقيم الفارغة تُتخطّى كلياً؛ والقائمة الفارغة تطابق كل شيء.

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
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
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

تعرض البطاقتان الصفوف الأربعة نفسها؛ وتطبع بطاقة TSX إضافةً `field_matches` لصف عيّنة واحد من كل حقل ("Apple juice" يصيب صنف النص، و"24" يجلس داخل النطاق). والتحرير في بطاقة TSX حيّ — فالعناصر حقيقية — أما صفوف Rust فترسم الحالة المعطاة.

## الصفوف المثبَّتة والمنتقي والمفاتيح غير المعلنة

تحمل اللوحة **صنفَي شرط**. فالحقل المعلن بـ`pinned` يُصيَّر صفاً دائماً في الأعلى: صف واحد لكل حقل، ظاهر دائماً، غير قابل للإزالة أبداً — ومحوُه هو إدخال "الكل" في عنصر تحكم قيمته نفسه. والحقول المثبَّتة لا تظهر في المنتقي أبداً. وكل حقل آخر يبقى عند الطلب خلف "Add condition"، وقائمته تسرد الحقول القابلة للإضافة؛ وإعادة اختيار حقل تحمله اللوحة أصلاً بشرط فارغ مماثل لا تضيف شيئاً.

ومدخل الحالة الذي لم يعد مفتاحه يطابق أي حقل معلن (فقد أعادت صفحة تسمية حقل تحت حالة حيّة) يُصيَّر مع ذلك — صفاً عارياً يسمّي المفتاح الخام، قابلاً للإزالة لا للتحرير — فلا تختفي حالة قديمة صامتةً أبداً.

> **ثغرة Rust.** لا حقل `pinned` في `FilterFieldDef`، وتصيّر لوحة Rust كل مدخل حالة صفاً عادياً قابلاً للإزالة. فشريط التثبيت شكل خاص بـVue؛ وفي جانب Rust عبّر عن حقل قائم بالطريقة نفسها التي يعبّر بها إدخال "الكل": شرط `select` بقيمة فارغة، لا يرشّح شيئاً إلى أن يُنتقى.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

تعرض بطاقة TSX الشريط المثبَّت فوق صفّين عند الطلب؛ وتعيد بطاقة Rust صفّي الشرط نفسيهما مع النطاق صفاً عادياً تصيّر قيمته الفارغة إدخال "الكل" المترجَم. والفرق المرئي هو فعل الإزالة الغائب في الصف المثبَّت وموضعه الثابت — شكل خاص بـVue.

## الحالة المُتحكَّم بها: ما تحفظه Vue في المرجع وما تأخذه Rust خصائص

تحفظ Vue ثلاثة عوارض في مراجع محلية: المنتقي (`addMenuOpen` و`addHighlight`)، وعنصر المنبثقة الخاص بكل صف (`open`). ويأخذ نظير Rust الثلاثة خصائص — `add_menu_open`، و`add_highlight: i32` (`-1` = لا شيء)، و`open_row: Option<u32>` — مع `on_add_menu_change` و`on_open_row_change` و`on_value_change` مخرجات. فتوصيل واحد من المضيف يقود اللوحة كلها، والنظير لا يحفظ شيئاً. ويصير التوفيق `watch(fields)` في Vue هو `add_menu_reconciled` النقية (تغلق المنتقي عند قائمة فارغة، وتحصر إبرازاً خارج المدى)؛ ونموذج لوحة المفاتيح هو `add_menu_key` (الأسهم تحرّك الإبراز مع الالتفاف، وEnter/Space يؤكّدان، وEscape يغلق طبقة واحدة ويوقف الفقاعة).

**واللقطة لا تستطيع تشغيل طبقة المنبثقة.** فيصيّر منتقي Rust *شقيقاً* موضَّعاً بإحداثيات مطلقة للوحة — وVue تنقل منتقيها بـteleport، ولا أيٌّ منهما ينفّذ في معاينة ساكنة — فمثال أدناه يمرّر `add_menu_open: true` و`add_highlight: 1` ليرسم المنتقي المفتوح ساكناً. أما في جانب TSX فالمنتقي منبثقة حقيقية: اضغط "Add condition" لترى الإطار نفسه.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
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
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**الخصائص** — `FilterPanel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

ترسم بطاقة Rust اللوحة الفارغة ومنتقيها مفتوحاً والحقل الثاني مُبرَزاً؛ وبطاقة TSX تبدأ فارغة والمنتقي مغلق، وتفتحه بالنقر. وثمة حالة ثانية خاصة بـRust: منبثقة صف واحد في كل مرة — فـ`open_row: Some(0)` يفتح عنصر تحكم القيمة في الصف الأول، حيث تتيح Vue لكل صف مرجعه الخاص.

## إمكانية الوصول

- جذر اللوحة مسمّى بـ`label` (`aria-label`) — "Ledger filters" — ويحمل علامتي `data-active` / `data-empty` التي تقرأها الورقة؛ ولا يُعلَن أيّهما.
- عمود المعاملات في كل صف `role="group"` مسمّى "`<field label> — <panel label>`"، فتُقرأ رموز المعاملات مع حقلها. وكل معامل زر حقيقي يحمل `aria-pressed` للمختار، و`aria-label` و`title` مطابقاً؛ والوسم هو العملية الحقيقية ("contains"، "at least") لا اسم رمز أبداً.
- `[D]` وفي جانب Rust يُرسم الزوج الدقيق لحقل `select` ويُسمّى **equals / not equals** (= / ≠)، حيث تضع Vue رموز الزوج الضبابي وكلماته (≈ "fuzzy match"). والصيغة في tairitsu هي التي تتفق مع `condition_matches`؛ فاعتبر صياغة Vue انحرافاً لا مرجعاً.
- فعل الإزالة زر بـ`aria-label` / `title` "Remove condition"؛ وأضف اسم الحقل إلى سياق الصف إن صيّرت شروطاً عدة على الحقل نفسه ("Remove condition: Name, contains banana") — فالوسم الافتراضي لا يميّز الأشقاء.
- فعل النمو `aria-haspopup="menu"` مع `aria-expanded` حيّة و`data-state`؛ ومنتقيه `role="menu"` من أزرار `role="menuitem"` موسومة "Choose a field to add". والتركيز يبقى على الزناد والأسهم تحرّك إبرازاً — نمط جوّال يجب أن يعكسه المضيف إن صيّر منتقيه الخاص.
- الصفوف المثبَّتة لا فعل إزالة فيها، فلا يستطيع المستخدم إسقاط ذلك الحقل؛ وعنصر تحكم القيمة هو الفعل الوحيد. قل ذلك في الوسم أو التلميح إن لم تكن الحالة بيّنة.
- صفوف المفاتيح غير المعلنة خاملة: فمقلّبات معاملها وعناصر تحكمها `disabled`، لأنه لا شيء معلن يُحرَّر أمامه. وتبقى قابلة للإزالة.

## المكوّنات ذات الصلة

- [FilterBar](./filter-bar.md) — الشريط الذي يستضيف هذه اللوحة سطرياً أو في منبثقته.
- [FilterTrigger](./filter-trigger.md) — زر الترويسة الذي يستضيفها حواراً.
- [FilterChip](./filter-chip.md) — بديل الفصيلة، لمجموعة خيارات معروفة واحدة.
- [SearchTrigger](./search-trigger.md) — التوأم الكلمي الذي يجلس بجوار زر الترشيح.
