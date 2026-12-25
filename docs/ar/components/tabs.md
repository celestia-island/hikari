---
title: تبويبات
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs تبويبات

`HkTabs` هو شريط الحبّات الوحيد في المكتبة، ويعمل بنمطين. فـ `variant="pill"` (الافتراضي) شريط تبويبات: دلالات `tablist` / `tab` / `aria-selected`، ولوحة اختيارية تحت الشريط، ومؤشر منزلق، وتنقّل كامل بمفاتيح الأسهم في شريط اختيار واحد. و`variant="segmented"` إطار المظهر نفسه مستخدماً منتقي خيارات متعارضة — `radiogroup` / `radio` / `aria-checked`، بلا لوحات، وبالإضافة `block` الذي يجعل الشريط يملأ صفه.

- فاستخدم `pill` عندما تكون الخيارات نظراء لمنطقة محتوى واحدة ولا تكون إلا منطقة واحدة على الشاشة؛ واستخدم `segmented` عندما يكون الاختيار قيمة نموذج (تصفية، أو وحدة، أو كثافة) ولا شيء يُكشف تحت الشريط.
- وشكل Rust، `SegmentedTabs`، يعكس **المتغيّر المقسَّم وحده** — فهو مجموعة عرض جزئية، لا تنفيذاً ثانياً لشريط الحبّات. والفرق موضوع القسم الثاني أدناه.
- و`Tabs` القديم في Rust يشترك في اسم هذه الصفحة وهو مكوّن مختلف كلياً: انظر [Tabs (Rust)](./tabs-rust.md). والشريط الذي يطوى إلى صف واحد على الشاشات الضيّقة هو [AdaptiveTabs](./adaptive-tabs.md).

## الاستيراد

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

شكل Rust دالة عادية، `SegmentedTabs(SegmentedTabsProps { … })`؛ ومصفوفة `tabs` في Vue هي `items` هناك (`Vec<SegmentedTabOption>` من `key` / `label` / `attrs` / `disabled`) و`modelValue` هي `active_key`. ويجوز داخل `rsx!` حذف كل خاصية: فقيمة `active_key` الافتراضية `""` (ولا تطابق أي خيار)، و`aria_label` / `class` قيمتهما السلسلة الفارغة.

## الخيارات والاختيار والنمطان

الخيار `{ key, label }` مع زخرفة اختيارية: `icon` (vnode قبل التسمية)، و`badge` (علامة عدّ، موصوفة أدناه)، و`disabled`، و`span` (لأشرطة block وحدها)، و`actions` (أزرار تُكشف بالتحويم ملتصقة بالخيار)، و`contextMenu` (ربط نقر بالزر الأيمن / ضغط مطوّل).

ويجب أن تكون المفاتيح فريدة وألا تكون `$indicator` أو `$merged`. ويحفظ `HkTabs` أول ظهور لمفتاح مكرَّر ويُسقط الباقي، فيبقى كل ما هو مشتق من الفهرس — المؤشر، والمشي بلوحة المفاتيح، والمقاطع المدمجة — متّسقاً مع قائمة خيارات واحدة.

والاختيار متحكَّم به بـ `modelValue`: فالضغطة تُطلق `update:modelValue` بالمفتاح المضغوط، ولا يغيّر المكوّن الاختيار بنفسه أبداً، فيكتب المضيف القيمة عائدةً. وإعادة الضغط على الخيار النشط لا تُطلق شيئاً (إلا أن يكون ذلك الخيار يحمل `actions` — انظر "الإجراءات الملتصقة"). و`variant="pill"` ترسم اللوحات، و`variant="segmented"` لا تفعل أبداً، أيّاً قال `renderPanels`.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

الشكلان أعلاه **ليسا** عرضين للشيء نفسه. فجانب Vue يرسم منطقة اللوحة (و`renderPanels` مفعّلة افتراضياً) وجانب Rust يرسم الشريط وحده، فمعاينة Rust في البطاقة الأولى تُظهر شريط مقاطع حيث تُظهر معاينة TSX شريطاً مع لوحته.

## جزء Rust، وما يتركه للمضيف

يُصدر `SegmentedTabs` DOM نفسه الذي يرسمه `HkTabs` في النمط المقسَّم **قبل مسار قياسه**: الجذر `.hk-tabs[data-variant="segmented"]` (مع `data-tauri-drag-region="false"` الحرفية التي يطبعها عرض Vue)، ومسار `.hk-tabs-list[role="radiogroup"]`، وعقدة مؤشره المنزلق (بلا `data-ready`، فتبقيها الورقة شفافة إلى أن يقيسها وقت التشغيل)، ومشغّلات `role="radio"` تحمل `aria-checked`، و`data-active`، و`data-key`، وفهرس التبويب المتجول.

وما **لا** يحمله، بالقصد:

- **لا متغيّر pill.** فلا شكل في Rust لدلالات `tablist` / `tabpanel`، ولا لـ `renderPanels`، ولا لفتحات اللوحة، ولا لخلية `mergeKeys` / `#merged`. فصفحة Rust تحتاج شريط تبويبات بلوحات تبني الكشف بنفسها، أو تستخدم مكوّن Vue.
- **لا عناصر تحكم على مستوى الشريط.** فـ `disabled` (علم الشريط كله)، و`block` (`data-block` / توزيع وحدات الفتحة)، و`startAction` / `endAction`، و`scrollable`، و`scrollbar`، و`icon` / `badge` / `span` / `actions` / `contextMenu` لكل خيار لا نظير لها. والخيار المعطَّل يُعبَّر عنه لكل خيار (`SegmentedTabOption::disabled`)، وهو ما يحترمه النظير.
- **لا لوحة مفاتيح.** فشريط Vue يملك مفاتيح الأسهم وHome وEnd لأن أزرار `role="radio"` لا سلوك أصلي لها؛ والعقدة الثابتة لا تشحن ذلك السلوك. أما **عقد tabindex** فمنعكس: فالخيار النشط لا يحمل `tabindex` (فينضم إلى تسلسل التبويب في الصفحة) وكل مشغّل آخر `-1`، فالمجموعة محطة تبويب واحدة ومفاتيح أسهمها على المضيف تنفيذها.

**الاختيار المُتحكَّم به يُحمل فعلاً.** كل مُشغِّل يربط `on_change` — مقعد `update:modelValue` من Vue. تنشيط خيار قابل للتنقل (غير معطَّل) ينشر `key` الخاص به، و`active_key` ملك للمضيف: أعد كتابته لتحريك الاختيار. إعادة الضغط على الخيار النشط لا تنشر شيئاً (Vue تكبح إطلاق الحدث عند إعادة الضغط بلا شرط؛ وهذا النظير يفعل المثل — كتابة القيمة نفسها في الوضع المتحكَّم به غير ضارة لكنها بلا معنى). الخيارات المعطَّلة لا تنشر شيئاً، وبدون معالج مرتبط تُرسم العقدة تماماً كما كانت.

وسمات التمرير مخرج النجاة لتلك النقطة الأخيرة: فـ `SegmentedTabOption::attrs` يكتب أزواج `("name", "value")` على ذلك المشغّل حرفياً، **بعد** سمات النظير، فخطاف `data-pane` أو `aria-controls` أو `hx-*` الخاص بالمضيف لا يمكن أن يُستبدل بصمت أبداً.

**[D]** تباين سلوكي واحد داخل عقد tabindex: فعندما لا يطابق `active_key` خياراً **قابلاً للتنقّل** (لا تطابق إطلاقاً، أو المطابق معطَّل)، تعيّن Vue أول مشغّل قابل للتنقّل محطةً للتبويب، وكذلك النظير — فمجموعة الدوائر لا تصير غير قابلة للوصول بلوحة المفاتيح لمجرد أن الاختيار متقادم.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` في Vue وحدها: فشريط TSX يملأ الإطار 320px، بينما شريط Rust بمقاس محتواه داخل الإطار نفسه. والشريط الثاني ذو القيمة المتقادمة متطابق في الشكلين — فمحطة التبويب الاحتياطية الحالة اللوحية الوحيدة في النظير، وتُكتب في اللقطة كسمة.

## الشعارات والإجراءات الملتصقة وإجراءات الأطراف

يعلق `badge` عنصرَ `HkCornerBadge` على تسمية المشغّل: `{ count, max?, placement?, variant?, offset?, label? }`. والصفر يبقى مرئياً — فعدّ التبويبات معلومة حضور، لا ضجيج إشعار — وقيمة `placement` الافتراضية `right` (بجانب التسمية، موسَّطة رأسياً) لا تراكب زاوية، لأن التبويب عضو في مجموعة أزرار. فأعطِ العلامة `label` ("3 changes")؛ وبلا تسمية تكون العلامة زخرفة `aria-hidden` والعدّ لا يُعلَن في أي مكان.

ويضع `actions` أزراراً بجانب مشغّل: فتُرسم **أشغالاً شقيقة** للمشغّل داخل غلاف `.hk-tabs-cell` (فزر لا يُدخل زراً)، وتُكشف عند التحويم أو تركيز أحد أبنائه، ولا تؤثر في الاختيار أبداً. وكل إجراء يحتاج `key` و`label`؛ والضغط يستدعي `onSelect` الخاص به. وعلى اللمس لا تحويم، فقرنها بربط `contextMenu` للخيار — فإعادة الضغط على الخيار النشط تقلب ملحقه فتحاً وإغلاقاً، وهو مسار النقر. وتُتجاهل الإجراءات ما دام خيارها مدموجاً في خلية `#merged`.

و`startAction` / `endAction` أزرار أيقونة بارزة عند أي نهاية سطرية، خارج منفذ التمرير، تُكشف بالتحويم أو النقر؛ والضغط يُطلق `action` بـ `"start"` أو `"end"`. ورمزها الافتراضي زائد، وتسميتها ترجع إلى "Add tab".



```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

## اللوحات والتمرير وسطح التفاعل

يرسم `pill` لوحة التبويب النشط في منطقة `.hk-tabs-panels` مفتاحية بالمفتاح النشط: فاللوحة المغادرة تتلاشى داخل خلية شبكة واحدة بينما يركب ارتفاع الحاوية المقاس الطبيعي للوحة القادمة. ولوحة الخيار **فتحته المسمّاة بمفتاحه** (`slots[tab.key]`)، فـ `v-slots={{ preview: () => … }}` هو الشكل الذي يسلكه المرمِّز. وشريط `segmented` لا يرسم لوحة إطلاقاً، وتسقط منطقة اللوحة كلها عندما يكون المفتاح النشط مدموجاً.

ويُغلَّف الشريط افتراضياً بمنزلق أفقي (`scrollable`): فما دامت الخيارات تتّسع تبقى موسَّطة (أو تملأ الصف في `block`)، وبمجرد أن يقصر العرض يحمل الشريط سلوك فيض أشرطة الصفحات — فتلاشي الحواف يلمّح إلى خيارات مخفية، والمسحة أو العجلة تبلغها، ويُمرَّر الخيار النشط إلى العرض عند تغيّر الاختيار. وتختار `scrollbar` شريط التمرير التراكبي للمضيفين الذين يريدون أداة سحب.

وتنقّل لوحة المفاتيح على المسار: Arrow Right / Arrow Down وArrow Left / Arrow Up تنقل الاختيار بالالتفاف، وHome وEnd تقفزان إلى أول خيار قابل للتنقّل وآخره، وتُتجاوز الخيارات المعطَّلة والمدموجة، و**الاختيار يتبع التركيز**. والمفاتيح المضغوطة داخل محتوى تفاعلي في خلية `#merged` تُترك لشأنها. و`ariaLabel` تسمّي المسار (`aria-label` شريط التبويبات أو مجموعة الدوائر).

والمثال أدناه هو التفاعلي: يحفظ الاختيار في `ref` ويُظهر اللوحتين، فتبديل التبويب في المعاينة يغيّر المؤشر ومنطقة اللوحة معاً. ولا لقطة لشكل Rust هنا — فمثال Rust تصريحي، وهذا الشريط يدفعه الضغط.

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**الخصائص** — `SegmentedTabs`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- النمطان يعلنان أشياء مختلفة بالقصد. فـ `pill` شريط `tablist` مشغّلاته `tab`s بـ `aria-selected`، واللوحة تحته `tabpanel`؛ و`segmented` مجموعة `radiogroup` مشغّلاتها `radio`s بـ `aria-checked`. وكلاهما يأخذ اسمه الذي يمكن الوصول إليه من `ariaLabel` — فمجموعة دوائر بلا اسم داخل منبثقة مسمّاة هو بالضبط ما وُجدت التسمية لمنعه، فمرّر واحدة كلما وقف الشريط وحده.
- ويحمل المسار فهرس تبويب متجولاً: فالخيار النشط محطة التبويب الوحيدة في المجموعة والباقي `-1` يُوصل إليها بمفاتيح الأسهم. وعندما لا يطابق الاختيار أي خيار قابل للتنقّل يأخذ أول خيار قابل للتنقّل المحطة بدلاً منه، فالمجموعة لا تصير غير قابلة للوصول بلوحة المفاتيح أبداً. والخيار المعطَّل `aria-disabled` و`disabled` (يتخطّاه ترتيب التبويب وتنقّل الأسهم)، و`disabled` على الشريط كله تضع كل مشغّل في تلك الحالة.
- والمؤشر المنزلق زخرفة: فالاختيار معلن أصلاً بـ `aria-selected` / `aria-checked`، فلا شيء يعتمد على رؤية الحبّة تتحرّك. وتلاشي `data-ready` لا يمنع إلا انقضاضاً عند التركيب.
- و`badge` بلا `label` يُرسم `aria-hidden`، فلا يُعلَن العدّ في أي مكان. فمرّر `label` ("4 unread") ليبقى العدّ في الاسم الذي يمكن الوصول إليه؛ وفتحة المشغّل (`trigger-<key>`) تستبدل الأيقونة والشعار كلياً، فعليها أن تحمل اسمها الذي يمكن الوصول إليه.

- و`actions` الملحقة أزرار حقيقية بـ `aria-label` و`title` أصلية، لكنها لا تُكشف إلا بالتحويم أو focus-within؛ وعلى اللمس المسار القابل للوصول هو ربط `contextMenu` للخيار أو إعادة ضغط الخيار النشط.

- و`SegmentedTabs` تشحن الأدوار والأسماء وعقد tabindex نفسها لكن بلا سلوك: فالتركيز يتحرّك بمفتاح Tab في الصفحة وحده، ومفاتيح الأسهم التي تعلنها بدلالات `role="radio"` على المضيف تنفيذها.

## المكوّنات ذات الصلة

- [Tabs (Rust)](./tabs-rust.md) — `Tabs` / `TabPane` المهجوران في Rust: الاسم نفسه، ومكوّن مختلف، بلا نظير في Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — شريط تبويبات يطوي الخيارات الفائضة في صف قائمة واحد بدل تمريرها.
- [PillToggleGroup](./pill-toggle-group.md) — مظهر الحبّة نفسه لتبديل متعدد الخيارات لا لاختيار واحد.
- [MenuPanel](./menu-panel.md) — حاوية قائمة القوائم، عندما تفتح خيارات الشريط قوائم لا لوحات.
