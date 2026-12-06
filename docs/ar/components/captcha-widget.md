---
title: أداة التحقّق الصامت
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget أداة التحقّق الصامت

`HkCaptchaWidget` هو صندوق التحقّق الصامت المستقل عن المزوّد: فـ `provider` تختار البروتوكول (Cloudflare Turnstile أو Google reCAPTCHA)، و`siteKey` هو مفتاح الموقع، والمكوّن يحمّل سكربت CDN الخاص بالمزوّد كسولاً — مرة واحدة لكل عنوان — ويرسم التحدّي في عنصر مضيفه الخاص، ويُطلق رمز التحقّق عند نجاح التحدّي.

و`CaptchaWidget` هو نظير الصندوق نفسه في Rust، لكنه **عارض خالص**: لا سكربت، ولا iframe، ولا مزوّد. فالتحدّي يوفّره المضيف.

- استخدمه كلما وجب أن يُبوَّب نموذج بتحقّق، وفضّل المضيف الحواري [CaptchaModal](./captcha-modal.md) عندما يجب أن يظهر الفحص عند الإرسال لا سطرياً في النموذج.
- ونمط `siteKey` الفارغة (أو `disabled`) شكل نشر حقيقي، لا حالة منحطّة: فبلا مفتاح ترسم الأداة عنصراً نائباً متقطّعاً يقول إن التحقّق غير مهيَّأ، ولا تُطلق شيئاً. فالنشر يستطيع بالتالي أن يشحن بلا مزوّد تحقّق ويُفعّل واحداً لاحقاً.
- وشكل Rust هو الشكل الذي تختاره عندما يجب أن يجري الفحص بلا CDN مزوّد — مضيف مضمَّن، أو طرفية بلا اتصال، أو waku بلا DOM.

## الاستيراد

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` دالة عادية، `CaptchaWidget(CaptchaWidgetProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `CaptchaWidget { … }` ويجوز حذف كل خاصية. وقيمة `site_key` الافتراضية في Rust هي `""`، وهي نمط العنصر النائب في Vue — فـ `CaptchaWidget {  }` الفارغة ترسم الإشعار، تماماً كـ `<HkCaptchaWidget siteKey="" />`.

## نمط العنصر النائب وبروتوكولا المزوّد

في Vue، تُدخل `siteKey: ""` **أو** `disabled: true` الأداة في نمط العنصر النائب المعطَّل: `div.s-captcha-widget.s-captcha-widget-placeholder` يحمل رمز تحذير درع وإشعار "Verification is not configured for this deployment (no site key provided)". فلا يُحمَّل شيء ولا يُطلَق شيء.

وفي نمط المزوّد يقوم المكوّن بما يلي:

1. يحلّ عنوان السكربت — `scriptUrl` إن وُجد، وإلا عنوان CDN الرسمي للمزوّد (`turnstile` ← `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`، و`recaptcha` ← `https://www.google.com/recaptcha/api.js?render=explicit`)؛
2. يضيف `<script async defer>` له، متقاسماً وعداً واحداً لكل عنوان بين كل النسخ في الصفحة؛
3. يرسم الأداة في `div.s-captcha-widget-host` ويوجّه نداء رمز المزوّد إلى `verify`؛
4. عند فكّ التركيب يحذف أداة المزوّد التي رسمها.

وقيمة `provider` مجهولة — خطأ مطبعي في الإعداد — تُطلق خطأً قبل لمس السكربت، وتصل الرسالة إلى `error` ("no script URL for captcha provider \"…\""). وذلك بالقصد: فإسناد عنوان `undefined` يجعل المتصفح يجلب `<origin>/undefined` ويُبلغ بإخفاق تحميل زائف.

وشكل Rust يحمل `provider` كـ **بيانات وحده**: فهي تستقرّ على `data-provider` ولا تختار شيئاً أبداً، لأن أي سكربت لا يُحمَّل إطلاقاً.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

كلتا البطاقتين ترسمان الإشعار المتقطّع نفسه — النسخة الأولى في Vue لأنها بلا مفتاح موقع، والثانية لأنها معطَّلة — والزوج في Rust لأن `disabled: true` تتغلب على المفتاح هناك أيضاً.

## شكل Rust: تحدٍّ يوفّره المضيف

حيث تركّب Vue إطار المزوّد، يرسم نظير Rust تحدياً يوفّره المضيف:

- `challenges` قائمة من `CaptchaChallenge { glyphs, seed, width, height }`. والمدخل المختار بـ `attempt` (الفهرس `attempt % len`) يُرسم كـ **SVG مكتفٍ بذاته**: أرضية مصبوغة، وأربع خطوط ضجيج مبذورة، وأربع وعشرون نقطة مبذورة، و`<text>` واحد لكل رمز بموضع وحجم ودوران مبذورة. والبذرة الواحدة ترسم الإطار نفسه دائماً، فلا تحتاج الأداة إلى DOM لتُختبر.
- و`challenge_content` فتحة تغلب `challenges` عندما يريد المضيف ترميزه في صندوق المضيف.
- و`attempt` **تدوّر** التحدّي بدل استدعاء إعادة ضبط المزوّد. فرفعها يقدّم الفهرس — وهي نيّة "افرض تحدياً جديداً بعد إرسال فاشل" نفسها، معبَّراً عنها كبيانات.
- و`state` الحالة البصرية المتحكَّم بها — `idle` / `loading` / `verified` / `error` — منشورة كـ `data-state` على الجذر. و`loading` ترسم إضافةً `p.s-captcha-widget-loading`.

ويُقيَّد الصندوق بين 32 و4096 بكسل CSS على كل جانب، فلا يُطوي صفرٌ شارد شيئاً ولا يُفسد مقدار ضخم التخطيط. والقيم الافتراضية 200×60.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

تُظهر النسخة الثانية الدوران الآخر وسطر التحميل؛ فـ `attempt: 1` فيها تختار التحدّي الثاني.

## الرموز وإعادة الضبط وما يتركه الجانبان للمضيف

رموز Vue أحادية الاستعمال: فبعد إرسال فاشل يرفع المضيف `attempt`، الذي يستدعي `reset()` عند المزوّد بمعرّف الأداة التي رسمها. وتغيير `attempt` بينما لا أداة موجودة لا يفعل شيئاً — فلا شيء لإعادة ضبطه.

والنموذج ما زال يبدأ في نمط العنصر النائب، لأن `site_key` الفارغة هي اختبار العنصر النائب على الجانبين — فمضيف Rust يحقن تحدياً فقط مع مفتاح غير فارغ (أي سلسلة ثابتة؛ فالنسخة المطابقة لا ترسله إلى أي مكان).

وشكل Rust بلا رمز إطلاقاً. **[D]** فالحدثان `verify` و`error` ليس لهما مصدر داخل الأداة في Rust، لأن شيئاً داخل الأداة لا يستطيع تشغيل تحدٍّ؛ فهما مسار الإرسال الخاص بالمضيف. وفي الممارسة يسأل مضيف Rust المشغّل عن الجواب في حقله الخاص، ويتحقّق منه مقابل `challenges[attempt % len]`، وينشر النتيجة عائدةً عبر `state` (ومراسلته الخاصة) مع رفع `attempt` لإعادة محاولة. و`scriptUrl` ليست جزءاً من سطح Rust، و`disabled` على جانب Rust تعني فقط "ارسم العنصر النائب" — أما `disabled` في Vue فتوقف رسم المزوّد أيضاً عندما يكون هناك مفتاح.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**الخصائص** — `CaptchaWidget`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

تُظهر النسخة الختامية صنف المضيف يستقرّ على صندوق العنصر النائب نفسه، بعد المُعدِّل.

## إمكانية الوصول

- صندوق العنصر النائب نص عادي بجانب رمز زخرفي: فالإشعار يعلن سبب غياب التحقّق، فلا يُترك مستخدم قارئ الشاشة يتساءل أهو النموذج مكتمل.
- وSVG التحدّي في Rust `role="img"` باسم عام يمكن الوصول إليه ("Verification challenge"). ولا يُكتب الجواب في أي سمة أبداً — فالرموز المرسومة هي التحدّي — فلا تستطيع التقنيات المساعِدة قراءة الحل من الترميز.
- وسطر التحميل نص ثابت داخل الأداة، لا منطقة حيّة: فتحميل سكربت بطيء لا يعلن شيئاً إلا أن يرسم المضيف حالته الخاصة.
- وأداة المزوّد ترسم داخل إطارها الخاص، فمسار لوحة مفاتيحه الداخلي واسمه الذي يمكن الوصول إليه من المزوّد. ولا تحبس المكتبة التركيز داخله ولا تسمّيه.
- والأداة في Rust لا تضيف عنصراً قابلاً للتركيز خاصاً بها: فحقل الجواب للمضيف، وعنصر الإرسال وترتيب تركيزهما كذلك.
- و`state` تدفع `data-state` وحده — النبرة البصرية — ولا تضيف حالة ARIA. والمضيف الذي يجب أن يعلن "verified" / "failed" يفعل ذلك في منطقته الحيّة الخاصة.

## المكوّنات ذات الصلة

- [CaptchaModal](./captcha-modal.md) — المضيف الحواري لهذه الأداة، يُفتح عند الإرسال.
- [AuthSubmitButton](./auth-submit-button.md) — عنصر الإرسال الذي يحصل على رمز تحقّق كجزء من دورة حياة تحدّي المصادقة.
