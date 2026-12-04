---
title: TagDotRow صف نقاط الوسوم
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow صف نقاط الوسوم

`HkTagDotRow` شريط أفقي من نقاط ملوّنة قابلة للتبديل: نقطة لكل وسم، وتسميته تحتها، وضغطة واحدة تقلب — منتقي وسوم Finder كعنصر تحكم. والوسوم ثلاثيات `{ key, color, label }` مستقلّة عن أي نطاق: فالمضيف يملك المفردات وترجماتها، والصف يملك الهندسة والحالات وحدهما. وهو يتكلم مواصفة عنصر القائمة الموحَّدة، فيحفظ الشريط إيقاع القائمة داخل فتحتي ترويسة وتذييل `HkMenu`، أو `HkMenuPanel`، أو منبثقة، وينمو برموز تلك الورقة داخل ورقة محمولة.

- والضغط لا يُطلق إلا `toggle` بمفتاح الوسم — ولا يُغلق قائمة محيطة أبداً، فتُقلب وسوم عدة في زيارة واحدة. والمضيف يقرّر ما يعنيه التبديل.
- والوسم *المطبَّق* يحمل `data-active`، و`aria-pressed="true"`، وحلقة ناعمة بلونه؛ وغير المطبَّق يتراجع إلى 40% عتامة بدل أن يختفي.
- وعندما تكون قائمة الوسوم طويلة أو قابلة للبحث أو يجب إنشاؤها سطرياً، فشريط النقاط عنصر التحكم الخاطئ — فامدد يدك إلى منتقي وسوم بحقل بحثه. والتسمية الواحدة للقراءة فقط على قطعة محتوى هي [Tag](./tag.md).

## الاستيراد

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## الوسوم وحالاتها

يحمل كل مدخل في `tags` مفتاحاً ثابتاً `key` (وهو القيمة التي يعيدها `toggle`)، و`color` (أي لون CSS — hex، أو `rgb()`، أو مرجع `var()`؛ يُكتب حرفياً في `--hk-tag-color` للنقطة)، و`label` اختيارية، والعلمين `active` / `disabled`. والنقطة بلا تسمية ترسم القرص وحده؛ والنقطة المعطَّلة معتَّمة بسمة `disabled` الأصلية ولا تقلب أبداً.

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

الشريط في Vue أدناه حيّ: فضغط نقطة يقلب علم `active` في الحالة المحلية، فتتحرّك الحلقة المطبَّقة والأقراص المتراجعة مع ضغطاتك. وسياج Rust أعلاه الشريط نفسه لقطة ساكنة — تُظهر اللقطة وسماً واحداً مطبَّقاً، واثنين حيّين، وواحداً معطَّلاً، ولا شيء يتحرّك فيها إلى أن يعيد المضيف العرض بأعلام `active` جديدة.

## التبديل

تُطلق `toggle` بمفتاح الوسم `key` — مرة لكل ضغطة، على النقاط الحيّة وحدها. ولا يحفظ الصف حالة خاصة به: فهو يعيد العرض من `tags` التي تمرّرها عائدةً، فالمضيف الذي يُسقط الحدث يرسم شريطاً لا يتغيّر أبداً. وفي مثال Vue يُقلب المفتاح المضغوط في مصفوفة محلية؛ ونظير Rust يأخذ معالجاً ويرسم الشريط الساكن نفسه، لأن السياج يعمل بلا متصفح.

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `toggle` | — |

### Rust

**الخصائص** — `TagDotRow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## إمكانية الوصول

- الجذر `div` بـ `role="group"`؛ وتصير `label` هي `aria-label` له. وبلاها لا اسم للمجموعة خاص بها — أما الأزرار المفردة فلها أسماء.
- وكل نقطة `<button type="button">` حقيقي اسمه الذي يمكن الوصول إليه هو `label`، أو `key` عندما لا تسمية للوسم. واللون ليس القناة الوحيدة أبداً: فالنقطة المطبَّقة تحمل `aria-pressed="true"` أيضاً.
- و`aria-pressed` موجودة دائماً (لا تُحذف أبداً)، فيعلن قارئ الشاشة الحالتين المفعّلة والمطفأة، خلافاً لعلامة `data-active` القائمة على الحضور التي تستخدمها الورقة للحلقة.
- والوسم المعطَّل يحمل سمة `disabled` الأصلية، فيتخطّاه ترتيب التبويب ويُعلَن غير متاح بدل تجاهل الضغط بصمت.
- و`title` الأصلية تقسيم مقصود: فـ Vue تُسقطها بالقصد (فspan التسمية يعرض التسمية أصلاً، و`aria-label` يغطي حالة النقطة وحدها)، بينما يُصدر نظير Rust `title={label}` كلما وُجدت تسمية — فتلميح المؤشر موجود هناك وحده.

## المكوّنات ذات الصلة

- [Tag](./tag.md) — تسمية واحدة للقراءة فقط لقطعة محتوى.
- [HkIconChip](./icon-chip.md) — رمز بادئ زخرفي، عندما تكون العلامة أيقونة لا لوناً.
- [HkStatusPill](./status-pill.md) — قراءة حالة مضغوطة ليست عنصر تحكم.
