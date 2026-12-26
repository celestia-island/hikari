---
title: عدد عدّ تنازلي
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber عدد عدّ تنازلي

يعرض `HkCountdownNumber` سلسلة عددية منسّقة مسبقًا — `147`، `1.2k`، `9.8s`، `15`، `12,345` — كصفّ من خلايا القلب: يحصل كل رقم على خلية عدّاد بعرض `1ch`، وتبقى أي محارف أخرى (`k`، `.`، `s`، `،`، `:`، `%`، مسافة) نصًّا ثابتًا. تُحوَّل قيمة العدد إلى نصّ كما هي؛ ولا يقوم المكوّن بأي تنسيق من عنده.

- عند تغيّر القيمة تنقلب خلايا الأرقام التي تغيّر محرفها فقط، بنفس إطارات المفاتيح `hk-flip-out` / `hk-flip-in` التي يستخدمها [HkCountdownDigit](./countdown-digit.md) (الرقم القديم يخرج إلى الأعلى والجديد يدخل من الأسفل، 300 ms). كل انقلاب جديد يعيد توليد مفتاح الخلية لتبدأ إطارات المفاتيح من 0% مجددًا.
- تغيّر طول السلسلة يعيد بناء الصف كله — لا تُحاذى الأرقام بالموقع عبر الأطوال المختلفة، لذا فـ `99` إلى `100` صفّ جديد بدلًا من خلط أرقام قديمة.
- يُورَّث سماكة الخط وحجمه من النص المحيط: لا يوجد تجاوز للخط العريض ولا حجم em ثابت على المكوّن. تستخدم خلايا الأرقام أرقامًا جدولية، وخلايا بعرض `1ch`، وارتفاع سطر `1em`، وقصًّا للفيض.
- `[D]` Vue فقط: لا يوجد نظير Rust لهذا المكوّن.

## الاستيراد

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## الخطوات الساكنة

العرض الأول خلية لكل رقم وspan ثابت لكل فاصل، دون أي انقلاب. يتحرك المثال أدناه مرة كل 800 ms — قيمة عشرية منسّقة — ولا يتدحرج إلا الرقم الذي تغيّر.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## إطار واحد من التدحرج

إطار الانقلاب زوج داخل خلية الرقم المتغيّرة: الرقم الخارج (`hk-flip-out`، يتحرك إلى الأعلى خارجًا) والرقم الداخل (`hk-flip-in`، مطلق داخل نافذة `1ch` ويتحرك من الأسفل). تحتفظ خلايا الأرقام غير المتغيّرة بعقدة DOM الخاصة بها ولا تتحرك؛ القيمة المكررة لا تفعل شيئًا. وعند تغيّر طول السلسلة تُعاد بدلًا من ذلك بناء جميع الخلايا في حالة سكون.

يرتّب المثال أدناه مددًا منسّقة متساوية الطول يمكن أن يحملها شريط إحصاءات سجل المهام، فتنقلب الأرقام المتغيّرة فقط بينما تبقى الفواصل والوحدة الأخيرة ثابتة. وعند تغيّر طول السلسلة تُعاد بناء الصف كله بدلًا من ذلك.

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## إمكانية الوصول

- الجذر عنصر `span` يحمل `role="img"` وله اسم وصول: `label` إن مُرِّر، وإلا نصّ القيمة الحالية نفسه (`12,345`).
- كل خلية رقم تحمل `aria-hidden="true"`: أثناء الانقلاب تحتوي الرقم القديم والجديد معًا، ويجب أن تقرأ تقنية المساعدة الاسم الواحد على الجذر بدلًا من الرقمين.
- مرِّر `label` حين تحتاج السلسلة المنسّقة الخام إلى سياق — مثل `147 rows processed` بدلًا من `147` — لأن ما يعلنه قارئ الشاشة هو التسمية وحدها.
- القراءة التي تتغيّر كل 200 ms إلى 1 s ينبغي ألا تُغلَّف بمنطقة حيّة. أعلن المحطات أو الجملة المحيطة واترك الرقم المتدحرج كتغذية راجعة بصرية صامتة.
- الانقلاب حركة فقط. عندما تُوقَف الحركات (`prefers-reduced-motion` أو `html[data-css-animations="0"]`) يثبّت احتياط cronBus لكل خلية الانقلاب على الرقم الجديد بعد 350 ms من التغيير، فلا يبقى الرقم القديم.

## المكوّنات ذات الصلة

- [HkCountdownDigit](./countdown-digit.md) — خلية عدّ تنازلي متدحرجة واحدة بوحدة في الآخر.
- [HkRollingNumber](./rolling-number.md) — قراءة محرف بمحرف مع تدحرج انزلاقي 100 ms.
- [HkStatusPill](./status-pill.md) — قراءة مضغوطة بجانب الرقم عندما تكون حالة الخدمة الحيّة أهم.
