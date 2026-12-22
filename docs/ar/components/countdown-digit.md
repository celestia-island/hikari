---
title: رقم عدّ تنازلي
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit رقم عدّ تنازلي

`HkCountdownDigit` هو خلية عدّ تنازلي متدحرجة واحدة — `5s`، `4s`، `3s` — تقلب الرقم الخارجي إلى الأعلى بعيداً بينما ينزلق الداخل من الأسفل. وكل تغيير يعيد إنشاء زوج القلب، وهذا يعيد تشغيل الصور المفتاحية من الصفر، فيُقرأ التدحرج كنبضة لا كإعادة رسم. وهو مكتفٍ بذاته: الصورتان المفتاحيتان تسيران في عنصر `<style>` المضمّن الخاص بالمكوّن، فيعمل الرقم في أي مكان دون استيراد ورقة أنماط.

- إنه *خلية* واحدة، لا ساعة: فالعدّ التنازلي الكامل `HH:MM:SS` صفّ من هذه الخلايا، واحدة لكل شكل، يقود كلٌّ منها قيمته الخاصة. مرّر `unit={null}` إلى كل خلية عدا الأخيرة كي يُقرأ الصفّ مدةً واحدة بدلاً من تكرار الوحدة.
- وحدة `s` اللاحقة مرسومة عند 0.75em وشفافية 60%، فتُقرأ الخلية مدةً دون أن تنافس الرقم.
- وحين يجب قراءة الوقت المتبقّي بدقة لا الإحساس به، ضع بجانبه قراءة نصّية عادية — فالتدحرج زخرفة فوق رقم يعرفه المضيف أصلاً.

## الاستيراد

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## الخطوات الساكنة

ترسم الخلية `String(value)` — عدداً صحيحاً، أو عدداً عشرياً عادياً، أو `0`. مثال Vue أدناه حيّ: يعدّ تنازلياً من 5 مرة كل ثانية ويتدحرج عند كل تغيير. أما سياج Rust فيرسم القيم نفسها كصفّ ساكن، لأن اللقطة تلتقط إطاراً واحداً ولا تحمل قلب الـ 0.3 s؛ وكل خلية فيه تعرض رقمها في حالة السكون.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## إطار واحد من التدحرج

الإطار زوج: الشريحة الخارجة (`hk-flip-out`، المتحرّكة إلى أعلى وإلى الخارج) والداخلة (`hk-flip-in`، المطلقة داخل نافذة `1ch` والمتحرّكة من الأسفل). والرسم الأول يقرن القيمة بنفسها، فلا يتحرّك شيء؛ والتغيير يُخرج التسمية السابقة ويزيد جيل الفتحة؛ والقيمة المكرّرة لا تفعل شيئاً. ويعتمد نظير Rust الفتحة على ذلك الجيل، وهو زيادة `:key` في Vue معبَّراً عنها عبر فرق الأبناء المفتَّح.

في Rust يقعد مخزون القلب في سجل لكل خيط مفتَّحاً بـ `instance_key`، لأن النظير لا يملك حالة مكوّن لكل نسخة — فرقمان على شاشة واحدة يحتاجان مفتاحين مختلفين. ومثال Vue أدناه حيّ (وضغطة تعيد تشغيل التدحرج بتغيير القيمة)؛ أما سياج Rust فيرسم القيمة بمفتاح مميّز، ولأن البوابة ترسمه مرة واحدة يعرض إطار السكون.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**الخصائص** — `CountdownDigit`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## إمكانية الوصول

- الخلية `span` نصّية: فيُقرأ الرقم ووحدة `s` كلاهما، بالترتيب ذاته. لا شيء مخفيّ عن التقنيات المساعدة ولا شيء يُعلَن بتهذيب — فالخلية لا تعلن منطقة حيّة.
- عدّ تنازلي ينبض كل ثانية سيُغرق قارئة الشاشة إن لففته في منطقة حيّة. أعلِن *الموعد النهائي* (جملة خارج الخلية) أو محطة تقدّم خشنة بدلاً من ذلك، واترك الخلية المتدحرجة ردَّ فعل بصري صامتاً.
- القلب حركة صرف: فالقارئ الذي يوقف الحركات (`prefers-reduced-motion`) لا يزال يرى رقم السكون، وهو القيمة نفسها التي تنتهي إليها الحركة.
- يحتفظ النظير بمخزون القلب طوال حياة الخيط بلا خطّاف إزالة تركيب، فتستخدم نسخة معاد تركيبها فتحتها بدل بدء فتحة جديدة. وهذا غير مرئي للقارئ، لكنه سبب وجوب ألا تشترك خليتان على شاشة واحدة في `instance_key`.

## المكوّنات ذات الصلة

- [HkDateTag](./date-tag.md) — لحظة ثابتة منسّقة للغة النشطة، لا مدة تتحرّك.
- [HkStatusPill](./status-pill.md) — القراءة المدمجة بجانب عدّ تنازلي حين تكون حالة الخدمة أهم من الثواني.
- [HkSpinner](./spinner.md) — مؤشر الانتظار غير المحدد، حين لا يوجد رقم يُعدّ تنازلياً.
