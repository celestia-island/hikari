---
title: MenuSection قسم القائمة
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection قسم القائمة

`HkMenuSection` تتابع صفوف قائمة بتعليق: تعليق صغير فوق صفوفه، ملفوف في صندوق `role="group"` تسمّيه `label`. والتعليق شريط واحد من تركيب عنصر القائمة الموحّد في المكتبة (إيقاع ثقيل من الأسفل، فيُقرأ التعليق رأساً للصفوف تحته لا صفّاً منها)، وهذا المكوّن هو الترميز الوحيد له — فالتعليق نفسه كان يُبنى يدوياً في كل موقع استدعاء بحشواته الخاصة.

- والصفوف داخله ما يكتبه المضيف: صفوف [MenuActionItem](./menu-action-item.md)، أو صفوف تنقّل، أو أزرار مبنية يدوياً. فالقسم يجمعها ويعنون لها فحسب.
- التعليق هو الاسم الذي يُنطق به للمجموعة، فيتبع قواعد التجميع القياسية: تُعلن المجموعة الاسم ويُخفى الشريط المرئي عن التقنية المساعِدة، فيبقى إعلان واحد لكل مجموعة لا اثنان.
- صفّ الهوية فوق قائمة مستخدم هو [MenuIdentityItem](./menu-identity-item.md)؛ وصفّ التنقّل التفاعلي هو [NavItem](./nav-item.md).

## الاستيراد

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

الصيغة في Rust دالة عادية هي `MenuSection(MenuSectionProps { … })`، و`MenuSectionProps` في التمهيد. و`label` في Vue هي `label` هناك أيضاً، وفتحة `#label` هي `caption: Option<Element>` (`Some(rsx! { … })`)، والفتحة الافتراضية هي `children`.

و`label` مطلوبة في Vue؛ أما بنية Rust فقابلة للبناء بـ `Default`، فالاشتراط موثّق على الحقل لا مفروض — و`label` المحذوفة تُصيّر تعليقاً فارغاً و`aria-label` فارغة، وهي بالضبط المجموعة بلا اسم التي وُجد المكوّن لمنعها.

الغلاف لا يحمل زينة خاصة به — فالتعليق يملك الشريط. وهذا المكوّن لا يشحن ورقة أنماط خاصة به كذلك: فـ `HkMenuSection.tsx` لا تستورد أي scss، واسما الصنف (`.hk-menu-section` و`.hk-menu-section-label`) مربوطان بتركيب عنصر القائمة عبر قواعد رموز الإدارة العامة في المكتبة، فمضيف يرسم الأصناف نفسها بيده وهذا المكوّن يشتركان في تصريح واحد. ويتبع نظير Rust القاعدة نفسها فلا يسجّل ورقة خاصة به (فنسخة ثانية ستُصدِر القواعد مرّتين).

## التعليق والفتحة التي تتجاوزه

تقوم `label` بعملين معاً: فهي الاسم الذي يُنطق به للمجموعة (`aria-label` على غلاف `role="group"`) ونصّ التعليق المرئي الافتراضي. وفتحة `#label` (`caption` في Rust) تستبدل النصّ *المرئي* وحده — عدّاً، أو شعاراً، أو ترميزاً أغنى — بينما تحتفظ `aria-label` بالنصّ المجرّد من الخاصية.

ولا تُحترم الفتحة إلا حين تحمل شيئاً مرئياً. فالنصّ الفارغ، والسلاسل المؤلفة من مسافات بيضاء وحدها، والجزء الفارغ أو المؤلف من تعليقات وحده، كلها ترتدّ إلى نصّ الخاصية، فلا يترك تعليق شرطي شريطاً محشوّاً فارغاً `aria-hidden`. وتتّخذ Vue ذلك القرار بـ `hasVisibleContent` داخل دالة التصيير (لا computed مخزّنة تتقادم عقد vnode فيها عند إعادة تصيير الأب)؛ وينقل Rust المشي نفسه باسم `menu_section_caption_visible`، ناقص حالة عقدة التعليق — فـ vdom في Rust لا عقد تعليق فيه، فتلك الحالة لا يمكن أن تحدث هناك.

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

لا نظير في crate Rust لـ [MenuActionItem](./menu-action-item.md)، فيكتب مثال Rust صفوفاً تحمل صنف التركيب بيدها — وهي بالضبط الحالة التي صُمّم لها التركيب: فمضيف يرسم هذه الأصناف بنفسه والمكوّن يشتركان في تصريح واحد. وورقة أنماط المكوّن نفسه فارغة عن قصد للسبب نفسه؛ فنسخة ثانية من القواعد نفسها ستضاعفها.

## تعليق بأكثر من نصّ

غرض الفتحة كلّه تعليق لا تستطيع الخاصية التعبير عنه — «Spaces» زائد عدّ، أو اسم زائد شعار. ويأتي معها قاعدتان: أن يكون المحتوى غير تفاعلي (فهو يُصيّر داخل الشريط `aria-hidden`، فعقدة قابلة للتركيز هناك انتهاك لتركيز `aria-hidden`)، وألا يناقض نصّه المرئي الخاصية، وهي ما تزال ما تعلنه التقنية المساعِدة.

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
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
| `label` | `String` | — | ✓ |

### Rust

**الخصائص** — `MenuSection`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## من أين يأتي الإيقاع

الغلاف عمود flex تحاكي فجوته إيقاع الصفوف في القائمة الأم — 2px افتراضياً، وصنف اللوحة الذي تستعمله القائمة نفسها ينشر 4px. وتأخذ كل من القسمين المتراكمين هامش تكديس 6px ليُقرأ تتابعان معلَّقان مجموعتين لا قائمة طويلة واحدة. ولا حشوة أفقية هنا: فحشوة السطح المضمّنة هي الحشوة الوحيدة التي تتلقّاها الصفوف، وحشوة التعليق المضمّنة أصغر بشعرة من حشوة الصفّ عن قصد، فيتدلّى قليلاً إلى يسار عمود أيقونات الصفوف.

وإن كانت قائمتك تفصل الصفوف بهوامش لا بفجوة، فاضبط رمز فجوة القسم على `0` واحتفظ بهوامشك؛ فهي ما تزال تنطبق داخل الغلاف.

## إمكانية الوصول

- الغلاف `div` بـ `role="group"` و`aria-label` تساوي `label`، فتعلن التقنية المساعِدة اسم المجموعة قبل صفوفها ويبقى التجميع قائماً وإن لم يرسم الصندوق إلا تعليقاً.
- شريط التعليق المرئي `aria-hidden="true"`. وهذا متعمّد — فالمجموعة تعلن الاسم أصلاً، فإبقاء الشريط في شجرة إمكانية الوصول سيقرأ التعليق مرّتين — ولهذا يجب ألا تحمل فتحة `#label` شيئاً قابلاً للتركيز: فعقدة قابلة للتركيز داخل شجرة `aria-hidden` انتهاك لتركيز `aria-hidden`.
- التعليق لا يحمل `text-transform`. فالمترجمون يملكون حالة الأحرف، وفتحة تُصيّر «spaces» حيث تقول الخاصية «Spaces» عدم تطابق بين ما يُرى وما يُعلَن.
- القسم ليس قائمة: فصفوفه ليست `role="option"` ولا `role="menuitem"` بمجرّد وجودها فيه، ولا تُكتب `aria-activedescendant`. فدلالات الصفوف تأتي من الصفوف نفسها، ومعالجة لوحة المفاتيح على مستوى القائمة تأتي من حاوية القائمة.
- في Rust تُصدَر البنية نفسها لكن بحالة أقلّ: فـ vdom لا عقد تعليق فيه، فتعليق يُصرّف في Vue إلى عقدة تعليق (جذر `v-if` فارغ) لا يمكن إنتاجه — أما بقية قواعد الظهور (النصّ الفارغ، والأجزاء الفارغة أو المتداخلة، وأي عنصر) فتُنقَل حرفياً.

## المكوّنات ذات الصلة

- [MenuActionItem](./menu-action-item.md) — الصفوف التي تعنون لها هذا القسم.
- [MenuIdentityItem](./menu-identity-item.md) — كتلة الهوية التي تجلس عادةً فوق أول قسم.
- [NavItem](./nav-item.md) — صفّ التنقّل، حين ينتمي تتابع الصفوف إلى شريط جانبي لا إلى قائمة منبثقة.
- [NavSidebar](./nav-sidebar.md) — شريط تنقّل كامل، حين يكون التجميع تنقّل التطبيق نفسه لا أقسام قائمة.
