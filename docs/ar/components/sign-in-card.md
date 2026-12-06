---
title: بطاقة الدخول
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard بطاقة الدخول

`HkSignInCard` تنتمي إلى [LoginFlow](./login-flow.md): فهي متن بيانات الاعتماد — حقل اسم المستخدم، وحقل كلمة مرور اختياري، وإرسال كتلي — الذي يركّبه التدفّق داخل إطار بطاقته لكل قناة `credentials`. وهي أيضاً بطاقة كاملة بذاتها، فيستطيع حوار إعدادات أو نموذج دعوة أن يطلب اسماً وكلمة مرور دون جلب آلية القنوات معه.

- فركّبها وحدها عندما يملك السطح إطاره؛ ومرّر `bare` عندما يوجد إطار مضيف أصلاً ويجب تبديل المتن وحده — وهكذا بالضبط يستخدمها [LoginFlow](./login-flow.md).
- والبطاقة تجمع القيم وتُطلق نيّة؛ ولا تخاطب خادماً أبداً، فيحفظ كل تطبيق عميل مصادقته ولغة التصميم البصرية تبقى واحدة.
- والعامل الثاني [MfaVerifyCard](./mfa-verify-card.md)؛ وقائمة صف لكل مزوّد [AuthChannelList](./auth-channel-list.md).

## الاستيراد

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

شكل Rust دالة عادية، `SignInCard(SignInCardProps { … })`. والحقلان حاضرين بلا شرط في بنية الخصائص (`title` و`username_type` تحملان افتراضيات)، فالحقل المحذوف افتراضي لا خطأ. والفرق البنيوي الوحيد مفصَّل في القسم الثاني: Vue تحفظ السلسلتين في مراجع، والنظير متحكَّم به كلياً.

## بطاقة الحقلين وبطاقة الحساب أولاً

تقرّر `passwordField` (الافتراضية `true`) وجود حقل كلمة المرور إطلاقاً. وتدفّقات الحساب أولاً تمرّر `false`: فيُ**حذف** الحقل لا يُخفى، فلا يعرض مدير اعتماد حفظ كلمة مرور لا تجمعها البطاقة أبداً. ثم يُطلق `submit` بكلمة مرور فارغة، والدليل الحقيقي يحدث في خطوة المضيف التالية.

وتمتنع البطاقة عن الإرسال وهي منشغلة (`loading` أو `disabled`)، أو باسم مستخدم فارغ، أو — بينما `passwordField` مفعّلة وحدها — بكلمة مرور فارغة. ويُقتطع اسم المستخدم قبل إطلاقه؛ وكلمة المرور تمرّ خاماً. وزر الإرسال يحمل الحارس نفسه الذي يحمله تعبير `disabled`، مع حالة الجريان عبر خاصية `loading` الخاصة به.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` ويختلف الشكلان في مكان السلسلتين. فـ Vue تحفظ `username` و`password` في مراجع محلية، وتبذر الأولى من `initialUsername`، وتُطلق `submit(username, password)`. والنظير **متحكَّم به كلياً**: فالمضيف يملك السلسلتين ويتلقّى كل ضغطة مفتاح عبر `on_username_change` / `on_password_change`، وتصل النيّة كـ `SignInSubmit { username, password }` على `on_submit`. فـ `initialUsername` بلا نظير في Rust — فتمرير القيمة *هو* البذر. وبطاقة لم يُكتب فيها قط ترسم صندوق كلمة مرور فارغاً في الشكلين، وهو ما يُظهره الزوج أعلاه.

## الإكمال التلقائي والعناصر النائبة والترويسة

تُحلّ `usernameAutocomplete` و`passwordAutocomplete` حلاً خالياً: فالرمز الصريح يفوز، وغير المضبوط يمرّ بسياسة الاعتماد وقت التشغيل في hikari — رموز المتصفح المعتادة (`username` / `current-password`) في المتصفح، ورموز الكتم في صدفة المنصة. ومضيف يعرف أفضل يمرّر الرموز بنفسه.

و`usernamePlaceholder` و`submitLabel` وعنصر كلمة المرور النائب ترجع إلى لغات `hikari::signIn.*`، فبطاقة بلا نص مكتوب ما زالت تُقرأ باللغة الحالية. و`usernameType` تبدّل الحقل إلى `"email"` لدخول المعرّفات. و`title` و`subtitle` و`logoSrc` تبني ترويسة الهيكل؛ و`logo` الفتحة التي تغلب `logoSrc`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` عَلَم الجريان عند المضيف: يعطّل **الحقلين** (لا الزر وحده) ويقود مظهر انشغال زر الإرسال. والبطاقة الثانية أعلاه تلك الحالة. `[D]` وحقل كلمة المرور في Vue هو `HkInput variant="password"` — سطح hikari المنقّط بعين الاحتفاظ للكشف — بينما يرسم النظير `Input` العادي بـ `type="password"` أصلي، لأن ذلك السطح بلا نظير في Rust؛ وعقد `name` / `autocomplete` / `placeholder` متطابق.

## متن عارٍ داخل إطار مضيف

`bare` ترسم شظية الاعتماد وحدها — الـ `<form>` مع كتلة التذييل، بأصناف الغلاف نفسها — بلا هيكل بطاقة ولا ترويسة ولا فتحة `top`. وذلك الشكل الذي يركّبه [LoginFlow](./login-flow.md) داخل إطاره المستقر: فتبديل قناة يجب أن يذوّب المتن لا أن يذوّب الهيكل حوله. و`bare` تُقرأ مرة واحدة عند الإعداد، كشكل ثابت: فبدّلها بإعادة التركيب لا بقلب مرجع.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` ولا مفتاح `bare` في النظير، لأنه يؤلّف البطاقة الكاملة دائماً: فمضيف Rust يملك إطاراً خاصاً يركّب الترويسة بنفسه ويدع `SignInCard` ترسم البطاقة داخله، أو يرسم النموذج مباشرةً. والزوج أعلاه يُظهر المقارنة الأمينة — فمتن Vue يجلس داخل ترويسة المضيف، وبطاقة Rust تجلب ترويستها — لا ادّعاء أن شكلي DOM يتطابقان.

وفتحة `top` تُرسم بين ترويسة البطاقة والنموذج، **خارج** الـ `<form>`، فتبويب أو ضغطة SSO داخلها لا يمكن أن ترسل أبداً؛ و`usernameIcon` تتجاوز رمز المستخدم في حقل الاسم، و`footer` تُرسم تحت زر الإرسال. وكلتاهما تُمرَّران إلى الهيكل فقط عندما يمرّرهما المضيف، فلا يظهر نطاق مبطَّن فارغ أبداً.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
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
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `submit` | `string, string` |

### Rust

**الخصائص** — `SignInCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

الفتحتان `Option<Element>` على جانب Rust، ومن هنا غلاف `Some(rsx! { … })`؛ ويمرّر النظير كل واحدة فقط عندما يمرّرها المضيف، فلا يُرسم نطاق مبطَّن فارغ أبداً.

**غرابة في المصدر.** خاصية Vue توثّق `title` كمطلوبة ("Card title (shell mode). Unused in `bare` mode") لكنها تعلنها `default: ""`، والبطاقة المستقلة تمرّرها إلى `HkAuthCard` دائماً — فبطاقة بلا عنوان ترسم `<h1 class="s-auth-title"></h1>` فارغاً بدل أن تفشل. وذلك خلل لا سلوك مدعوم: فمرّر `title` دائماً في نمط الهيكل.

## إمكانية الوصول

- حقلا الاعتماد يعيشان داخل `<form class="s-auth-credentials">` حقيقي معالج إرساله يلغي الافتراضي ويستدعي حارس البطاقة — فضغط Enter في أي حقل وضغط الزر يجريان الفحص نفسه، فلا يمكن للمسارين أن يختلفا.
- والحقلان يحملان سمتي `name` (`signin-username` / `signin-password`) ورموز `autocomplete` صريحة، وهو ما يتيح لمدير كلمات المرور ملأهما صحيحاً؛ وفي نمط الحساب أولاً لا يوجد حقل كلمة المرور إطلاقاً، فلا يُعرض لمدير حقل لا ترسله البطاقة.
- وزر الإرسال `<button>` أصلي اسمه الذي يمكن الوصول إليه تسميته المرئية؛ ولا `aria-label` منفصلة يمكن أن تنحرف عن النص. و`disabled` السمة الأصلية، فحالة الانشغال تُخرجه من ترتيب التبويب — وحالة الجريان تصل أيضاً عبر عرض التحميل الخاص بالزر.
- والترويسة `h1` (عنوان البطاقة) تتبعها فقرة اختيارية؛ وللحقول عناصر نائبة لكن ترويسة الهيكل لا تحمل رابط `aria-labelledby` إليها، فمضيف يرسم بطاقات مصادقة عدة في صفحة ينبغي أن يعطي كل واحدة `title` متمايزاً.
- وفي نمط `bare` تُرسم الشظية بلا ترويسة إطلاقاً؛ والاسم الذي يمكن الوصول إليه للنموذج يعتمد حينها على ترميز المضيف وحده، ولهذا ترسم [LoginFlow](./login-flow.md) الترويسة فوق المتن العاري.

## المكوّنات ذات الصلة

- [LoginFlow](./login-flow.md) — اللوحة التي هذه البطاقة متن بيانات الاعتماد فيها؛ ترسمها في نمط `bare` وتملك تبديل القناة وتبديل التصعيد حولها.
