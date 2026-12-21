---
title: لوحة مفاتيح افتراضية
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` هي لوحة مفاتيح الشاشة لجلسة بعيدة: ثلاثة تخطيطات على عقد مفاتيح واحد، ودون نقل خاص بها. يعرضها المضيف أسفل سطح الجلسة ويمرّر أحداث `key` إلى ما يحملها إلى الجهاز — لا يملك المكوّن اتصالاً ولا جلسة ولا معنى لمفتاح تعديل.

- استخدمها عندما يتعذّر على جهاز المشغّل الكتابة في الجهاز بأي طريقة أخرى: هاتف، لوح، كشك.
- إنها **مصدر** مفاتيح لا محاكي لوحة مفاتيح: كل مفتاح يبلّغ زوج ضغط/رفع من DOM `KeyboardEvent.code`، وما يفعله الطرف البعيد به قرار المضيف.
- هذا المكوّن **لـ Vue فقط** — صندوق Rust لا يملك سطح إدخال بعيد.

## الاستيراد

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

يأخذ `HkVirtualKeyboard` خاصيتين وحدثًا واحدًا:

- `layout` (`"native"` أو `"ergonomic"` أو `"gaming"`، الافتراضي `"native"`) يختار شكل لوحة المفاتيح؛
- `disabled` (الافتراضي `false`) يكتم كل المفاتيح؛
- `key` يبلّغ `(code: string, down: boolean)` بأسماء DOM `code` — `KeyW`، `ShiftLeft`، `Digit1`، `Numpad7`، …

## التخطيطات الثلاثة

**native** صف واحد: زر يركّز على `<input>` مخفي — وهو ما يحتاجه كل متصفح جوال قبل إظهار لوحة مفاتيح النظام — ويستدعي `navigator.virtualKeyboard.show()` حيث توجد واجهة Virtual Keyboard. وتُبلَّغ الضغطات المكتوبة في ذلك الحقل عبر `key` كأي ضغطة أخرى، فيستهلك المضيف تدفقًا واحدًا مهما كان التخطيط.

**ergonomic** هي لوحة المفاتيح الفيزيائية ذات 104 مفاتيح مقسّمة إلى خمس مناطق: صف الوظائف، وكتلة اليد اليسرى، وكتلة اليد اليمنى، ومجموعة التنقل، ولوحة الأرقام. كل منطقة تُطوى وحدها. ومفاتيح Shift وctrl وalt وmeta مفاتيح تعديل قابلة للقفل مع قفل مرئي (`aria-pressed`): أول ضغطة تُصدر `down` مرة واحدة والثانية تُصدر `up`.

**gaming** هي اللوحة التي تحتاجها اللعبة: WASD تحت اليد اليسرى، وSpace عريض تحت الإبهام، وShift وCtrl بجانبه، والأرقام 1–6 فوقها. مفاتيح التعديل فيها **مستمرة** أثناء الضغط لا مقفلة، لأن اللعبة تستهلك Shift مضغوطًا — ورفع المفتاح يرفع مفتاح التعديل.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## عقد المفاتيح

كل مفتاح زر `<button>` حقيقي: يقبل التركيز، ويُعلَن باسم المفتاح، ويمكن لمستخدم لوحة المفاتيح تنشيطه. المفتاح اللحظي (حروف، أرقام، مسافة، أسهم) يُضغط عند `pointerdown` ويُرفع عند `pointerup` و`pointerleave` و`pointercancel`، فالسحب خارج المفتاح يرفعه ولا يتركه عالقًا. والضغط المتكرر على المفتاح نفسه أثناء استمراره لا يبلّغ شيئًا — زوج الضغط/الرفع متوازن.

مفتاح التعديل المقفل استثناء: لا مسار استمرار له إطلاقًا. الضغطة تُصدر `down` مرة واحدة وتقفل بشكل مرئي، والضغطة الثانية تُصدر `up`. ويحمل `aria-pressed` حالة القفل، فتقرأه تقنيات المساعدة كمفتاح تبديل.

`disabled` يكتم لوحة المفاتيح: يُرفض كل مفتاح، ولا يخرج أي حدث `key`، وتبقى رؤوس المناطق قابلة للطي (الطي لا يُصدر شيئًا). وتشغيل `disabled` — أو إزالة تركيب المكوّن — يرفع كل ما كان مضغوطًا أو مقفلًا، لأن لوحة مفاتيح أُزيلت يجب ألا تترك مفتاح تعديل الجهاز البعيد مضغوطًا.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `key` | `string, boolean` |

<!-- api:end -->

## إمكانية الوصول

- لوحة المفاتيح كلها `group` مسمّاة («Virtual keyboard»)؛ وكل منطقة `group` مسمّاة داخلها، وكل منطقة رأس `<button>` يحمل `aria-expanded`.
- المفاتيح أزرار بأسماء ميسّرة: مفاتيح الحرف الواحد تستخدم رمزها، والمفاتيح المسمّاة تستخدم اسمها المترجم (`Escape`، `Page Up`، `Num Lock`، …).
- مفتاح التعديل المقفل يكشف `aria-pressed`؛ والمفتاح المضغوط لا يكشفه، لأن الاستمرار ليس تبديلًا.
- حقل الإدخال المخفي في التخطيط native هو هدف التركيز الوحيد الذي يستدعي لوحة مفاتيح النظام؛ وهو مخفي بصريًا لكنه يقبل التركيز (`display: none` يرفض التركيز). ويحصل مستخدمو قارئات الشاشة على الزر المسمّى لا على الحقل.
- حدود صريحة: لا مفاتيح ميتة ولا تسلسلات تركيب ولا تخطيطات دولية في شكلَي ergonomic وgaming — ترسل لوحة المفاتيح رموز DOM خام ويقرّر تخطيط الطرف البعيد ما تطبعه.

## المكوّنات ذات الصلة

- [RemoteInputDock](./remote-input-dock.md) — شريط الرصيف الذي يستضيف عادةً لوحة المفاتيح هذه في نافذة منبثقة.
- [VirtualMousePad](./virtual-mouse-pad.md) — نصف المؤشر من سطح التحكم البعيد نفسه.
