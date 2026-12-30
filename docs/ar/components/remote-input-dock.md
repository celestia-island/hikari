---
title: ميناء الإدخال البعيد
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock ميناء الإدخال البعيد

`HkRemoteInputDock` قرص التحكّم البعيد: زر عائم مثبَّت في زاوية فوق سطح جلسة بعيدة يتوسّع إلى بطاقة تحكّم الإدخال البعيد — مفتاح نمط مؤشر (لمس مباشر أو فأرة افتراضية)، ولوحة أزرار احتفاظ يسار / أوسط / يمين، ونقرتان لعجلة أعلى وعجلة أسفل، وفتحة لعناصر عرض المضيف.

وهو جواب الهاتف والحاسوب عن تفاعل واحد: احتفظ بزر لوحة بإبهام بينما يعمل الآخر على اللوحة. والميناء لا يملك حالة مؤشر ولا نقل بيانات — بل يُبلِّغ ببتات الأزرار ودرجات العجلة إلى كائن `actions` يوفّره المضيف، والمضيف يقرّر ما تعنيه.

- فاستخدمه كلما كان السطح تحت الميناء شاشة بعيدة تقودها جلسة: سطح مكتب بعيد، أو طرفية عقدة، أو لوحة وسائط بمؤشر.
- والميناء سطح تحكّم لا جلسة بنفسه: فلا شيء هنا يفتح اتصالاً أو يرسم إطاراً.
- وهذا المكوّن **في Vue وحده** — فـ crate الخاص بـ Rust لا سطح إدخال بعيد فيه.
- والمكوّن نفسه يرتدي شكلًا ثانيًا: شريط الرصيف. مرّر `items` فيصير القرص العائم صفًّا من مقاعد الأيقونات في الأسفل، كل مقعد يفتح نافذة منبثقة مثبّتة محتواها فتحة مسمّاة. ومرّر `collapsed` فتنطوي أي من الشكلين إلى مقبض رقيق على الحافة السفلية للمضيف — حالة جلسة بعيدة بعد الاستيلاء.

## الاستيراد

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

يأخذ `HkRemoteInputDock` ثماني خصائص وثلاثة v-models:

- `mode` (`"direct"` أو `"virtual"`، والافتراضية `"direct"`) هي `v-model:mode` — يُطلق المكوّن `update:mode` ولا يغيّرها بنفسه أبداً؛
- `actions` (`RemoteButtonActions | null`، والافتراضية `null`) إغلاق النقل عند المضيف. وعندما تغيب تُرسم اللوحة **معطَّلة**؛
- `hidden` (الافتراضية `false`) تخفي القرص كله، مثلاً عندما لا جلسة حيّة.
- `items` (`HkRemoteDockItem[]`، والافتراضية `[]`) قائمة مقاعد شريط الرصيف. والقائمة الفارغة تُبقي شكل القرص، فلا يتأثر مستهلك قائم؛
- `collapsed` (الافتراضية `false`) هي `v-model:collapsed` — الحالة المطويّة. والتوسّع من المقبض يُصدر `false`؛ وEscape أو pointerdown خارجي يُصدر `true`؛
- `sheetOnMobile` (الافتراضية `false`) تُمرَّر إلى `HkPopover` الخاص بكل مقعد: على عروض الهاتف (<768px) يُرسو لوح المقعد المفتوح كورقة سفلية — ستارة قابلة للنقر، ولوح `aria-modal`، وشريط عنوان مع زر إغلاق — بدلاً من البوبوفر المثبَّت. عروض سطح المكتب وبطاقة القرص الأولى لا تتغير.
- `open` (الافتراضية `undefined`) هي `v-model:open` — مفتاح المقعد المفتوح المملوك للمضيف. عند تركها يحتفظ الرصيف بحالته الداخلية لمقعد واحد مفتوح؛ وعند تمريرها (بما فيها `null`) يتبع الرصيف الخاصية وتُصدر أفعال المستخدم `update:open` بدلاً من تعديل الحالة، فيستطيع المضيف فتح مقعد كالكيبورد تلقائياً عند الاتصال؛
- `popPadding` (الافتراضية `undefined`) تمرّر درجة حشوة حاوية مشتركة إلى `HkPopover` (`padding`) لكل مقعد. وتركها يحفظ هامش البوبوفر الداخلي بدقة؛ وأي درجة `HkPad` (`"none"` أو `"xs"` أو `"sm"` أو `"md"` أو `"lg"`) تمنح جسم اللوح ذلك الإطار القياسي للمحتوى دون تجاوز CSS من المضيف.

والفتحة الافتراضية عناصر عرض المضيف نفسه (ملاءمة / ملء، وقفلٌ أفقي)، تُرسم صفاً في البطاقة تحت اللوحة — وفي شكل شريط الرصيف تُرسم مقعد الصدارة في الشريط.

## عقد النقل

`RemoteButtonActions` لها طريقتان بالضبط، وكلتاهما بسيطة بالقصد:

- `setButtons(padHeldMask)` تستقبل **بتات اللوحة المحتفظ بها نفسها** — القناع المطلق لما تحتفظ به اللوحة الآن — في كل انتقال. وهي *ليست* المجموعة المضغوطة عالمياً. وعلى المضيف أن تجمعها اتحاداً مع كل حامل آخر (حالة احتفاظ مؤشر افتراضي، أو احتفاظ سطح آخر) قبل أن يُرسل إطار سلك؛ فتمريرها كما هي يُحرّر بتّ حامل مشارك.
- `wheel(units)` تستقبل درجات عمودية عند موضع مؤشر المضيف الحالي؛ فالموجب يمرّر إلى الأعلى، بعيداً عن المشغّل.

واصطلاح القناع هو قناع الواجهة الذي تتكلّمه لوحة طرفية العقدة أصلاً: البت 0 اليسار، والبت 1 **الأوسط**، والبت 2 اليمين — مصدَّرة كـ `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`. وهو *ليس* قناع VNC بالقصد (حيث البت 1 هو اليمين)؛ ومضيف راكب نقل بيانات على شكل VNC يعيد الربط عند حدّه.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

يرسم المثال "سطح جلسة" داكناً بلا أبعاد بالقصد، لأن الميناء يوضّع نفسه `absolute` إزاء كتلة احتوائه: فالصندوق بـ `position: relative` هو ما يرسو عليه، وبدونه يطير إلى أقرب سلف موضَّع.

## دلالات الاحتفاظ: اللوحة والعجلة والإزالة

أزرار اللوحة الثلاثة للمؤشر وحده: فـ `pointerdown` يضغط، و`pointerup` و`pointerleave` و`pointercancel` تُحرّر كلها. وكل انتقال يرسل قناع اللوحة المحتفظ به الحالي عبر `setButtons`، فسحب خارج الزر يُحرّره — فالتحكّم البعيد لا يُبقي زراً معلَّقاً لأن المؤشر غادر العنصر.

والاحتفاظ بلوحة يُبقي البطاقة مفتوحة: فإزالة `pointerdown` الخارجية **تتنحّى** ما دام أي بت لوحة محتفظاً به. وذلك تدفّق الهاتف النموذجي — إبهام يحتفظ والآخر يعمل على اللوحة — ولهذا ليست الإزالة معالج `click` خارجي عادي.

وكل مسار تفكيك يُحرّر قسراً: فـ Escape، و`hidden` تنقلب صادقة والقرص مفتوح، وفكّ التركيب كلها تُصفّر البتات المحتفظ بها وترسل `setButtons(0)`. فزر مُزال لا يمكن أن يترك التحكّم البعيد معلَّقاً أبداً. واختفاء كائن `actions` في وسط إيماءة (جلسة ساقطة) يُحرّر أيضاً، وإلا ابتلعت اللوحة المعطَّلة `pointerup` التي تنهي الاحتفاظ.

وأزرار العجلة نقرات عادية: `↑` ترسل `wheel(1)` و`↓` ترسل `wheel(-1)`.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```
إسقاط الجلسة يجعل `actions` فارغة؛ فتُعطَّل اللوحة ويُحرَّر أي احتفاظ بـ `setButtons(0)` أخير — وذلك هو مسار التفكيك الذي لا يستطيع `pointerup` أن يغطّيه.

## الأنماط والقرص المخفي وفتحة المضيف

مفتاح النمط `radiogroup` حقيقي: زرّان بدور `role="radio"`، و`aria-checked`، و`tabindex` متجول (النشط وحده محطة تبويب)، ومعالجة أسهم — فسهمَا اليسار واليمين يقلبان بين النمطين ويستدعيان `update:mode`. والمنطق لا يحفظ الاختيار أبداً، فـ `v-model` عند المضيف هو الحقيقة.

و`hidden` لا ترسم شيئاً إطلاقاً (يعيد المكوّن `null`)، وقلبها صادقة والبطاقة مفتوحة يُغلق البطاقة أولاً — فيُحرّر كل بت محتفظ به وتتنحّى مستمعات المستند، فميناء غير مرئي لا يمكن أن يبقى يبتلع Escape عن التطبيق كله.

ومستمعا `Escape` و`pointerdown`-الخارجي على `document` في طور **الالتقاط**، وهو ما يتيح للقرص أن يُغلق قبل أن يتفاعل أي حوار سلفي؛ ويستدعي Escape‏ `preventDefault` و`stopPropagation` بينما القرص مفتوح وغير مخفي.

والفتحة الافتراضية تُرسم داخل صف البطاقة نفسه، تحت اللوحة — وهو مكان الملاءمة/الملء، أو القفل الأفقي، أو أي عنصر عرض آخر يضيفه السطح المالك.

## شريط الرصيف (`items`) والمقبض المطوي (`collapsed`)

مقاعد شريط الرصيف هي مفردات المضيف — يعرف الرصيف كيف يكون رصيفًا ولا يعرف شيئًا عما يفعله المقعد:

- `key` — هوية المقعد الثابتة؛
- `icon` — مكوّن (توفّر lucide-vue-next المجموعة)؛
- `label` — الاسم الميسّر للمقعد وعنوان نافذته المنبثقة (يترجمه المضيف)؛
- `disabled` — اختياري؛ لا يستطيع المقعد فتح نافذته المنبثقة؛
- `popover` — اسم الفتحة التي يعرضها الرصيف داخل نافذة هذا المقعد.
- `active` — اختياري؛ تمييز دائم للاختيار (المقعد المفتوح يُحتسب نشطاً أيضاً)؛
- `badge` — شارة عدّ زاوية اختيارية `{ count, max?, label? }` تُرسم عبر `HkCornerBadge`؛ زخرفية ما لم يقدّم المضيف `label`.

يعرض الرصيف `HkPopover` واحدًا لكل مقعد، مثبّتًا فوق الزر (`placement="top"`)، ويبقي واحدًا مفتوحًا فقط. لا يحمل المكوّن أي لوحة: منتقي النمط، وسجل الحافظة، ومستعرض الملفات — كل لوحة محتوى مضيف، والنمط المعتمد لمنتقي النمط داخل هذه النوافذ هو `HkTabs variant="segmented"` (مجموعة راديو مقسّمة)، لا عنصر تحكم جديد.
كل مقعد هو `HkIconButton` ملفوف في `HkTooltip` القياسي ونصه هو `label` المقعد، ويحمل قرص v1 نفس التلميح كاسم قابل للوصول. يبقى محتوى اللوحة المفتوحة محدودًا داخل popover (`max-height: min(60dvh, 32rem)`، `overflow-y: auto`، `overscroll-behavior: contain`)، فاللوحة الطويلة — لوحة المفاتيح الافتراضية بمناطقها الإضافية أو سجل طويل — تتمرّر داخليًا بدل أن تفيض فوق الشاشة؛ وتبقى لوحة `HkPopover` نفسها كما هي لباقي المستهلكين.

يطوي `collapsed` أيًا من الشكلين إلى شريط بنحو 6px على الحافة السفلية للمضيف بعرضه الكامل، مسمّى « Show remote tools ». الضغط على ذلك الشريط (بالفأرة أو القلم أو اللمس) يوسّع الرصيف ويُصدر `update:collapsed(false)`؛ أما التحويم فيكتفي بتفتيح الشريط (شريط مهام الجهاز البعيد يتقاسم تلك الحافة، والفتح عند التحويم سيغطي الصورة)؛ وEscape أو pointerdown خارجي يطوي المقبض ويُصدر `update:collapsed(true)`. الرصيف المطوي لا يتوسّع بتفاعل غير ذي صلة — المقبض هو ما يفتحه، وتركيز لوحة المفاتيح على المقبض هو المدخل الثاني الموثّق وينقل التركيز إلى أول عنصر تحكم. ولا يلتقط Escape إلا عندما يكون المفتاح موجّهًا إلى الرصيف أو إلى لوحة مقعده المفتوحة؛ أما المفتاح المضغوط في مكان آخر فيمضي في طريقه، فالإمساك لا يسرق Esc من الجهاز البعيد ذي التركيز.

المثال أدناه هو الشكل الجديد من طرف إلى طرف: مقعدان ولكل نافذة فتحة، ومقبض مطوي يستطيع القارئ توسيعه.

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## حالة المقعد: active والشارة والفتح المتحكَّم به

تُعلّم `active` المقعد كأنه محدَّد بشكل دائم، ويتّبع نمط المقعد الرئيسي ذلك العلم أو نافذته المنبثقة المفتوحة — فالمقعد يُحتسب نشطاً ما دامت لوحته مفتوحة، ويحتفظ بالتمييز بعد إغلاقها عندما يضبط المضيف `active`. ويعرض المقعد النشط `data-active="true"` و`aria-current="true"`، لأن المقعد يفتح لوحاً فدلالة الوجهة الحالية تناسبه.

تعرض `badge` علامة عدّ زاوية قياسية عبر عنصر `HkCornerBadge` الأساسي: تُقصّ العلامة عند `max` («9+») وتختفي عند الصفر. وتبقى زخرفية (aria-hidden) ما لم يقدّم المضيف `label` الذي يسمّي العدّ لتقنيات الوصول.

`open` هي `v-model:open`: عند تركها يحتفظ الرصيف بحالته الداخلية لمقعد واحد مفتوح، وعند ربط `open` يتبع الرصيف الخاصية بينما تُصدر نقرة المقعد وEscape والإغلاق الخارجي `update:open` (الإغلاق يُصدر `null`). ويمرّر `popPadding` درجة حشوة حاوية مشتركة (`none` أو `xs` أو `sm` أو `md` أو `lg`) إلى نافذة كل مقعد، وعلى عروض الهاتف (<768px) يبقى الشريط في صف واحد بمقاعد مضغوطة 32px وتمرير أفقي وشريط تمرير مخفي.

## إمكانية الوصول

- القرص `<button>` بـ `aria-expanded` والاسم الذي يمكن الوصول إليه "Remote input". وأزرار النمط تحمل `aria-checked` وحدها (عقد `role="radio"`)، فاسم النمط المنتقى يبلغ التقنيات المساعِدة عبر مجموعة الأزرار ("Pointer mode") لا عبر سطر حالة منفصل.
- ومجموعة أزرار النمط تعلن سلوك سهمَي اليسار / اليمين لكنها لا تنفّذ Home / End ولا معالجة التفاف تتجاوز التبديل؛ فالمفتاحان ببساطة يقلبان النمط الحالي.
- وأزرار اللوحة **للمؤشر وحده**: فهي تجيب `pointerdown` / `pointerup`، لا `click` ولا ضغطة لوحة مفاتيح. ومستخدم لوحة المفاتيح يستطيع تركيزها (فهي أزرار حقيقية) لكن التنشيط لا يفعل شيئاً، وهو حدّ أمين لإيماءة احتفاظ لا سهو. وأزرار العجلة، على العكس، معالجات `onClick` عادية وتعمل من لوحة المفاتيح.
- واللوحة ومجموعة النمط `group`s مسمّاة داخل البطاقة، فتُعلن البطاقة "Remote input controls" وعنقوديها باسميهما.
- وعندما تغيب `actions` تكون أزرار اللوحة `disabled`، فيُزال من ترتيب التبويب ويُعلَن غير متاح — فالميناء لا يبدو خاملاً فحسب.
- كل مقعد أيقوني والقرص ملفوفان في `HkTooltip` القياسي (نمط `HkIconButtonGroup`)، فيكون `label` المقعد القابل للوصول هو تلميح التحويم أيضًا؛ ويبقى `aria-label` المقعد نفسه هو الاسم القابل للوصول.
- وEscape تُغلق البطاقة وتستدعي `preventDefault` + `stopPropagation` بينما مستمع الخلفية مسلَّح؛ وميناء مخفي لا يبتلع شيئاً. ومسار التركيز هو الافتراضي في المتصفح: لا شيء محبوس ولا شيء مستعاد.

## المكوّنات ذات الصلة

- والميناء `position: absolute` بترتيب z قدره 3، فوق سطح الجلسة وفوق المؤشر الافتراضي — فهو مظهر فوق السطح، فيأخذ أحداث مؤشر كانت ستقود الجلسة تحت مساحته.
- [DockBar](./dock-bar.md) — شريط الأدوات العائم العام لسطح الجلسة، عندما لا تكون عناصر التحكم لوحة إدخال بعيد.
- [VirtualKeyboard](./virtual-keyboard.md) — لوحة المفاتيح على الشاشة التي يفتحها مقعد الرصيف عادة في نافذته المنبثقة.
- [VirtualMousePad](./virtual-mouse-pad.md) — سطح المؤشر الذي تجلس أزراره planar في هذا الشريط.
- [Fab](./fab.md) — قواعد زر الفعل العائم التي يتبعها قرص هذا الميناء.
