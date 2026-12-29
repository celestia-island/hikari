---
title: تدفّق الدخول
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow تدفّق الدخول

- متن بيانات الاعتماد هو [HkSignInCard](./sign-in-card.md)، ويُركَّب في النمط `bare` حتى لا يذوب الإطار والترويسة والتبويبات حين يتغيّر المتن وحده؛
- متن التصعيد هو [HkMfaVerifyCard](./mfa-verify-card.md)، وهو أيضاً في النمط `bare`، ويحمل سلّم العوامل المُعلَن؛
- قنوات `sso` للمزوّد الواحد وللمزوّدين المتعدّدين تُصيّر كلتاهما [HkAuthChannelList](./auth-channel-list.md) — صفّ بعرض كامل لكل وجهة، وأبداً صفوف مكدّسة تحت نموذج.

- استعمله حين يُدخل نشرٌ المستخدمين عبر أكثر من مدخل (حساب سحابي، أو قمع مؤسسة، أو مزوّد OAuth) ويريد البطاقة الموحّدة على مستوى العائلة بدلاً من شاشة دخول لكل تطبيق.
- المكوّن يملك **كل ما هو بصري ولا شيء مما يتعلّق بالخادم**: لا نقطة نهاية، ولا بناء روابط، ولا سياسة عوامل. فالمضيف يحتفظ بعميل مصادقته الخاص ويقود اللوحة بالخصائص والأحداث.
- إن وقفت البطاقة وحدها — حوار إعدادات يعيد طلب كلمة مرور، أو نموذج قبول دعوة — فركّب [HkSignInCard](./sign-in-card.md) بنفسها؛ فالآلية الإضافية في التدفّق لا تسدّد ثمنها إلا بوجود قنوات أو عامل ثانٍ يُرتَّب.

## الاستيراد

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` خاصّ بـ Vue: فـ `packages/components/src` لا تشحن أي نظير `LoginFlow`، فليس للجانب Rust مقابل في هذه الموجة (انظر الملاحظة في آخر الصفحة). و`HkLoginChannel` اتحاد مميّز على `mode`: يأخذ `"credentials"` الحقول المشكّلة على هيئة البطاقة، ويأخذ `"sso"` الحقول المشكّلة على هيئة الصفّ زائد قائمة `providers` اختيارية.

## القنوات ومجموعة المقاطع

قائمة قناة واحدة تُصيّر بطاقة عادية بلا مجموعة مقاطع — فالمقطع الوحيد يُقرأ كمفتاح تبديل معطوب. ومدخلان أو أكثر يُصيّران مجموعة الحبّات فوق المتن، وهي **المبدّل الوحيد**: فكل مدخل غير أساسي قناة قائمة بذاتها، وليس صفّاً تحت النموذج أبداً. والاختيار مضبوط بـ `modelValue`؛ والضغطة تُطلق `update:modelValue` بالمفتاح المضغوط ولا تغيّرها التدفّق بنفسه قط. والمفتاح الذي لا يطابق أي قناة يرتدّ إلى الأولى بدلاً من أن يُصيّر لا شيء.

تأتي تسمية المقطع دائماً من مفردات اللوحة نفسها، ولا من اسم عرض يوفّره الخادم: فعن `label` الصريحة، وإلا فموضع `hikari::loginFlow.channelCloud` / `channelOrg` للمفتاحين التقليديين `cloud` / `org`، وإلا فالمفتاح الخام.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

تُسقَط قناة `credentials` على [HkSignInCard](./sign-in-card.md) حقلاً بحقل: تُمرَّر `usernameType` و`usernamePlaceholder` و`usernameAutocomplete` و`submitLabel` و`passwordField` و`disabled`، ويحمل `account-submit` القيمة `(channel, username, password)`. وقيمة `passwordField` الافتراضية **false** — فالحساب أولاً هو موقف العائلة، ومن ثمّ تجمع البطاقة الافتتاحية اسم الحساب وتُثبَت كلمة المرور في التصعيد كعامل واحد بين العوامل المُعلَنة.

قناة `sso` تُصيّر صفّاً واحداً عبر [HkAuthChannelList](./auth-channel-list.md) وتُطلق `sso-click(channel)`؛ ومع `providers` تُصيّر صفّاً لكل مزوّد بدلاً من ذلك وتُطلق `provider-select(channel, provider)`. والصفّ الذي يحمل `href` رابط حقيقي: فيُطلق الحدث أولاً ولا يُمنَع الانتقال.

## الخطوات ومتن التصعيد

`step` هي حالة سلّم المضيف: تُظهر `"account"` متن القناة، وتبدّل `"verify"` محتوى البطاقة نفسها إلى [HkMfaVerifyCard](./mfa-verify-card.md). والتبديل مفتاحه الخطوة، فتتلاشى اللوحة كلّها — نصّ الترويسة والمتن — تدرّجياً داخل إطار لا يُعاد تركيبه أبداً، وتنتقل ترويسة النصّ إلى مفردات التصعيد (`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`). وتعطى `verifyTitle` / `verifySubtitle` ترويسة جديدة حين تُقرأ `title` / `subtitle` الخاصتان بخطوة الحساب كصفحة دخول متجمّدة.

قناة `credentials` لها دائماً خطوة ثانية. أما قناة `sso` فلا خطوة ثانية لها بالبناء — إذ تُصيّر `step="verify"` متن الحساب كأمان احتياطي **إلا** أن يمرّر المضيف جدول عوامل، وهكذا يتعامل نشر SSO فقط مع تسليم `mfa_pending`. وقبل أن يجيب السلّم مرّر `verifyFactors` فارغة؛ وبعد أن يجيب تُصيّر البطاقة نفسها التصعيد الحقيقي على أي قناة.

`verifyFactors` هي السلّم المُعلَن، و`verifyProven` تثبّت عاملاً مثبتاً من قبل لحساب بإثباتين، و`verifyLoading` / `verifyResending` هما رايتا الانشغال، وتُمرَّر `passkeyRetryHint` / `verifyShowFactorPicker` حرفياً. وتعود الأحداث درجةً واحدة إلى الأعلى: `verify(kind, proof)` و`verify-resend` و`verify-back`. أما `logoSrc` فتغذّي صندوق شعار الترويسة.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

المثالان أعلاه هما جيلا التدفّق. والثاني هو ما يراه المستخدم بعد قبول اسم حسابه: الإطار نفسه، والبطاقة نفسها، وترويسة مختلفة («Verify account»)، ومنتقي العوامل حيث كان نموذج الاعتماد.

## إرسال جارٍ

`loading` هي حالة الانشغال لإرسال الاعتماد وتهبط إلى [HkSignInCard](./sign-in-card.md)، التي تعطّل الحقلين وتقود مظهر الانشغال في زرّ الإرسال — فالتدفّق نفسه لا يُصيّر أي مؤشّر انتظار إضافي. و`initialUsername` بذرة متن الاعتماد وتبقى عبر رحلة الحساب → التحقّق → العودة: فالمتن يُعاد تركيبه حين يعود المستخدم، فيسافر الاسم المكتوب عبر خاصية بدلاً من أن يموت مع المتن. و`initialUsername` على مستوى القناة تغلب بذرة التدفّق، وهذا يتيح لقمع المؤسسة أن يبدأ فارغاً بينما تحتفظ قناة السحابة بالاسم المحفوظ.

لأسباب تتعلّق بالتركيز والتخطيط يُشوّش التدفّق أيضاً الجيل المغادر قبل أي تبديل: فتبديل القناة لا يشوّش إلا المتن المبدَّل (ويحتفظ التبويب المُفعَّل بالتركيز)، وتبديل الخطوة يشوّش اللوحة كلّها، لأن متن التصعيد الداخل يستحوذ على المؤشّر بنفسه بـ `autofocus`.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## تسجيل دخول كامل

مثال التفاعل هو العقد كلّه في موضع واحد: يحتفظ المضيف بالقناة والخطوة وراية الانشغال، وتُبلّغ اللوحة بالنوايا. و`account-submit` حيث ينادي المضيف نقطة نهاية مصادقته الخاصة؛ و`verify` حيث يُثبت العامل ويقرّر المضي. ولا شيء في التدفّق يعرف ما هو الخادم.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

السطح الخارجي الذي يملك الإطار بالفعل — مثل نافذة مضيفة تضع هذا التدفق في متنها — يمرّر `framed={false}`: تحتفظ البطاقة بحدّ العرض والتوسيط والتباعد الداخلي، وتُسقط فقط خلفيتها وحدّها وزواياها وظلّها وحركة الدخول.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

`logo` فتحة (علامة الترويسة)، و`top` و`below` يُصيّران خارج إطار البطاقة نفسه — تنبيه فوقها، وسطر قانوني تحتها — وتُمرَّر `usernameIcon` / `footer` إلى متن الاعتماد فقط حين يمرّرها المضيف، لأن تمريراً غير مشروط سيحجب ارتدادات المتن الخاصة.

**خاصّ بـ Vue.** لا توأم لـ `HkLoginFlow` في Rust: فـ `packages/components/src` لا تحمل `login_flow.rs` ولا `pub fn LoginFlow`، فمركّب مضيف Rust الشاشة نفسها من [SignInCard](./sign-in-card.md) و[MfaVerifyCard](./mfa-verify-card.md) بنفسه — وهما النظيران الموجودان فعلاً. ولهذا يغيب كل زوج أمثلة Rust على هذه الصفحة بحكم الواقع لا بحكم السهو، والسلوك أعلاه يصف تنفيذ Vue وحده.

## إمكانية الوصول

- مجموعة المقاطع هي شريط حبّات HkTabs: `tablist` بتنقّل بمفاتيح الأسهم، ويحتفظ التبويب المُفعَّل بالتركيز عبر تبديل القناة لأن التبديل لا يشوّش إلا المتن.
- البطاقة إطار `<div>` واحد بلا `role` خاص به. فيلقى قارئ الشاشة الترويسة (`h1.s-auth-title`) ثم النموذج أو السلّم — ولا معلم يجمع اللوحة، فالمضيف الذي يحتاج واحداً يلفّ التدفّق بمنطقة مسمّاة خاصة به.
- تبديل الخطوة يشوّش ما كان يحمل التركيز داخل اللوحة، ثم يستحوذ متن التصعيد الداخل على المؤشّر. والحساب الذي يعتمد على passkey فقط لا حقل نصّ فيه، فيركّز التدفّق على إجراء passkey بدلاً من ترك التركيز على `<body>`.
- نصّ الترويسة مشتقّ ولا يُورَث عبر الخطوات أبداً: فعنوان تسجيل دخول متجمّد فوق متن تصعيد هو ما وُجدت مفردات خطوة التحقّق لمنعه. والمضيفون الذين يمنحون اللوحة هويتها يجب أن يمرّروا `verifyTitle` / `verifySubtitle` أيضاً، ليُقرأ الجيلان كمنتج واحد.
- صفوف القنوات عناصر `<a>` حقيقية حين تحمل القناة `href`، فيعمل النقر الأوسط والنقر مع Ctrl والزواحف؛ أما الصفّ المعطَّل فيفقد `href` ويحتفظ بـ `aria-disabled="true"`، لأن المرساة لا يمكن تعطيلها أصلياً.

## المكوّنات ذات الصلة

- [SignInCard](./sign-in-card.md) — متن الاعتماد خلف كل قناة `credentials`، والبطاقة التي تُركّبها هذه اللوحة في النمط `bare`.
