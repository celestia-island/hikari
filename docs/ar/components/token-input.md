---
title: TokenInput حقل الرموز
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput حقل الرموز

`HkTokenInput` محرر ميزانية الرموز المستقل: مقطع قيمة يُظهر العدد الحالي ("128K"، "1.5M"، "—" عند عدم الضبط) مع منسدلة لاحقة وحدة (`auto` / `K` / `M` / `B`). ولا يحمل مظهراً خارجياً خاصاً به، فيسقطه المضيفون في أي فتحة — وأكثرها فتحة الذيل في حقل منزلق، حيث يعيش التركيب في المضيف.

- والمبلغ المالي في نص عشري قانوني هو [HkMoneyInput](./money-input.md)؛ وميزانية الرموز عدد مطلق بوحدة، لا عملة منسَّقة.
- ومجموعة مفاتيح وسوم مرتَّبة هي [HkTagInput](./tag-input.md).
- وقالب تعبئة `{{ token }}` هو [HkTemplateField](./template-field.md).

## الاستيراد

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` العدد المطلق (`null` = غير مضبوط)، و`update:modelValue` / `update:unit` الكتابتان اللتان على المضيف تطبيقهما.

## وحدات العرض

تضغط `unit="auto"` القيمة إلى مقدارها الطبيعي؛ والوحدة الصريحة تقسم وتلحق حرفها، فـ `1500000` تُقرأ `1500K` أو `1.5M` أو `2.5B` حسب اللاحقة. و`format` تتجاوز الضغط المدمج بدالتك `(value, unit) => string`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

القيمة غير المضبوطة ترسم شرطة «—»؛ ومنتقي الوحدة تركيب `Select` المشترك، فيجلب مشغّله ولوحته الخارجة.

## مُنسِّق من المضيف

تغلب `format` كل فرع مدمج — فمرّر `compactTokenCount` عبر غلاف لتضيف لاحقة، أو أعد أي سلسلة يحتاجها السطح. وفي نظير Rust تكون `format` من النوع `Callback`، لأن خاصية الدالة في Vue تحمل قيمة عائدة.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**الخصائص** — `TokenInput`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## سلوك التحرير

ضغط مقطع القيمة يطلب محرر الدقة (`editor_open` في نظير Rust)؛ ورياضيات المحرر تتبع دلالات ثابتة: يُفتح على المقدار الطبيعي للقيمة، وقلب الوحدة يعيد التعبير عن الميزانية المطلقة نفسها (`1.5M` ⇄ `1500K`) بدل إعادة تقايسها، والحقل المفرَّغ عمداً يُلغى ضبطه، والوسيط غير القابل للتحليل مؤقتاً ("1e"، "-") لا يثبّت شيئاً. ويكشف نظير Rust تلك الجبر كدوال حرّة — `seed_editor_unit`، و`rescale_editor_text`، و`parse_editor_commit`، و`switch_unit_expression` — يستطيع محرر على جانب المضيف إعادة استخدامها؛ وشكل Vue يحفظ السلوك نفسه داخل داخلياته.

ويركّب شكل Vue المحرر في حوار متلائم (نافذة حاسوب قابلة للسحب / ورقة محمولة) ويقبل فتحة `#editor` لمتن مخصّص. أما نظير Rust فلا مضيف حوار في هذه الموجة: فزر القيمة لا يُطلق إلا `onupdate_editor_open(true)` والمضيف يرسم المتن — والدوال الخالصة أعلاه هي رياضيات ذلك المحرر كلها.

## إمكانية الوصول

- الجذر `role="group"` مسمّى بـ `ariaLabel`؛ فأعطه واحدة، لأن مقطع القيمة وحده مشغّل رمز ورقم.
- ومشغّل القيمة `<button>` حقيقي بـ `aria-haspopup="dialog"`، واسمه الذي يمكن الوصول إليه `"{editor title}: {display}"` — فحقل غير مضبوط يُعلَن "Edit value: —" لا عنصر تحكم فارغاً.
- والمنسدلة اللاحقة هي المنتقي المشترك، بدلالات مشغّله وتنقّله اللوحي.

## المكوّنات ذات الصلة

- [HkMoneyInput](./money-input.md) — مبلغ مالي فوق نص عشري قانوني.
- [HkTagInput](./tag-input.md) — حقل وسوم مرتَّب بكتالوج قابل للبحث.
- [HkTemplateField](./template-field.md) — محرر قوالب التعبئة `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — استراتيجية الفائض لنص نائب لا يتّسع.
