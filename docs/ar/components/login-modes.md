---
title: أوضاع تسجيل الدخول
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# أوضاع تسجيل الدخول

يوفر Hikari تدفق تسجيل دخول واحدًا (`HkLoginFlow`) وثلاثة عناصر حوله تتيح لكل واجهة أمامية من Celestia تركيب واجهة تسجيل الدخول نفسها من مستند سياسة تسجيل الدخول الخاص بالخادم: محوّل اكتشاف، وشاشة تمرير، وصوفوف قنوات قادرة على أن تكون روابط حقيقية.

```mermaid
flowchart LR
  D[مستند سياسة تسجيل الدخول] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[تسجيل الدخول المركزي]
  R -->|callback| C[HkAuthHandoff status=completing]
  C -->|نجاح| O[HkAuthHandoff status=success]
  C -->|فشل| X[HkAuthHandoff status=failed / expired]
```

## الأوضاع الثلاثة

| الوضع | نموذج كلمة المرور | صفوف مقدّمي الخدمة | ما يركّبه المضيف |
| --- | --- | --- | --- |
| `local` | قناة بيانات اعتماد واحدة | كل مدخل من نوع غير `oauth` (حاليًا `passkey`، `custom`) | `HkLoginFlow` بقناة واحدة، دون مجموعة مقاطع |
| `federated` مع `password: true` | قناة بيانات اعتماد واحدة | كل الطرق (`oauth`، `passkey`، `custom`) أسفل النموذج | `HkLoginFlow` بقناة واحدة |
| `federated` مع `password: false` | لا يوجد | كل طريقة تصبح قناة `sso` مستقلة | `HkLoginFlow` بقناة لكل طريقة |
| `relay` | لا يوجد | لا يوجد | **بدون `HkLoginFlow`** — يحوّل `HkAuthHandoff` إلى تسجيل الدخول المركزي |

## محوّل الاكتشاف

`loginDiscovery.ts` مجموعة دوال خالصة: لا تفاعلية، لا نقطة نهاية، لا بناء لعناوين URL. تطابق الأنواع مستند الشبكة حقلًا بحقل (`version`، `mode`، `password`، `methods[]`، `relay`).

```tsx
import {
  hkLoginPlanFromDiscovery, hkRelayEntryHref,
  HkAuthHandoff, HkLoginFlow,
} from "@celestia-island/hikari/vue";

const plan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",          // الافتراضي "cloud"
  credentialsLabel: "Celestia",     // تسمية اختيارية للمقطع
  divider: "طرق أخرى لتسجيل الدخول", // اختياري؛ يُحذف إذا لم يُمرَّر
});
const channel = ref(plan.defaultChannel ?? "");
```

| التصدير | النتيجة |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`؛ في وضع relay تكون `channels` هي `[]` و`defaultChannel` هي `null` |
| `hkRelayEntryHref(doc, returnTo?)` | `null` خارج وضع relay؛ وإلا فعنوان URL للدخول، مع إضافة عنوان العودة فقط إذا كان مسارًا من الأصل نفسه |
| `hkIsSameOriginPath(raw)` | `true` لـ `/x`؛ `false` لـ `//host` و`/` وعناوين URL النسبية أو المطلقة، ولكل مسار يحتوي شرطة مائلة عكسية أو محرف تحكم أو محرف تنسيق يعيد تشكيل العرض (القاعدة نفسها التي يطبّقها kirino على أهداف التنقل) |

تُتجاهل أنواع الطرق غير المعروفة والطرق التي يكون فيها `id` فارغًا — فالمحوّل لا يرمي استثناءً أبدًا بسبب مستند لا يفهمه.

## شاشة التمرير

`HkAuthHandoff` هي شاشة تسجيل الدخول التي ليست نموذجًا: شاشة وضع relay الافتتاحية، وتبادل رد الاتصال، والحالات النهائية. مبنية على `HkAuthScreen` وتستخدم قواعد بطاقة المصادقة (الشعار، العنوان، الوصف).

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting: هدف التنقل
  delayMs={600}
  onRedirect={(href) => allow(href)}  // أرجع false للإلغاء
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| الخاصية | الافتراضي | الأثر |
| --- | --- | --- |
| `status` | مطلوبة | مؤشر دوّار ومنطقة حيّة مهذّبة لـ `redirecting` / `completing`؛ و`role="alert"` لـ `failed` / `expired` |
| `title` / `description` | `undefined` | تتجاوز نص الحالة من `hikari::authHandoff.*`؛ لا وصف افتراضيًا |
| `logoSrc` | `undefined` | بدون شعار |
| `href` | `undefined` | عند تمريره يتنقل المكوّن بعد `delayMs`؛ وإلا يتنقل المضيف عند `redirect` |
| `delayMs` | `0` | مدة عرض الشاشة الافتتاحية قبل التنقل |
| `actions` | `["back"]` لـ `failed` / `expired`، و`[]` لغيرهما | أزرار مدمجة؛ ويستبدلها مصرف `actions` |

الأحداث: `redirect(href)`، `retry()`، `back()`. المصارف: `header`، `footer` (تُمرَّر إلى `HkAuthScreen`)، `actions`.

## رموز أخطاء تسجيل الدخول

كل واجهة أمامية تُتمّ جولة OAuth / OIDC تستقبل رمز خطأ على الشبكة — إمّا من المزوّد (`access_denied`، `invalid_scope`، …) وإمّا من relay نفسه (`unlinked`، `already_linked`، …). يوفّر hikari جدولًا واحدًا لكليهما، فيقرأ المستخدم جملة من نوع واحد أياً كانت الطبقة التي أنتجت الفشل:

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // reads `error`, then `oauth_error`
const text = oauthErrorText(code, t);                           // a sentence, in the app's locale
```

| التصدير | النتيجة |
| --- | --- |
| `OAUTH_ERROR_CODES` | مجموعة RFC 6749 §4.1.2.1: `invalid_request`، `unauthorized_client`، `access_denied`، `unsupported_response_type`، `invalid_scope`، `server_error`، `temporarily_unavailable` |
| `OIDC_ERROR_CODES` | الإضافات من OpenID Connect Core §3.1.2.6: `login_required`، `consent_required`، `interaction_required`، `account_selection_required`، `registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | مجموعة RFC 6749 §5.2 التي يمرّرها relay من تبادل الرموز الذي يُجريه على جانب الخادم: `invalid_client`، `invalid_grant`، `unsupported_grant_type` |
| `JAR_ERROR_CODES` | مجموعة RFC 9101 §7 لكائنات الطلب الموقَّعة — أربعة بالضبط، وهي كل ما يعرّفه ذلك القسم: `invalid_request_uri`، `invalid_request_object`، `request_not_supported`، `request_uri_not_supported` |
| `BEARER_ERROR_CODES` | مجموعة RFC 6750 التي يعيدها مورد محميّ برمز bearer أثناء التسليم: `invalid_token`، `insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc` — صيغة OpenID Connect لـ `request_not_supported` من RFC 9101. كلاهما في الجدول؛ وصيغة OIDC مسبوقة بنطاق أسماء لأن عائلة `hikari::oauthError.*` لا يمكنها الاحتفاظ بالمفتاح نفسه مرتين |
| `HIKARI_HANDOFF_ERROR_CODES` | أسباب التسليم الخاصة بالعائلة نفسها — **كل** مفردات الشبكة التي تكتبها الجهة الخلفية لـ ayane في `?oauth_error=`: `denied`، `state`، `code`، `binding`، `mismatch_provider`، `token`، `identity`، `unreachable`، `unlinked`، `already_linked`، `link_failed`، `store`، `unconfigured`، `unknown_provider`، `not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | اتحاد كل ما سبق — 37 رمزًا، بلا تكرارات |
| `oauthErrorText(code, t?)` | الجملة المقروءة؛ بالإنجليزية إذا لم يُمرَّر مترجم. الصيغ الركيكة الواردة من الشبكة (`" access_denied "`، `"Access_Denied"`) تُطبَّع إلى رمزها |
| `oauthErrorLine(code, t?)` | الجملة نفسها التي تعيدها `oauthErrorText` (اسم بديل — الصيغة الخام متاحة من `oauthErrorCodeLabel` للمضيفين الذين يريدون تسجيلها في السجلات) |
| `oauthErrorKey(code)` | مفتاح `hikari::oauthError.*` الكامن خلف الجملة |
| `oauthErrorCodeLabel(code)` | الرمز الخام كما ينبغي أن تطبعه الشاشة (فارغ عند `""` / `null` / `undefined`) |
| `oauthErrorCodeFromQuery(query)` | الرمز من عنوان URL لرد الاتصال: `error` أولًا، ثم `oauth_error` |

سبب وجود المجموعات الثلاث من RFC وراء إعادة التوجيه هو أن relay على جانب الخادم **يمرّرها**: فهو يجري تبادل الرمز بنفسه، ولذا لا يصل جواب المزوّد §5.2 إلى المتصفح أبدًا على هيئة إعادة توجيه — بل يعيد relay إصداره في حقل `error` الخاص به. والشيء نفسه ينطبق على رفض JAR (§9101) وعلى نداء محميّ برمز bearer يجري أثناء التسليم (§6750). فالرمز الذي يصل بهذه الطريقة قيمة حقيقية من الشبكة، لا غرابة من الخادم، ومن ثم تُقرأ المجموعات الثلاث كلها كجمل لا كـ«خطأ غير معروف في تسجيل الدخول».

لكل رمز جملته الخاصة في اللغات الإحدى عشرة كلها. **الرمز غير المعروف يُعالَج بصيغة fail-open، لكنه لا يُبتلع**: تُعرض الجملة العامة *مع الإبقاء على الرمز* — «خطأ غير معروف في تسجيل الدخول (xyz123)» — لأن بلاغ الدعم الذي يكرر الرمز قابل للتشخيص، أما البلاغ الذي يقول «حدث فشل» فليس كذلك. لا تتضمن أي جملة العنصر النائب `{code}`: الرمز تُلحقه الدالة نفسها، لذا يعمل هذا مع `t()` الخاص بـ hikari الذي لا يُجري استيفاءً للمتغيرات. اعرضها على شاشة التمرير بتمريرها بوصفها `description`:

```tsx
import { HkAuthHandoff, oauthErrorCodeFromQuery, oauthErrorLine, useI18n } from "@celestia-island/hikari";

export default () => {
  const { t } = useI18n();
  const code = oauthErrorCodeFromQuery(window.location.search);
  return (
    <HkAuthHandoff
      status="failed"
      description={oauthErrorLine(code, t)}
      onBack={() => { window.location.assign("/login"); }}
    />
  );
};
```

حين لا يعرف الجدول رمزًا ما، أبلغ عن القيمة الخام من `oauthErrorCodeLabel(code)` (أو أرسل `code` إلى أداة الإبلاغ عن الأخطاء لديك) — فهذا هو النصف الذي لا تستطيع الجملة العامة توفيره.

## صفوف الروابط

يمكن لـ `HkAuthChannelListEntry` — ولـ `HkLoginSsoChannel` التي تمرّرها — أن تحمل `href`. عندها يُعرض الصف كـ `<a href>` حقيقية: النقر بالزر الأوسط وCtrl-نقر يعملان وترى برامج الزحف الهدف. لا يزال `select(key)` (أو `sso-click`) يُطلق أولًا ولا يُمنع التنقل أبدًا. الرابط المعطّل لا يحمل `href`، ويُتخطّى مثل الزر المعطّل، ويحمل `aria-disabled="true"`. بدون `href` يبقى الصف `<button type="button">` كما كان من قبل.

## مسؤوليات المضيف

- تحقّق من مستند سياسة تسجيل الدخول على الخادم؛ فـ Hikari يثق بما يُمرَّر إليه.
- في وضع relay لا تركّب `HkLoginFlow` — تركّب `HkAuthHandoff`.
- لا تمرّر سوى مسارات من الأصل نفسه كعنوان عودة؛ استخدم `hkIsSameOriginPath` أو قائمة السماح الخاصة بك.
- يجب أن تكون قيم `href` للصفوف مسارات من نفس الأصل أيضًا (يُتحقق من المستند على الخادم)؛ ولا يفحصها hikari.

## الصف المضمَّن لمزوّد الهوية المركزي

لا يملك مزوّد الهوية المركزي (`provider: "erp"` في مستند سياسة تسجيل الدخول) اسمًا أو أيقونة خاصة به على مستوى البروتوكول، فكان كل مضيف يبتكر ما يخصّه: إمّا `erp` عاريةً في الصف، أو «Celestia ID» مكتوبة يدويًا دون أيقونة. يوفّر hikari الآن هذين الافتراضيين معًا:

- **الاسم** — `hkCentralAuthName()`، أو العبارة التي كنت ستكتبها يدويًا `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)` (المفتاح `hikari::loginFlow.providerCelestiaAuth` متوفّر في اللغات الإحدى عشرة كلها). فضّل `hkCentralAuthName()`: فهي تقرأ سياق اللغة الخاص بـ hikari، فيبقى الاسم مترجمًا حتى في مضيف لا يدمج مفاتيح `hikari::` في كتالوجه. استدعها داخل دالة العرض أو داخل `computed`، لا على مستوى الوحدة.
- **الأيقونة** — `hkCentralAuthMarkSrc`، وهي data URI بصيغة WebP بحجم 64×64 مضمّنة. اعرضها بحجم 16×16؛ فالمصدر يحمل الهامش الذي يجعلها بالحجم البصري نفسه للرموز المجاورة.

تبقى إعدادات المشغّل هي الأولى دائمًا: لا يُستبدل `label` أو `icon` للمزوّد إذا حُدِّدا في إعدادات النشر. لا يُستخدم الاسم المضمَّن إلا حين ينحدر التسمية إلى المعرّف نفسه (`hkProviderLabelIsId`)، ولا تُستخدم الأيقونة المضمَّنة إلا حين لا يرسل الخادم أيقونة. أمّا النشر الذي لا يضبط هذا المزوّد فلا يتغيّر فيه شيء — فالافتراضي عند الاستضافة الذاتية يظل اسم المستخدم وكلمة المرور المحليين.

وثمّة قاعدة عرض إضافية نابعة من تسليم الجلسة (hand-off): قناة إعادة التوجيه (sso) لا تملك عادةً خطوة ثانية، لذا فإن تمرير `step="verify"` فيها يعرض متن الحساب كإجراء احتياطي. أمّا إذا وصلت إلى المضيف قائمة عوامل التحقق عبر تسليم OAuth ومرّرها في `verifyFactors`، فإن قناة sso تعرض خطوة التحقق شأنها شأن قناة بيانات الاعتماد — وإلا وقع النشر الذي يعتمد «SSO فقط» مع MFA في طريق مسدود.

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
