---
title: تأكيد MFA
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard تأكيد MFA

- ركّبه وحده حين يملك السطح إطاره الخاص، أو مرّر `bare` حين يوجد إطار مضيف بالفعل؛ و[LoginFlow](./login-flow.md) يستخدم الصيغة العارية كي لا تذوب البطاقة من حوله.
- البطاقة تدير عوامل التحقق الثانية التي يعلنها الخادم الخلفي؛ أما العامل الأول فشأن [SignInCard](./sign-in-card.md)، وقائمة مقاصد تسجيل الدخول البديلة هي [AuthChannelList](./auth-channel-list.md).
- وهي متميّزة عن بطاقة الحساب: تُثبت عاملاً، لا اسماً وكلمة مرور أبداً، ولا تحتفظ بمعرفة خاصة بالخادم الخلفي.

## الاستيراد

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

الصيغة في Rust دالة عادية، `MfaVerifyCard(MfaVerifyCardProps { … })`. و`factors` قائمة أنواع معلَنة؛ و`HkMfaFactor` اتحاد `"passkey" | "totp" | "sms" | "password"`، وعلى جانب Rust الفتحات نفسها هي `MfaStep::{Otp, Recovery}`.

## منتقي العامل وحقل الإثبات

`factors` هو السلّم المعلَن. والأنواع المجهولة تُرشَّح، والبطاقة تختار عاملها الابتدائي بترتيب السلّم — passkey، ثم TOTP، ثم SMS، ثم password — فيتصدّر العامل المقاوم للتصيّد كلما وُجد. والقائمة الفارغة ترسم بطاقة بلا منتقٍ لا بطاقة ميتة، و`showFactorPicker={false}` هو الاختيار الصحيح حين يعلن النشر عاملاً واحداً بالضبط: فمنتقٍ بخيار واحد فوق الحقل زخرفة.

و`passkey` يُثبت بسلسلة فارغة (فمراسم WebAuthn شأن المضيف، وهي تبقى في جانب المستهلك)؛ و`totp` و`sms` صفّا رمز من ست خلايا، و`sms` ينال فوق ذلك شكل 3+3 المفصول وإجراء إعادة الإرسال؛ و`password` حقل إدخال نصي، أخيراً عن قصد — خيار الاحتياط، لا الافتراضي المُبرَز أبداً حين يوجد شيء أقوى. والإرسال محجوب حتى يبلغ الإثبات المشذَّب ستة أحرف، والحارس يحجب كذلك ما دام `loading` أو `disabled`.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

منتقي النظير يعرض خطوتيه بتسميتيهما المترجمتين (`Verification code` / `Recovery code`)، مع رمزَي `ClockOutline` و`FileEdit` بديلاً عن `KeyRound` و`FilePenLine` في Vue؛ و`sms` على بطاقة Rust يحمل الفاصل وصف إعادة الإرسال مثل ذراع `sms` في Vue حرفياً. والهيكل أدناه يبيّن كيف تشتق بطاقة Vue نص ترويستها — ولماذا تكون صياغة منتقي العامل جزءاً من العقد:

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

تجاوزات `title` / `subtitle` تغلب النص المشتقَّ حرفياً، وعلى جانب Rust يُستخدم التجاوز الموجود كما هو حتى حين يكون سلسلة فارغة. وصف ترويسة النظير هو صف `AuthCard`، الصف نفسه الذي يرسمه [SignInCard](./sign-in-card.md).

## الأخطاء وإعادة الإرسال وتدفّق الإثباتين

البطاقة **بلا خاصية خطأ خاصة بها**: فعلى جانب Vue سطح الإرشاد الوحيد هو `passkeyRetryHint`، تنبيه تحذيري تحت إجراء passkey (مراسم محدودة النطاق فشلت تدفع نحو مداخل المنتقي الأخرى). والرمز المرفوض على المضيف رسمُه — اكتب الرسالة فوق البطاقة أو في لافتة المضيف الخاصة، ثم استدعِ `clearProof()` المكشوفة في البطاقة كي تبدأ المحاولة التالية من حقل فارغ. و`resending` يستبدل تسمية إعادة الإرسال (في ذراع SMS وحده) بفعل الانشغال.

والحسابات ذات الإثباتين تمرّر `proven`: فيلبس النوع المُثبت علامة النجاح، ويتعذّر إعادة اختياره، وينتقل عنوان البطاقة وعنوانها الفرعي المشتقان إلى صياغة "تحقّق آخر".

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` تختلف الصيغتان في موضع رسم الرفض. فالنظير يملك شريط خطأ: نص المضيف عبر `error` (وهو الذي يغلب) أو رمز الخادم عبر `error_code`، مُسقَطاً على نحو متسامح — `invalid_code` و`invalid-code` و`INVALID_CODE` تسمّي الفشل نفسه — على رمز غير صالح ومنتهٍ ومحدود المعدّل ومقفل وشبكة وملاذ أخير، فلا يكون الرفض صامتاً أبداً. وVue لا يملك شريطاً كهذا؛ فتنبيهه الوحيد هو إرشاد passkey أعلاه.

`[D]` ويختلفان أيضاً في ما تستطيع البطاقة الثانية قوله. فـ Vue يثبّت العامل المُثبت سلفاً بـ `proven`؛ والنظير يصوغ الفكرة نفسها آلةً بخطوتين — فرزم الاسترداد *هو* إثبات الاحتياط — فلا خاصية `proven` فيه، ولا صياغة لخطوة ثانية، ولا علامة نجاح. وتهدئة إعادة الإرسال يقودها المضيف على جانب Rust: فمؤقّت لا وجود له في مكوّن عديم الحالة، فالبطاقة تأخذ `resend_remaining` رقماً محكوماً وتنسّقه وحده (`Resend in 30s`)، والمضيف يطرح منه.

والبطاقة لا تحتفظ **بأي** حالة داخلية على جانب Rust، وهو النصف الآخر من المقايضة. فـ Vue يملك العامل المختار وحقلَي الإثبات ويُخرج `clearProof()` / `focusPassword()` / `selectedFactor()` عبر مرجع المكوّن؛ والنظير يأخذ `step` و`code` و`recovery_code` خصائصَ ويبلّغ عن كل تغيير (`on_step_change` و`on_code_change` و`on_recovery_change`)، فمسح إثبات مرفوض كتابةُ خاصية لا استدعاءُ مرجع، و`autofocus` مُسقَط لغياب عملية التركيز.

## جسم عارٍ داخل إطار مضيف

`bare` يرسم جسم الترقية وحده — المنتقي وشريط الخطأ وحقل الإثبات والإرسال والرجوع — بلا إطار بطاقة ولا ترويسة. و[LoginFlow](./login-flow.md) هو المستهلك الذي يحتاجه: فانتقاله من الحساب إلى التحقق تبديلٌ داخل بطاقة واحدة، فيأتي نص الترويسة من المضيف ويبقى الإطار في موضعه. والجسم يُرسم جزءاً كي يبقى كتلة `.s-auth-form` في المضيف مالكةً إيقاع الأعمدة، و`bare` يُقرأ مرة واحدة عند الإعداد — بدّله بإعادة التركيب.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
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
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**الخصائص** — `MfaVerifyCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

`[D]` لا مفتاح `bare` في النظير: فهو يركّب `AuthCard` دائماً، فتأتي بطاقة Rust في هذا الزوج بترويستها داخل صندوق المضيف بينما لا يفعل جسم Vue ذلك. والاستدعاء الراجع في Rust أعلى الصفحة مرفق لبيان شكل التوصيل — `on_back` يتلقى حدث وحدة — واللقطة التي ينتجها لا تنفّذه أبداً.

`autofocus` يركّز العامل **على المسرح** عند تركيب البطاقة وكلما تغيّر الاختيار: حقل الإثبات في ذراعي الرمز وكلمة المرور، وإجراء passkey في ذراع بلا حقل إطلاقاً. ووجود ذلك سببه أن بطاقة كانت تركّز حقولها النصية وحدها تركت المؤشّر على `<body>` لحساب يستعمل passkey وحده، فلم يجد مضيف يبدّل هذه البطاقة بجسم آخر أين يسلّم التركيز.

## إمكانية الوصول

- المنتقي مجموعة أيقونات بوضع المنزلق: `role="radiogroup"` مع `aria-label` مأخوذ من عنوان البطاقة، وكل مدخل زر `role="radio"` يحمل `aria-checked` و`data-key` و`aria-label` المترجمة — فالرمز زخرفة `aria-hidden`، فتكون التسمية هي الاسم كله.
- وصف الرمز `role="group"` باسم "Verification code" وخلاياه مسمّاة فرادى "Digit 1" … "Digit 6"، والتلميح تحت الصف موصول عبر `aria-describedby` — فيسمع قارئ الشاشة الصف والموضع والتعليمة، بهذا الترتيب.
- وشريط الخطأ `role="alert"`، فيُعلَن الإثبات المرفوض دون تحريك التركيز؛ والرمز داخله زخرفي.
- و`disabled` والحالة الجارية يبلغان حقل الإثبات والإرسال؛ ويبقى المنتقي حيّاً أثناء التحميل في الصيغتين كليهما، فيظل من اختار العامل الخطأ قادراً على التبديل.
- و`autofocus` موجود من أجل مسار لوحة المفاتيح: فبعد تبديل الخطوة يستحوذ الجسم الداخل على المؤشّر (حقل أو إجراء passkey) بدل تركه على `<body>`.
- وذراع passkey يرسم الإجراء بلا حقل نصي؛ واسمه الميسَّر يأتي من تسمية العامل المترجمة لا من الرمز.

## المكوّنات ذات الصلة

- [LoginFlow](./login-flow.md) — اللوح الذي تكون هذه البطاقة جسم الترقية فيه؛ وهو يشتق نص الترويسة ويسلّم السلّم نزولاً.
