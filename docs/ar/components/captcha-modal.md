---
title: حوار التحقّق
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal حوار التحقّق

`HkCaptchaModal` هو المضيف الحواري لـ [CaptchaWidget](./captcha-widget.md): إطار [Modal](./modal.md) يُفتح عند الطلب — عادةً عند الإرسال — ويرسم أداة المزوّد بسطر توجيه، ويمرّر رمز التحقّق، ويُغلق نفسه عندما يُبلِّغ المزوّد بخطأ ليتمكّن المستدعي من إظهار رسالته.

و`CaptchaModal` هو نظير Rust: الإطار نفسه والتوجيه نفسه، مع تحدٍّ يوفّره المضيف.

- استخدم الحوار عندما يجب أن يقاطع الفحص تدفّقاً في لحظة واحدة (إرسال، أو "continue" في نموذج مملوء أصلاً) بدل أن يشغل مساحة في النموذج.
- واستخدم الأداة السطرية عندما يكون التحقّق جزءاً من تخطيط النموذج نفسه ويجب أن يراه الزائر مبكراً.
- والعرض الافتراضي `30rem` — درجة أضيق من الإطار الافتراضي `32rem`، فيجلس التحدّي في بطاقة أضيق.

## الاستيراد

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` دالة عادية، `CaptchaModal(CaptchaModalProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `CaptchaModal { … }`. والإطار الذي ترسمه هو `feedback::Modal` المنعكس أصلاً، فترميزه وترميز إطار Vue يتشاركان أصناف `hk-modal*`.

## الفتح والإغلاق والتوجيه

`modelValue` (في Vue) / `open` (في Rust) هي الحالة الوحيدة، وهي متحكَّم بها: فالحوار لا يفتح نفسه أبداً. وترسم Vue الأداة الداخلية فقط ما دامت `modelValue` صحيحة؛ ويعيد إطار Rust vnode فارغاً كاملاً عندما تكون `open` خاطئة. ويُطلب الإغلاق بطريقة واحدة — ✕، أو ضغطة على التراكب، أو Escape — ويتوقّف المكوّن عند ذلك.

وتعيد Vue إطلاق ذلك الطلب كـ `update:modelValue(false)` وتُغلق **من نفسها** عندما تُبلِّغ الأداة بخطأ، فلا يترك تحدٍّ فاشل حواراً بأداة ميتة على الشاشة. **[D]** أما شكل Rust فيُبلِّغ بكل طلب إغلاق عبر `on_open_change(false)` ولا يُغلق من نفسه أبداً: فبلا مزوّد داخل الأداة لا توجد قناة خطأ يتفاعل معها، فيقرّر المضيف متى فشلت محاولة ويُغلق الإطار بنفسه.

وسطر التوجيه نص ثابت — "Complete the verification below to continue" — وليس خاصية. والعنوان خاصية، لكن عنواناً غير مضبوط ليس السلسلة الفارغة: فهو يرجع إلى "Security check"، وبحث Vue عديم القيمة (nullish)، فعنوان فارغ صريح يبقى فارغاً.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

بمفتاح موقع فارغ ترسم البطاقتان إشعار العنصر النائب داخل الإطار: فالحوار هو الإطار، والأداة ما يستضيفه الإطار، ونمط الأداة الخاص بغياب الإعداد يظهر كما هو. واللقطة القصيرة التي تبدو خاطئة في بطاقة Rust هي **خلل في النسخة المطابقة، لا العقد**: فـ `connect(props, (…).map(…))` داخل كتلة `Modal` تُسقط دالة التمرير من الخصائص وتستبدلها بقيمتها العائدة، فتصل فتحة الابن كـ `Option<Void>` وتُرسم كنص `undefined` حيث ينبغي أن يكون محتوى الإطار.

## ما يمرّره الإطار

تمرّر Vue أربع خصائص إلى الأداة — `siteKey` و`provider` و`scriptUrl` و`attempt` — وتعيد إطلاق حدثها `verify` كما هو. ولا يوجد تمرير لـ `disabled`: فالحوار لا يستطيع تعطيل الأداة، فيمرّ نشر بلا مفتاح بنمط العنصر النائب بدلاً من ذلك.

وشكل Rust يمرّر مفردات التحدّي الخاصة بالمضيف بدلاً من ذلك: `challenges` و`attempt` و`state` و`challenge_content` تصل كلها إلى الأداة، و`site_key` / `provider` تركب معها كبيانات. **[D]** و`scriptUrl` ليست جزءاً من سطح Rust، و`verify` / `error` ليستا حدثين هنا — فمسار الجواب من عمل المضيف.

**[D]** ويضيف شكل Rust **فتحة أبناء** لا تملكها Vue: محتوى يُرسم داخل `.s-captcha-modal` بعد التوجيه والأداة. وهناك يذهب حقل الجواب وزر الإرسال، لأن واجهة الجواب في Vue تعيش داخل إطار المزوّد ولا تحتاج قناة. وينشر الإطار أيضاً الحالة البصرية للأداة كـ `data-state` على `.s-captcha-modal`، وهو ما لا تفعله Vue.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## العرض والعنوان والإطار تحته

تأخذ `width` إعدادات الإطار المسبقة (`xs` ‏20rem، و`sm` ‏32rem، و`md` ‏40rem، و`lg` ‏56rem، و`xl` ‏72rem) أو أي قيمة `max-width` في CSS؛ والقيمة الافتراضية `30rem`، ولهذا تكون بطاقة التحقّق أضيق قليلاً من حوار عادي. ويُقيَّد المقدار عند `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))` بواسطة الإطار، وعلى الهواتف يرسو الإطار كورقة سفلية.

**[D]** وكل ما يتركه الإطار للمضيف في Rust يرثه الحوار: لا `<Teleport>`، فالسطح يُرسم في موضعه بـ `position: fixed` ويجب ألا يجلس داخل سلف محوَّل أو محتوى بـ `contain`؛ ولا نطاق z يتجاوز سياق تراكب المضيف؛ ولا فخّ تركيز؛ ولا انتقال خروج، فلا `afterLeave`.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**الخصائص** — `CaptchaModal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

النسخة الثانية في Rust مغلقة ولذلك لا ترسم شيئاً إطلاقاً — وهو ذراع vnode الفارغ في الإطار نفسه، لا ثقباً منسَّقاً. ولا شيء في البطاقة أعلاه قابل للإغلاق في لقطة: فاللقطة لا تُشغّل معالجاً، فالـ ✕ والتراكب يرسمان مسار الطلب الذي يجيب عنه مضيف حيّ.

## إمكانية الوصول

- الإطار `role="dialog"` مع `aria-modal="true"` ويأخذ اسمه الذي يمكن الوصول إليه من العنوان. وحوار تحقّق بعنوان فارغ وبلا رجوع يكون بلا اسم — والرجوع العديم القيمة إلى "Security check" هو ما يمنع ذلك من الحدوث بالمصادفة.
- وتُشغّل Vue فخّ تركيز الحوار: فيبقى Tab داخل الإطار، وينتقل التركيز إليه عند الفتح ويعود إلى الفاتح عند الإغلاق. أما إطار Rust فيشحن سمات ARIA و`tabindex="-1"` لكن بلا فخّ وبلا إدارة تركيز، فيضع مضيف Rust التركيز ويستعيده بنفسه.
- وEscape يبلغ الإطار فقط ما دامت `closable` (الافتراضية) صحيحة. وفي Vue يُقرأ المفتاح عند الجذر ويخضع لعنصر تحكم متداخل استدعى `preventDefault` أصلاً؛ وفي Rust، بلا فخّ، لا يُرى إلا والتركيز داخل الحوار.
- ولأن المزوّدين يرسمون داخل إطارهم الخاص، فمسار لوحة المفاتيح الداخلي للتحدّي يخصّ Cloudflare أو Google. ولا يضيف الحوار ولا الأداة علامة معمارية أو تسمية حوله.
- والإغلاق التلقائي عند الخطأ صامت: فلا شيء يُعلن أن الحوار ذهب. والمضيف الذي يحتاج رسالة إخفاق مسموعة يرسم منطقته الحيّة الخاصة بعد الإغلاق.
- وفتحة الأبناء في Rust هي حيث يعيش حقل الجواب، وهذا الحقل هو مدخل التحقّق الوحيد الذي تبلغه لوحة المفاتيح في شكل Rust — فأعطه `<label>` حقيقياً، لا عنصراً نائباً.

## المكوّنات ذات الصلة

- [CaptchaWidget](./captcha-widget.md) — الأداة التي يستضيفها هذا الحوار، والبديل السطري.
- [Modal](./modal.md) — الإطار تحته، بعرضه وتباعده وعقد إغلاقه.
- [AuthSubmitButton](./auth-submit-button.md) — عنصر الإرسال الذي يفتح هذا الحوار عند الإرسال.
