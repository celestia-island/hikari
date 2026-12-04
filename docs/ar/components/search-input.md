---
title: SearchInput حقل البحث
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput حقل البحث

`HkSearchInput` هو حقل البحث العاري: رمز عدسة على اليسار، وعنصر `type="search"` أصلي، وزر مسح يظهر ما دام الحقل يحمل نصاً. وهو صندوق وحقل بلا تسمية ولا تلميح ولا سطر خطأ — الشكل الذي تريده ترويسة قائمة أو شريط أوامر، لا الشكل الذي يريده صف نموذج.

- ولحقل مسمّى داخل نموذج، استخدم [HkInput](./input.md) بـ `#prefixIcon` عدسة.
- ولنقطة دخول بحث في مظهر الصفحة تفتح لوحة، فضّل مشغّل اللوحة على حقل مفتوح دائماً.
- ولتصفية جدول بيانات، أبقِ هذا الحقل لكن اربطه بـ `debounce` قصير.

## الاستيراد

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `SearchInput(SearchInputProps { … })`. وخلافاً لـ Vue، تُقبل خاصيته `debounce` وهي خاملة: فالنظير يُطلق `search` على Enter وحده ويترك نافذة التأخير للمضيف.

## الأحجام

ثلاث درجات — `sm`، و`md` (الافتراضية)، و`lg` — تحملها `hk-search-input-{size}`. فـ `sm` تناسب شريط أدوات كثيفاً، و`lg` بحثاً بطولية بعرض كامل.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## زر المسح

يُرسم الزر الختامي فقط ما دام الحقل يحمل نصاً وممكَّناً. وضغطه يُطلق `update:modelValue` بسلسلة فارغة، ثم `clear`؛ وفي Vue يُعاد تركيز الحقل ليستطيع المستخدم كتابة الاستعلام التالي فوراً. ومرّر `clearAriaLabel` لتسمية الزر بنفسك — وقيمته الافتراضية "Clear search" المترجمة.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## التأخير والتعطيل

تراقب Vue‏ `modelValue` وتُطلق `search` عند كل تغيّر — عبر `setTimeout` بمقدار `debounce` ملي ثانية عندما تكون تلك الخاصية فوق 0 — وتُفرِغ المؤقّت المعلَّق على Enter. أما نظير Rust فلا يقرأ قيمة حقل من حدث مفتاح، فـ Enter عنده تمرّر `model_value` المتحكَّم بها ولا تجدول مؤقّتاً أبداً. والحقل المعطَّل يُسقط تفاعلية علامة الحجم، وزر المسح، وكل إدخال في آن. وسياج النظير يلتزم بالحقل نفسه: فـ `debounce` مقبولة وخاملة هناك، وعدّاد Last-search تفاعل في جانب Vue لا تستطيع لقطة ثابتة تشغيله.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**الخصائص** — `SearchInput`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## إمكانية الوصول

- الحقل `<input type="search">` أصلي، فتُعلنه التقنيات المساعِدة صندوق بحث وتقدّم لوحات مفاتيح الهاتف مفتاح بحث. ولا تسمية له، فأعطه اسماً: `aria-label` على العنصر، أو تسمية مرئية موصولة بـ `for` / `id`.
- وفي Vue تستقرّ كل سمة غير معلنة على الحقل لا على الصندوق — فتصل `aria-label` و`aria-controls` و`aria-activedescendant` و`role="combobox"` (وأعلن `role` كخاصية) إلى الإدخال. و`class` و`style` يبقيان على الصندوق. ونظير Rust بلا كيس سمات: فالحقل يحمل السمات التي يرسمها.
- وزر المسح مسمّى بـ `clearAriaLabel` (أو الافتراضي المترجم) ويُزال من ترتيب التبويب بالقصد (`tabindex="-1"`): فـ Escape أو مسح لوحة المفاتيح نفسه يُبقي الحقل مركَّزاً، وTab عابراً للحقل لا يتوقّف عليه أبداً.
- و`search` تُطلق عند كل تغيّر وليست منطقة حيّة: فأخّرها في المصدر بدل إعلان كل قيمة وسطية.
- فسمِّ هذا الحقل لا صندوقه فحسب: فالصندوق مظهر، والحقل عنصر التحكم.

## المكوّنات ذات الصلة

- [HkInput](./input.md) — الحقل المسمّى، بعدسة في `#prefixIcon`.
- [HkNumberInput](./number-input.md) — الحقل الرقمي بعمود الدرج.
- [HkPhoneInput](./phone-input.md) — حقل زائدته اليسرى منتقي بلد.
- [HkOtpInput](./otp-input.md) — خلية لكل محرف لأكواد الاستخدام الواحد.
