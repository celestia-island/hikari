---
title: لوحة الرسم
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas` في Vue و`Canvas` في Rust هما المكوّن نفسه على جانبي حدود الـcrate: أرفع سطح في الـcrate — عنصر canvas واحد يحمل الخاصيتين `width` و`height` مع class وstyle اختياريين. لا يرسم شيئًا، ولا يملك سياقًا، ولا يشغّل حلقة — إنه صندوق يمكن للمضيف أن يستدعي عليه `getContext("2d")`. إنه مرآة إرث بمواءمة: وُجد ليَرسم صفحة Rust وصفحة Vue الصندوق الفارغ نفسه، لا لتخيّره الأسطح الجديدة.

- السطح الذي يحتاج كاميرا فوق المحتوى عليه أن يتجه إلى [NodeCanvas](./node-canvas.md)، الذي طبقته `canvas.hk-node-canvas-canvas` هي الفكرة نفسها مع الكاميرا وطبقة الحواف والطبقة العلوية موصولةً سلفًا.
- اسم الملف يَعِد بأكثر مما يوفي: ترويسة `basic/canvas.rs` تقول «Canvas component with requestAnimationFrame integration»، لكن لا الخصائص ولا التصيير يذكران `requestAnimationFrame` في أي مكان — في النصفين معًا. لا استدعاء إطارات، ولا مفتاح أنماط، ولا مراقب تغيير مقاس — العنصر وحده.
- ما يُعرّفه ملف Rust *فعلًا* ولا يستخدمه أبدًا هو التعداد `CanvasMode` (`Once` / `Loop`، الافتراضي `Once`). لا خاصية تحمله ولا مسار شيفرة يقرأه، فهو نوع مُصدَّر لا أثر له على شجرة التصيير. نصف Vue لا يحمل هذا التعداد الميت أصلًا.
- إذا كان الهدف نقطة تحميل بعرض كامل يستطيع المُصيّر قياسها ويستطيع المضيف تحريرها بنظافة فتلك [BlankCanvas](./blank-canvas.md)؛ وإن كانت كاميرا فوق المحتوى فتلك [NodeCanvas](./node-canvas.md).

## الاستيراد

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

النصفان يأخذان الحقول الأربعة نفسها. صيغة Rust شاذة بين مكوّنات الـcrate: تُعلن معاملاتها **داخل السطر** لا عبر بنية خصائص، فلا يوجد `CanvasProps` ليُستورد، والعلامة `#[props(default)]` هي ما يمنح `class` و`style` سلسلتَيهما الفارغتين الافتراضيتين. صيغة Vue تكتب الحقول نفسها `width` و`height` و`class` و`style`، و`width` و`height` مطلوبان هناك أيضًا.

## العنصر ومقاساه المطلوبان

`width` و`height` يُكتبان **خاصيتَي** الـcanvas `width` / `height` — مقاس مخزن الرسم ببكسلات الجهاز، لا الصندوق CSS. لا توجد خاصية للمقاس CSS، فكانفسٌ يُصيَّر بخاصيتي 320×180 داخل حاوية بعرض 640px يُعرض بمقاس خاصيتيه (الورقة تضبط `display: block` فقط ونصف قطر صغيرًا وخلفية شفافة). مضيف يريد المقاسين مختلفين يكتبهما في `style` ويضبط الخاصيتين على دقة المخزن التي سيرسم فيها فعلًا.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class` و`style` وقاعدة دمج الأصناف

`class` لا يُلحق مجردًا: إن كان فارغًا أخذ العنصر الحرفي `hk-canvas`، وإلا فقد وُصل الاثنان بفراغ (`hk-canvas host-canvas`). هذا مهم لترتيب CSS — صنفك يأتي دائمًا **بعد** صنف المكتبة، فقواعدك تربَح عند تساوي النوعية دون أي `!important`. النصفان يطبّقان القاعدة نفسها (`props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"` في Vue، و`format!` نفسه في Rust).

`style` يُكتب على العنصر حرفيًا متى لم يكن فارغًا ويُترك متى كان فارغًا — هكذا يضيف المضيف خلفيةً أو حدودًا أو مقاس CSS صريحًا. قاعدة الورقة نفسها — النصفان يترجمانها من المرآة المستوردة نفسها `HkCanvas.scss` — لا تسهم إلا بـ`display: block` و`border-radius: var(--radius-sm, 4px)` و`background-color: transparent`.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## داخل حاوية ذات مقاس، وعند الطباعة

العنصر يأخذ صندوقه من `style` وحده، فكان الشيئان اللذان يريدهما المضيف غالبًا — كانفس يمتلئ ببطاقة، وكانفس كسطح رسم ثابت — نمطين مختلفين. الأول يضبط `width:100%` مع `height` (مخزن الرسم لا يتبع صندوق CSS، فيبقى المخزن بمقاس الخاصيتين والمتصفح يوسّع)؛ والثاني يضبط الاثنين تاركًا الخاصيتين دقةَ المخزن.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

الكانفس الأول يمتد إلى عرض الحاوية ويبقى مخزنه 320×160، فالمضيف الذي يرسم عند 320×160 يحصل على توسعة ضبابية طفيفة لا إعادة رسم حادة. والثاني عيّنة 64×64 محضة. لا تُشغَّل في الحالتين أي شيفرة داخل المكوّن — في النصفين: لا مستمع لتغيير المقاس، فإعادة الرسم عند تغيّر المقاس ملك المضيف.

## لماذا ما يزال هنا، وماذا تستعمل بدلًا منه

- **لا سياق، ولا دورة حياة.** لا نصف يستدعي `getContext` ولا يعالج `devicePixelRatio` ولا يستجيب لتغيير المقاس. المضيف الذي يرسم فيه يملك ذلك كله — بما فيه تفريغ المخزن عندما يتغير مقاس العنصر CSS، لأن مخزن الرسم لا يتبع صندوق CSS.
- **لا تجهيزات وصول.** الكانفس العارى يُعلن كصورة بلا اسم وبلا محتوى بديل؛ لا خاصية `aria-label` ولا أبناء توضع فيها نصوص بديلة.
- **`CanvasMode` ميت.** التمييز `Once` / `Loop` يوحي بحلقة إطارات لا يملكها هذا المكوّن؛ لا تبنِ عليه.

لأي شيء يتجاوز «عنصر كانفس فارغ»، فضّل [NodeCanvas](./node-canvas.md) (كاميرا وحواف وطبقة علوية وخريطة مصغّرة ونموذج LOD موثّق، وطبقة الكانفس موضّعة سلفًا) أو [BlankCanvas](./blank-canvas.md) (نقطة تحميل مقيسة ببوابة جهوزية، فلا يهيّئ المُصيّر نفسه على صندوق 0 × 0 أبدًا).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**الخصائص** — `Canvas`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- العنصر كانفس عارٍ: لا دور ولا اسم يمكن الوصول إليه ولا محتوى بديل، فيعرف مستخدم قارئ الشاشة أن هنا كانفس ولا شيء غير ذلك. المكوّن لا يوفر سبيلًا لإضافة اسم — على المضيف أن يغلّفه ويؤشّر الغلاف.
- لا شيء في داخله قابل للتركيز ولا مسار لوحة مفاتيح، إذ لا يوجد نمط تفاعل أصلًا.
- كل رسمة معلوماتية تُرسم في المخزن غير مرئية لتقنيات المساعدة: البديل النصي مسؤولية المضيف، داخل الغلاف أو بجانبه.
- كانفس البتات يعتمد على الدقة: الخاصيتان تعرّفان المقاس الذاتي، فالحاوية التي تمدّده تنتج صورة ضبابية على شاشة DPI عالٍ ما لم يصيّر المضيف المخزن بنفسه بمقاس بكسلات الجهاز.

## المكوّنات ذات الصلة

- [NodeCanvas](./node-canvas.md) — سطح «الكاميرا فوق المحتوى» مع طبقة كانفس، لكل ما يتجاوز عنصرًا فارغًا.
- [BlankCanvas](./blank-canvas.md) — نقطة تحميل بعرض كامل مقيسة ببوابة جهوزية.
