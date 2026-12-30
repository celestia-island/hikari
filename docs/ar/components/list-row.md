---
title: صف قائمة
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow صف قائمة

`HkListRow` هو مدخل واحد من قائمة بطاقات: حبّة أيقونة مصبوغة بنبرة اختيارية، وعمود رئيسي (عنوان وعنوان فرعي وفتحة افتراضية حرة الصيغة)، وعمود لاحق مثبّت عند نهاية السطر من الشعارات والمفاتيح والأزرار. والصف `role="listitem"` افتراضياً ولا يصير عنصر تحكّم إلا حين تطلبه — فـ `clickable` يضيف الاختراق على مستوى الصف كله (المؤشر، وغسل التحويم، وحلقة التركيز، ومحطة tab، وEnter وSpace). والتشريح — سطح مؤطَّر، وصفوف على حشو واحد يفصلها خط شعري، ولا `ul` / `ol` خام أبداً — هو معيار "صفوف البطاقات" في عائلة لوحات التحكّم، وقد نُسخ ولُصق في عشر شاشات قبل أن يصير مكوّناً.

- الشريط الذي يُكوّم هذه الصفوف ويملك سطح القائمة والخطوط الشعرية وحالة الفراغ هو [CardList](./card-list.md). وهذه الصفحة تغطي الصف وحده.
- استعمل الصف حين يكون كل مدخل سجلاً يُقرأ من أعلاه إلى أسفله: خادم، أو سمة، أو استعلام محفوظ. وحين تكون البيانات جدولية — عدة أعمدة قابلة للمقارنة لكل سجل — فالقائمة جدول بدلاً من ذلك.
- تأتي الصفوف بنوعين من عناصر التحكّم على مستوى الصف: فتحة `trailing` (مرئية دائماً، جزء من محتوى السجل نفسه) وممرّ `actions` (أزرار أيقونات معنونة تبقى مخفية حتى تُشغَّل). وفتحة `trailing` موضع عناصر التحكّم المستقرة للصف؛ و`actions` موضع قائمة خيارات الصف.
- مصفوفة `actions` من عنصر واحد هي فكرة "إجراءات الصف" نفسها التي يمثّلها [RowActions](./row-actions.md)، وهو مكوّن الفاتح والمنبثقة المستقل الذي تستخدمه بقية المكتبة. والاثنان مكوّنان مختلفان بترميز مختلف؛ وأيهما تستخدم هو موضوع القسم الأخير.

## الاستيراد

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

صيغة Rust دالة عادية، `ListRow(ListRowProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `ListRow { … }` ويجوز حذف كل خاصية. ولا يملك المكوّن ملف أنماط خاصاً به: فقواعده تعيش في ملف أنماط قائمة البطاقات، الذي يحمله سجل Rust أصلاً تحت `card-list`.

## التشريح: الأيقونة والعمود الرئيسي واللاحق

الصف سطر flex من ثلاث خلايا على الأكثر. و`icon` (في Vue: أي مكوّن أيقونة) يُرسم داخل `HkIconChip` القياسي، ويختار `iconTone` صبغتها من لوحة بطاقة الإحصاء — `primary` افتراضياً، زائد `success` و`warning` و`error` و`info` و`muted`. ويتبع العمود الرئيسي: `title` و`subtitle` لكلٍّ منهما سطره، وكلاهما يُكتب بعناية (ellipsize) بدل أن يوسّع الصف، والفتحة الافتراضية تُرسم تحتهما كجسم الصف الحر. والخليفة اللاحقة هي فتحة `trailing`، مدفوعة إلى نهاية السطر ولا تُرسم إلا إذا حملت الفتحة شيئاً.

وحذف `icon` يُسقط خلية الحبّة كلياً، فيبدأ العمود الرئيسي عند حشو الصف نفسه. وتطبع Vue `icon` كمكوّن وتركّبه بحجم محرف الحبّة نفسه؛ ونظير Rust يأخذ `MdiIcon` مطبوعة النوع ويرسم الحبّة نفسها، فتُنتج الصيغتان صناديق متطابقة بتوصيل محارف مختلف.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

جسم الصف الحر هو الفتحة الافتراضية (في Vue: `slots.default`، في Rust: `children`)، تُرسم بعد العنوان الفرعي داخل العمود الرئيسي. وهو موضع شريط تقدّم أو صف وسوم أو فقرة — أي شيء ما زال جزءاً من هوية السجل لا من عناصر تحكّمه اللاحقة، ولهذا الفتحة داخل العمود الرئيسي لا بجانبه.

## الاختراق والنقرة التي تتوقف عند الحافة

`clickable` يحوّل الصف كله إلى هدف ضغط. فيضبط مؤشر التأشير وغسل التحويم، ويمنح الصف `tabindex="0"`، ويجعل Enter وSpace يُطلقان `click` بالحادثة المنشئة — الحادثة نفسها التي يُطلقها ضغط المؤشر. وبلا `clickable` يكون الصف خاملاً: لا محطة tab، ولا معالج، ولا تغيّر مؤشر.

ويأتي مع ذلك حارسان. فالضغطات داخل عمود `trailing` وداخل ممر `actions` تتوقف عند غلافها، فمفتاح يُقلَب في الخلية اللاحقة أو زر حذف في ممر الإجراءات لا يختار الصف أيضاً أبداً — وكان تقرير الميدان في 2026-11-13 حذفاً لكل صف يفتح الصف أيضاً. ولوحة المفاتيح تصطنع نقرة `click` عادية فقّاعية على الزر المركَّز، فالحارس يعيش على الحاويتين ويغطي المسارين.

**[D]** والحارس هو أيضاً سبب اختلاف مشي لوحة المفاتيح بين الصيغتين. فـ Vue تتحقق من `e.target !== e.currentTarget` في معالج keydown للصف وتترك المفاتيح الفقّاعية من الأبناء القابلة للتركيز؛ ونظير Rust لا هدف حادثة لديه، فمعالجه لـ keydown يقرأ المفتاح ويعمل — ويُكتب حارس الفقاعات عبر التحقق الإضافي في Vue لا عبر النظير.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

يأخذ `ListRow` في Rust إطلاق `click` كـ `onclick`؛ وينسخه النظير مرتين، مرة في معالج المؤشر ومرة في معالج keydown، فيتشارك الموضعان قيمة معالج واحدة ولا ينجو أحدهما منها. وصيغة Vue أدناه هي التفاعلية: فالصف الأول يحدّث العدّاد عند الضغط ومفتاح الثاني يُقلَب دون أن يمسّه، وهذا هو عقد إيقاف الانتشار حياً.

## ممر الإجراءات: التغطية والثبات وقائمة اللمس

`actions` مصفوفة عناصر تحكّم خيارات الصف: `{ name, icon?, danger?, disabled?, onSelect }`. و`name` مطلوب، لأنه هوية الزر الوحيدة — نص التلميح على أجهزة المؤشر وتسمية صف القائمة على اللمس، حيث لا يُطلق التلميح أبداً.

و`actionsMode` يختار التخطيط. `overlay` (الافتراضي) يُوقف المصفوفة خارج التدفق: فلا تكلّف الصف عرضاً، وتبقى مخفية، وتغطي المحتوى اللاحق مؤقتاً وهي مشغّلة — بالتحويم أو تركيز لوحة المفاتيح على أجهزة المؤشر، وبلمسة على اللمس. و`persistent` يمنح المصفوفة العمود الأخير ويُبقيها مرئية. و`role="toolbar"` و`actionsLabel` يسمّيان الممر في التخطيط الأول.

وللممر وجه ثانٍ أيضاً، يختاره الجهاز لا خاصية. على نافذة لمسية أولاً يرسم الصف مشغّلاً واحداً `⋯` بدل أزرار لكل إجراء؛ وذلك المشغّل يحمل `aria-haspopup="menu"` و`aria-expanded`، ويفتح قائمة منبثقة صفوفها أسماء الإجراءات، ولا يعمل إلا `onSelect` الخاص بالإجراء المختار. و`actionsMenuLabel` يسمّي ذلك المشغّل وعنوان القائمة، مرتداً إلى `actionsLabel`.

الممر خاص بـ Vue وحده. فـ `ListRow` في Rust لا يملك `actions` ولا `actionsMode` ولا مشغّل لمس — وعناصر تحكّم صف Rust هي التي يضعها المضيف في `trailing`.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**الخصائص** — `ListRow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

لا حادثة تحمل ضغطة ممر، فما زال للصف إطلاق واحد بالضبط — `click` — ولا يُنتجه الممر أبداً: فـ `onSelect` الخاص بكل إجراء هو التقرير، تماماً كردود النداء لكل إجراء من `actions` الملحقة في [Tabs](./tabs.md).

## إجراءات الصف داخل صف، وRowActions بجانبه

مكوّنان الآن يعرضان "‏`⋯` على صف"، وهما غير متبادلين:

- **الممر** (وهو `actions` في هذا المكوّن) خاصية لصف قائمة. فهو شريط أدوات من أزرار أيقونات معنونة على أجهزة المؤشر ومشغّل قائمة واحد على اللمس، ويعيش داخل العمود الأخير للصف، ويغذّيه مصفوفة `HkListRowAction`.
- **`HkRowActions`** زر أيقونة شفاف مستقل مع منبثقة `HkMenu` اختيارية، وإطلاقَي `open` / `select`، ودرجة `size`، وتسمية افتراضية مترجمة. وهو أداة التحكّم العامة للصفوف في الجداول وأي حاوية أخرى ليست قائمة بطاقات. انظر [RowActions](./row-actions.md).

وقائمة بطاقات تريد أداة `⋯` مع قائمة بهذه البساطة تستطيع أن تضع `HkRowActions` في `trailing` بدل استخدام الممر؛ وصف جدول يستخدم `HkRowActions` وليس له ممر على الإطلاق.

## الصفوف ذات القيمة والسهم والمعطَّلة

تضيف `value` عمود حالة بمحاذاة اليمين بين العمود الرئيسي والفتحة الختامية — «On» و«Auto» وعدّاً — بنمط قصّ بعلامة الحذف كي لا يدفع القيمة الطويلة عنصر التحكم الختامي خارج الصف. وتضيف `chevron` سهماً زخرفياً `ChevronRight` بعد الفتحة الختامية (aria-hidden): يُعلّم صفاً قابلاً للتعمّق دون إضافة نص.

تجعل `disabled` الصف كله خامداً: تعرض `aria-disabled="true"`، وتسقط محطة التبويب وعقد التمرير القابل للنقر، ويتوقف الصف القابل للنقر عن إصدار `click` عند ضغط المؤشر وعند Enter أو Space. ويحتفظ المحتوى الختامي بحارس stopPropagation الخاص به، فيبقى المفتاح أو الزر الذي يتركه المضيف مفعّلاً مالكاً لضغطاته.

تحمل المرآة في Rust الحقول الثلاثة نفسها (`value: Option<String>` و`chevron: bool` و`disabled: bool`) وتعرض الترميز نفسه `hk-list-row-value` و`hk-list-row-chevron` و`hk-list-row-disabled`، مع إسقاط الصف المعطَّل لـ tabindex ومعالج النقر وkeydown.

## إمكانية الوصول

- الصف `role="listitem"`؛ ويوفّر `CardList` الخاصية `role="list"` حوله، والاثنان ينتمان معاً — فبند قائمة خارج قائمة يُعلَن لا شيء بعينه.
- `clickable` هو ما يجعل الصف في المتناول: يضيف `tabindex="0"` ومعالج Enter / Space، فيكون الصف محطة tab واحدة ويتصرف كزر دون أن يدّعي الدور. وصف `clickable` داخل حاوية تتنقل أصلاً (بلاطة ملفوفة برابط) يضع تنشيطين على محطة واحدة.
- حبّة الأيقونة `aria-hidden`، فصف أيقوني وحده لا نص مفيد له على الإطلاق. أعطِ مثل هذا الصف عنواناً أو عنواناً فرعياً، أو اجعل فتحته الافتراضية تحمل النص الذي تنوب عنه الحبّة.
- **[D]** صبغة الحبّة الافتراضية تختلف: فـ `iconTone` في Vue افتراضياً `primary`، بينما حقل `icon_tone` في Rust لا يحمل `#[default]` خاصاً به فيرتد إلى افتراضي `StatTone`، وهو `muted`. وصف Rust ينبغي أن يتصدّر بحبّة primary عليه تمرير `icon_tone: StatTone::Primary` صراحةً؛ وحذفها يرسم حبّة رمادية حيث يُظهر صف Vue حبّة مصبوغة.
- `name` على كل إجراء هو الاسم المفيد للزر (`aria-label`) لا زخرفة: فإجراء بلا `name` يرسم زراً بلا اسم. و`actionsLabel` يسمّي شريط الأدوات، فيصل الممر "Record actions، toolbar" بدل أن يصل سلسلة أزرار متفرقة.
- على اللمس ينطوي الممر إلى مشغّل واحد يحمل `aria-haspopup="menu"` و`aria-expanded`، فتُعلَن الحالة المفتوحة؛ وصفوف القائمة نفسها تحمل الأسماء نفسها التي يعرضها ممر المؤشر كتلميحات.
- حارس النقر دلالي لا تجميلي: فبلا الحذف كان حذف على مستوى الصف سيخترق أيضاً، وكان مستخدم لوحة المفاتيح سيحصل على الإجراءين من Enter واحد.

## المكوّنات ذات الصلة

- [CardList](./card-list.md) — السطح الذي يُكوّم الصفوف ويرسم الخطوط الشعرية ويُظهر حالة الفراغ.
- [RowActions](./row-actions.md) — مشغّل `⋯` المستقل وقائمته، للصفوف التي ليست مدخلات قائمة بطاقات.
- [Badge](./badge.md) — المحتوى المعتاد لخلية لاحقة.
- [Switch](./switch.md) — عنصر التحكّم اللاحق الذي يُثبت حارس النقر: يُقلَب دون أن يفتح الصف.
- [IconChip](./icon-chip.md) — الحبّة التي تُرسم الأيقونة الأمامية عبرها، بلوحة نبراتها.
