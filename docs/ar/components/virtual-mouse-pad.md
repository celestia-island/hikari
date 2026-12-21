---
title: لوحة لمس افتراضية
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` هي السطح اللمسي للفأرة الافتراضية: السحب عليها يحرّك المؤشر الذي يملكه المضيف بالفعل، وأزرار الفأرة الثلاثة إما تسير بجانب المؤشر أو تجلس في رصيف المضيف. لا تنشئ حالة مؤشر خاصة بها أبدًا: يمرّر المضيف نسخة `useVirtualPointer` الوحيدة التي يديرها، ويحوّل اللوح الإيماءات إلى انتقالات تلك الحالة.

- استخدمه عندما تُدار الشاشة البعيدة بمؤشر **يتحرك** مع الإصبع لا **يكون** الإصبع (نموذج الفأرة الافتراضية لا اللمس المباشر).
- إنه سطح إيماءات ومقعد أزرار لا أكثر: لا جلسة ولا نقل ولا إطار.
- هذا المكوّن **لـ Vue فقط** — صندوق Rust لا يملك سطح إدخال بعيد.

## الاستيراد

```tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
```

يأخذ `HkVirtualMousePad` أربع خصائص ولا يُصدر أحداثًا:

- `mode` (`"follow"` أو `"planar"`، مطلوب) يختار نموذج التفاعل؛
- `pointer` (`UseVirtualPointer`، مطلوب) هو آلة حالة المؤشر **الوحيدة** للمضيف؛
- `viewport` (`RemoteViewport`، مطلوب) هو فضاء البكسل البعيد الذي يعيش فيه المؤشر؛
- `buttonsTarget` (`HTMLElement`، اختياري) هو موضع عرض مقعد الأزرار الثلاثة للوح planar — عادةً مقعد في شريط الرصيف.

## النموذجان

**follow** يركّب `HkVirtualCursor` ويشغّل فصّه الأوسط الاختياري: تسير الأزرار الثلاثة بجانب المؤشر تمامًا، حيث يكون الإبهام بالفعل.

**planar** للتحريك فقط في كل مكان: السطح كله يسحب المؤشر، والأزرار مكشوفة عبر فتحة `buttons` **ذات النطاق**. يتلقى المضيف `press(mask, down, pointerId?)` و`held` (القناع الحيّ) و`pressed` (البتات التي ضغطها هذا اللوح)؛ و`press` تسلك مسار «مالك واحد لكل بت» ولا تقبل إلا `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` — وأي بت آخر يُتجاهل. مرّر `buttonsTarget` — عنصر المقعد الذي يحتفظ به المضيف في شريط رصيفه — فيُنقل المقعد إليه؛ وبلا هدف تُعرض الأزرار ضمنيًا. العودة إلى `follow` أو إفراغ الهدف أو مغادرة العنصر الهدف للمستند تُحرّر البتات التي يحتفظ بها اللوح، فمقعد زائل لا يترك زرًّا بعيدًا معلَّقًا. ومع `pointerId` الأصلي يُحرّر pointerup/cancel على مستوى النافذة أيضًا زرًّا أزاله المضيف أثناء الضغط؛ وبدونه يكون التحرير على المضيف.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

يرسم المثال «سطح جلسة» بلا أبعاد مع `position: relative` لأن اللوح طبقة مطلقة: يغطي كتلة احتوائه، ومن ذلك الصندوق يُقاس كل سحب.

## حالة مؤشر واحدة، ومالك واحد لكل بت

يُنتج اللوح ثلاثة أنواع من الانتقالات كلها عبر المؤشر الذي يمرّره المضيف: تُقرأ `state` (الموضع والبتات المضغوطة)، ويُستدعى `nudge` من السحب، و`press` من فص الزر. لذلك ترى مغاسل المضيف كل إطار — وآلة حالة جزئية ثانية ستشقّ الحقيقة، ولهذا يأخذ اللوح `pointer` كخاصية بدل أن يستدعي التركيب بنفسه.

لا يستحوذ اللوح أبدًا على بت تحتفظ به واجهة أخرى: لا يُصدر ضغطًا إلا ما دامت مجموعة `pressedHere` الخاصة به خالية من ذلك البت (أي أن واجهة أخرى تحتفظ به)، ولا يُصدر رفعًا إلا لبت ضغطه هذا اللوح فعلًا. عقد `RemoteButtonActions` عند المضيف يوحّد كل المالكين قبل إرسال الإطار — مالك واحد لكل بت.


فتحة `buttons` **ذات نطاق**: `press` تسلك مسار «مالك واحد لكل بت» في اللوح وتغذّي حالة المؤشر نفسها. والوسيط الثالث، `pointerId` الأصلي، يتيح لـ pointerup/cancel على مستوى النافذة تحرير زر أزاله المضيف أثناء الضغط أيضًا؛ وبدونه يكون التحرير على المضيف. وتغيير النمط/الهدف أو فكّ التركيب يُحرّر بتات اللوح. و`press` لا تقبل إلا `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` (وغيرها يُتجاهل)؛ ونوع حمولة الفتحة هو `HkVirtualMousePadButtonsSlot` المصدَّر.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |

<!-- api:end -->

## إمكانية الوصول

- جذر اللوح `group` مسمّاة («Virtual mouse pad»).
- السحب للمؤشر فقط، وهذا صريح: مستخدمو لوحة المفاتيح يحرّكون المؤشر البعيد بعناصر تحكم المضيف القابلة للتركيز لا بسطح لمسي.
- أزرار المقاعد الثلاثة أزرار حقيقية بأسماء ميسّرة محلية، والزر المضغوط يكشف `data-held`، فلا تعتمد حالة الضغط على اللون وحده.
- في نمط `planar` تكون الأزرار مقعد رصيف المضيف، فيتبع ترتيب تركيزها الرصيف لا اللوح.

## المكوّنات ذات الصلة

- [VirtualCursor](./virtual-cursor.md) — المؤشر المعروض الذي يركّبه نمط follow.
- [RemoteInputDock](./remote-input-dock.md) — شريط الرصيف الذي يستضيف أزرار planar.
- [VirtualKeyboard](./virtual-keyboard.md) — نصف المفاتيح من سطح التحكم البعيد نفسه.
