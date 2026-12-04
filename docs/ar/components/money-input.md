---
title: MoneyInput حقل مبلغ
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput حقل مبلغ

`HkMoneyInput` حقل مبلغ واعٍ بالعملة نموذجه نص عشري معياري — `""` و`"12"` و`"1.5"` و`"-0.25"`: أرقام ASCII، ونقطة واحدة على الأكثر، بلا فصل مجموعات ولا رمز. والمضيف يملك تلك السلسلة؛ والمكوّن لا يحوّل إلا بينها وبين النص البشري في الصندوق. والتجميع والدقة الثابتة يظهران عند الخروج من الحقل، والنص المعياري يعود عند التركيز، والعنصر لا يُعاد كتابته أبداً تحت المؤشّر أثناء الكتابة.

ولا نظير في Rust لهذا المكوّن؛ فهو خاص بـ Vue.

- والقيمة العادية غير النقدية هي `HkInput` — فليس لها ميزانية دقة ولا رمز ولا رسالة نطاق.
- وميزانية الرموز ("128K" و"1.5M") بمنتقي وحدة هي [HkTokenInput](./token-input.md)؛ وهي تعمل على عدد مطلق لا نص عشري.
- والحقل الذي يمزج نصاً حرفياً بعلامات `{{ token }}` البديلة هو [HkTemplateField](./template-field.md).

## الاستيراد

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

نقطة التكامل هي `modelValue` + `@update:modelValue`: فالمضيف يخزّن السلسلة المعيارية ويكتبها مجدداً. و`min` / `max` إرشاديتان — فالمبلغ خارج النطاق يُبلَّغ عنه بالرسالة المترجمة ولا يُقيَّد أبداً من خلف ظهر المستخدم.

## العملة والدقة

`currency` تزوّد الحقل رمزه (والكود حين لا يكون للعملة رمز)، ودقته الافتراضية (`currency.decimals`)، وتنسيق رسالة النطاق؛ وأغفلها فيكون الحقل رقماً عارياً بخانتين عشريتين. و`maxDecimals` يرفع ميزانية الكسر فوق ميزانية العملة نفسها — حالة السعر لكل مليون — وهو دقتا التنسيق عند الخروج وميزانية التقريب معاً.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

اكتب `1234.5` وغادر الحقل: يصير `$1,234.50`، بينما يبقى النموذج `"1234.5"`. وركّزه مجدداً فيعرض الصندوق النص المعياري القابل للتحرير.

## النطاق والخطأ

مع `min` / `max` ينال المبلغ خارج النطاق الرسالة المترجمة تحت الحقل، و`required` يعلّم التعليق. و`error` يستبدل أي رسالة داخلية برسالة المضيف الخاصة — فيأخذ الصندوق وجه خطئه، ويُصدر حقل الإدخال `aria-invalid="true"`، ويُوصَل سطر التعليق عبر `aria-describedby`.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## الأحجام والتعطيل

ثلاثة ارتفاعات — `sm` و`md` (الافتراضي) و`lg` — عبر خاصية `size`؛ و`disabled` يرمّد الصندوق ويُخرج حقل الإدخال من ترتيب Tab. والسلسلة الفارغة قيمة من الدرجة الأولى ("غير مضبوطة"): لا تُحوَّل أبداً إلى `0`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## إمكانية الوصول

- الـ `label` المرئي موصول بـ `for` / `id` (ويُولَّد معرّف حين لا يمرّر المضيف شيئاً)، فالنقر على التعليق يركّز الحقل، ويعلن قارئ الشاشة الحقل باسمه.
- و`aria-invalid="true"` يتبع حالة الخطأ، وسطر الخطأ المرسوم موصول عبر `aria-describedby`؛ والسطر يحمل كذلك `role="alert"`، فتُعلَن رسالة تظهر بعد الخروج من الحقل.
- والعنصر حقل إدخال نصي عادي بـ `inputmode="decimal"` — أي لوحة أرقام عشرية على اللمس، بينما يبقى `required` و`disabled` سمتين أصليتين.
- ورمز البادئة `aria-hidden`، فالقيمة الميسَّرة هي الرقم لا رمز العملة.

## المكوّنات ذات الصلة

- [HkTokenInput](./token-input.md) — ميزانية رموز بمنتقي وحدة، فوق عدد مطلق.
- [HkTagInput](./tag-input.md) — حقل وسوم قيمته مصفوفة مفاتيح مرتّبة.
- [HkTemplateField](./template-field.md) — محرّر قوالب تعبئة `{{ token }}`.
- [HkTemplateText](./template-text.md) — العرض للقراءة فقط لقالب تعبئة.
