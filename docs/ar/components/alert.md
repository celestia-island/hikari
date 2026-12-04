---
title: Alert تنبيه
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert تنبيه

`HkAlert` هو شريط الرسائل الثابت: رمز واحد، وعنوان عريض اختياري، وسطر من نص المتن، مرسومة كلها بحبر واحد من أربعة متغيرات دلالية. يعيش داخل تدفق الصفحة أو البطاقة أو النموذج — لا يطفو، ولا ينتهي تلقائياً، ولا يستحوذ على التركيز.

- كل ما يظهر من تلقاء نفسه، وينزلق من إحدى الزوايا، ويزول وحده هو إشعار عابر، لا تنبيه.
- الإجراء الذي يحتاج إلى قرار قبل أن تُكمل الصفحة مضيَّها مكانه [HkConfirmDialog](./confirm-dialog.md) أو [HkModal](./modal.md)، لا شريط الرسائل.

## الاستيراد

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## المتغيّرات

`variant` هو الحبر ونبرة الإعلان في آنٍ واحد: `error` (الافتراضي)، و`warning`، و`info`، و`success`. ويختار كل متغيّر رمزه أيضاً — مثلثٌ لـ `error` و`warning`، وعلامة معلومات لـ `info`، وعلامة صحّ لـ `success` — فتُقرأ الرسالة قراءة سليمة حتى قبل تسجيل اللون.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## العنوان والأحجام والشريط الممتد

يضيف `title` عنواناً عريضاً فوق المتن. وينقل `size` حجم الخط من `sm` إلى `md` (الافتراضي) ثم `lg`، ويحوّل `banner` الشريط إلى العرض الكامل الذي يلتصق مباشرة أسفل ترويسة الصفحة. ويعيد `padding` ضبط التباعد الداخلي للصندوق بأحد مقاسات الحاوية المشتركة — `none` و`xs` و`sm` و`md` و`lg` — مكتوباً في الخاصية المخصّصة نفسها `--hk-pad` التي تستهلكها كل حاوية، فتكفي ورقة أنماط واحدة للعارضَين. لا يُظهر مثال Rust أدناه سوى درجة الحجم: حقل `padding` موجود في النسخة المطابقة (`Option<HkPad>`)، لكن نوع `HkPad` غير قابل للوصول عبر الاستيرادات الموثّقة `use hikari_components::*` مع الـ prelude، لذا لا يستطيع المثال كتابته — فجوة في إعادة التصدير تستحق الإصلاح في المنبع، لا في هذه الصفحات.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## الإغلاق والمحتوى المخصّص

مع `closable` يحمل الشريط ✕ على حافته الخلفية، وهي التي تُطلق `close`. تُغلق Vue النسخة نفسها عند الضغط — فلا يوجد `v-model`، ومن ثمّ يعني إظهارها مجدداً إعادة تركيبها في موضع الاستدعاء. أما نظير Rust فلا يملك حالة محلية يتوارى خلفها: يواصل العرض ما دامت `visible` مساوية لـ `true`، ويطلق `on_close`، ثم يقلب المضيف `visible` (أو يفكّ تركيب التنبيه) — وهذا هو الشكل الذي يُظهره المرحلة الثانية أدناه.

يستبدل فتحة `icon` (في Rust: خاصية العنصر `icon`) رمزَ المتغيّر، وتستبدل الفتحة الافتراضية (في Rust: `body`) نصَّ `message`.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## إمكانية الوصول

- يحمل العنصر الجذر منطقة حيّة ما لم ترفضها صراحةً: ينشر `error` و`warning` الخاصيتين `role="alert"` مع `aria-live="assertive"`، بينما ينشر `info` و`success` الخاصيتين `role="status"` مع `aria-live="polite"`. ولأن الشريط كله منطقة واحدة، يُعلَن العنوان والمتن معاً.
- لا تعلن المنطقة الحيّة إلا المحتوى المُدرَج أو المُعدَّل بعد تسجيلها؛ أما التنبيه الموجود أصلاً عند التركيب فيُقرَأ بترتيب المستند كنص ثابت. ركّب التنبيه عندما يظهر الشرط، وهذا أيضاً كيف يستخدمه المستهلكون داخل المستودع.
- تُسقِط `ownsLiveRegion={false}` الزوجين `role` / `aria-live` مع الإبقاء على المظهر — وذلك لتنبيه متداخل داخل حاوية تملك المنطقة الحيّة أصلاً. فمن دون هذا الرفض سينطق التنبيه المتداخل مرتين.
- لا تعتمد على اللون وحده أبداً: رمز المتغيّر يحمل المعنى نفسه الذي يحمله الحبر.
- ✕ زر أيقونة قياسي له اسم يمكن الوصول إليه (`hikari::alert.close`، مع الرجوع إلى "Close")، وهو الجزء الوحيد القابل للتركيز في الشريط.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `close` | — |

### Rust

**الخصائص** — `Alert`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## المكوّنات ذات الصلة

- [HkSpinner](./spinner.md) — مؤشر انشغال سطري، بلا رسالة.
- [HkEmptyState](./empty-state.md) — العنصر النائب لمنطقة لا محتوى لها بعد، بما في ذلك متغيّر التحميل فيها.
- [HkLoadingVeil](./loading-veil.md) — الغلاف الحاجب لانتظار يمتدّ عبر تنقّل.
- [Button](./button.md) — الإجراء النصي الذي يشير إليه التنبيه عادةً.
- [HkConfirmDialog](./confirm-dialog.md) — السؤال قبل خطوة لا رجعة فيها.
