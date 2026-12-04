---
title: TagInput حقل الوسوم
icon: tags
component:
  layer: layer1
  group: text-inputs
  order: 90
  vue: HkTagInput
  rust: TagInput
---

# TagInput حقل الوسوم

`HkTagInput` هو حقل تحرير الوسوم: فتعيش الوسوم المختارة داخل الحقل كحبّات قابلة للإغلاق، وتبدّل لوحة كتالوج واحدة قابلة للبحث العضوية. والقيمة مصفوفة مرتَّبة من المفاتيح — فالترتيب حالة المضيف، والإضافة تُلحق، والإزالة تقتطع في الموضع، وإعادة الترتيب تكتب الترتيب نفسه عائداً.

- والمبلغ الواحد في نص عشري قانوني هو [HkMoneyInput](./money-input.md)؛ وميزانية رموز بوحدة هي [HkTokenInput](./token-input.md).
- وقالب تعبئة من عناصر نائبة `{{ token }}` هو [HkTemplateField](./template-field.md) — فحبّاته هناك رسم لسلسلة، لا مصفوفة مفاتيح.

## الاستيراد

```tsx
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagInput, TagOption, TagInputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

لا يملك المكوّن أي حالة اختيار: فـ `add` / `remove` تُطلَق بالمفتاح، و`update:modelValue` بالمصفوفة التالية كاملة، ويكتب المضيف الخاصية عائدةً.

## الكتالوج واللوحة

`options` هو الكتالوج الذي تسرده اللوحة — فكل خيار يبقى مسروداً برمز صحّ عندما يكون مختاراً، فيُقرأ "أهذا الوسم مستعمل" في مرور واحد. والصفوف مقسَّمة صراحةً: فالخيارات المختارة أولاً، بترتيب `modelValue` عند المضيف، ثم الخيارات غير المختارة بترتيب الكتالوج. والتبديل لا يُغلق اللوحة أبداً، والاستعلام يُصفّي داخل المجموعتين دون إعادة ترتيبهما. والمفتاح الذي لا يحمله الكتالوج يُرسم مفتاحه الخام تسميةً لحبّته، فتبقى الوسوم المخصّصة حيّة عبر تعديلات الكتالوج.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "eu-west", label: "Europe (West)", meta: "fra1", flag: "🇪🇺" },
  { key: "us-east", label: "United States (East)", meta: "iad1", flag: "🇺🇸" },
  { key: "ap-northeast", label: "Asia Pacific (North-East)", meta: "hnd1", flag: "🇯🇵" },
  { key: "legacy", label: "Legacy cluster", meta: "retired", disabled: true },
];
const column: CSSProperties = { maxWidth: "26rem" };
const regions = ref<readonly string[]>(["eu-west", "us-east"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={regions.value}
      onUpdate:modelValue={(keys: string[]) => {
        regions.value = keys;
      }}
      options={catalog}
      label="Deployment regions"
      hint="The first region is the primary one."
    />
  </div>
);
```

```hikari rust
let catalog = vec![
    TagOption { key: "eu-west".to_string(), label: "Europe (West)".to_string(), meta: Some("fra1".to_string()), flag: Some("🇪🇺".to_string()), ..Default::default() },
    TagOption { key: "us-east".to_string(), label: "United States (East)".to_string(), meta: Some("iad1".to_string()), flag: Some("🇺🇸".to_string()), ..Default::default() },
    TagOption { key: "ap-northeast".to_string(), label: "Asia Pacific (North-East)".to_string(), meta: Some("hnd1".to_string()), flag: Some("🇯🇵".to_string()), ..Default::default() },
    TagOption { key: "legacy".to_string(), label: "Legacy cluster".to_string(), meta: Some("retired".to_string()), disabled: true, ..Default::default() },
];
rsx! {
    div { style: "max-width:26rem",
        TagInput {
            model_value: vec!["eu-west".to_string(), "us-east".to_string()],
            options: catalog,
            label: Some("Deployment regions".to_string()),
            hint: Some("The first region is the primary one.".to_string()),
            id: Some("regions".to_string()),
        }
    }
}
```

يرسم نظير Rust اللوحة في موضعها كآخر ابن للحقل؛ أما Vue فتنقلها آنياً إلى سطح المنبثقات المشترك (لوحة خارجة على الحاسوب، وورقة سفلية على الهاتف)، والمضيف يملك الإغلاق الخارجي والتراكب.

## الوسوم الحرّة والسعة

مع `allowCustom` يقدّم الاستعلام المكتوب صفاً ختامياً "Use …"، فيستطيع الحقل إنشاء قيمة أيضاً. و`maxTags` سقف للسعة: فعند السقف تصير كل أداة إضافة خاملة بينما ✕ الحبّات ما زالت تُزيل — فالحقل الممتلئ يمكن تفريغه دائماً.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "cors", label: "CORS origin", keywords: "http tls" },
  { key: "admin", label: "Admin keyword" },
  { key: "beta", label: "Beta flag" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const keywords = ref<readonly string[]>(["cors", "beta"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={keywords.value}
      onUpdate:modelValue={(keys: string[]) => {
        keywords.value = keys;
      }}
      options={catalog}
      allowCustom
      maxTags={3}
      label="Request filters"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TagInput {
            model_value: vec!["cors".to_string(), "beta".to_string()],
            options: vec![
                TagOption { key: "cors".to_string(), label: "CORS origin".to_string(), keywords: Some("http tls".to_string()), ..Default::default() },
                TagOption { key: "admin".to_string(), label: "Admin keyword".to_string(), ..Default::default() },
                TagOption { key: "beta".to_string(), label: "Beta flag".to_string(), ..Default::default() },
            ],
            allow_custom: true,
            max_tags: 3,
            label: Some("Request filters".to_string()),
            id: Some("filters".to_string()),
        }
    }
}
```

## الأحجام

تختار `size` ارتفاع الحقل — `sm`، و`md` (الافتراضية)، و`lg` — وتقايس الحبّة معه: فـ `sm` تُبقي الحبّة الصغيرة، وكل درجة أخرى تستخدم الحبّة المتوسطة. وتزيل `disabled` الإدخال السطري كلياً، لأن عنصر تحكم معطَّلاً يجب ألا يكون قابلاً للتركيز، وترسم العنصر النائب نصاً ثابتاً؛ ويحمل الصندوق حينها التعليق نفسه بـ `role="group"`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "ops", label: "Ops" },
  { key: "billing", label: "Billing" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "24rem" };

export default () => (
  <div style={column}>
    <HkTagInput modelValue={["ops"]} options={catalog} size="sm" label="Small" />
    <HkTagInput modelValue={["ops", "billing"]} options={catalog} size="md" label="Medium" />
    <HkTagInput modelValue={["ops"]} options={catalog} size="lg" label="Large" />
    <HkTagInput modelValue={["ops"]} options={catalog} disabled label="Disabled" placeholder="No tags" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:24rem",
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Sm,
            label: Some("Small".to_string()),
            id: Some("tags-sm".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string(), "billing".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Md,
            label: Some("Medium".to_string()),
            id: Some("tags-md".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Lg,
            label: Some("Large".to_string()),
            id: Some("tags-lg".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            disabled: true,
            label: Some("Disabled".to_string()),
            placeholder: Some("No tags".to_string()),
            id: Some("tags-off".to_string()),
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
| `modelValue` | `Array as PropType<readonly string[]>` | `() => [] as readonly string[]` | — |
| `options` | `Array as PropType<readonly HkTagOption[]>` | `() => [] as readonly HkTagOption[]` | — |
| `allowCustom` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `maxTags` | `Number` | `undefined` | — |
| `searchPlaceholder` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string[]` |
| `add` | `string` |
| `remove` | `string` |
| `update:open` | `boolean` |

### Rust

**الخصائص** — `TagInput`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `Vec<String>` | `[]` | Selected keys, IN HOST ORDER (order is meaningful to hosts; add appends, remove splices). |
| `options` | `Vec<TagOption>` | `[]` | The catalog the panel lists. |
| `allow_custom` | `bool` | `false` | Offer the trailing "Use “&lt;query&gt;”" row (free-text tags). |
| `label` | `Option<String>` | `None` | Field caption; also names the panel and the control. |
| `placeholder` | `Option<String>` | `None` | Shown inside the field while no tag &amp; query — the inline input's placeholder. |
| `hint` | `Option<String>` | `None` | Muted helper line under the field. |
| `disabled` | `bool` | `false` | — |
| `size` | `TagInputSize` | `TagInputSize::Md` | — |
| `max_tags` | `u32` | `0` | Capacity cap; 0 means unlimited. |
| `search_placeholder` | `Option<String>` | `None` | Search field placeholder; falls back to `t("hikari::tagInput.search", "Search")`. |
| `empty_text` | `Option<String>` | `None` | "No matches" row text; falls back to `t("hikari::tagInput.empty", "No matches")`. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at, and the seed of the listbox / row / custom stop ids (Vue generates one with `useId`; tairitsu has no analogue, so nothing is emitted when this is `None`). |
| `listbox_id` | `Option<String>` | `None` | Explicit listbox id; derived as `{id}-listbox` when omitted. |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `open`). |
| `query` | `String` | `""` | The inline query (Vue: the local `query`). |
| `active_index` | `i32` | `-1` | The keyboard cursor: an index into the stops, `-1` = nothing active (Vue: the local `activeIndex`). |
| `onupdate_model_value` | `Option<EventHandler<Vec<String>>>` | `None` | Vue: `update:modelValue` — the full next array. |
| `onadd` | `Option<EventHandler<String>>` | `None` | Vue: the `add` emit (fires before `update:modelValue`). |
| `onremove` | `Option<EventHandler<String>>` | `None` | Vue: the `remove` emit (fires before `update:modelValue`). |
| `onupdate_open` | `Option<EventHandler<bool>>` | `None` | Vue: the `open` emit (every open/close edge). |
| `onquery` | `Option<EventHandler<String>>` | `None` | The inline query's writer — the Rust-side stand-in for Vue's local `query` ref writes (row filtering, "Use …" consumption). |
| `onactive` | `Option<EventHandler<i32>>` | `None` | The cursor's writer — the Rust-side stand-in for Vue's local `activeIndex` writes. |

<!-- api:end -->

## إمكانية الوصول

- الإدخال السطري صندوق تركيبي: `role="combobox"`، و`aria-expanded`، و`aria-controls` (معرّف صندوق القائمة)، و`aria-autocomplete="list"`؛ والصفوف `role="option"` مع `aria-selected`، والصف النشط منشور كـ `aria-activedescendant` فلا يغادر التركيز الحقل أبداً.
- وArrowDown / ArrowUp تسيران الصفوف المرئية والصف المخصّص (آخر محطة دائماً)، مع الالتفاف عند الطرفين؛ وEnter تُنشّط الصف النشط، ومع لا نشط تُضيف أول صف يستطيع الاستعلام إضافته — فالصف المختار ليس هدف Enter أعمى أبداً، فـ Enter لا تستطيع إزالة الوسم الذي ينظر إليه المستخدم.
- وBackspace على استعلام فارغ يُزيل آخر وسم؛ وEscape تطوي اللوحة مرة وتُسقط وسم وسمٍ مثبَّتٍ أبداً.
- وAlt+ArrowUp / Alt+ArrowDown تنقل الصف المختار النشط خانة واحدة داخل المجموعة المختارة — نصف إعادة الترتيب على لوحة المفاتيح، بوقفات صلبة عند حافّتي المجموعة.
- والسهم زر حقيقي مسمّى بعنوان الحقل (`label`، وإلا "Tags" المترجمة)، و✕ كل حبّة تسمّي الوسم الذي تُزيله.

## المكوّنات ذات الصلة

- [HkMoneyInput](./money-input.md) — مبلغ مالي فوق نص عشري قانوني.
- [HkTokenInput](./token-input.md) — ميزانية رموز مع منتقي وحدة.
- [HkTemplateField](./template-field.md) — محرر قوالب التعبئة `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — استراتيجية الفائض لنص نائب لا يتّسع.
