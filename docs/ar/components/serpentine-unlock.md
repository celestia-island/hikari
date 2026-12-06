---
title: فتح متعرّج
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock فتح متعرّج

`HkSerpentineUnlock` بوابة تأكيد بمتاهة: يجب أن يُسحب المقبض على مسار متعرّج من الحافة اليسرى إلى اليمنى قبل أن يؤكد الفعل.

- وهي **ليست كابتشا**: فلا شيء يُتحقَّق منه على الخادم. فهي موجودة ليكلّف الفعل المدمّر انتباهاً حركياً كافياً بحيث لا يحدث بالمصادفة ولا بالذاكرة العضلية.
- فاستخدمها داخل نافذة حذف (تركّبها [DeleteGateWindow](./delete-gate-window.md) عنصر التأكيد الوحيد)؛ ولا تركّبها مباشرة إلا عندما يملك المضيف التأكيد المحيط بنفسه.
- والتأكيد الذي يحتاج قراراً فقط هو [HkConfirmDialog](./confirm-dialog.md)؛ وكلفة هذا العنصر هي المقصود، فمكانه الأفعال غير القابلة للرجوع.

## الاستيراد

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` في Vue وحدها: فـ `packages/components/src` لا يحوي `serpentine_unlock.rs` ولا `pub fn SerpentineUnlock`، فجانب Rust من هذه الصفحة لا نظير له في هذه الموجة. وثلاث خصائص نصية مطلوبة — `label`، و`grabHint`، و`trackingHint`؛ وما عداها (`seed`، و`turns`، و`tone`، و`disabled`، و`resetKey`) ضبط اختياري، و`tone` افتراضيتها `"danger"`.

## الممر والمقبض

يُولَّد الممر عند كل تركيب: خط كسر من ثلاثة صفوف يبدأ عند الحافة اليسرى على خط المنتصف العمودي، ويجري 3–5 انعطافات بزاوية 90° مبذورة بأرجل أفقية وعمودية متناوبة بالصرامة، وينتهي عند الحافة اليمنى عائداً إلى خط المنتصف برجل أفقية ختامية. و`turns` مدى عدد الزوايا `[min, max]`؛ والعدد المرسوم اختيار مبذور داخله مقرَّب إلى قيمة فردية قابلة للبناء، فطلبة زوجية تُقيَّد **إلى أسفل** والافتراضية `[3, 5]`.

و`seed` تجعل الممر قابلاً للإعادة — فأغفلها في الإنتاج (فمتاهة جديدة لكل تركيب هي السلوك المقصود) ومرّر رقماً ثابتاً للاختبارات ومراجعة التصميم. و`label` تسمّي ما سيحدث ("this workspace")؛ و`grabHint` التعليمة قبل إمساك المقبض و`trackingHint` التي أثناء جريان المشي.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` هي `"danger"` افتراضياً (تشديد صنف الحذف) و`"default"` لبوابة محايدة؛ وصنف المعدِّل `hk-serpentine--danger`. والممر نفسه خط كسر SVG عادي تحت `aria-hidden`، مع تراكب مقطوع يُرسم بـ `stroke-dashoffset` — فالتقدّم البصري زخرفة، والتقدّم *المعلَن* هو سطر التلميح.

## التتبّع والتحرير والارتداد

ضغطة ضمن 24px من المقبض الساكن تمسكه؛ والنقرة الشاردة في مكان آخر من الممر تُتجاهل أولاً، فلا تقتل زلّة ارتداداً جارياً. وأثناء التتبّع يُسقَط المؤشر على الممر (أقرب نقطة) والتقدّم هو كسر القوس المسقَط — فقوس الممر أطول من امتداده الأفقي بسبب الأرجل العمودية، فبلوغ الحافة البعيدة يستقرّ عند 1 بالضبط. والتتبّع سمح بالقصد: فضمن 30px من الممر يتبع المقبض، وخارجها يثبت المقبض في موضعه (فترجرج لمسة لا ينبغي أن يكلّف المشي)، ولا حالة فشل.

والتحرير عند 98% أو أكثر يؤكد؛ وأي تحرير أبكر يُطلق `cancel(progress)` ويُعيد المقبض بالنابض. وتحت `prefers-reduced-motion: reduce` ينطوي النابض إلى إعادة ضبط فورية. و`disabled` تجعل البوابة خاملة وتُخرجها من ترتيب التبويب؛ و`resetKey` تعيد المقبض وتسمح حالة مؤكَّدة بعد إلغاء خارجي.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

زر إعادة التسليح للمضيف نفسه: يمسح `disabled` ويرفع `resetKey`، وهو بالضبط مسار الإلغاء الخارجي الذي وُجدت الخاصية له. وتقرأ البوابة `disabled` عند كل مدخل مؤشر ولوحة مفاتيح، فالمضيف الذي يقلبها أثناء جريان الحذف يجمّد البوابة بدل أن يسابقها.

## مسار لوحة المفاتيح

البوابة قابلة للتركيز وعملها كله يُوصل إليه بلا مؤشر: ركّزها، واحتفظ بـ `Space` لإمساك المقبض، ووجّه بمفاتيح الأسهم — كل ضغطة تتقدّم خطوة من عشرين على الممر — ثم أفلت، واضغط `Enter` عند الهدف. و`Escape` تُلغي عند التقدّم الحالي.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## إمكانية الوصول

- جذر البوابة `role="group"` مسمّى بـ `label`، فتعلن المجموعة ما ستفعله ("this workspace, group") وتحوي المشي.
- وهي محطة تبويب (`tabindex="0"` وهي ممكَّنة، و`-1` وهي معطَّلة) بمسار لوحة مفاتيح كامل — `Space` للإمساك، والأسهم للتوجيه، و`Enter` للتأكيد عند الهدف، و`Escape` للإلغاء — فالإيماءة ليست بالمؤشر وحده أبداً.
- وسطر التلميح `aria-live="polite"` ويُبلِّغ بالتقدّم بنطاقات 20% (0، و20، و40، و60، و80، و100)، محسوباً في الاتجاهين: فالمشي يمنح مستخدم قارئ الشاشة نقاط الطريق نفسها التي يمنحها شريط التقدّم البصري للآخرين.
- وsvg الممر والمقبض زخرفة `aria-hidden`: فلا شيء من خط الكسر مكشوف، فتتغيّر الهندسة عند كل تركيب دون أن يلقى قارئ الشاشة شكلاً بلا معنى.
- وبعد مشي مكتمل، بينما يعمل الأب عليه، تكون البوابة `aria-busy` ويعرض سطر التلميح دوّاراً لا علامة نجاح — فالبوابة لا تعرف هل نجح فعل الأب، وعلامة صحّ كانت ستدّعي إتماماً لا تملكه. **خلل في المصدر:** يرسم جذر البوابة `aria-busy="true"` فقط بينما محاولة مؤكَّدة — فالحالة قبل المشي وأثناءه لا تحمل شيئاً، والسمة لا تُقرن أبداً بطور الانشغال الذي يملكه الأب فعلاً (الدوّار في سطر التلميح). فيسمع قارئ الشاشة نص التلميح المتحرّك بلا إشارة انشغال على المجموعة أثناء جريان الحذف.
- و`prefers-reduced-motion: reduce` تستبدل نابض الارتداد بإعادة ضبط فورية؛ وسلوك البوابة لا يتغيّر، وتُسقط الحركة وحدها.

## المكوّنات ذات الصلة

- [DeleteGateWindow](./delete-gate-window.md) — نافذة التأكيد التي تركّب هذه البوابة عنصر تأكيدها الوحيد، بنبرة `danger`.
