---
title: KeywordSearchModal حوار البحث بالكلمات المفتاحية
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal حوار البحث بالكلمات المفتاحية

`HkKeywordSearchModal` هو الحوار الباحث: نافذة بعرض 40rem تحمل حقل بحث واحداً وقائمة نتائج، حيث يُعيد الاختيار السجل ويغلق النافذة. وهو يحمل محرّكه الغامض الضبابي الخاص به — وحساب التنقيط نفسه على الجانبين — زائد ذراع ثانية اختيارية ترسم ما أعاده محرّك بحث دلالي.

- استعمله حين تحتاج لوحة أوامر أو باحث "انتقل إلى…" إلى مساحة: فقائمة النتائج هي المقصد، والصفحة تبقى خارج الطريق ما دام مفتوحاً.
- استخدم [SearchInput](./search-input.md) حين يكون البحث مضمّناً والصفحة لا تتغيّر؛ واستخدم [SearchTrigger](./search-trigger.md) حين ينبغي أن يفتح زر في الرأس الباحِث.
- صيغة Rust نظير متحكَّم فيه للسطح نفسه: فالاستعلام وحدّ التأخير والمحرّك الدلالي كلها عند المضيف، لأن المكوّن في هذا الإصدار لا يحمل حالة لكل مثيل.

## الاستيراد

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

صيغة Rust دالة عادية، `KeywordSearchModal(KeywordSearchModalProps { … })`. وداخل `rsx!` يجوز حذف كل شيء؛ و`open: false` (الافتراضية) لا يرسم شيئاً.

## المحرّك الضبابي: السلسلة الجزئية أولاً، ثم التتابع

الاستعلام الفارغ يطابق كل سجل بتنقيط 0، بترتيب المضيف — فالقائمة لا تكون فارغة عند الفتح إلا إذا لم توجد سجلات على الإطلاق. والاستعلام ذو الحدود يُقسَّم على المسافات وتُصغَّر حروفه، ثم **يجب أن يطابق كل حد** (و)؛ وتنقيط السجل مجموع أفضل مطابقة مرجّحة لكل حد في الحقول.

يُنقَّط الحد الواحد مقابل الحقل الواحد على ذراعين. فإصابة السلسلة الجزئية تفوز قطعاً: `1000 + query.length * 10`، زائد `50` حين تبدأ الإصابة عند الفهرس 0 أو تلي محرف حد (`whitespace _ - / . :`). وإلا فمشي التتابع ينقّط التتابعات — `10 + run * 4` لكل محرف مطابق، و`+15` حين تلي المطابقة محرف حد، وهذه المرة الصنف الأوسع `whitespace _ - / . : , ( )`. وتأخذ الحقول أفضل مطابقة مضروبة في `weight` (الافتراضي 1)، والتعادلات تعود إلى الحقل الأول. وتُرتَّب الإصابات تنازلياً بالتنقيط، وترتيب المحرّكين مستقر، فالتعادل في التنقيط يحفظ ترتيب السجلات.

ولهذا يتقدّم `my-set` على `offset` عند البحث عن `set` (1080 مقابل 1030): فمكافأة الحد تساوي أكثر من حدّ الطول. ولهذا أيضاً تبدو القائمة صحيحة بلا أي ضبط — فالسابقة أو بداية الكلمة تتقدّم دائماً على إصابة وسط الكلمة.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

تبدأ بطاقة TSX باستعلام فارغ، فيسرد كل سجل بترتيب المضيف؛ اكتب لتُصفّي، واضغط ✕ المسح في الحقل للعودة إلى القائمة الكاملة. وبطاقة Rust لا تستطيع تشغيل محرّك، فتُعلن نصفي الحالة: `query` نص الحقل نفسه و`debounced_query` النص الذي تبحث فيه القائمة فعلاً — وهنا `work`، التي تطابق `Temporary workspace` كسلسلة جزئية عند بداية كلمة وتطابق `Network panel` أيضاً، لأن `work` سلسلة جزئية من `network` كذلك. والصفان ينجوان، وهذا عمل المحرّك كما صُمِّم لا خلل.

## صف `#result` وما يُعيده الاختيار

ترسم الذراع الضبابية `<button class="hk-kw-search-result">` حقيقياً واحداً لكل إصابة. ومحتواه الفتحة المقيَّدة `#result`، تُستدعى بالسجل — فالمكوّن لا يخمّن تخطيط العنصر أبداً. والمضيف الذي لا يمرّر فتحة يحصل على زر فارغ (بحشو ملف الأنماط)، أي قائمة تعمل لكنها صامتة؛ فمرّر صفاً دائماً.

`records` في Vue مصفوفة غير مطبوعة النوع زائد الدالتين `fieldsOf` / `keyOf`. وتدمج صيغة Rust الثلاثة في `KeywordSearchRecord { key, fields }`: فالمضيف يحسب المفتاح والحقول المرجّحة مرة واحدة، ويمشي الرسم عليها مباشرةً. والاختيار يُعيد السجل كله على الجانبين (في Vue: السجل نفسه؛ في Rust: `KeywordSearchPick::Record`)، **ثم يطلب الإغلاق** — فيُطلق المكوّن `select` و`update:modelValue(false)` بهذا الترتيب، فلا يسابق مضيفٌ يعيد فتح الباحِث من معالج `select` عنده الإغلاق.

`[D]` قائمة النتائج لا تملك منطقة تمرير خاصة بها: فنافذة الحوار شريط التمرير الوحيد (شريط تمرير واحد لكل نافذة). وتعيد Vue إضافةً إلى ذلك تمرير تلك المنطقة إلى الأعلى كلما هبطت نتائج جديدة؛ ولا مقبض عنصر للنظير في Rust، فالمضيف يمرّر نافذته.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

ترسم بطاقة TSX الصف ذا الجزأين (عنوان strong ووسم em) من فتحة `#result` وتوصل `emptyText`؛ اكتب شيئاً لا يطابق شيئاً لترى التلميح. وبطاقة Rust ترسم تلك الحالة بالضبط: فـ `debounced_query` بالقيمة `zzz` لا تطابق أي سجل، فيُرسم `div.hk-kw-search-empty` يحمل سلسلة `empty_text` داخل `hk-kw-search-results` حيث كانت الأزرار ستذهب. وعنصر الشريط نفسه موجود في الحالتين — فـ Vue تُبقيه حول التلميح أيضاً.

## الذراع الدلالية، ومن يملك التوقيت

حين تكون `semanticSearch` دالة (Vue) يسأل المكوّن ذلك المحرّك أيضاً عند كل تغيير مؤجَّل للاستعلام، بحارس رمز حتى لا يستطيع حلٌّ متقادم محو حلٍّ أحدث. وتُرسم صفوفه عبر فتحة `#semanticResult`، أو عبر شجرة افتراضية من العنوان وحبّة التنقيط والمقتطف والمصدر. والاختيار الدلالي يُطلق محتوى `raw` للعنصر لا العنصر نفسه، فيستعيد المضيف كل ما مرّره داخلاً.

للشريط فتحة تلميح واحدة بأربع حالات: البحث (تحميل، لا شيء محسوم بعد)، ولا مطابقات (استعلام غير فارغ)، والنص البديل (استعلام فارغ)، ولا تلميح على الإطلاق حين توجد صفوف.

`[D]` **لا يملك Rust شيئاً من ذلك التوقيت.** فالرسم هنا لا يستطيع بدء مهمة غير متزامنة، فالمحرّك عند المضيف: `semantic` يعلن الذراع، و`semantic_results` و`semantic_loading` يحملان خرجه، و`on_select` يُعيد `SemanticSearchItem` كاملاً (Vue تُعيد `raw`، والنظير في Rust يحمله في حقل `raw` الخاص به، فلا يضيع شيء). وتأخير 120ms عند المضيف كذلك: فـ Vue تجدوله عبر ناقل المهام لديها، وحقل Rust يبلّغ عن كل ضغطة مفتاح عبر `on_query_change` ويكتب المضيف `debounced_query` حين يُطلق مؤقّته. وإعادة ضبط الاستعلام والحالة الدلالية عند حدّ الفتح عند المضيف أيضاً — امسحها بنفسك حين تفتح النافذة.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

حالة التحميل أولاً: لا شيء محسوم بعد والمحرّك ما زال يعمل، فيُظهر الشريط تلميح البحث (`searching_text`، أو "Searching…" المترجمة) وبلا صفوف. واقلِب `semantic_loading` إلى `false` مع `semantic_results` فارغة، فيرسم الاستعلام غير الفارغ نفسه تلميح "No matches" بدلاً منها؛ واملأ `semantic_results` فيصير كل عنصر زراً `hk-kw-search-result hk-kw-search-result-semantic` شجرته الافتراضية `hk-kw-search-semantic-head` (العنوان زائد حبّة تنقيط، مثل `87`%)، والمقتطف، والمصدر. مرّر `semantic_result_row` لاستبدال تلك الشجرة، و`None` للصفوف الضبابية للحصول على زر Vue الفارغ بلا فتحة.

## التفاعل

يحفظ المثال التفاعلي علم الفتح والاستعلام عند المضيف، وهو الشكل الذي تستخدمه Vue نفسها والشكل الذي يجب أن يستخدمه مضيف Rust في كل شيء. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه: فالمقتطف لا يشغّل أي معالج.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**الخصائص** — `KeywordSearchModal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## إمكانية الوصول

- النافذة حوار [Modal](./modal.md): `role="dialog"`، و`aria-modal="true"`، ومسمّاة بالعنوان (الافتراضي "Search" المترجمة). والحقل والقائمة في جسمها.
- حقل البحث `input type="text"` عادي بنص بديل — والنص البديل ليس عنونة، فسمِّ الباحِث بعنوانه (`title`، مثل "Find a space") وأبقِ النص البديل تلميحاً عن صيغة الإدخال.
- النتائج عناصر `button` لا بنود قائمة: فـ Tab يمشي عليها وEnter يختار واحدة. ولا يوجد تنقل بالأسهم ذو تركيز متجول، فالقائمة الطويلة تكلّف Tab واحداً لكل صف — والمضيف الذي يحتاج الأسهم يلفّ القائمة بنفسه أو يستخدم سطحاً آخر.
- ✕ المسح [IconButton](./icon-button.md) بـ `aria-label` هي "Clear" (مترجمة)؛ ولا يُرسم إلا ما دام استعلام موجوداً، فلا يظهر أبداً كعنصر تحكّم ميت.
- تلميحات الفراغ والبحث والنص البديل نص عادي داخل `.hk-kw-search-empty`؛ فاضبط `emptyText` و`searchingText` على صياغة تخبر المستخدم بما يفعله بعدها، لا فقط بأنه لم يوجد شيء.
- حبّة التنقيط نص زخرفي داخل الصف؛ ونص الصف نفسه هو المحتوى المفيد. لا تعتمد على النسبة لإيصال الترتيب.
- في جانب Rust تحمل ✕ والصفوف والإطار الأسماء والأدوار نفسها؛ ومصيدة التركيز واستعادة التركيز سمتان تصريحيتان في نظير الحوار وحده، فالمضيف يضع التركيز عند فتح النافذة.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار والممرّر وعقد الإغلاق.
- [SearchInput](./search-input.md) — الحقل المضمّن، حين ينبغي أن تبقى النتائج على الصفحة.
- [SearchTrigger](./search-trigger.md) — زر الرأس الذي يفتح سطح باحِث.
- [AutoComplete](./auto-complete.md) — قائمة اقتراحات مرتكزة، لقيمة تُختار في حقل نموذج.
