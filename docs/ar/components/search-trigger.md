---
title: SearchTrigger مشغّل البحث
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger مشغّل البحث

`HkSearchTrigger` أداة **البحث** في الترويسة — التوأم المطابق في المظهر لـ [FilterTrigger](./filter-trigger.md): زر أيقونة شبح على سلّم إجراءات المظهر (ghost/32 عريضاً، وghost/28 ضيّقاً) برمز Search، يرتكز عليه لوح كلمة مفتاحية بحقل واحد، ويلبس النقطة الخضراء نفسها في أسفل اليمين ما دامت كلمة مفتاحية نشطة. فـ "هذه الصفحة مرشَّحة" و"هذه الصفحة مبحوثة" يُقرآن بالتالي بالطريقة نفسها بنظرة، والزرّان يجلسان في صف الترويسة نفسه.

- فاستخدمه عندما تبحث صفحة في فضاء نصي (سجل أسماء، أو كتالوج) بكلمة مفتاحية واحدة. ولحقل بحث مرئي دائماً استخدم [SearchInput](./search-input.md) مباشرةً؛ وللشروط المهيكلة [FilterTrigger](./filter-trigger.md) أو [FilterPanel](./filter-panel.md).
- وما يطابق الكلمة المفتاحية **شأن المضيف** — فكل صفحة تسقطه على أعمدتها. وهذا المكوّن يملك مشغّلاً واحداً ولوحاً واحداً وكلمة مفتاحية واحدة.
- وللكلمة المفتاحية تفريغ من الدرجة الأولى: فالمسوّدة الفارغة تُثبّت `""` فوراً، والتفريغ لا يحتاج فعلاً منفصلاً أبداً.

## الاستيراد

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

شكل Rust هو `SearchTrigger(SearchTriggerProps { … })`. ويأخذ الكلمة المفتاحية (`model_value`) مع `placeholder`، و`label`، و`debounce`، و`min_length`، و`placement`، و`narrow`، وثلاث خصائص متحكَّم بها خاصة به (`open`، و`draft`) مع كاتبيها. وداخل `rsx!` يجوز حذف كل شيء: لا كلمة مفتاحية، ولا عنصر نائب، و`debounce` 300، و`min_length` 1، و`bottom-end`.

## نموذج التثبيت: المسوّدة والارتداد والحد الأدنى للطول

يحمل اللوح **مسوّدة محلية** تُثبَّت على `modelValue` عند ثلاث حالات: مرتدّة أثناء الكتابة (الافتراضي 300 ms؛ والمؤقّت يعيش داخل `HkSearchInput`)، وفوراً عند Enter، وفوراً عندما تصير المسوّدة فارغة. والأخيرة تهمّ — فتفريغ مرتدّ كان سيترك النقطة النشطة باقية بعد أن يبدو الحقل فارغاً. والمسوّدة غير الفارغة الأقصر من `minLength` (بأرضية 1) لا تُثبَّت، فتبقى تحريرات اللوح حرّة إلى أن تصير قابلة للتثبيت؛ والمسوّدة الفارغة تمرّ دائماً، لأن التفريغ فعل لا استعلام. والمسوّدة المساوية للكلمة النشطة لا فعل لها.

وإغلاق اللوح يُفرّغ المسوّدة (`commit(draft)`)، فضغطة مفتاح داخل نافذة الارتداد تبلغ المضيف مع ذلك — فالمنبثقة تُفكَّك، وذلك التفكيك يقتل مؤقّت الإدخال.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

تبدأ البطاقتان بكلمة مفتاحية نشطة ("atlas") ونقطة مضاءة. افتح مشغّل TSX واكتب: تتغيّر الكلمة المفتاحية مرتدّةً، وEnter يثبّت فوراً، وتفريغ الحقل يُطفئ النقطة فوراً. وبطاقة Rust لقطة للمشغّل المُغلق — فاللوح والكتابة لا يُنفَّذان هناك أبداً.

## حالة واحدة وشكلان: ما تحفظه Vue في المراجع، وما يأخذه Rust خصائص

تحفظ Vue ثلاثة أشياء داخل المكوّن: `open`، و`draft`، والتركيز (عبر المنبثقة). وشكل Rust يأخذ `open` و`draft` خاصيتين ويُبلِّغ عبر `on_open_change`، و`on_draft_change` و`on_value_change`؛ وأما **بذر حافة الفتح** (`draft := model_value` عند فتح اللوح) و**قبض التركيز** في الإدخال فعمل المضيف، لأن النظير بلا مراقب وبلا مقابض عناصر. وبوابة التثبيت مصدَّرة كدالة خالصة `search_trigger_commit_value(value, min_length, model_value, disabled)`، وكل كاتب — حدث البحث في الإدخال، والتفريغ الفوري، وتفريغ التطبيق — يمرّ عبرها.

**والارتداد أيضاً للمضيف** في Rust: فـ `SearchInput` المنعكسة توثّق أنه لا مؤقّت على نطاق العرض يعيش بعد إعادة عرض على وقت التشغيل هذا، فـ `debounce` تُقبل ولا فعل لها هناك و`onsearch` تُطلق عند Enter وحده. ومضيف Rust يريد نافذة 300 ms يجدولها بنفسه ويستدعي بوابة التثبيت عند انقضائها.

وإطار `narrow` يضيف زر التأكيد الوحيد ("Apply")، الذي **يُفرّغ المسوّدة ثم يُغلق** — الترتيب نفسه الذي يستخدمه معالج الإغلاق في Vue.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

مشغّلا Rust هما اللوح مفتوحاً على كل بصمة — عريضاً بالإدخال العاري، وضيّقاً بتذييل Apply — وكلاهما فوق مرساته فيبقى اللوح داخل الإطار. وشكل Rust لا يفتح لوحاً إلا بـ `open: true`؛ فاللقطة لا تستطيع النقر.

## حالتا القراءة

للمشغّل وجهان بالضبط على القارئ تمييزهما: لا كلمة مفتاحية، وكلمة مفتاحية مثبَّتة. ولا شيء من *محتوى* الكلمة المفتاحية يظهر في المظهر — فالنقطة الإشارة الوحيدة، فالحالتان هما المهم، واللقطة تستطيع رسمهما كلتيهما.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

لا تستطيع بطاقة واحدة إظهار تثبيت كلمة مفتاحية بلا أن يكتبها أحد، فعمود Rust يحمل الحالتين جنباً إلى جنب: المشغّل العاري، والمشغّل بـ "atlas" مثبَّتة ونقطتها مضاءة. وبطاقة TSX تُظهر العارية؛ فافتحها، واكتب، واضغط Enter لتبلغ الإطار الثاني نفسه.

## التعطيل والتوضيع وأداة الصفحة الأخرى

`disabled` تعطّل المشغّل والإدخال، وتعطّل مسار التثبيت (فبوابة Rust تعيد `None` لمكوّن معطَّل، فلا يمكن حتى للتفريغ أن يُطلق). و`placement` افتراضيتها `bottom-end` على الجانبين. وطبقة Rust هندسة سطرية إزاء `position: relative` للمشغّل: لا قياس، ولا قلب تلقائي، ولا تقييد بمنفذ العرض، و**لا إغلاق بنقرة خارجية** — فالمضيف يُغلقها، وعليه حينها أن يشغّل `search_trigger_commit_value(draft, …)` أولاً لينال تفريغ آخر ضغطة نفسه الذي يؤديه تفكيك Vue. وعلى البصمة الضيّقة على المضيف أيضاً أن يقرّر ما يحدث لعرض الورقة السفلية المحمولة، الذي تناله Vue من وقت تشغيل منبثقته.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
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
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**الخصائص** — `SearchTrigger`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

بطاقة Rust هي المشغّل المعطَّل بكلمة مفتاحية نشطة — فالنقطة ما زالت تضيء، لأن الصفحة ما زالت مبحوثة؛ وضغطه لم يعد يفتح أو يثبّت. وبطاقة TSX معطَّلة بلا كلمة مفتاحية.

- والتفريغ فوري بالقصد؛ فالمستخدم الذي يحذف آخر محرف ينال الصفحة غير المرشَّحة عائدةً بلا خطوة تأكيد. فقُل ذلك في حالة الفراغ في الصفحة بدل إضافة حوار تأكيد للتفريغ.
- ولا إدارة تركيز في طبقة Rust: فالمضيف يركّز الإدخال عندما تصير `open` صادقة ويعيد التركيز إلى المشغّل عند الإغلاق.

## إمكانية الوصول

- المشغّل زر حقيقي مسمّى بـ `label` ("Search")، بـ `aria-haspopup="dialog"` و`aria-expanded` حيّة. والاسم الافتراضي الكلمة نفسها التي تعنيها الأيقونة، وذلك هو المقصود: فالأيقونة والاسم الذي يمكن الوصول إليه يتفقان.
- والنقطة النشطة زخرفة `aria-hidden`. فإن كان وجود الكلمة المفتاحية يهمّ مستخدم قارئ الشاشة، فاذكره في مكان آخر — سطر عدد النتائج، أو أداة "clear search" مسمّاة في الصفحة.
- والإدخال داخل اللوح مسمّى بعقد `SearchInput` نفسه: عنصر نائب "Search…" مترجم، وزر تفريغ بـ `aria-label` خاصة به ("Clear search" افتراضياً؛ و`clearAriaLabel` / `clear_aria_label` تتجاوزها). والعنصر النائب ليس اسماً، فعندما يكون اللوح حقل البحث الوحيد في الصفحة، فسمّه — تسمية مرئية، أو `aria-label` على الحقل عبر غلاف المضيف.
- والتثبيت عند Enter لا يُعلَن في أي مكان من هذا المكوّن — فقائمة نتائج البحث ينبغي أن تحمل منطقة حيّة مؤدَّبة ("12 results for atlas") ليعرف مستخدم لوحة المفاتيح ما حدث دون مغادرة الحقل.

## المكوّنات ذات الصلة

- [FilterTrigger](./filter-trigger.md) — الأداة التوأم: درجة المظهر نفسها، والنقطة نفسها، وصفوف شروط بدل كلمة مفتاحية.
- [FilterBar](./filter-bar.md) — شريط الترشيح المعتاد، عندما تحمل الصفحة السطحين.
- [FilterChip](./filter-chip.md) — حبّة وجه، لترشيح مجموعة خيارات معروفة واحدة.
- [SearchInput](./search-input.md) — الحقل العاري، عندما يجب أن يكون صندوق البحث مرئياً دائماً.
