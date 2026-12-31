---
title: لوحة تمدّد
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel لوحة تمدّد

`HkExpansionPanel` قسم قابل للطيّ: صف ترويسة واحد بعرض كامل — عنوان، وعنوان فرعي اختياري، وإجراءات لاحقة اختيارية، وسهم — زراً واحداً بـ`aria-expanded`، فوق متن يُفتح بحركة باستخدام تقنية `grid-template-rows: 0fr → 1fr`. وتلك التقنية هي سبب قدرة المتن على حمل أي شيء دون قياسه: فهو ينهار بسلاسة عند أي ارتفاع محتوى، ولا يقتطع أبداً في منتصف الحركة، ولا ينتهي إلى طريق مسدود كما يفعل تخمين `max-height`.

- استخدمه لمجموعة إعدادات أو تفاصيل يفتحها المستخدم عند الطلب داخل عمود طويل أصلاً. والقسم المعنون بجسم بطاقة هو `HkSectionCard`؛ وشريط التبويبات الذي يبدّل الألواح هو `HkAdaptiveTabs`.
- فتحة الإجراء هي حيث يعيش "تحرير هذه المجموعة": تُصيَّر في المنطقة اللاحقة من الترويسة قبل السهم وتبتلع نقراتها، فالإجراء المضمّن لا يقلب اللوحة أبداً.
- يبقى المتن مركَّباً حين تكون اللوحة مغلقة — فورقة الأنماط تطويه إلى مسار شبكة بارتفاع صفر وتخفيه عن اختبار النقر وعن التركيز — فتظهر اللقطات أدناه الحالة المغلقة لوحةً حقيقية لا صدَفاً فارغاً.

## الاستيراد

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `ExpansionPanel(ExpansionPanelProps { … })`، والبنية في التمهيد. ولكل حقل افتراضي، فيجوز حذف كل خاصية داخل `rsx!`. والمقابلة مع Vue مباشرة إلا في ثلاثة تغييرات تسمية: `modelValue` تصير `open`، وفتحتا `#title` / `#subtitle` تصيران `title_slot` / `subtitle_slot` (`Some(rsx! { … })`)، وفتحة `#action` تصير `action`، والفتحة الافتراضية تصير `children`.

النظير **مُتحكَّم به وحده** — `open` مع `on_open_change` — لأن إطار Rust لا يملك حالة مكوّن لكل نسخة، فبذرة Vue غير المُتحكَّم بها `defaultOpen` لا نظير لها هناك. ويُطوى الحدثان المُطلَقان في صيغة Vue (`update:modelValue` ثم `toggle`) في الاستدعاء العكسي الواحد `on_open_change`، ويعمل بالقيمة التي *سيأخذها* اللوح (`!open`) لا التي لديه. والطيّ نفسه **أصلي** (W289): فشكل Rust يُصيِّر `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` مع الترويسة على `<summary class="hk-expansion-panel-header">`، فتضمين `render_to_html()` الساكن — صفحات التوثيق ضمنها — ينطوي بلا وقت تشغيل، بلوحة المفاتيح أيضاً. و`onclick` الخاص بالـsummary يسير جنباً إلى جنب مع التبديل الأصلي ولا يوقفه أبداً: فمضيف وقت التشغيل ما زال يتلقى `on_open_change(!open)` ويعيد تصيير إطاره المُتحكَّم به (وهو ما يعيد مزامنة `open` / `data-open` / `aria-expanded`)، أما التضمين الساكن فيسقط المعالج ويترك المتصفح يطوي.

## الترويسة: العنوان والعنوان الفرعي والإجراء

`title` سلسلة عادية والمستدعي يحلّ i18n؛ و`subtitle` السطر الثاني الاختياري تحتها (عدد، أو حالة، أو وحدة — "9 colors"). ولكل منهما تجاوز بفتحة (`#title` / `#subtitle` في Vue، و`title_slot` / `subtitle_slot` في Rust)، والفتحة تغلب الخاصية.

تقع فتحة `#action` بين النص والسهم. وغلافها يوقف انتشار النقر، فزر موضوع هناك يُضغط دون أن يطوي اللوح — في Vue بـ`stopPropagation` على `onClick` الخاص بالغلاف، وفي Rust بالنداء نفسه في `onclick` الخاص بالغلاف. والسهم `aria-hidden` ويدور 180° ما دام اللوح مفتوحاً؛ والدوران بصري وحده لأن `aria-expanded` على الترويسة تحمل الحالة أصلاً.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

لقطة Rust تتوقف عند الحالة المغلقة: الترويسة تُصيَّر، والسهم في دورانه الساكن، والمتن في DOM في مسار بارتفاع صفر. واللقطة لا تنفّذ أبداً *معالجاً* — لكن لأن الطيّ `<details>` أصلي، فالضغط على الـsummary في المتصفح يفتحها فعلاً (والمتن يسير على المسار نفسه `0fr → 1fr` عبر قاعدة الورقة `details[open]`). والحالة المفتوحة تُصيَّر أيضاً مثالاً خاصاً بها (القسم التالي) ليرى القارئ الساكن الإطارين.

## الفتح المُتحكَّم به: الحالتان

في Vue للحالة المفتوحة مصدران. مرّر `modelValue` فتراقبها اللوحة: كل تغيّر قيمة ينسخها إلى راية الفتح الداخلية الخاصة باللوحة، وهي ما تصيّره الترويسة. وأغفل `modelValue` فتصير اللوحة غير مُتحكَّم بها — و`defaultOpen` تزرع راية الفتح الداخلية مرة واحدة، ثم تقلبها الترويسة بعد ذلك.

وما تفعله الضغطة واحد في الوضعين، وفيه خطوة جديرة بالمعرفة: تقلب الترويسة راية الفتح الداخلية أولاً ثم تُطلق `update:modelValue` و`toggle` بالقيمة الجديدة. فالمضيف الذي يربط `v-model` (أو الخاصيتين هنا) يعيد الراية إلى الاتفاق حين يكتب الربط `modelValue`؛ والمضيف الذي يستمع إلى الحدثين ولا يكتب `modelValue` أبداً يحصل مع ذلك على لوح يُفتح ظاهرياً، لأن لا شيء داخل المكوّن يمنع راية الفتح الداخلية من التحرك. والمضيف الذي يمرّر `modelValue` *ثابتة* لا يكتبها عائدة أبداً، فتنزلق راية الفتح الداخلية بينما تبقى الخاصية مكانها. والمراقب لا يعمل إلا عند تغيّر قيمة، أي أن الحالة المرئية قد تنزلق بعيداً عن الخاصية التي تظنّ أنك تتحكّم بها. اربط القيمة لا حرفياً، متى وجب على اللوحة أن تتبع المضيف.

في Rust ثمّة مصدر واحد — `open` — ولا راية داخلية البتة. والمضيف الذي يتجاهل `on_open_change` يحصل على لوح لا يتحرّك أبداً، ولهذا يكون النظير الشكل الصادق لـ"الحالة تسكن في المضيف".

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

كتلة Vue تُظهر الأشكال الثلاثة كلها بقصد، وكتلة Rust لا تفعل ذلك بقصد: فـ`defaultOpen` و"اللوحة تملك الراية" حالتان لا يملكهما النظير، فتعيد لوحة Rust الثانية شكل الفتح المُتحكَّم به بعنوان مختلف بدل أن تتظاهر بأنها لوحة غير مُتحكَّم بها.

## حشو المتن، ولماذا ليس على القصّ

تسكن إزاحة المتن في غلاف داخلي (`hk-expansion-panel-content-inner`) لا في العنصر الذي يقصّه مسار الشبكة. وهذا ليس تجميلاً: فعنصر شبكة محشوّ لا يستطيع الانطواء إلى صفر، فينجو حشوه الرأسي من مسار `0fr` شريطاً متبقياً تحت ترويسة كل لوحة مغلقة — وهو "الحشو الغريب تحت البطاقة المطويّة" الذي يصلحه هذا البنية. والحشو الأفقي يطابق حشو الترويسة (12px)، فيتحاذى نص المتن مع العنوان، ويبقى القصّ نفسه بلا حشو.

والمتن المغلق يقلب أيضاً `visibility: hidden` متى انتهت حركة الإغلاق، وهذا ما يمنع لوحة مطويّة من تسريب محطّات تركيز ونقرات مؤشر إلى محتوى لا يراه أحد. وتحت `prefers-reduced-motion: reduce` تُسقط الأيقونة السهمية والمتن والمحتوى حركاتها كلياً، فيُفتح اللوح ويُغلق فوراً بدل أن يتحرّك.

تُعتّم `disabled` اللوحة كلها إلى 55%، وتكتب `data-disabled`، وتضع `aria-disabled` مع `disabled` الأصلية على الترويسة — فيبقى المتن على حالته أياً كانت، وتُهمَل الضغطة قبل أن تستطيع إطلاق أي شيء.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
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
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**الخصائص** — `ExpansionPanel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## إمكانية الوصول

- صف الترويسة كله `<button type="button">` واحد، فيُضغط العنوان والعنوان الفرعي وأي فتحة إجراء وحدةً واحدة: Enter أو Space على الصف يقلب اللوح، والاسم المتاح للصف هو محتواه النصي — العنوان أولاً ثم العنوان الفرعي.
- `aria-expanded` على الترويسة وتتبع الحالة في الصيغتين (`"true"` / `"false"`)؛ والسهم `aria-hidden`، فالدوران زينة والحالة تُعلَن مرة واحدة من السمة. وفي Rust الترويسة `<summary>` أصلي، فالمتصفح *أيضاً* يعلن حالة الفتح من دلالة عنصر `<details>` نفسه؛ والتضمين الساكن لا يعيد مزامنة سمة `aria-expanded` عند طيّ المستخدم (فالإعلان الأصلي للـdisclosure هو المرجع)، أما مضيف وقت التشغيل فيعيد التصيير ويعيد المزامنة.
- يبقى المتن في DOM حين يكون مغلقاً ويُخفى بـ CSS وحده (`grid-template-rows: 0fr` و`visibility: hidden`، على القصّ وعلى غلاف داخلي). وهو ليس `display: none` ولا يُزال، فالمحتوى قد يجلس في أي موضع بين "متجاوز" و"معلَن" بحسب طريقة سير وضع القراءة بين صناديق مخفيّة لكن حاضرة. عامل اللوحة المغلقة محتوى مخفياً بصرياً لا غائباً: لا تعتمد على الطيّ لإبقاء متن خارج شجرة إمكانية الوصول.
- تكتب `disabled` كلاً من `aria-disabled="true"` و`disabled` الأصلية على زر الترويسة، وهذا يخرج الترويسة أيضاً من ترتيب Tab — فاللوحة المعطّلة غير بلوغة لا خطأً يحاول المستخدم إطلاقه. وفي Rust لا توجد سمة `disabled` للـ`<summary>`: فالنظير يكتب `aria-disabled="true"` و`data-disabled` على الغلاف، ويُخرج الترويسة من ترتيب Tab بـ`tabindex="-1"` (والـsummary الذي لا يمكن تركيزه لا يمكن طيّه بـ Enter / Space — فـ`pointer-events: none` وحده لم يوقف لوحة المفاتيح يوماً)، والورقة تمنع ضغطات المؤشر أيضاً.
- غلاف فتحة الإجراء يوقف انتشار النقر لكنه لا يضيف دوراً: فعنصر تحكّم تفاعلي داخله يجب أن يكون زراً حقيقياً خاصاً به (كما في `HkButton`)، وإلا كان بلا اسم للتقنيات المساعدة وغير بلوغ بلوحة المفاتيح.
- نظير Rust يصدر علامات الطلاء نفسها — `data-open` / `data-disabled` على الغلاف، و`aria-expanded` وسمات التعطيل على الترويسة — لأن الجانبين يصيّران ورقة الأنماط نفسها؛ والفرق أن الراية تأتي من المضيف وأن العنصر `<details>/<summary>` أصلي لا `<div>/<button>`.

## المكوّنات ذات الصلة

- [MenuSection](./menu-section.md) — سلسلة صفوف معنونة، للتجميع داخل قائمة بدل فتح متن.
- [MenuActionItem](./menu-action-item.md) — صفوف القائمة التي يحويها متن اللوحة عادةً.
- [AdaptiveTabs](./adaptive-tabs.md) — شريط التبويبات الذي يبدّل الألواح بدل تكديس القابلة للطيّ.
- `HkSectionCard` — قسم معنون بجسم بطاقة، حين لا شيء يُطوى.
- `HkTabs` — الشريط الذي يطويه `HkAdaptiveTabs` على منافذ العرض الضيقة.
