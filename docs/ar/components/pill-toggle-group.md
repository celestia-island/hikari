---
title: PillToggleGroup مجموعة حبّات تبديل
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup مجموعة حبّات تبديل

`HkPillToggleGroup` مسار الحبّات المقسَّم: صف من أزرار تبديل صغيرة يتشارك مظهراً واحداً، وكل حبّة فيه قابلة للتشغيل في الوقت نفسه. وهو نظير متعدد الاختيار لشريط التبويبات — فمؤشر التبويب المنزلق يقول "واحد من هذه"، بينما صبغة الحبّة نفسها تقول "هذه مفعّلة، وقد تكون جاراتها كذلك". فامدد يدك إليه عندما تُبدَّل وجوه قليلة مستقلة معاً: شريط ترشيح، أو مجموعة أعمدة عرض، أو تراكبات عرض.

- والاختيار الواحد من قائمة قصيرة مجموعة [HkRadio](./radio.md)، أو عنصر تحكم مقسَّم؛ والخيارات الخمسة أو أكثر التي يجب أن تفتح قائمة مكانها [HkSelect](./select.md).
- والتشغيل/الإيقاف المستقل الذي يحتاج تسمية مكانه [HkCheckbox](./checkbox.md)؛ والذي هو مفتاح عادي في صف نموذج [HkSwitch](./switch.md).
- والقيمة الواحدة على مسار [HkSlider](./slider.md).

## الاستيراد

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

المجموعة رقيقة بالقصد: فـ `selected` مصدر الحقيقة الوحيد والمكوّن لا يعدّلها أبداً — فالضغط يُبلِّغ بـ `toggle(value)`، وحالتك تكتب المجموعة الجديدة عائدةً. والحبّة البادئة الاختيارية تُبلِّغ بـ `all()` والمضيف يقرّر ما تعنيه: مسح المرشّح، أو اختيار الكل.

## الاختيار وحبّة الكل

`options` القائمة، وكل مدخل `value`، و`label`، و`icon` اختيارياً (مكوّن أو vnode جاهز) و`tone`. و`selected` مجموعة `Set` من القيم المنتقاة؛ والحبّة مفعّلة عندما تكون قيمتها فيها، وحبّة `allLabel` مفعّلة بالضبط عندما لا يُنتقى شيء — وهو ما يحتاجه وجه يعني "بلا قيد". وأغفل `allLabel` فلا تُرسم الحبّة البادئة إطلاقاً.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## النبرات

تقرّر `tone` الصبغة التي تلبسها الحبّة وهي مفعّلة. فأغفلها — أو قل `primary` — للغسيل الأساسي الافتراضي؛ و`success`، و`secondary`، و`warning`، و`error` و`muted` تعيد تلوين الحبّة النشطة وحدها، فيحفظ شريط ترشيح هوية لون كل وجه بينما تتشارك كل الحبّات المظهر نفسه. والحبّة الخاملة تبقى خفيضة أيّاً كانت نبرتها، فيبقى المسار مقروءاً ونصفه مفعّل.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## الشريط القابل للتحريك

المسار سطر واحد يعانق حبّاته ويُحرَّك عندما تفيض: فالعجلة تحرّكه جانبياً (ودرجة عمودية تُترجم إلى المحور الأفقي)، وسحب الفأرة يحريكه، ومسح اللمس يمرّره أصلياً. وعندما يفيض الشريط يرفع علامة `data-h-overflow` لينسّقها المضيف — فالمكوّن نفسه لا يشحن تلاشي حافة. والضغط لا يصير تحريكاً إلا عندما يشرد المؤشر 5px، فالنقرة العادية ما زالت تبدّل — والنقرة التي يتركها التحريك تُبتلع مرة واحدة بالضبط، فالسحب لا يبدّل وجهاً بالمصادفة أبداً. وعلى الهواتف يرتخي المسار عائداً إلى مجموعة تلتفّ، حيث لا حاجة إلى التحريك.

والمسار يعانق حبّاته بدل ملء الممر، فمجموعة من خيارين داخل خلية جدول ضيّقة تؤطّر عرضها بدل صندوق فارغ مؤطَّر. و`disabled` تجعل كل حبّة خاملة، بما فيها حبّة الكل — فمحرر معطَّل لا ينبغي أن يعرض تبديلاً كان مضيفه سيرفضه.

و`renderTrailing` تُلحق عقدتك بعد تسمية الحبّة — نداء واحد لكل حبّة مرسومة، بـ `null` لحبّة الكل و`value` الخيار لما عداها. وتُقيَّم من جديد في كل عرض، فالعقدة تتبع أي حالة يحملها المضيف: سهم اتجاه ترتيب، أو عدد، أو شعار صغير.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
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
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## إمكانية الوصول

- المسار `role="group"` واسمه الذي يمكن الوصول إليه `label` — مطلوبة، لأن مجموعة حبّات بلا تسمية لا تقول شيئاً عمّا تبدّله.
- وكل حبّة `<button type="button">` أصلية وتنشر `aria-pressed`، فتُعلَن حالتها المفعّلة والمطفأة بدل استنتاجها من الصبغة؛ وحبّة الكل تبديل بالمعنى نفسه، مضغوطة ما دام لا شيء منتقى.
- وكل حبّة يُوصل إليها بـ Tab وتُنشَّط بـ Enter أو Space؛ والمسار نفسه لا يأخذ تركيزاً، والتحريك إيماءة مؤشر لا تُخرج حبّة من ترتيب التبويب أبداً.
- والأيقونات إضافات زخرفية إلى التسمية: فاسم الحبّة نصها دائماً، فخيار أيقونة وحده غير قابل للتعبير — فأعطِ كل خيار `label`.
- و`disabled` تضبط سمة `disabled` الأصلية على كل الحبّات، فتخرجها من ترتيب التبويب وتقول للتقنيات المساعِدة إنها غير متاحة.

## المكوّنات ذات الصلة

- [HkCheckbox](./checkbox.md) — منتقيات مستقلة بتسمية لكل منها.
- [HkRadio](./radio.md) — انتقاء واحد من قائمة قصيرة.
- [HkSwitch](./switch.md) — تشغيل/إيقاف واحد في صف نموذج.
- [HkSlider](./slider.md) — قيمة واحدة على مسار متصل.
- [HkSelect](./select.md) — قائمة أطول تفتح سطحاً.
- [HkButton](./button.md) — فعل لا حالة.
