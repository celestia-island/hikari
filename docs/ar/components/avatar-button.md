---
title: AvatarButton زر الصورة الرمزية
icon: circle-user
component:
  layer: layer1
  group: buttons
  order: 100
  vue: HkAvatarButton
  rust: AvatarButton
---

# AvatarButton زر الصورة الرمزية

`HkAvatarButton` هو مشغّل الصورة الرمزية: زر الحساب الدائري أعلى كل واجهة تطبيق. وهو يملك قواعد الصورة الرمزية المشتركة — الصورة، والاحتياط اللطيف بالحرف حين لا صورة أو حين فشل تحميلها، وبصمة الدائرة 28px — فيرسمه كل وجه بالطريقة نفسها.

- وهو مشغّل، لا قائمة: فالذي يُفتح عند الضغط شأن المضيف. ولترويسة وحدة التحكّم المتعارف عليها التي تحوي واحداً بالفعل، انظر ترويسة الإدارة.
- ولإظهار من ينتمي إليه جزء من المحتوى، دون إجراء، استخدم الصورة الرمزية لا زراً.

## الاستيراد

```tsx
import { HkAvatarButton } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::AvatarButton;
```

في شكل Vue المكوّن هو التصدير المسمّى `HkAvatarButton`؛ وفي شكل Rust الدالة `hikari_components::theme::AvatarButton`، فيبدأ السياج بـ `use` مقيد بنطاق كتلة من أجلها.

## الصورة والحرف والاسم الفارغ

`avatarUrl` الصورة؛ و`username` الحرف المعروض حين تغيب الصورة — أول حرف، بأحرف كبيرة — والنص البديل للصورة. وبلا أي منهما يُظهر الزر `?`. و`label` اسم مشغّل الزر الميسَّر، وينبغي أن يقول ماذا يفتح، لا من هو المستخدم.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={indigo} username="Hikari" label="Account menu" />
    <HkAvatarButton username="Hikari" label="Account menu" />
    <HkAvatarButton label="Sign in" />
  </div>
);
```

```hikari rust
use hikari_components::theme::AvatarButton;
let indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: indigo.to_string(),
            username: "Hikari".to_string(),
            label: Some("Account menu".to_string()),
        }
        AvatarButton { username: "Hikari".to_string(), label: Some("Account menu".to_string()) }
        AvatarButton { label: Some("Sign in".to_string()) }
    }
}
```

## ماذا يفتح

`popup` هي قيمة `aria-haspopup` — `"menu"` لقائمة منسدلة، و`"dialog"` لدرج — و`expanded` هي `aria-expanded`، أي هل تلك القائمة مفتوحة. ومشغّل وضع الدرج لا يحمل حالة توسّع، لأن لا شيء لديه ليعلنه.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded={false} />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Profile drawer" popup="dialog" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{AvatarButton, AvatarButtonPopup};
let teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(true),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(false),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Profile drawer".to_string()),
            popup: Some(AvatarButtonPopup::Dialog),
        }
    }
}
```

## التفاعل

يحمل `click` الـ `MouseEvent` الأصلي. والمثال مبدّل حسابات: كل ضغطة تتقدّم إلى المستخدم التالي، و`avatarUrl` جديد ينال محاولة تحميل جديدة. وتنفتح قائمة صغيرة بجانبه و`expanded` تتبعها.

```hikari tsx
import { ref } from "vue";
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const users = [
  { name: "Hikari", avatar: indigo },
  { name: "Nadiya", avatar: teal },
  { name: "Guest", avatar: "" },
];
const box: CSSProperties = { position: "relative", width: "fit-content" };
const menu: CSSProperties = {
  position: "absolute",
  top: "36px",
  left: 0,
  minWidth: "160px",
  padding: "4px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#ffffff",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
};

export default () => {
  const index = ref(0);
  const open = ref(false);
  const user = () => users[index.value] ?? users[0];
  return (
    <div style={box}>
      <HkAvatarButton
        avatarUrl={user().avatar}
        username={user().name}
        label="Account menu"
        popup="menu"
        expanded={open.value}
        onClick={() => {
          index.value = (index.value + 1) % users.length;
          open.value = !open.value;
        }}
      />
      {open.value ? <div style={menu}>Signed in as {user().name}</div> : null}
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
| `avatarUrl` | `String` | `""` | — |
| `username` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `popup` | <code>String as PropType&lt;"menu" &#124; "dialog" &#124; undefined&gt;</code> | `undefined` | — |
| `expanded` | `Boolean` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**الخصائص** — `AvatarButton`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue `avatarUrl`, default ""). |
| `username` | `String` | `""` | Signed-in name: the fallback letter, and the image's `alt`. |
| `label` | `Option<String>` | `None` | Accessible label for the trigger — what it OPENS, not who it is. |
| `popup` | `Option<AvatarButtonPopup>` | `None` | `aria-haspopup` value (Vue `popup`). |
| `expanded` | `Option<bool>` | `None` | `aria-expanded`; omit for drawer-mode triggers (no open state). |
| `failed` | `bool` | `false` | CONTROLLED failed-load latch (Vue: the internal `avatarFailed` ref). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (the host sets `failed`). |
| `on_click` | `Option<EventHandler<MouseEvent>>` | `None` | Trigger pressed (Vue: the `click` emit, the event verbatim). |

<!-- api:end -->

## ملاحظات

- النظير الـ Rust لا يحتفظ بأي حالة: ففشل تحميل الصورة يُبلَّغ عبر `on_error` ولا يُتذكَّر إلا حين يضبط المضيف الخاصية `failed`؛ ومسحها عند `avatar_url` جديد مهمة المضيف أيضاً.
- تتسرّب السمات الإضافية إلى عنصر الزر في شكل Vue؛ أما شكل Rust فله خصائص مطبوعة النوع فقط.
- الزر لا حجاب تحويم له عن قصد: فما يفتحه قائمة، لا محرّر صورة رمزية.

## إمكانية الوصول

- مرّر `label` دائماً: فهي اسم الزر الميسَّر (`aria-label`)، وينبغي أن تسمّي المقصد — "Account menu"، لا اسم المستخدم.
- اضبط `popup` و`expanded` بحسب ما يُفتح فعلاً؛ فهما ما تعلنه التقنيات المساعدة.
- النص البديل للصورة هو اسم المستخدم؛ واحتياط الحرف لا يحمل نصاً للتقنيات المساعدة أبعد من التسمية.

## المكوّنات ذات الصلة

- [HkAuthSsoButton](./auth-sso-button.md) — رصيف هوية لتسجيل الدخول، لا للمستخدم المسجَّل.
- [HkHoverRevealAction](./hover-reveal-action.md) — يُبقي إجراءات الصف بعيداً عن الأنظار حتى تُطلب.
