---
title: Divider فاصل
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider فاصل

`HkDivider` هو خطّ القاعدة العرضي: `div` عارٍ واحد يحمل حدّاً بعرض 1px، بأربعة محاور تعديل متعامدة — `orientation` و`tone` و`variant` و`spacing` — زائد `length` للعمودي وحده. لا أبناء له ولا نصّ ولا حالة، ويختفي من شجرة إمكانية الوصول، فلا يصير فاصلاً تعلنه قارئة الشاشة أبداً.

- القاعدة بين كتلتين من النثر فاصل؛ أما اللوحة كاملة التي تحتاج عنواناً ومتناً فهي [HkSectionCard](./section-card.md).
- لفصل الصفوف داخل قائمة، مجال الصفوف الذي تملكه القائمة هو المكان الصحيح — فالفاصل بين كل صفّ هيكل تملكه القائمة أصلاً.
- الفجوة التي لا خطّ فيها فراغ، لا فاصل: فـ `spacing` هنا لا يقيس إلا فسحة التنفّس التي تأتي مع القاعدة نفسها.

## الاستيراد

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

صيغة Rust دالة عادية، `Divider(DividerProps { … })`. ويمكن حذف كل خاصية داخل `rsx!`؛ وحذف الخمس كلها يعطي قاعدة `hk-divider` العارية نفسها التي يرسمها مكوّن Vue افتراضياً.

## الاتجاه والنبرة

`orientation` يختار المحور: `horizontal` (الافتراضي) هو الصنف الأساسي غير المعدَّل ويأخذ عرض السطر كاملاً؛ و`vertical` يضيف `hk-divider-vertical` فيصير قاعدة تمتدّ على محور الكتلة في صفّ flex. و`tone` هو وزن الحبر — `subtle` هو الافتراضي، و`faint` هو الخط الشعري الأخفّ المستخدم بين المناطق، و`input` هو الخط الأثقل المستخدم لفصل صفوف الإدخال. ولا تُصدر إلا القيم غير الافتراضية صنف تعديل، فتبقى قائمة الأصناف قصيرة بقدر ما الضبط.

تمتدّ القاعدة العمودية على الارتفاع الذي يقعد فيه صفّ flex الخاص بها — فأعطها صفّاً بـ `alignItems: "stretch"` (أو الافتراضي للمحور المتقاطع) فتمتدّ على الجار الأطول، أو ثبّت `length` فتتمركز عند ذلك الحجم. وصفّ بـ `alignItems: "center"` يبقى صالحاً للقاعدة الممدودة أيضاً، لأن `align-self: stretch` يغلب محاذاة الحاوية.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## الشكل والتباعد والطول العمودي

`variant` يستبدل الضربة: `solid` هو الافتراضي ولا يصدر شيئاً، و`dashed` يضيف `hk-divider-dashed`. و`spacing` هو فسحة التنفّس حول القاعدة — `none` (الافتراضي، بلا هامش إطلاقاً)، ثم `xs` / `sm` / `md` / `lg` / `xl`، مطبَّقة كـ `margin-block` على القاعدة الأفقية و`margin-inline` على العمودية، فالدرجة نفسها تُقرأ هواءً رأسياً أو أفقياً بحسب المحور.

`length` هو حجم القاعدة العمودية على محورها الخاص: `stretch` (الافتراضي) يُبقي `align-self: stretch` مع `height: auto`؛ وأي درجة أخرى تمركز القاعدة (`align-self: center`) وتثبّت ارتفاعها. أما القواعد الأفقية فتُهمل `length` كلياً — فكل قاعدة طول في الورقة نطاقها تحت `.hk-divider-vertical`.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**الخصائص** — `Divider`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## إمكانية الوصول

- القاعدة `aria-hidden="true"` في الصيغتين، فهي غير مرئية للتقنيات المساعدة: لا تستطيع الإعلان عن حدّ، ولا يمكن تركيزها أو الوصول إليها بلوحة المفاتيح.
- الفصل البصري الذي يحمل معنى — "هاتان المجموعتان شيئان مختلفان" — يجب أن يكون ذلك المعنى في الترميز: عنوان، أو مجموعة مسمّاة، أو عنصر `role="separator"` تكتبه بنفسك حول المحتوى. فالفاصل تنميط فقط.
- ولأن الفاصل زخرفة، فإن صفحة تفقد ورقة أنماطها لا تفقد إلا الخطّ. ولا شيء في نموذج أو قائمة يعتمد على الفاصل ليُفهَم.

## المكوّنات ذات الصلة

- [HkSectionCard](./section-card.md) — القسم المُعنون: عنوان وتلميح وبطاقة، البنية التي يومئ إليها الفاصل فقط.
- [HkScrollContainer](./scroll-container.md) — منطقة التمرير التي تغطّي صفحات أخرى في هذه العائلة حوافّها.
- [HkCard](./card.md) — السطح المحيط الذي يقعد فيه القسم المفصول عادةً.
