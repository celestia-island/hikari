---
title: Price سعر
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price سعر

`HkPrice` هو ذرّة عرض المبلغ المالي: خانات الوحدة الفرعية لرمز عملة (أو `precision` صريحة)، ولاحقة وحدة اختيارية مثل `/1M`، وتحويل مرجعي اختياري، و`tabular-nums` فيصطفّ عمود من الأرقام رقماً برقم. ولا يخمّن أبداً: فالمبلغ غير المعبَّأ شرطة «—» هادئة باسم يمكن الوصول إليه "Not set"، ولا يُرسم التحويل المرجعي إلا وسعره رقماً محدوداً فوق الصفر.

- لقيمة تتحرّك أمام المستخدم، استخدم [HkRollingNumber](./rolling-number.md)؛ فالسعر رقم ساكن.
- وللمبلغ القابل للتحرير، فالحقل عمل HkMoneyInput لا عمل هذا المكوّن: فـ `HkPrice` بلا حقل إدخال ولا هدف تركيز ولا نموذج.
- ونسبة من المجموع ("8,231 of 20,000") عمل [HkShareBar](./share-bar.md)؛ فالسعر مبلغ واحد لا نسبة.

## الاستيراد

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` كائن عادي — `{ code, symbol?, name?, decimals }` — لا سلسلة رمز: فعدد خانات الوحدة الفرعية هو ما يحدد الدقة الافتراضية، فالمضيف الذي يحمل صف إعدادات أصلاً يمرّره كما هو. و`normalizeCurrency` تشذّب الرمز وترفعه إلى أحرف كبيرة، وتجبر `decimals` على المدى 0..8، وتُسقط `symbol` الفارغة، فالصف نصف المعبَّأ يُرسم بدل أن يُطلق خطأً.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const kwd: HkCurrency = { code: "KWD", symbol: "KD", decimals: 3 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={1234.5} currency={usd} />
    <HkPrice amount={1234.5} currency={jpy} />
    <HkPrice amount={1234.5} currency={kwd} />
    <HkPrice amount={0.00042} currency={usd} unit="/1M" precision={6} />
  </div>
);
```

## المبالغ والدقة

`amount` بالوحدات الرئيسية في `currency` وتُنسَّق بخانات الوحدة الفرعية للعملة إلا أن تتجاوزها `precision` (مقيَّدة عند 0..8). والتجميع `,` كل ثلاثة أرقام صحيحة والفاصل العشري `.` في كل لغة، فالنص المعروض يمرّ ذهاباً وإياباً عبر محلِّل ولا يُقرأ أبداً رقماً مختلفاً. و`unit` لاحقة عادية تُرسم بعد المبلغ.

والرمز زخرفي (`aria-hidden`): فالاسم المنطوق رمز العملة، لأن `$` عارية ملتبسة بين USD وCAD وAUD.

## مبلغ غير مضبوط

`null` و`undefined` والمبالغ غير المحدودة لم تكن سعراً صفرياً أبداً: فهي ترسم شرطة «—» بالاسم الذي يمكن الوصول إليه "Not set"، بحبر هادئ. والمبلغ الصفري مبلغ حقيقي ويُرسم `0.00`.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={null} currency={usd} />
    <HkPrice amount={0} currency={usd} />
  </div>
);
```

## التحويل المرجعي

`reference` هي `{ currency, rate, asOf? }`، حيث `rate` عدد وحدات المرجع التي يشتريها واحد من الوحدات الأساسية، و`asOf` طابع زمني معتم لا يحلّله المكوّن أبداً، منسَّقاً من المضيف. ولا يُرسم التحويل كرقم ثانوي "≈" إلا وسعر التحويل رقماً محدوداً فوق الصفر؛ فسعر غائب أو صفري أو سالب أو `NaN` يرسم المبلغ الأساسي وحده، لأن مبلغاً لا يُحوَّل أبداً بسعر مخمَّن. وسطر التدقيق — "Approximate · 1 USD = 0.92 EUR · As of <date>" — هو التلميح و`title` الأصلية معاً، فيبقى الرقم قابلاً للتدقيق بلا تحويم.

ونطاق المرجع قابل للتركيز (`tabindex=0`) فيفتح التلميح من لوحة المفاتيح كما من المؤشر.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency, HkPriceReference } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const eur: HkCurrency = { code: "EUR", symbol: "€", decimals: 2 };
const reference: HkPriceReference = { currency: eur, rate: 0.92, asOf: "2026-12-03" };
const withoutRate: HkPriceReference = { currency: eur, rate: 0 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={42} currency={usd} reference={reference} />
    <HkPrice amount={42} currency={usd} reference={withoutRate} />
  </div>
);
```

## الشكل والحجم

تختار `variant` الهيكل: `text` (الافتراضية) للنثر وصفوف التفاصيل، و`chip` لحبّة في جدول كثيف؛ و`size` هي `md` (الافتراضية) أو `sm`. وكلتاهما تحفظ الأرقام جدولية ولا يتغيّر إلا المطبوع المحيط.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkPrice amount={12.5} currency={usd} variant="text" size="md" />
    <HkPrice amount={12.5} currency={usd} variant="chip" size="sm" />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## إمكانية الوصول

- الرمز زخرفي (`aria-hidden="true"`)؛ ورمز العملة يُرسم نصاً مخفياً بصرياً داخل النطاق الأساسي، فالقراءة المنطوقة "USD 1,234.50" لا "$1,234.50" الملتبسة.
- والمبلغ غير المضبوط يُعلن "Not set" من span مخفي بصرياً؛ والشرطة نفسها `aria-hidden`.
- ورقم المرجع مسبوق بـ "Approximate" مخفية بصرياً ومتبوع برمز المرجع؛ ودليل التحويل (السعر وطابع الزمن) هو `title` ونص التلميح، فيُوصل إليه بالتحويم والتركيز والنسخ.
- ونطاق المرجع محطة `tabindex="0"` بمخطط `focus-visible`؛ والمبلغ الساكن لا يضيف محطة خاصة به.
- والأرقام `tabular-nums`، فلا يهتزّ العمود عندما تتغيّر القيم.

## المكوّنات ذات الصلة

- [HkRollingNumber](./rolling-number.md) — رقم يتدحرج عندما يتغيّر، للقراءات الحيّة.
- [HkShareBar](./share-bar.md) — شريط النسب لتفصيل "X of Y".
- [HkCopyBadge](./copy-badge.md) — الوسم التفاعلي، عندما يكون الرقم معرّفاً يجب نسخه.
- [Comment](./comment.md) — كتلة التعليق، عندما يكون السعر جزءاً من ملاحظة مسلسلة.
- [HkTag](./tag.md) — حبّة التسمية الثابتة، عندما يكون النص فئة لا رقماً.
