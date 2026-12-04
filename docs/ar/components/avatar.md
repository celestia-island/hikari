---
title: Avatar صورة رمزية
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar صورة رمزية

`HkAvatar` هي حبّة الهوية: سطح مستدير بمقاس ثابت يعرض صورة أو يرجع إلى الحرف الأول من اسم. وهي قواعد الصورة الرمزية الوحيدة في المكتبة — فالبصمة المستديرة، وحبّة الحرف، ومزلاج الصورة الفاشلة تعيش كلها هنا، فيرسم كل سجل وقائمة صفّ وصفحة حساب شخصاً بالطريقة نفسها. فاستخدمها حيثما يُتمثَّل شخص أو مؤسسة دون إجراء مرتبط.

- عندما تكون الصورة الرمزية نفسها مشغّلاً يفتح قائمة، فاستخدم [HkAvatarButton](./avatar-button.md): فهو يركّب هذه الصورة الرمزية نفسها ويضيف دلالات الزر.
- والعدّاد أو النقطة الملوّنة المثبَّتة في زاوية الصورة الرمزية هو [HkCornerBadge](./corner-badge.md)، لا متغيّراً من هذا المكوّن.
- والقطعة القصيرة من البيانات الوصفية التي تسم صفاً واحداً — نوعٌ أو حالة — هي [Badge](./badge.md) أو حبّة [Tag](./tag.md) لا صورة رمزية.

## الاستيراد

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Avatar(AvatarProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية، والخاصية المحذوفة تأخذ قيمتها الافتراضية، وأبناء المكوّن لا يُرسمون إطلاقاً — فمحتوى الصورة الرمزية مشتقّ من `src` و`name` وحدهما.

## الأحجام

ثلاث درجات — `sm`، و`md` (الافتراضية)، و`lg` — تحملها `hk-avatar-{size}`: مربّع 32px و40px و48px، بحجم خط مطابق لحبّة الحرف.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## الصورة والرجوع إلى الحرف

مع `src` يرسم المكوّن `<img>` يكون `alt` الخاص به هو `name`؛ وبدونه — أو بمجرد أن تفشل تلك الصورة في التحميل — يرسم الحرف الأول من الاسم، محوَّلاً إلى حرف كبير، داخل حبّة `span.hk-avatar-fallback`. والحرف المرجوع إليه هو أول حرف في `name` كما تعدّ JavaScript المحارف، و`name` الغائبة ترجع إلى العنصر النائب المترجم `?`.

ومزلاج الصورة الفاشلة لكل عنوان على حدة: فخطأ 404 يستبدل الصورة المكسورة بحبّة الحرف نفسها التي يرسمها فرع غياب `src`، وتوجيه `src` إلى عنوان جديد يمنح الصورة محاولة جديدة. وهذا ما يمنع السجل من عرض رمز الصورة المكسورة في المتصفح. أما نظير Rust فيرسم أي `src` يُعطى — فهو لا يحمل حالة تحميل، فاللقطة تُظهر الصورة.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**الخصائص** — `Avatar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## إمكانية الوصول

- مع صورة، تكون الصورة الرمزية محايدة زخرفياً: فـ `<img alt>` هي `name`، فيُعلَن اسم الشخص مرة واحدة ولا تحتاج الحبّة إلى تسمية إضافية.
- وبدون صورة، تكون حبّة الرجوع نصاً عادياً — فيصير الاسم الذي يمكن الوصول إليه هو الحرف الأول وحده. وعندما يكون الحرف الأول هو الشيء الوحيد الذي يميّز شخصين في صف، فضع الاسم الكامل في نص الصف نفسه لئلا يكون الحرف الأول كل ما يُعلَن.
- الصورة الرمزية غير قابلة للتركيز وليس لها دلالات تفاعلية؛ وجعلها مشغّلاً عمل [HkAvatarButton](./avatar-button.md)، وتلك الصفحة تحمل حكاية لوحة المفاتيح.

## المكوّنات ذات الصلة

- [HkAvatarButton](./avatar-button.md) — الصورة الرمزية المستديرة نفسها كمشغّل قائمة.
- [HkCornerBadge](./corner-badge.md) — نقطة أو عدّاد أو تسمية مثبَّتة في زاوية صورة رمزية.
- [HkBadge](./badge.md) — تسمية صغيرة مرمّزة بالنبرة، للبيانات الوصفية لا للهوية.
