---
title: نافذة السجل
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow نافذة السجل

`HkLogWindow` عارض سجلات خدمة بصيغة تبويبات: شريط تبويبات واحد فوق مخزنات أسطر مستقلة، ومفتاح إيقاف مؤقت، ومفتاح تمرير تلقائي، وعنصر نسخ، وعنصر محو، داخل متن ثابت الارتفاع قابل للتمرير. **الأسطر خصائص** — يظل المستدعي يضيف إليها — والمكوّن لا يمتلك المخزن أبداً: فالمحو يُطلق `clearTab(key)` فيصفّر المضيف ذلك التبويب، والنسخ يقرأ أسطر التبويب الحالي مدموجةً.

على جانب Vue يعدّ العارض *نفسه* حواراً: إذ يُصيّر `HModal` حول المتن ويأخذ `modelValue` / `title` / `width` من المضيف. أما الصيغة في Rust فتُصيّر المتن وحده وتترك زينة النافذة للمستدعي — فالمتن متطابق، والإطار لا.

- الذيل الحيّ الواحد بلا تبويبات ولا عناصر تحكّم ولا حوار هو `InfiniteTail` في Rust / [Terminal](./terminal.md)؛ أما عارض السجلات فيريد تبويبات وعناصر تحكّم.
- الطرفية التي *هي* السطح (xterm، وإدخال لوحة المفاتيح، وبروتوكولات الصور) هي [HkTerminal](./terminal.md) — أما هذا المكوّن فعارض للقراءة فقط لأسطر مُجمَّعة من قبل.
- تصنيف المدخل الملوّن لذاته ليس من عمل هذا المكوّن: فهو لا يصنّف إلا ما يرسمه (انظر أدناه).

## الاستيراد

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` تصدير مسمّى من البرميل (وكذلك الاسم المستعار القديم `HLogWindow`، والنوع `HLogTab`). والصيغة في Rust دالة عادية هي `LogWindow(LogWindowProps { … })`؛ و`LogTab` و`LogLevel` اسمان في جذر الحزمة **ليسا** في التمهيد، بينما `LogWindowProps` في التمهيد.

## التبويبات والتبويب النشط وصنف المستوى

`tabs` قائمة مرتّبة من `{ key, title, lines }` — خاصية مصفوفة في Vue، و`Vec<LogTab>` في Rust. والتبويب النشط **متغيّر محلي مُغلَق عليه** في Vue (`ref<string>`) مع مراقب يعيد ضبطه على التبويب الأول كلما لم تعد القائمة تحتويه، وعلى لا شيء حين تفرغ القائمة. وذلك المراقب يعمل فوراً، فيكون التبويب الأول نشطاً من أول تصيير. وتبديل التبويبات يقفز بالذيل إلى أسفل المخزن الجديد، لأن ذلك هو غرض عارض السجلات.

خطورة السطر مشتقّة لا مورَّدة: ترفع `levelOf` السطر إلى حروف كبيرة وتختار أول مطابقة — `ERROR` → `error`، و`WARN` → `warn`، و`DEBUG` أو `TRACE` → `debug`، وأي شيء آخر → `info` — فيحصل المدخل على `s-log-entry s-log-entry-{level}`. وينقل النظير المصنّف نفسه باسم `log_level_of` وبالترتيب نفسه.

**[D] يضيف النظير مرشّحاً.** تُبقي `levels: Option<Vec<LogLevel>>` المستويات المدرجة فقط؛ و`None` أو قائمة فارغة تُبقي كل شيء (فالمحدّد المُفرَّغ لا يُفرغ النافذة أبداً). ولا توجد خاصية كهذه في Vue — فهو يصنّف السطر دون أن يُخفي سطراً قط. وعلى جانب Rust ترسم النافذة المفلترة، تبعاً لذلك، صفوف `s-log-entry` أقل مما يحتويه مخزن التبويب، بينما تأتي حمولة النسخ من المخزن **غير المفلتر** (`log_copy_text(active_lines)`)، وهو السلوك الأمين لفعل «انسخ هذا التبويب» لكنه يستحق المعرفة قبل أن تبني واجهة تصفية سجلات فوقه.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

الشيء الوحيد الذي لا تستطيع هذه البطاقة عرضه بأمانة هو حوار Vue: ففي المعاينة تُصيّر صيغة TSX داخل `HModal`، فتُفتح البطاقة كـ *نافذة* سجلات كاملة بشريط عنوان وعرض، بينما بطاقة Rust هي `div.s-log-viewer` العارية عند 180px. المتن نفسه والإطار مختلف — وهذا هو الاختلاف الأول على هذه الصفحة.

## التمرير التلقائي والتتبّع ومفتاح الإيقاف المؤقت

`autoscroll` مرجع محلي `ref(true)` في Vue ومتحوّل `bool` مضبوط (بالقيمة الافتراضية `true`) في النظير. والاثنان ليسا التوصيلة نفسها: فخاصية `autoFollow` في Vue هي `autoscroll && !paused`، و`HScrollContainer` هو من ينفّذ التثبيت — فما دام المستخدم قريباً من الأسفل يلتصق منفذ العرض بأحدث سطر، والإيقاف المؤقت يرفع التثبيت. أما النظير فلا محرّك تمرير لديه، فيحسب قاعدة التسليح نفسها (`log_follow_active`) ويعرضها كـ `data-follow="true" | "false"` على منطقة التمرير؛ وحين تحدّ `max_lines` القائمة يرسم أيضاً نافذة الذيل وحدها، فيُظهر العارض المتتبِّع أحدث الأسطر دون أي أثر تمرير.

`paused` **قابلة للضبط اختيارياً** على جانب Vue: تبذر الخاصية مرجعاً محلياً، ويعيد مراقب المزامنة منها، ويُطلق المفتاح `update:paused` بالقيمة التالية ويكتب المرجع بنفسه. أما في النظير فـ `paused: bool` هي الحالة — يبلّغ المفتاح عن القيمة التالية عبر `on_pause_toggle` ويملك المستدعي القلب. وحين الإيقاف يحمل عنصر الإيقاف `data-active="true"` ويتبدّل عنوانه من «Pause» إلى «Resume»؛ ويحتفظ التمرير التلقائي بـ `data-active` الخاص به.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

هذا المثالان **موقوفان مؤقتاً على الجانبين** عن قصد، ليكون اللقطة ثابتة لا ذيلاً متحرّكاً: فبطاقة Rust تُظهر عنصر الإيقاف المؤقت بـ `data-active="true"`، وعنصر التمرير التلقائي نشطاً، والمنطقة تحمل `data-follow="false"` (فـ `follow` هي `autoscroll && !paused`). وأنواع المداخل الأربعة ظاهرة في كلتيهما: `s-log-entry-info` و`-debug` و`-warn` و`-error` من الأسطر الأربعة، مصنّفة بقاعدة أول مطابقة نفسها.

## النسخ والمحو والتغذية الراجعة الأمينة

النسخ والمحو كلاهما **معطَّل حين لا يحوي التبويب النشط أسطراً** (`disabled=""` على الزر، في الصيغتين). والنسخ يدمج الأسطر بـ `"\n"` ويمرّرها إلى الحافظة؛ والمحو يُطلق مفتاح التبويب النشط ولا يفعل شيئاً آخر. وتغيّر عدد الأسطر يعيد تقييم الزرّين، فيرى المضيف الذي يمحو مخزنه يُعطَّلان دون أي توصيل إضافي.

التغذية الراجعة للنسخ هي موضع اختلاف الصيغتين اختلافاً حقيقياً، وهي حقيقة وقت تشغيل لا خيار أسلوبي: تنسخ Vue عبر `useClipboardWithToast(useToast())`، فلا يتبدّل تلميح عنصر النسخ إلى «Copied» **أبداً** — فالتنبيه هو الإشارة الوحيدة (وقد تقاعد عنصر نسخ بإشارتين عن قصد). أما النظير فلا واجهة برمجية للحافظة لديه، فيمرّر `on_copy` النصّ المدمج إلى المضيف ويبقى الوجه ثابتاً. ومضيف Rust الذي يريد تغذية راجعة يُصيّر `ToastComponent` العائلة ويُظهر النتيجة بنفسه.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**الخصائص** — `LogWindow`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

التبويب الأول فارغ عن قصد. فالتبويب النشط في بطاقة Rust هو الأول، فتصدر النسخ والمحو بـ `disabled=""` وتُصيّر منطقة التمرير `div.s-log-empty` بنصّ «No log lines yet»؛ أما في بطاقة TSX فالحالة نفسها تُبلَغ بضغط تبويب «worker». واختيار التبويب الثاني يعيد تفعيل العنصرين ويرسم صفّي `s-log-entry-info`.

وثمة اختلافان آخران يستحقّان الذكر:

- **`model_value` تُحكم المكوّن كلّه.** فالنظير يعيد عقدة فارغة حين تكون `model_value` كاذبة، مطابقةً معنى «النافذة ليست على الشاشة». وفي Vue الحاكم هو `modelValue` في `HModal`، فيظل *المتن* موجوداً في الشجرة بينما الحوار مغلق؛ فالخروج المبكر للنظير هو القراءة الأشدّ صرامة.
- **الأيقونات.** يستعمل Vue أيقونات Pause / Play / ScrollText / Copy / Eraser من Lucide؛ ويسقطها النظير على `MdiIcon::{Pause, Play, List, ContentCopy, Close}` لأن المجموعة الدنيا لا تشحن أيقونة scroll-text ولا eraser. فيرتدي زرّ التمرير التلقائي أيقونة قائمة وزرّ المحو علامة ✕ — المواضع نفسها والعناوين نفسها والصور مختلفة.

## إمكانية الوصول

- منطقة التمرير `region` مسمّاة على جانب Vue: إذ تحصل `HScrollContainer` على `scrollRole="region"` و`scrollLabel` تفترض عنوان النافذة («Logs»)، فيُبلَغ متن السجل بالتنقّل بين المعالم ويُعلن باسمه. أما `div.s-log-viewer-scroll` في النظير فتحمل حالة التتبّع كـ `data-follow` لكن **بلا دور وبلا اسم** — فيلقى مستخدم لوحة المفاتيح أو قارئ الشاشة صندوق فيضان بلا اسم. والمضيفون الذين يحتاجون التطابق يلفّون مخرَج النظير بمنطقة مسمّاة.
- مشغّلات التبويبات الأربعة عناصر `<button>` عادية عنوانها المرئي هو نصّها الوحيد — فلا `role="tablist"`، ولا `role="tab"`، ولا `aria-selected`، ولا `aria-controls`. ويُعلَّم التبويب النشط بـ `data-active="true"` وحده، وهذا لا تراه التقنية المساعِدة. يستطيع مستخدم قارئ الشاشة ضغط كل تبويب لكن لا يُقال له أيّها الحالي؛ فضع اسم التبويب النشط في العنوان المحيط، أو أضف `aria-pressed` في ترميز المضيف المدفوع بـ CSS، إن كان هذا التمييز يهمّك.
- النسخ والتنظيف في الإيقاف المؤقت / التمرير التلقائي أزرار أيقونية فقط: كلّها تحمل `title` («Pause» / «Resume»، «Autoscroll»، «Copy»، «Clear») والرمز في داخلها تفصيل تصيير. والـ `title` يُعلن كوصف لا كاسم، ولا يُعرَض على اللمس — وهذه الأربعة أضعف الأسماء في المكوّن. ومفاتيح i18n الخاصة بها `hikari::log.*` في Vue و`components.hk.log_window.*` في النظير، بالارتدادات الإنجليزية نفسها.
- حالة النسخ / المحو المعطَّلة سمة `disabled` حقيقية، فيتخطّاهما ترتيب Tab ويُعلن تعطّلهما بدلاً من أن يفعلا لا شيء صامتين.
- تبديل التبويبات لا ينقل التركيز ولا يعلن شيئاً: تظهر صفوف المخزن الجديد فحسب. وإن احتاج المضيف إلى إعلان التغيير فتحديث المنطقة الحيّة مسؤولية المضيف.
- الحالة الفارغة نصّ في منطقة التمرير («No log lines yet»)، فيُقرأ التبويب الفارغ فارغاً لا أداة معطوبة.

## المكوّنات ذات الصلة

- [Terminal](./terminal.md) — سطح xterm التفاعلي، للتدفقات التي تحتاج إدخال لوحة المفاتيح ومعالجة تسلسلات الهروب لا قائمة أسطر مُجمَّعة.
