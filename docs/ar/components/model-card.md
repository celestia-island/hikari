---
title: بطاقة نموذج
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard بطاقة نموذج

`HkModelCard` البطاقة الكثيفة لنموذج في شبكة نماذج مجمّعة بحسب المستوى. وهي قوقعة عرض بأربعة مسارات: مسار هوية رائد (فتحة `title`)، ومسار إجراءات اختياري (`actions`)، وتعليق اختياري (`caption`، وهو عادةً أي مزوّد جاءت منه بطاقة مدمجة) وتذييل اختياري (`footer`، تلميحات الاستعمال والقدرات). ومستوى القدرة يركب البطاقة كشريط رائد مُضمَّن بأحد ثلاثة ألوان؛ وهو الشيء الوحيد الذي تفسّره البطاقة.

- اطلبها حين تُعرض قائمة نماذج شبكةً ويحمل كل مدخل عناصر تحكّمه الخاصة — والمفتاح التشغيلي هو المثال المتعارف عليه. والبطاقة تبقى بعيداً عن الطريق: فهي تملك الإطار واللكنة والتحويم، لا المحتوى.
- و`disabled` يُعتّم البطاقة ويُسقِط اللكنة لكنه **يُبقي عناصر التحكّم قابلة للتشغيل عن قصد**، لأن المفتاح التشغيلي داخل البطاقة هو بالضبط ما يلغي تعطيلها. وهو ليس `pointer-events: none`.
- والنموذج الذي له صفحة تفاصيل كاملة خاصة به هو [PageHeader](./page-header.md) زائد أي جسم تملكه تلك الصفحة؛ ونصيب نموذج واحد من الاستعمال هو [GaugeRing](./gauge-ring.md).

## الاستيراد

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` **بلا نظير في Rust** — ابحث في الـ crate عن دالة `ModelCard` فلن تجد شيئاً — فالأقسام الثلاثة أدناه سياجات TSX وحدها.

## شريط المستوى والمسارات الأربعة

`tier` واحد من `deep` و`normal` و`basic` ولا يقود إلا `--hk-model-card-accent`، الشريط المُضمَّن بسماكة 2px على طول الحافة الرائدة: primary وsuccess وغسلة مكتومة 45%. وأغفله فلا يُرسم أي شريط إطلاقاً — فالبطاقة بلا مستوى حالة مشروعة لا قيمة ناقصة. ومعيار القبول على جانب القائمة شأن المضيف (فقائمة `HkUsageFlow` مثلاً شكل مختلف تماماً).

والمسارات كلها فتحات، وكل واحد منها يغيب حين لا يرسم شيئاً: `actions` يمين العنوان، و`caption` تحت الصف الأعلى، و`footer` في الأسفل. فبطاقة بعنوان وحده بطاقة بعنوان وحده — لا نطاق فارغ.

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## معطَّلة وقابلة للتحويم وتفاعلية

ثلاث رايات تغيّر ما *تبدو عليه* البطاقة وواحدة تغيّر ما *تدّعيه*:

- `hoverable` (الافتراضي `true`) هو تغيّر لون الحد عند التحويم وحده. فالبطاقة لا تتحوّل أبداً، فتحويم لا يزحزح جاراً ولا يعيد تدفّق الشبكة — وذلك قرار منتج مسجَّل، لا سهو.
- و`disabled` يُعتّم البطاقة (`opacity: 0.5`)، ويُزيل اللكنة، ويمسح `data-hoverable` و`data-interactive` كليهما — لكنه يترك المؤشّرات وشأنها.
- و`interactive` يضيف العرض القابل للنقر: `cursor: pointer` و`user-select: none` وحدّ `:focus-visible`. وهو **لا** يضيف دوراً ولا tabindex ولا معالجة مفاتيح — فالبطاقة تبقى `div`، فالبطاقة التفاعلية لا تكون قابلة للبلوغ والتشغيل إلا إذا وصلها المضيف.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## حدث النقر، ولماذا `interactive` عرض وحده

`HkModelCard` يعلن مُطلقاً واحداً بالضبط، `click`، وهو يُطلق عند **كل** ضغطة سواء ضُبط `interactive` أو لم يُضبط — فالراية لا تغيّر إلا المؤشّر وسلوك التحديد وحلقة التركيز. والحدث يحمل `MouseEvent` الخام، فيحتفظ المضيف الذي يدوّر الحالة عند النقر بالدلالات (وتوصيل إمكانية الوصول) في جانبه.

وهذا مذكور في توثيق الخاصية نفسها ويستحق الأخذ به حرفياً: بطاقة `interactive` بلا دور ليست زراً. والأشكال الآمنة: (أ) ضع عنصر تحكّم حقيقياً في فتحة `actions` واترك `interactive` مطفأة، أو (ب) أعطِ المضيف المحيط زراً حقيقياً واترك البطاقة زخرفة. ولا تستعمل `interactive` بديلاً عن أي منهما.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

البطاقة المضغوطة والزر أعلاه يضبطان `ref` نفسه؛ والزر وحده قابل للتشغيل بلوحة المفاتيح. وذلك برهان الراية الصادق: `interactive` يمنحك المؤشّر والحلقة، وعنصر التحكّم الحقيقي يمنحك التفاعل.

## إمكانية الوصول

- البطاقة ترسم `div` بلا دور ولا اسم ولا tabindex في كل وضع، بما فيه `interactive`. ولا يُعلَن عنها شيء يتجاوز النص في فتحاتها.
- و`data-interactive` يُطلق حدّ `:focus-visible`، لكن لا مسار كود يركّز البطاقة يوماً — فالحدّ لا يظهر إلا إذا جعل المضيف العنصر قابلاً للتركيز بنفسه.
- و`disabled` حالة بصرية (`data-disabled` وتعتيم بلا لكنة)؛ وهي لا تضع `aria-disabled` على أي شيء، فالتقنية المساعِدة لا تعلم أن النموذج مغلق. والتعليق المرئي ينبغي أن يقول ذلك بالكلمات ("paused") وللسبب نفسه.
- وشريط المستوى هو الفرق الوحيد بين `deep` و`normal` و`basic` — قناة لونية وحدها. أبرِز المستوى نصاً في فتحة ما حين يكون التمييز حاملاً للمعنى.
- ومعالج النقر في البطاقة يُطلق على السطح كله، فالمضيف الذي يضع `<button>` حقيقياً في فتحة `actions` يحصل على هدفَي إصابة متراكبين؛ فأوقف الانتشار في الزر أو أغفل `interactive`.

## المكوّنات ذات الصلة

- [GaugeRing](./gauge-ring.md) — الرقم الخاص بالنموذج الذي ينتمي بجانب قائمة من هذه البطاقات، حين يكون السؤال "كم من الحصة" هو ما يلمّح إليه تذييل البطاقة.
