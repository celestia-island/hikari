---
title: PersistentToastGroup مجموعة تنبيهات دائمة
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup مجموعة تنبيهات دائمة

`HkPersistentToastGroup` صف حبّات [PersistentToast](./persistent-toast.md) في شريط الزخرفة: فهو يرسم أول `maxVisible` من الأبناء بترتيب المتصل ويطوي الباقي في عدّاد "+N" خامل. ولا يملك حالة ولا مؤقّتاً خاصاً به — فكل حبّة تحفظ بطاقة تفاصيلها وحياتها الخاصة.

- اطلبه حين يكون في الشريط متّسع لحبّة أو حبّتين حاليتين بينما تستطيع الصفحة حمل شروط أكثر في وقت واحد (ثلاث مهام قيد التحميل، وأعطال عدة منبع).
- وعدّاد الفائض **نص خامل**: ليس زراً ولا يفتح شيئاً. فالمضيف الذي يريد الحبّات المخفية بالغة يضعها في مكان آخر (منبثقة حالة، أو صفحة تفاصيل) — والمجموعة لن تفعل ذلك.
- وحبّة واحدة بلا فائض هي [PersistentToast](./persistent-toast.md) عارية؛ وهذا الغلاف لا يستحق موضعه إلا متى استطاع العدّ أن يتجاوز الميزانية.

## الاستيراد

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

مكوّن Vue مُصدَّر باسم `HkPersistentToastGroup` وبالاسم `HPersistentToastGroup` كذلك. وصيغة Rust هي `PersistentToastGroup(PersistentToastGroupProps { … })`.

والحبّة داخل المجموعة التي تحمل بطاقة `detail` تُفزع خارج `PortalProvider`: فمسار فتح البطاقة يستدعي `use_portal()`، وهو `expect()` سياق المزوّد. والسياجات هنا تعرض حبّات بلا بطاقة. أعطِ الحبّة التفاعلية جدّاً مزوّداً: فداخل مضيف حقيقي يُركَّب المزوّد `PortalProvider` مرة واحدة في الجذر، فترث أي حبّة تحته السياق في الشيفرة الحقيقية. وذلك المزوّد ليس له بنية خصائص تُكتب في سياج هنا (انظر [PortalProvider](./portal-provider.md)).

## الشريحة والعدّاد

`maxVisible` افتراضياً `3`. والتقسيم حساب سطر واحد: `visible = children.slice(0, Math.max(0, props.maxVisible))`، و`extra = children.length - visible.length`، والعدّاد يُرسم فقط حين `extra > 0`. وميزانية `0` تُخفي كل حبّة وتعدّها كلها. والأبناء المخفيون **مفكوكو التركيب** لا مخفيون فقط: فبطاقات تحويمهم ومؤقّتاتهم حالتهم الخاصة وتموت مع vnode، فالحبّة التي تعود إلى النافذة تبدأ من جديد.

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

ثلاث حبّات وميزانية اثنتين: البطاقتان تعرضان حبّة التحميل وحبّة التحذير و**+1**. والحبّة الثالثة ليست في المستند — فبطاقتها لا تستطيع الفتح، فلا شيء للتحويم عليه.

## ما لا يستطيع النظير نسخه

> **اختلافات Rust معلَنة في المصدر.** Vue يأخذ vnodes الفتحة الافتراضية؛ والمكوّن في Rust لا فتحة له، فالحبّات تصل `items: Vec<Element>`. وذلك التغيير مرئي في موضعين: فالمجموعة لا تستطيع الوصول إلى ابن لتقرأه أو تعيد كتابته، والعنصر الفارغ ما زال **يُحتسب** في الفائض — فـ Vue يرشّح vnodes التعليقات قبل التقطيع، فمرّر حبّات حقيقية وحدها. والنصف الآخر من "فكّ التركيب" (إسقاط نسخة حبّة مخفية) يغيب كذلك، لأن التقطيع هو كل الإخراج هنا.

وجانب Rust يُصدّر كذلك الحساب باسم `persistent_toast_group_split(total, max_visible) -> (usize, usize)` والميزانية الافتراضية باسم `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`، فالمضيف الذي يحتاج الأرقام نفسها لتخطيطه يسأل بدل أن يعيد اشتقاقها. وافتراضي Vue يُقرأ من إعلان الخاصية وحده.

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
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
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**الخصائص** — `PersistentToastGroup`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

حبّتان داخل الميزانية الافتراضية ثلاث: لا عدّاد، أيقونات وتسميات فقط. وبطاقة Rust هي اللقطة نفسها التي يرسمها Vue — فالمجموعة لا تضيف زخرفة خاصة بها عدا `span.hk-persistent-toast-group`.

## إمكانية الوصول

- المجموعة نفسها بلا دور وبلا منطقة حيّة: فهي `span` تخطيط. وكل حبّة تحفظ `role="status"` + `aria-live="polite"` خاصيها، فتغيير تسمية على حبّة مرئية ما زال يُعلَن مرة واحدة.
- وعدّاد "+N" نص عادي و**لا** يُعلَن تحديثاً — فحبّة تختفي في الفائض تغيّر العدّاد صامتة. فإن كان العدّ يهمّ، ضعه في نص الشريط نفسه أو في منطقة حيّة يملكها المضيف.
- وإخفاء الحبّات يزيلها من شجرة إمكانية الوصول ومن ترتيب Tab معاً، لأنها مفكوكة التركيب لا مقصوصة بصرياً.
- والمجموعة لا تضيف موقف تبويب؛ والوحيد القابل للتركيز داخلها الحبّات التفاعلية نفسها.

## المكوّنات ذات الصلة

- [PersistentToast](./persistent-toast.md) — الحبّة التي ينسّقها هذا الصف.
- [Toast](./toast.md) — مكدّس الزاوية العابر، حين لا تنتمي الحالة إلى شريط.
- [BlockingToast](./blocking-toast.md) — الموجّه الذي ينتظر جواباً.
