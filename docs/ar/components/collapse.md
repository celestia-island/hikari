---
title: طيّ
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse` في Vue و`Collapse` في Rust مكوّن واحد بنصفين: كشف يطوي كتلة من محتوى المضيف خلف ترويسة قابلة للنقر. فاستدعاء واحد يرسم `div.hk-collapse` ← `div.hk-collapse-header` (سهم نصي مع المحتوى) ← `div.hk-collapse-content` يُحرَّك `max-height` و`opacity` فيه بين `0` / `1000px` و`0` / `1`. ويأخذ النصفان سطح الحقول الخمسة نفسه (`expanded`، و`duration`، و`animated`، و`class`، و`onExpand` / `on_expand`) حول محتوى الأبناء نفسه، ويفعلان به الشيئين المفاجئين نفسهما — فالأبناء يُرسمون مرتين، وراية الفتح خاصة. وهو مرآة تكافؤ مع القديم: موجود كي ترسم صفحة Rust وصفحة Vue الطيّة نفسها، لا كي تختاره الأسطح الجديدة.

- الكشف الذي ينبغي لسطح جديد أن يمدّ يده إليه هو [HkExpansionPanel](./expansion-panel.md): ترويسة زر حقيقية بـ`aria-expanded`، وحالة فتح مُتحكَّم بها أو مزروعة، وحركة `grid-template-rows` لا تقتطع أبداً.
- وطيّ حمولة JSON هو [HkJsonTree](./json-tree.md)، الذي يملك فتحه وإغلاقه لكل صف بدل تسليمك كتلة مطويّة واحدة.
- وشجرة تُفتح صفوفها فرادى هي [TreeNode](./tree-node.md) — كشف الصف من العصر نفسه، بسهمه الخاص.

## الاستيراد

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## الترويسة والسهم وعلم الفتح

في Vue الترويسة `div` بنمط سطري يجعلها تبدو قابلة للنقر (`cursor: pointer`، وصف flex، وفراغ 8px) وضغطتها تقلب إشارة الفتح الداخلية ثم تُبلِّغ بالقيمة **الجديدة** عبر `onExpand`. وفي Rust الطيّ **أصلي**: يُصيِّر المكوّن `<details class="hk-collapse" open?>` مع الترويسة على `<summary class="hk-collapse-header">` (W289، القرار نفسه كشجرة JSON)، فأي مضيف يُضمِّن مخرجات `render_to_html()` الساكنة — صفحات التوثيق ضمنها — يطويها بلا وقت تشغيل، بلوحة المفاتيح أيضاً. و`onclick` الخاص بالـsummary يسير جنباً إلى جنب مع التبديل الأصلي ولا يوقفه أبداً: فمضيف وقت التشغيل ما زال يتلقى `on_expand(!expanded)` ويعيد تصيير إطاره المُتحكَّم به، أما التضمين الساكن فيسقط المعالج ويترك المتصفح يطوي. والسهم هو النص الحرفي `"›"` في `span.hk-collapse-arrow`، مدوَّر `0deg` عند الإغلاق و`90deg` عند الفتح (Vue: تحويل سطري بمدّة `duration`؛ Rust: قاعدة الورقة `details[open]`).

وعلم الفتح خاص في Vue (`ref(props.expanded)`، يُبذَر مرة ولا يُقرأ عائداً) وأصلي في Rust (`expanded` تبذر سمة `open`؛ فيقلبها المتصفح عند ضغط المستخدم، ولا شيء يقرأ الخاصية عائدةً بعدها). فالمضيف يستطيع ضبط الحالة الابتدائية لكنه لا يستطيع إغلاق مجموعة من الخارج، ولا معرفة ما فعله المستخدم إلا عبر الاستدعاء العكسي، ولا إبقاء مجموعات عدة متزامنة. والأب الذي يريد أكورديوناً يملك الحالة ولا يستخدم هذا المكوّن.

و`animated: false` تزيل نصوص الانتقال لكنها **لا** تزيل فرق الفتح/الإغلاق: فالارتفاع والعتامة ما زالا يتبدّلان، لكن التبدّل لحظي.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

والمجموعتان إطاران ساكنان: فـ `expanded: true` تبذر الحالة المفتوحة، ولا ضغطة تُشغَّل في لقطة. ولقطة Rust، لكونها `<details>` أصلياً، *تنطوي فعلاً* في المتصفح عند الضغط على summary الخاص بها، **في الاتجاهين** ومن أي حالة ابتدائية: المجموعة المفتوحة تنغلق، والمجموعة المغلقة افتراضياً تنفتح على محتوى مرئي (مظهر الإغلاق يعيش في ورقة الأنماط لا في style مضمّن مجمّد، لذا يكفي تبديل المتصفح نفسه) — فيبقى الإطار إطاراً حتى يلمسه القارئ.

## الأبناء أنفسهم، مرتين

يُرسَم `children` — الفتحة الافتراضية في Vue — في فتحة الترويسة (`span.hk-collapse-header-content`) **و** في المتن (`div.hk-collapse-inner`). ومع ابن نصي واحد يُقرأ ذلك مقبولاً عن غير قصد: فتظهر الكلمات نفسها عنواناً للترويسة ثم تظهر مرة أخرى متناً. أما مع أي محتوى منظَّم فتُكرَّر الكتلة — نسختان من كل عنصر تحكم، ونسختان من كل عنوان، ومجموعتان من المعرّفات — والترويسة تنمو وتنكمش مع المتن، فالمجموعة المغلقة تُعلن نص متنها عنواناً لها.

ولا توجد خاصية ترويسة منفصلة في أي من النصفين، فلا يستطيع المضيف تمرير «عنوان هنا، ومتن هناك». والمرآة تحفظ الشكل بقصد: فتغييره سيجعل `HkCollapse` مكوّناً مختلفاً عن `Collapse`، والتكافؤ هو مغزى هذا السطح.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

والبطاقة تُظهر التكرار صريحاً: فكتلة الصفين تظهر مرة ترويسةً ومرة متناً.

## التوقيت والقصّ والورقتان

`max-height` هي قناة الحركة وهي مثبَّتة عند `1000px` عند الفتح، في النصفين. فالمحتوى الأطول من ذلك يُقتطع، والمحتوى الأقصر بكثير منه يمضي معظم الانتقال غير مرئي، لأن الارتفاع يُحرَّك عبر الـ `1000px` كاملة بينما يتولّى منحدر العتامة العمل المرئي. و`duration` تحرّك انتقال الارتفاع وانتقال العتامة ودوران السهم معاً؛ ولا توجد خاصية تنعيم، فالنصفان يثبّتان `ease-in-out`.

يدرّس النصفان الورقة نفسها: فـ `styles()` في Rust تستهلك النسخة المُورَّدة من `HkCollapse.scss` — وهي الورقة ذاتها التي يستوردها النصف المكتوب بـ Vue — لذا فحشو الترويسة وحجم السهم وكل الأرقام الأخرى متطابقة بالبناء. كانت الورقة الثابتة القديمة `styles/components/collapse.scss` ترسم نسخة ثالثة بأرقام مختلفة (حشو `8px 12px`، وغسيل تحويم ونشاط، وسهم 16px)؛ وقد أُقيلت مع هذا التوصيل. ولا قاعدة في أي من الورقتين لصنف الإغلاق — فالمظهر المغلق يأتي كله من القاعدة المشتركة `.hk-collapse-content { opacity: 0 }` زائد `max-height: 0` السطري، فصنفا الحالة غير متناظرَين ولا يغيّر شيئاً إلا صنف الفتح.

و`class` تحطّ على جذر `hk-collapse` الخارجي: فVue تلحقها متى كانت غير فارغة، وRust تُنسّقها داخلاً بمسافة حرفية حتى وهي فارغة، فعلى جلد المضيف أن يصل إلى الداخل بمحدِّد سليل على أي من الجانبين.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

و`animated: false` و`duration: 0` تبدوان متشابهتين في إطار ساكن وتتصرفان بشكل مختلف في المتصفح: فالأولى تُسقط الانتقال كلياً، والثانية تحرّك عبر انتقال بطول صفر.

## مرآة، لا الكشف الجديد

كانت مكتبة Vue تملك `HCollapse` مرة ثم أزالته: فورقتها وحركة `max-height` فيها لم تبلغا الحد المطلوب أبداً، والبرميل ما زال يحمل تعليق الشاهد الذي يقول ذلك — مع قرار أن الكتابة القديمة لا تعود. فـ `HkCollapse` ليس إحياءً لذلك المكوّن: إنه `Collapse` في Rust منسوخاً حقلاً بحقل، سطح تكافؤ مع القديم **بلا اسم مستعار `HCollapse`**. والصفحة التي تريد كشفاً ينبغي أن تفتح [HkExpansionPanel](./expansion-panel.md): ترويسة `<button>` بـ`aria-expanded`، ومتن يتحرّك على مسار شبكة بدل `max-height` مخمَّن، وفتحة إجراء لاحقة، وسطر عنوان فرعي.

والمثال يضع الاثنين جنباً إلى جنب. فكلاهما مجموعتان مطويّتان؛ والثانية وحدها مُعلَنة، وقابلة للتشغيل بلوحة المفاتيح، وآمنة مع المحتوى الطويل.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## إمكانية الوصول

- **في Vue الترويسة `div`**، لا `<button>`: فهي غير قابلة للتركيز، وبلا دور، وغير قابلة للتشغيل من لوحة المفاتيح إطلاقاً — والضغط بالمؤشر هو الطريق الوحيد لطيّ مجموعة. **وفي Rust الترويسة `<summary>` أصلي**: قابلة للتركيز، وتعمل بـ Enter / Space، ويعلن المتصفح حالة الفتح من دلالة عنصر `<details>` نفسه (وللنظير أيضاً `aria-expanded` على الـsummary مبذورة من `expanded`؛ والتضمين الساكن لا يعيد مزامنة هذه السمة عند طيّ المستخدم — فالإعلان الأصلي للـdisclosure هو المرجع).
- في Vue لا شيء يُعلن حالة الفتح: فلا `aria-expanded`، ولا `aria-controls`. والسهم `›` نص في `span` عادي بلا تسمية، فقارئ الشاشة لا يستطيع تمييز أي المجموعات مفتوح، ويقرأ الرمز كعلامة ترقيم شاردة. وفي Rust يُخفي `<details>` المغلق المتن أصلياً، فالخلل «المجموعة المغلقة ما زالت تُعلَن / قابلة للتركيز وهي غير مرئية» أدناه يخصّ Vue وحده.
- في Vue المتن المغلق **غير مخفي** عن شجرة إمكانية الوصول — فليس فيه إلا `max-height: 0` و`opacity: 0` — فمحتوى المجموعة المغلقة ما زال يُعلَن (مرتين، وفقاً للتكرار أعلاه)، وأي عنصر تحكم قابل للتركيز داخله يبقى بلوغاً بـ Tab رغم أنه غير مرئي. وهذا خلل، لا مقايضة. وفي Rust يُخفي عنصر `<details>` المغلق محتواه أصلياً، فلا يقع هذا الخلل هناك.
- ولأن الأبناء يُرسمون في الترويسة أيضاً، تُعلن المجموعة المغلقة نص متنها تسميةً لترويستها.
- و`duration: 0` و`animated: false` لا تغيّران شيئاً من ذلك: فغياب مسار لوحة المفاتيح ليس مسألة توقيت.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

### Rust

**الخصائص** — `Collapse`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## المكوّنات ذات الصلة

- [HkExpansionPanel](./expansion-panel.md) — الكشف الذي ينبغي للأسطح الجديدة أن تستخدمه.
- [HkJsonTree](./json-tree.md) — عارض الطيّ المدعوم، بجذر `role="tree"` حقيقي.
- [TreeNode](./tree-node.md) — كشف الصف القديم بسهمه الخاص.
- [HkTree](./tree.md) — الشجرة المدعومة، التي تملك الفتح والإغلاق دون مكوّن كشف منفصل.
- [HkSectionCard](./section-card.md) — قسم معنون لا يُطوى.
