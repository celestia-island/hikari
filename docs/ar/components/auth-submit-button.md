---
title: AuthSubmitButton زر إرسال المصادقة
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton زر إرسال المصادقة

`HkAuthSubmitButton` هو عنصر الإرسال في نموذج تسجيل دخول أو تسجيل: [Button](./button.md) على مستوى كتلة يدير دورة حياة تحدي المصادقة عن المضيف ويُظهر إلى أي مدى وصل. فالضغطة الواحدة تطلب من الخادم الخلفي تحدياً لإثبات العمل، وتحلّه، وتحصل على رمز كابتشا حين يحتاج التدفّق إلى واحد، ثم تسلّم السياق المجمّع أخيراً إلى `doSubmit`. وأثناء ذلك يُظهر الزر مظهر التحميل — دوّارة بجانب التسمية — ويُعرض الفشل سطر خطأ تحت الزر.

- إرسال نموذج عادي لا يحتاج شيئاً من هذا هو [Button](./button.md) بـ `type="submit"`.
- وإعادة توجيه بمزوّد واحد لها عنصر تحكّمها الخاص، [HkAuthSsoButton](./auth-sso-button.md).

## الاستيراد

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## الحالات

`label` مطلوبة. و`loading` راية الجريان الخاصة بالمضيف؛ و`disabled` يقفل الزر فوق اقفال الانشغال المدمج؛ و`error` يُرسم سطر الخطأ تحت الزر. ويأخذ النظير الـ Rust الخصائص الثلاث نفسها؛ وما لا يأخذه هو دورة الحياة — انظر الملاحظات أدناه.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## الحجم والمتغيّر

بلا `block` يحتفظ الزر بعرضه الطبيعي. و`size` و`variant` هما للزر الأساس، والشكل الـ Rust يقبل مجموعة متغيّرات الزر الكاملة.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## التفاعل

`doSubmit` مطلوبة وهي نهاية دورة الحياة. و`onGetChallenge` تُرجع تحدي إثبات العمل أو `null` لتخطّيه؛ و`solver` يحلّ محل الحالّ المدمج؛ و`onCaptcha` تُرجع رمزاً أو `null`. و`solvingLabel` تحلّ محل التسمية أثناء حلّ التحدي — وافتراضاً تبقى التسمية وتظهر دوّارة بجانبها. وكل ما يرمي يُبلَّغ عبر حدث `error`. والمثال يشغّل الدورة كاملة بتحدٍّ صغير؛ ولقطة Rust لا تستطيع المشاركة، لأن اللقطة لا تشغّل معالجاً أبداً.

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `error` | `string` |

### Rust

**الخصائص** — `AuthSubmitButton`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## ملاحظات

- النظير الـ Rust لا يحتفظ بأي حالة (عقد الحالة في السجل): فـ `solving` خاصية يقلبها المضيف ما دام عمله على التحدي جارياً، والمستدعيات الأربع تنطوي في قصد نقرة واحد، `on_submit`. ومظهر الانشغال مطابق — `loading || solving`.
- في الشكل الـ Rust يكون `label` اختيارية وتعود إلى سلسلة اللغة؛ وفي Vue هي مطلوبة.
- الضغطة الثانية بينما الزر مشغول تُسقَط؛ فهي لا تصفّ جولة أخرى.

## إمكانية الوصول

- يرث الزر سلوك الزر: `<button>` حقيقي، و`aria-busy` وسمة `disabled` الأصلية أثناء الانشغال.
- سطر الخطأ فقرة عادية تحت الزر. اقرأه عبر منطقة حيّة أو اربطه صراحةً (`aria-describedby`) في النموذج المحيط حين يتطلّب التدفّق ذلك.

## المكوّنات ذات الصلة

- [Button](./button.md) — الزر التحتي.
- [HkAuthSsoButton](./auth-sso-button.md) — مشغّل إعادة توجيه بمزوّد واحد.
