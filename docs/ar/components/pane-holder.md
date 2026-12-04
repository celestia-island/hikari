---
title: PaneHolder حامل ألواح
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder حامل ألواح

`HkPaneHolder` فتحة اللوح **المُبقى مركَّباً**: فكل لوح يبقى في الشجرة، والحامل يبدّل البلوغ لا يستبدل المحتوى. واللوح غير النشط `display: none` — خارج التخطيط، خامل، غير مقروء للتقنية المساعِدة — لكن نُسخ مكوّناته وحالته ومراقباته كلها تبقى حيّة؛ والنشط يعود إلى التدفّق بكشف تعتيم لمرة واحدة.

- اطلبه للمحتوى الذي لا تخدمه بدائيات الإذابة المعنونة بالمفتاح: **مخزن مسودّة** تعيش حالة محرّره غير المحفوظة في المكوّن، أو لوحة قماشية أو مسرح WebGL مكلّف جداً إعادة بنائه، أو مقبس يجب ألا ينفصل. فـ [Crossfade](./crossfade.md) و[TransitionContainer](./transition-container.md) يبدّلان بالمفاحيح، فيولّد الجيل المغادر **يُفكّ تركيبه** متى اكتمل التبادل — وهو خطأ محض في أي من تلك الحالات.
- و`active` **قيمة منطقية لا مفتاح**: فالحامل الواحد لوح واحد. وسطح تبويبات يرسم حاملاً لكل لوح دائم، بجانب فتحات الألواح العادية التي لديه سلفاً.
- والكشف تعتيم خالص عند `--duration-normal`، موافقاً لغة الإذابة — بلا حركة أبداً — و**لا رسوم متحركة للمغادرة**: فاللوح الخارج ببساطة يختفي، لأنه عادةً يُغطّى بلوح عادي داخل تكون إذابته هو التبادل المرئي.

## الاستيراد

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` دالة عادية، `PaneHolder(PaneHolderProps { … })`؛ وداخل `rsx!` يجوز إغفال كل خاصية — فـ `active` افتراضياً `false`، فحامل بلا خصائص يرسم لوحاً مخفياً، وهو ما ينبغي أن يكون عليه حامل لوح غير نشط. و`active` في Vue بلا افتراضي: فهو قيمة منطقية مطلوبة، فـ `<HkPaneHolder>` بدونه خطأ نوعي لا لوح مخفي. و`PaneHolderTag` في `hikari_components` لا في الـ prelude.

## نشط وغير نشط، وما يبقى حياً

يرسم المكوّن `<Tag class="hk-pane-holder" data-active={active || undefined}>` حول الفتحة. والسمة **علامة حضور** لا راية منطقية: فحين يكون نشطاً تُكتب (`data-active` — و`"true"` في النظير، وسمة عارية في Vue)، وحين يكون غير نشط لا تُكتب إطلاقاً، لأن قواعد الورقة مفتاحية بـ `[data-active]`، و`data-active="false"` ستطابقها وتُظهر اللوح.

والورقة تفعل الباقي: `.hk-pane-holder` هو `display: none`، و`[data-active]` يحوّله إلى `display: block` ويضيف حركة تعتيم `hk-pane-holder-in` لمرة واحدة. ولا شيء يُفكّ تركيبه في أي من الفرعين — والنظير صريح في أنه يملك **لا** حالة (لا إشارة محلية ولا سجل ولا كتابة على DOM)، لأن ثابت الإبقاء مركَّباً هو شجرة المضيف كاملة زائد قاعدتَي الورقة.

و`tag` يختار عنصر المضيف. نوع Vue نفسه يسمح بـ `"div"` و`"section"` (الافتراضي `div`)؛ والنظير يجعل ذلك تعداداً مغلقاً، `PaneHolderTag::Div` / `::Section`، فلا يمكن رسم اسم عنصر اعتباطي عن غير قصد.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**اللقطة تُظهر الفرعين، وذلك هو العقد كله.** فالحامل الأول يحمل `data-active` ويُقرأ مرئياً؛ والثاني بلا `data-active` وهو `display: none` — لكن ترميزه ومحتواه وبالتالي نسخته المركَّبة كلها ما زالت هناك. وكشف التعتيم هو الجزء الوحيد الذي لا تستطيع لقطة حمله: فهو حركة الورقة على الحامل النشط، يقودها وقت تشغيل حين تحلّ السمة، والإطار الساكن هو ببساطة حالته المستقرة.

## التبديل، ومنفذا فرار الورقة

الكشف **حركة معلَنة في الورقة** لا مدة سطرية — فخلافاً لتحوّل [TransitionContainer](./transition-container.md)، يستطيع كلٌّ من استعلام وسائط والمفتاح العام بلوغها، ولا يحتاجان أي شيفرة في المكوّن:

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` يزيل الحركة كلياً؛
- و`prefers-reduced-motion: reduce` يقصّرها إلى `--duration-fast` (0.15s).

ولذلك لا يحمل النظير أي خاصية للحركة المخفَّضة: فالورقة الملف نفسه في الصيغتين والسلوك متطابق، بشرط الحقيقتين نفسيهما على مستند المضيف.

واسمان أقلّان، وكلاهما إضافي في Rust: `class` خاصية صريحة تُلحق بعد `.hk-pane-holder` (وVue يدمجه عبر تساقط السمات، فيأتي الترتيب نفسه)، ولا خاصية `style` في أي من الصيغتين. وتعداد الوسم يحلّ محلّ الصبّ النصي في Vue، فـ `PaneHolderTag::from_name` يُعيد `Option`، ومضيف يقرأ وسماً من التهيئة عليه أن يعالج `None` بدل الثقة بالسلسلة.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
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
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**الخصائص** — `PaneHolder`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

تسقط `class` **بعد** صنف المكوّن نفسه (`hk-pane-holder draft-pane`)، فقاعدة للمضيف تستطيع إعادة توجيه نسخة واحدة دون تفريع الورقة؛ وفي Rust تلك هي خاصية `class` الصريحة، وفي Vue السمة العادية المتساقطة إلى الجذر.

## ما ليس هذا

- **ليس تركيباً على كسَل.** فالفرعان يُرسمان في اللغتين معاً: فالحامل غير النشط ما زال يبني شجرة عناصر فتحته. واللوح المكلّف في *إنشائه* (لا في ترتيبه وحده) ينبغي أن يركّبه المضيف على كسَل ويسلّمه للحامل مرة واحدة.
- **ليس حاوية تمرير.** فالحامل لا يمرّر ولا يحفظ موضع التمرير بنفسه؛ و`display: none` يُسقِط إزاحة التمرير لأي شيء داخله، فاللوح الذي يجب أن يتذكر أين كان القارئ عليه أن يخزّنها ويعيدها.
- **ليس كشفاً.** فلا مشغّل ولا حالة بسط ولا ارتباط بعنصر تحكّم — فشريط التبويبات في المضيف (مثلاً [Tabs](./tabs.md) مع `renderPanels` مطفأة، أو أزراره الخاصة) يملك الاختيار ويضبط `active`.

## إمكانية الوصول

- اللوح غير النشط **خارج شجرة إمكانية الوصول** — فـ `display: none` يزيله من شجرة الصناديق وبالتالي من شجرة a11y — بينما تنجو حالته. وذلك هو التركيب بالضبط الذي لا تستطيع بدائيات الإذابة منحه: مخفي عن القارئ، حيّ للتطبيق.
- ولا شيء يُعلَن حين يصير لوح نشطاً: لا منطقة حيّة ولا `aria-selected` ولا سمة حالة ينطقها قارئ الشاشة. فشريط التبويبات أو الزر الذي بدّله يملك ذلك العمل، وعنوان اللوح نفسه ينبغي أن يقول ما ينظر إليه القارئ الآن.
- والتركيز **لا** يُنقل و**لا** يُحتجز: فالتركيز داخل لوح يصير غير نشط يضيع مع الشجرة الفرعية المخفية، فالمضيف الذي يبدّل من داخل لوح ينبغي أن يُخرج التركيز أولاً — بالعناية نفسها التي تطلبها عائلة الإذابة، وللسبب نفسه.
- و`class` أو أي سمة أخرى تُمرَّر على المضيف تحلّ على الحاوية المرئية؛ ولا ينبغي للمضيف أن يضع `aria-hidden` على حامل ينوي تنشيطه لاحقاً، لأن `display: none` في الورقة يزيله سلفاً، و`aria-hidden="false"` صريحة لن تُلغي ذلك.
- والحركة المخفَّضة ومفتاح الرسوم المتحركة العام يعالَجان في الورقة بالكامل (فالكشف حركة `@keyframes` لا مدة سطرية)، فالحامل لا يتحرك أبداً لقارئ اختار الإلغاء، في أي من اللغتين.

## المكوّنات ذات الصلة

- [Crossfade](./crossfade.md) — الإذابة المعنونة بالمفتاح، للألواح التي *ينبغي* أن تُفكّ تركيبتها حين تغادر المسرح.
- [TransitionContainer](./transition-container.md) — التحوّل المقيس، حين يغيّر التبديل صندوق الحاوية.
- [DirectionalSwap](./directional-swap.md) — انتقال ألواح اتجاهي، وهو معنون بالمفتاح كذلك فنه فكّ تركيب أيضاً.
- [Tabs](./tabs.md) — الشريط الذي يختار عادةً أي حامل نشط.
- [ListTransition](./list-transition.md) — صفوف كثيرة معنونة لا ألواحاً دائمة قليلة.
