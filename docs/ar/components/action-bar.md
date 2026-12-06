---
title: شريط الإجراءات
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar شريط الإجراءات

`HkActionBar` هو أصغر مكوّن في المكتبة وأقلّها رأياً في نفسه: يرسم `div.hk-action-bar` **واحداً** يحمل `gap` مضمّناً والفتحة الافتراضية، ولا شيء غير ذلك. وُجد لكي يحصل صفّ الإجراءات على خطّاف صنف مستقرّ وفجوة مشتركة دون أن يعيد كل مضيف اختراع حاوية flex بنفسه — الأزرار في داخله لك، والتباعد بينها هو الخاصية الوحيدة للمكوّن.

مكوّن Vue كلّه خمسة عشر سطراً، ونظيره في Rust عقدة `rsx!` واحدة؛ فلا حالة، ولا حدث مُطلاق، ولا متغيّر، ولا ورقة أنماط. وهذا هو المقصود: الشريط بلا ورقة أنماط ولا يضيف أي CSS، و`hk-action-bar` خطّاف صنف لأنماط المضيف، والبيان البصري الوحيد الذي يقدّمه المكوّن هو `gap`.

- شريط الأزرار الذي **يظهر عند التحويم** فوق صفّ هو `HoverRevealAction`؛ أما الشريط الذي يعيش في ترويسة بطاقة فهو فتحة `actions` في `SectionCard`.
- مجموعة الإجراءات على مستوى الصفحة، بفتحاتها وترتيبها ومُصيّرها، هي `useActionBar` مع `ActionBarRenderer` — نظام تقوده دالة تركيبية، وليس هذه الحاوية.
- الرصيف العائم الواحد فوق لوحة رسم هو `DockBar`؛ وتذييل أضواء الحالة هو [ConnectionStatus](./connection-status.md).

## الاستيراد

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

يصدر جانب Vue المكوّن باسمين من البرميل — `HkActionBar` والاسم المستعار القديم `HActionBar` — فيصلح كلٌّ منهما للأنواع. أما جانب Rust فهو الأصعب: يقع `ActionBar` تحت `theme::` و**ليست** معاد تصديرها في جذر الحزمة، فاسم كتلة المكوّن ليس في النطاق من `use hikari_components::*` وحدها. وداخل كتلة `rsx!` يكون الحل `use` واحداً على مستوى الكتلة قبل النداء، تماماً كما هو مكتوب في سياج Rust في كل مثال على هذه الصفحة:

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

أما `ActionBarProps` فهي **موجودة** في التمهيد، لذا تبقى الدالة وحدها خلف `theme::`. ويستحق هذا التفاوت أن تعرفه قبل أن يكلّفك خطأ تصريف: `use hikari_components::theme::ActionBar;` يحلّ اسم المكوّن، في حين يظل `ActionBarProps` قادماً من التمهيد. (تحقّقنا من ذلك على نسخة العمل هذه: صيغة السياج أعلاه تُصرّف مع `docs_fences.py check-rust`؛ أما كتابة `theme::ActionBar { … }` ككتلة مكوّن فلا تُصرّف — فـ `rsx!` يأخذ معرّفاً مجرّداً كوسم.)

## الشريط وفجوته

`gap` من نوع `String` على الجانبين وبالقيمة الافتراضية نفسها `"0.5rem"`، وتُكتب **حرفياً** في تعبير الـ style المضمّن للعنصر — `gap:{gap}`، بلا تحقق وبلا تحويل للوحدة. لذا تعمل `gap: "1.5rem"` و`gap: "12px"` و`gap: "var(--space-8)"` جميعاً (خاصية CSS مخصّصة قيمة صالحة لـ gap)، وأي قيمة لا يفهمها المتصفح يُسقطها المتصفح كما يفعل مع تعبير style مكتوب يدوياً.

الشريط **لا** يضبط `display` بنفسه — تعبير الـ style المضمّن للمكوّن هو `gap` ولا شيء غيره، ولا توجد قاعدة `hk-action-bar` في شجرة Vue ولا في النظير المستضاف. فالعنصر إذن كتلة عادية حتى *يُنسّقه أحد*: بوجود زرّين في داخله يتراكمان رأسياً تحت تخطيط الكتلة الافتراضي، ولا يُنتج صفّاً إلا قاعدة في المضيف (أو مستهلك يلفّ الشريط في هيكله الخاص). لا تفترض أن "الشريط" يعني "الصفّ" بمجرّد المكوّن؛ أضف صنفك الخاص حين تحتاج واحداً.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

بطاقة TSX تستخدم أزرار المكتبة الحقيقية؛ أما بطاقة Rust فتستخدم عناصر `<button>` عادية لأن هذه الصفحة عن الحاوية، وترميزُ مثال النظير يبقى في مستوى الحاوية ذاته. المهم هو الجزء المشترك: كلتا البطاقتين `.hk-action-bar` واحدة بـ `gap:0.75rem` مضمنة وطفلين داخلها.

## خاصية واحدة، وقاعدة المرور الشفّاف

`gap` هي الخاصية الوحيدة المعلنة على الجانبين، و`children: Element` في Rust بلا قيمة افتراضية — فحذف `children` يُفشل التنفيذ بخطأ اقتحام `` `children` is required but was not provided `` بدل رسم شريط فارغ. أما في Vue فالفتحة الافتراضية اختيارية، والفتحة الفارغة ترسم عنصر `div.hk-action-bar` فارغاً يبقى عليه الـ gap، وهو صفّ بارتفاع صفري لا ضرر منه.

ولأن المكوّن لا يعلن شيئاً آخر، **تمرّ كلّ سمة أخرى** إلى الجذر: `class` و`id` و`role` و`aria-label` و`data-*` ومستمعات الأحداث كلها تستقرّ على `div` الجذر بلا مساس. وهذا هو المخرج المقصود لهذا المكوّن — فالشريط يتعمد ألا يشحن ورقة أنماط، لذا يقع التنميط والتسمية على عاتق المضيف، ويكون المرور الشفّاف هو القناة الوحيدة.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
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
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**الخصائص** — `ActionBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

**[D]** إن `aria-label` في البطاقة الأولى خاصّ بـ Vue وحده. فـ Vue يكتب `aria-label` غير المعلنة على الجذر عبر مروره الشفّاف المعتاد، فيمكن تسمية الشريط — لكن `role` **ليست** غير معلنة بالمعنى النوعي: يرفض `vue-tsc` العنصر `<HkActionBar role="group">` بـ `TS2322 ... Property 'role' does not exist on type ... HkActionBar`، لأن نوع مكوّن JSX لا يقبل إلا الخصائص المعلنة. وفي وقت التشغيل لا تزال السمة تصل إلى DOM؛ فتحقّق الأنواع وحده هو ما يمنعك من كتابتها في TSX. لذلك تحتاج مجموعة مسمّاة إلى تطبيق `role` خارج المكوّن (`div` يلفّه) على الجانبين. أما النظير فيعلن `gap` / `children` ولا شيء غيرهما — لا `class` ولا `style` ولا حزمة سمات — فلا يستطيع مضيف Rust تسمية الشريط أو إلحاق صنف به عبر المكوّن. وإن احتاجت صفحة Rust علامة أرضية للمجموعة، فلفّ الشريط في `div` يحمل `role` و`aria-label`؛ والشريط الداخلي لا يتغيّر.

## إمكانية الوصول

- الشريط `<div>` عادي: لا role ولا علامة أرضية ولا موضع تنقّل ولا أي اسم خاص به. وترتيب التركيز هو ترتيب الأزرار داخله بالضبط، فشريط من أربعة إجراءات هو أربع وقفات تنقّل ولا شيء غيرها.
- تسميته خطوة تخصّ المضيف، ولا يمكن ضبط `role` على المكوّن في TSX (انظر "خاصية واحدة، وقاعدة المرور الشفّاف"): لفّ الشريط في `div role="group" aria-label="Dialog actions"`، أو مرّر `aria-label` وحدها واقبل أن الشريط مسمّى لكنه ليس مجموعة. وفي جانب Rust لا يوجد مرور شفّاف أصلاً — الغلاف هو الطريق الوحيد.
- لا شيء في المكوّن مخفيّ بصرياً ولا زخرفي ولا يُعلَن؛ فلا أيقونة ولا نصّ ولا منطقة حيّة. وكل ما تقوله قارئة الشاشة عند دخول التركيز الشريطَ تقوله العناصر الفرعية.
- الوصول بلوحة المفاتيح من العناصر الفرعية وحدها: فالشريط لا يحصر التركيز ولا يضيف تنقّلاً بأسهم ولا يدير tabindex متجوّلاً. أما شريط الأدوات الذي يريد وقفة تنقّل واحدة وأسهم لوحة المفاتيح فعليه أن يجلب ذلك السلوك بنفسه.
- تعبير الـ style المضمّن لـ `gap` عرضٌ بصري فقط، ولا يحمل أي دلالة للتقنيات المساعدة.

## المكوّنات ذات الصلة

- [ConnectionStatus](./connection-status.md) — الحاوية الأخرى من `theme::` على هذه الطبقة: شريط تذييل يركّب حبّة حالة بدل صفّ إجراءات.
