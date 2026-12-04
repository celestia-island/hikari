---
title: QrCode رمز QR
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode رمز QR

`HkQrCode` يرسم رمز QR قابلاً للمسح من حمولة حرة — عادةً URI من نوع `otpauth://` لتسجيل عاملَيْن. والرمز دائماً وحدات داكنة على بطاقة بيضاء، مستقلاً عن سمة التطبيق، فيبقى قابلاً للمسح في النمط الداكن؛ والحمولة الفارغة أو البيضاء وحدها لا ترسم رمزاً إطلاقاً.

- والحمولة تُرمَّز بنمط البايت باختيار إصدار تلقائي (1–40) ومستوى تصحيح الخطأ الذي تمرّره، فسلسلة أطول ببساطة تصنع رمزاً أكثف.
- والكود لمرة واحدة الذي يكتبه المستخدم عمل [HkOtpInput](./otp-input.md)؛ ورمز QR لتسليم السر إلى جهاز آخر.
- ورابط إعداد قابل للنسخ هو [HkCopyBadge](./copy-badge.md)؛ ورمز QR هو توأم تلك السلسلة القابل للمسح.

## الاستيراد

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

يرمّز الشكلان المصفوفة نفسها من نفس المُرمِّز المنسوخ، فالرمز الذي يرسمه أحدهما متطابق بايتاً بوحدات مع الرمز الذي يرسمه الآخر. وشكل Vue يعيد الترميز في `watch`؛ وشكل Rust يعيد الترميز في كل عرض — وهو العقد الملاحَظ نفسه لمضيف يمرّر القيمة.

## الحمولة والحجم

`value` الحمولة؛ و`size` المربّع المرسوم ببكسلات CSS (168 افتراضياً) و`margin` المنطقة الهادئة بالوحدات (2 افتراضياً). وأبقِ المنطقة الهادئة وحدتين على الأقل إن لم تكن البطاقة بيضاء — فالماسحات تحتاج الحدّ الفاتح لتجد الرمز.

وسياج Vue أدناه يرسم المصفوفة؛ وسياج Rust يرسم الحمولة نفسها كشبكة SVG.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```

## تصحيح الخطأ

`level` تقايض الكثافة بالمتانة: `L` (~7% قابل للاستعادة)، و`M` (الافتراضية، ~15%)، و`Q` (~25%) و`H` (~30%). فرصز مطبوع على سطح سيُخدَش أو يُصوَّر بزاوية يريد `Q` أو `H`؛ ورمز نظيف على الشاشة يكفيه `M`. والحمولة تحدّد الإصدار، فمستوى أعلى على السلسلة نفسها يجعل المربّع نفسه أكثف.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```

## الأحبار والانعكاس والتسمية

يرسم `colorDark` و`colorLight` الوحدات؛ ويبدّلهما `inverse` لاستخدام متقدّم ببطاقة داكنة — لكن رمزاً فاتحاً على داكن أصعب على كثير من كاميرات الهاتف في التثبيت عليه، فالبطاقة الفاتحة الافتراضية تبقى خيار التباين العالي. ويرسم `label` تعليقاً تحت الرمز **و** يصير اسمه الذي يمكن الوصول إليه؛ وبلا تسمية يرجع الاسم إلى "QR code" المترجمة.

ويُصدر نظير Rust SVG بدل رسم لوحة (فلا عملية لوحة لديه): شبكة الوحدات نفسها، وصنف `hk-qr-canvas` نفسه، والبطاقة نفسها. والحمولة الفائضة ترسم البطاقة الفاتحة بلا وحدات في الشكلين.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `QrCode`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->

## إمكانية الوصول

- الرمز صورة باسم: `role="img"` مع `aria-label`، وهي `label` عند إعطائها و"QR code" المترجمة في غير ذلك. واسم "QR code" عارٍ لا يقول لمستخدم قارئ الشاشة شيئاً عمّا يُمسح — فمرّر `label` كلما كان للحمولة غرض يخصّ البشر.
- والتعليق نص مرئي، لا بديلاً عن الاسم: فالتقنيات المساعِدة تقرأ الاسم، والمبصرون يقرأون التعليق.
- ولا شيء في البطاقة قابل للتركيز ولا يُطلق حدث؛ فرمز QR سطح ساكن.
- والبطاقة الفاتحة مقصودة لا زخرفية: فالنمط الداكن يجب ألا يعيد تلوين الوحدات، لأن رمزاً منخفض التباين أو معكوساً يفشل في المسح. فتحقّق من تباين أزواج `colorDark` / `colorLight` المخصّصة قبل شحنها.

## المكوّنات ذات الصلة

- [HkCopyBadge](./copy-badge.md) — النسخة النصية القابلة للنسخ من رمز التسجيل نفسه.
- [HkOtpInput](./otp-input.md) — حقل الكود المكتوب لمرة واحدة، والنصف الآخر من تدفّق عاملَيْن.
- [Comment](./comment.md) — كتلة التعليق، عندما يُشارك هدف مسح في ملاحظة مسلسلة.
