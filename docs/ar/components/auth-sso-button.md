---
title: AuthSsoButton زر الدخول الموحّد
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton زر الدخول الموحّد

`HkAuthSsoButton` هو زر تسجيل الدخول بمزوّد واحد لشاشة مصادقة قناتها كلها إعادة توجيه واحدة: رصيف مربّع كبير يحمل علامة المزوّد، واسم المزوّد ظاهراً تحته. والرصيف هو هدف النقر؛ والتسمية تعيش خارجه كي يبقى الهدف مربّعاً نظيفاً ويبقى الاسم مقروءاً عند السكون.

- نموذج تسجيل دخول يرسل إلى خادمه الخلفي يستخدم [HkAuthSubmitButton](./auth-submit-button.md).
- وحين تُعرض عدة مزوّدين، ارسم زراً لكل مزوّد جنباً إلى جنب — فهي مستقلة، لا مجموعة.

## الاستيراد

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

يُشحَن هذا المكوّن في مكتبة Vue وحدها؛ ولا نظير له في Rust.

## علامة تجارية

`label` مطلوبة: فهي التسمية واسم الزر الميسَّر معاً. و`icon` أي عقدة قابلة للرسم — SVG لعلامة، أو `<img>`، أو مكوّن أيقونة. وفي Vue JSX تُكتب سمات SVG بأسلوب الشرطة مع الأحرف الصغيرة (`stroke-width`، لا `strokeWidth`). والزر لا يخاطب خادماً خلفياً أبداً ولا يبني عنوان URL لـ OAuth: فالمستهلك يملك إعادة التوجيه ويتولّى `click`.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## الاحتياط والحالات

بلا `icon` يعرض الرصيف أول حرف من التسمية. و`loading` هي الحالة الخارجية الجارية — بدأت إعادة التوجيه والصفحة تنتظر وصول التنقّل — و`disabled` حارس إضافي؛ وكل واحدة منهما تعطّل الرصيف.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## التفاعل

يُطلق `click` عند الضغط أو عند Enter / Space. والمثال يقلب الرصيف إلى حالته الجارية؛ والمضيف الحقيقي يبدأ إعادة التوجيه في المعالج نفسه.

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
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
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | — |

<!-- api:end -->

## إمكانية الوصول

- الرصيف `<button type="button">` اسمه الميسَّر `label`؛ والأيقونة زخرفة وينبغي أن تحمل `aria-hidden`.
- التسمية تحت الرصيف عقدة نص منفصلة، ليست جزءاً من الزر، فلا يُعلَن الاسم مرتين.
- أثناء `loading` أو `disabled` تُضبط سمة `disabled` الأصلية.

## المكوّنات ذات الصلة

- [HkAuthSubmitButton](./auth-submit-button.md) — عنصر الإرسال في نموذج الاعتماد.
