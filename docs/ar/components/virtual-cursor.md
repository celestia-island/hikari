---
title: مؤشر افتراضي
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor مؤشر افتراضي

`HkVirtualCursor` هو النصف المرئي من فأرة بعيدة: تراكب مؤشر يجلس فوق صندوق عرض شاشة بعيدة ويرسم رمز المؤشر عند إحداثيات المؤشر **البعيدة**، بالإضافة إلى هدفَي لمس حقيقيين — فصّي الزر الأيسر والأيمن — يتيحان لهاتف بلا أزرار فأرة أن ينقر.

- فاستخدمه عندما يملك المضيف حالة المؤشر (حلقة `useVirtualPointer`، أو الشريط كامله الذي تجمعه صفحة تحكّم بعيد) ويحتاج رسمها فوق السطح البعيد؛ فالمكوّن نفسه عرض مع فصّين ولا يكلّم نقل بيانات أبداً.
- والإحداثيات نسب من منفذ العرض، فتحويلات الحواف السوداء أو الملء للوحة تحتية تحمل الرمز مع البكسلات؛ وتصل المواضع ببكسلات بعيدة والربط عمل المكوّن.
- وشريط التحكّم البعيد كله — لوحة أسهم، ودرجة عجلة، ومفتاح لوحة مفاتيح — هو الشريط `HkRemoteInputDock`؛ وهذه الصفحة تغطّي سطح المؤشر وحده.

## الاستيراد

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT` (`0b001`) و`MASK_MIDDLE` (`0b010`) و`MASK_RIGHT` (`0b100`) قناع الأزرار نفسه الذي يستخدمه سلك التحكّم البعيد؛ فـ `buttons` تأخذ القناع الحيّ و`press` تُبلِّغ ببت واحد ينزل أو يصعد.
## الموضع وربط النسبة

`x` و`y` مطلوبتان و**بكسلات بعيدة** لا CSS. ويُوضَّع الرمز بنسب `left` / `top` من صندوق التراكب:

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

ومنفذ عرض بعرض أو ارتفاع صفر يطوي كليهما إلى `0%` بدل القسمة على صفر، فمرّر مقاس الشاشة البعيدة الحقيقي (`{ width, height }`) لا صندوق الصفحة. والتراكب نفسه `position: absolute; inset: 0` فوق أي شيء يُركَّب داخله، مع `pointer-events: none` — فيواصل السطح تحت المؤشر استقبال إيماءاته.

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

يتدلّى الرمز إلى الأسفل واليمين من النقطة الساخنة: فالورقة ترسم سهماً 18×27 وتزحزح الصندوق بكسل واحد في كل اتجاه، فمؤشر عند مركز الشاشة البعيدة تماماً يُرسم أسفل اليمين بقليل من المركز. وذلك شكل المؤشر الحقيقي لا توضيعاً خاطئاً. والسهم حبر فاتح مثبَّت بإطار داكن بدل حبر السمة بالقصد، لأن السطح البعيد داكن في كل سمة تطبيق — وهو مذهب الطرفية نفسه، حيث لا تتبع لوحة بعيدة لوحة الصفحة.

## الفصّان وحالة الضغط

الفصّان عنصرا زر حقيقيان (`type="button"`) تحت ذيل السهم — قابلان للتركيز والضغط والإلغاء. ويُرسم الفصّ محتفظاً به (`data-held`) كلما كانت **بته مضبوطة في `buttons`**، سواء ضغطه هذا السطح أو سطح آخر:

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

فقناع المضيف هو الحقيقة الوحيدة لكيفية *ظهور* المؤشر. ويعيد نمط الاحتفاظ في الهيكل رسم الفصّ بلون العلامة، وهكذا يرى المستخدم أن سحباً جارٍ.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

يُرسم الفصّان مضاءين في المثال لأن البتّين في القناع. وقيمة `buttons` خارج المدى (قناع متقادم، أو قيمة سلك فيها بتات لا يضبطها هذا السطح أبداً) لا تضيء شيئاً إضافياً بصمت — فلا تُقرأ إلا البتّان أعلاه؛ والبتّ الأوسط لا يُستشار هنا أبداً.

## ملكية الضغط والحدث والتفكيك

يملك المكوّن قطعة حالة واحدة بالضبط خارج خصائصه: `pressedHere`، مجموعة البتات التي وضعها **هذا السطح**. والقاعدة أن الفصّ لا يُحرّر إلا زراً ضغطه، فسحب يحتفظ به سطح آخر (لوحة الشريط، أو احتفاظ على جانب المضيف) ينجو من `pointerleave` هنا.

- `lobeDown(mask)` — لا فعل إن كان البت محتفظاً به من غيره أصلاً (`(buttons & mask) !== 0 && (pressedHere & mask) === 0`)؛ وإلا يطالب بالبت ويُطلق `press(mask, true)`. فلا يستولي فصّ على بت يملكه حامل آخر: فتحريره كان سينתي إلى أنه لا يعلم بقاء الحامل الآخر، والتحرير المبكر كان سيسقط سحباً جارياً.
- `lobeUp(mask)` — لا فعل إلا أن يملك هذا السطح البت؛ ثم يمسحه ويُطلق `press(mask, false)`.

و`pointerup` و`pointerleave` و`pointercancel` على فصّ تُحرّره كلها، و`pointerdown` لكل فصّ يستدعي `preventDefault()` فلا يبتلع سحب المتصفح أو تحديده الضغطة. وعند فكّ التركيب (`onBeforeUnmount`) يُحرَّر البتّان عبر `lobeUp` نفسها، فقلب نمط أو جلسة ساقطة لا يمكن أن يترك زراً بعيداً معلَّقاً أبداً.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

العيّنة تفاعلية: احتفظ بفصّ فيرتدّ القناع عبر المضيف، فيبقى الفصّ مضاءً وهو محتفظ به — وفصّ يُحرَّر في مكان آخر من الصفحة (`pointerleave` أثناء الضغط) يُطلق `false` الخاصة به. وتحرير البت الأيسر لا يمسّ الأيمن.

## حجم المؤشر

تضبط `size` مقياس المؤشر: «sm» أو «md» (الافتراضية) أو «lg»، أو رقماً يُستخدم مضاعفاً لهندسة md (1 = md، أي إن 1.5 أكبر مرة ونصف). وأساس md هو السهم التاريخي 18×27 فوق الفصّين 30×24؛ والقيمة الافتراضية md لا تغيّر أي بكسل مرسوم.

لا يكتب المكوّن خاصية مخصّصة `--hk-virtual-cursor-scale` على الرسم إلا حين يختلف المقياس المحسوب عن md (فورقة الأنماط ترجع إلى 1)، ويضرب السهم وفصّاه أبعادهما ونص الأسطورة ونصف قطر الفصّين بها، فيتحجّم المؤشر كله معاً. والعدد غير المنتهي أو غير الموجب يرجع إلى md بدلاً من أن يُسقط المؤشر.

## إمكانية الوصول

- الفصّان عنصرا زر حقيقيان بـ `aria-label`s من جدول i18n (`hikari::remoteInput.btn.left` / `.right`، بالرجوع إلى "left button" / "right button")، فيُوصل إليهما بمفتاح Tab ويُعلَنان باسمهما. وهما الجزآن الوحيدان القابلان للتركيز في السطح — والرمز زخرفة.
- وجذر التراكب يحمل `role="presentation"` و`aria-label={label}`. ودور العرض ينزع الاسم من شجرة إمكانية الوصول، فخاصية `label` لا تصير اسماً يمكن الوصول إليه لأي شيء: فسمِّ الشيء حول المؤشر (منطقة الشاشة البعيدة) إن احتاج السطح اسماً. وتمرير `label` غير مؤذٍ لكنه لا يسمّي التراكب.
- وsvg السهم `aria-hidden="true"`، والفصّان بلا نص مرئي، فلا يضيف أي منهما ضجيجاً.
- وعلى اللمس لا تحويم: فـ `pointerleave` تُطلق عندما ينزلق الإصبع عن فصّ، فيتحرّر الزر — بالقصد، لأن زراً بعيداً معلَّقاً لا يراه المستخدم أسوأ من سحب ساقط.
- وفكّ التركيب يحرّر الأزرار المحتفظ بها، فالتنقّل بعيداً لا يترك التحكّم البعيد عالقاً في وسط سحب أبداً.

## المكوّنات ذات الصلة

- [ImagePreview](./image-preview.md) — بلاطة الصورة المقاومة لخطأ التحميل، عندما يكون ما تحت المؤشر صورة واحدة لا شاشة بعيدة كاملة.
