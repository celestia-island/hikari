---
title: إدراج تكميلي
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset إدراج تكميلي

`HkSupplementInset` هو الفتحة التكميلية لسطح زر: عنصر تحكم ثانٍ — زر قائمة "…"، أو رمز إعدادات — لا يشغل مساحة بينما السطح في راحته، وينزلق مفتوحاً بجانب عنصر التحكم الرئيسي عندما يحوّم المستخدم عليه أو يركّزه، أو عندما يكشفه المضيف.

- وهو ليس زراً بنفسه. فهو يوضّع عنصرَي تحكم شقيقين يوفّرهما المضيف؛ ولزر أيقونة مستقل استخدم [HkIconButton](./icon-button.md).
- ولإخفاء عنقود إجراءات كامل حتى يُحوَّم على صف، استخدم [HkHoverRevealAction](./hover-reveal-action.md)، الذي يغطّي بامتداده بدل دفع المحتوى جانباً.

## الاستيراد

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

يُشحن هذا المكوّن في مكتبة Vue وحدها؛ وليس له نظير في Rust.

## البنية

للمكوّن فتحتان. `default` عنصر التحكم الرئيسي؛ و`supplement` الإضافي. وينتهي الاثنان عنصرَي تحكم شقيقين داخل سطح واحد — فيجب ألا يُندَّد التكميلي في الزر الرئيسي أبداً، لأن زراً لا يحمل زراً. ويُقاس العرض الذي ينفتح إليه التكميلي من محتواه، فالمضيف لا يعلن بكسل.

## الكشف بالتحويم والتركيز

`revealOnHover` مفعّلة افتراضياً: فنقل المؤشر فوق الإدراج، أو التركيز فيه، يفتح عمود التكميلي — ويُدفع المحتوى الرئيسي يساراً ويتلاشى التكميلي للداخل. والانتقال يركب سياق الحركة، فمستخدمو الحركة المخفَّفة ينالون حالات فورية.

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## النقر للقلب

`revealed` المصدر المتحكَّم به: يقلبه المضيف — عند ضغط الخيار النشط أصلاً، وهو أيضاً مسار اللمس حيث لا تحويم. و`closed` حالة الإطفاء بالضغط عند المضيف: فتُبقي التكميلي مغلقاً حتى تحت تحويم باقٍ، فيكون إطفاء التبديل على شاشة لمس قابلاً للرصد بدل أن يلغيه التحويم اللاصق الذي تتركه النقرة.

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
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
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## إمكانية الوصول

- في الراحة يكون التكميلي `visibility: hidden`: فهو خارج شجرة إمكانية الوصول ولا يمكن الوصول إليه بـ Tab. وكشفه يقلب الظهور فوراً — ولا يتحرّك إلا العرض والعتامة.
- ومستخدمو لوحة المفاتيح يبلغون التكميلي عبر focus-within: فالتنقّل من عنصر التحكم الرئيسي يكشف العمود قبل أن ينتقل التركيز إليه.
- فأعطِ التكميلي الذي هو أيقونة وحده `aria-label` خاصاً به.

## المكوّنات ذات الصلة

- [Button](./button.md) — الساكن المعتاد لفتحة القائمة الرئيسية.
- [HkIconButton](./icon-button.md) — الساكن المعتاد لفتحة التكميلي.
- [HkHoverRevealAction](./hover-reveal-action.md) — بديل يغطّي إجراءات الصف.
