---
title: عنصر هوية في القائمة
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem عنصر هوية في القائمة

`HkMenuIdentityItem` صفّ الهوية في أعلى قائمة مستخدم: صورة رمزية مستديرة بجانب اسم وتسمية فرعية اختيارية، مع تتابع اختياري من الشعارات تحتهما. والصورة الرمزية صورة حين تعطيها رابطاً وحبّة حرفٍ حين لا تعطي، والرابط الذي يفشل تحميله يرتدّ إلى الحبّة نفسها بدلاً من رمز الصورة المعطوبة في المتصفح.

- هو صفّ *عرض* لا عنصر تحكّم: فلا معالج نقر، ولا هدف تركيز، ولا حالة تحويم على أي جانب، فتُبنى إجراءات الحساب المجاورة من صفوف منفصلة مثل [MenuActionItem](./menu-action-item.md).
- حشوته هي حشوة الصفوف في لوحة القائمة نفسها مع إطار شفّاف محجوز، فيصطفّ مع صفوف الإجراءات وصفوف التنقّل فوقه في القائمة نفسها.
- مجموعة صفوف تحت تعليق صغيرة هي [MenuSection](./menu-section.md)؛ وصفّ تنقّل بحالاته الخاصة هو [NavItem](./nav-item.md).

## الاستيراد

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

الصيغة في Rust دالة عادية هي `MenuIdentityItem(MenuIdentityItemProps { … })`، والبنية في التمهيد. وداخل `rsx!` يجوز حذف كل خاصية — فالحقول الخمسة كلها لها قيم افتراضية — فبلوك فارغ يُصيّر حبّة «؟» بعمود نصّ فارغ. وفتحة `#badges` في Vue هي الحقل `badges`، وهو `Option<Element>`: اكتب `badges: Some(rsx! { … })`.

النظير نقل سطراً بسطر لتصيير Vue: فكلاهما ينتج أسماء الأصناف نفسها من ورقة الأنماط نفسها (المشتومة في الـ crate بـ `no_hash`، فـ `.hk-menu-identity-item*` حرفي على الجانبين). ووثّق اختلافان سلوكيان أدناه بدلاً من تركهما للاكتشاف.

## الصورة الرمزية وارتداد الحرف ونصّ البديل

خانة الصورة الرمزية 36px عرضاً بـ `aria-hidden="true"` — فالصورة الرمزية زخرفة، والاسم بجانبها هو الهوية. وما يملأ الخانة يتوقّف على `avatarUrl`:

- رابط صحيح يُصيّر `<img>` بـ `object-fit: cover`؛ ونصّ البديل هو `avatarAlt`، أو `name` حين تكون `avatarAlt` فارغة (Vue تُصيّر `avatarAlt || name`؛ و`menu_identity_img_alt` في Rust الدالة نفسها)؛
- رابط فارغ، أو رابط فشل المتصفح في تحميله، يُصيّر حبّة الحرف: أول محرف من `name` مرفوعاً إلى حرف كبير، أو «؟» حين لا اسم. ومزلاج فشل التحميل مشترك مع `HkAvatar` و`HkAvatarButton` (`useAvatarImage`) وهو لكل رابط، فتحصل `avatarUrl` جديدة على محاولة جديدة بدلاً من أن تبقى معطوبة مدى حياة الصفّ.

و`name` و`subtitle` كلٌّ منهما يُصيّر فقط حين يكون غير فارغ، فالنصّ الفارغ يعني «لا سطر» لا سطراً فارغاً. والاسم الأطول من العمود يُقصّ بثلاث نقاط؛ والسطران `white-space: nowrap` مع `text-overflow: ellipsis`.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

مزلاج فشل التحميل خاصّ بـ Vue، لأنه حالة تعيش بين التصييرات: فنظير Rust لا حالة له لكل نسخة ويُصيّر فرع `img` كلما كانت `avatar_url` غير فارغة، فرابط متقادم في صيغة Rust يُبقي رمز الصورة المعطوبة في المتصفح حتى يمرّر المضيف رابطاً مختلفاً.

## الشعارات وشريط الفتحة الفارغة

تُصيّر فتحة `#badges` داخل `div.hk-menu-identity-item__badges`، وهو صفّ flex يلتفّ ويقع 2px تحت التسمية الفرعية. والحبّات الموضوعة هناك تحتفظ بحجمها وحبرها؛ والصفّ يصطفّها ويلفّها فحسب.

وُجد الغلاف كلما *أُتيحت* الفتحة، حتى لو كانت فارغة — تماماً كفتحة Vue المتاحة الفارغة التي تُبقي شريطاً محشوّاً. ففي Vue تُختبَر الفتحة لوجودها (`slots.badges && …`)، فتمرير دالة فارغة يُصيّر الغلاف أيضاً؛ وفي Rust يُصيّره `badges: Some(…)` أيضاً، بما في ذلك `Some(empty_vnode())`. واحذف الفتحة، أو مرّر `None`، فلا تحصل على غلاف إطلاقاً.

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

حبّات مثال Vue هي حبّات [Tag](./tag.md). ولا نظير لذلك المكوّن في crate Rust (فـ `Tag` فيها مكوّن أصيل في الحزمة، وهو الأصل الذي سبق النظير)، فيحافظ مثال Rust على مظهر الحبّة بـ `span.hk-badge`، وهو الصنف الذي تستعمله شعارات المكتبة فعلاً.

## حرف الارتداد، بايتاً ببايت

تقرأ Vue `(name || "?").charAt(0).toUpperCase()`؛ وتقرأ `menu_identity_fallback_initial` في Rust أول `char` من الاسم وترفعه إلى حرف كبير. وللـ ASCII ولحروف BMP يتفق الاثنان، بما في ذلك حالات التوسّع المشتركة بين المحرّكين (`"ß".toUpperCase()` هي `"SS"` على الجانبين).

ويختلفان في الحروف النجمية. فـ `charAt(0)` في JavaScript تعالج وحدة ترميز UTF-16 واحدة، فالاسم الذي يبدأ بإيموجي ينتج نصف زوج بديل، و`toUpperCase` تتركه دون تغيير؛ أما `char` في Rust فهم نقطة ترميز يونيكود واحدة، فيُظهر النظير الإيموجي نفسه. والأسماء التي تبدأ بعلامة تركيبية أو محدد تنويع تتصرف بالمثل: Vue تأخذ وحدة ترميز واحدة وRust نقطة ترميز واحدة. فأبقِ المحرف الأول حرفاً عادياً حين تهمّ حبّة الارتداد.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**الخصائص** — `MenuIdentityItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## إمكانية الوصول

- الصفّ نفسه `role="presentation"` ولا يربط معالجات، فلا شيء فيه قابل للتركيز ولا تُعلَن حالة. فقائمة تحتاج «فتح إعدادات الحساب» تضع عنصر تحكّم حقيقياً بجانبه بدلاً من جعل هذا الصفّ قابلاً للنقر.
- خانة الصورة الرمزية `aria-hidden="true"`، أي أن `alt` في `<img>` لا تُعلَن أبداً: فسطر الاسم هو ما يقرأه قارئ الشاشة. ومع ذلك يستحق ضبط `avatarAlt` للحالة التي تُبلَغ فيها الصورة خارج تلك الخانة المخفية (رابط منقول، أو «open image» من قائمة السياق)، وهو يرتدّ إلى `name` حين يكون فارغاً.
- حبّة الحرف `span` داخل الخانة المخفية، فهي لا تُعلَن كذلك — فالصورة الرمزية البديلة لا تُقرأ أبداً كحرف شارد بعد الاسم.
- الاسم والتسمية الفرعية `span` عاديان في عمود، فيُقرآن بالترتيب («Ada Lovelace, Owner») بلا فاصل إلا التخطيط؛ فأبقِ التسمية الفرعية عبارة توضيحية لا اسماً ثانياً.
- تُصيَّر الشعارات داخل عمود النصّ و*ليست* مخفية، فيُعلَن نصّها (الحبّات في المثال، أو نصّ مكتوب يدوياً) بعد التسمية الفرعية. حبّتان قصيرتان تُقرآن جيداً؛ والنصّ الطويل لا.

## المكوّنات ذات الصلة

- [MenuActionItem](./menu-action-item.md) — الصفوف التفاعلية تحت كتلة الهوية هذه.
- [MenuSection](./menu-section.md) — التتابع المعلَّق الذي يجمع تلك الصفوف تحت كتلة الهوية.
- [NavItem](./nav-item.md) — صفّ التنقّل، حين يكون الصفّ المعني وجهةً لا هوية.
- [NavSidebar](./nav-sidebar.md) — الشريط التنقّلي الجاهز الذي تشترك صفوفه في الحافّة الأمامية لهذا الصفّ.
