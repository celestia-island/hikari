---
title: عنصر إجراء في القائمة
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem عنصر إجراء في القائمة

`HkMenuActionItem` صفّ قابل للاختيار في القائمة: `<button type="button" role="menuitem">` يحمل خانة أيقونة أمامية اختيارية، وتسمية، ولاحقة ختامية اختيارية. وهو يُصيّر زراً عارياً بلا غلاف قائمة خاص به، فيصلح داخل أي مضيف قائمة — منبثقة، أو تذييل درج، أو قائمة يدوية البناء — وكل سمة تضعه عليه (`class` أو `ref` أو `aria-*`) تتسرّب إلى عنصر الزر.

- مقاييسه ليست له: فالصفّ أحد متبنّي تركيب عنصر القائمة الموحّد في المكتبة (ارتفاع الصفّ، وخانة الأيقونة، وغسلة التحويم، والوجه النشط، وصبغة الخطر، وتعتيم التعطيل، وحلقة تركيز مُزاحة)، فقائمة مبنية من هذه الصفوف تصطفّ مع خيارات القائمة المنسدلة وعائلات الصفوف الأخرى حولها.
- تتابع صفوف تحت تعليق صغير هو [MenuSection](./menu-section.md)؛ وصفّ الصورة الرمزية/الاسم فوق قائمة مستخدم هو [MenuIdentityItem](./menu-identity-item.md). والثلاثة يشتركون في حشوة واحدة فتُقرأ القائمة قائمةً واحدة.
- صفّ التنقّل الذي قد يكون `<a>` أو مجموعة أكورديون هو [NavItem](./nav-item.md)، والشريط التنقّلي كلّه هو [NavSidebar](./nav-sidebar.md). وهذا الصفّ زرّ دائماً، ولا يرتبط إلى أي مكان بنفسه، ولا يبني قائمة — بل يبلّغ عن الضغطة ويترك الباقي لمضيفه.

## الاستيراد

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

يُصدَر المكوّن باسم `HkMenuActionItem` وبالاسم المستعار القصير `HMenuActionItem`. ولا نظير لهذا الصفّ في Rust: فشيفرة القوائم في الـ crate هي `Menu` و`MenuPanel` و`MenuItem`، وليس أيّها هذا المكوّن، فهذه الصفحة خاصة بـ Vue.

تُوضَع `role="menuitem"` على كل صفّ بلا شرط، لكن المكوّن لا يبني قائمة حولها: لا حاوية `role="menu"`، ولا `tabindex` متجول، ولا معالجة لمفاتيح الأسهم. فتلك للمضيف — فعقد لوحة المفاتيح وقارئ الشاشة للقائمة يأتي من الحاوية لا من صفّ واحد.

## الأيقونات والتسمية وفتحة اللاحقة

`icon` **عقدة** أمامية لا اسماً من سجل: مرّر عنصر رمز (مثلاً `iconByName("Camera")`، أو مكوّن lucide تستورده بنفسك) يلفّه الصفّ في خانة الأيقونة الثابتة 16px في التركيب. فأي حجم رمز يتوسّط عموداً واحداً، وتصبغ عليه حالات الصفّ حبر الصفّ نفسه — أحمر في صفّ خطر. والنوع مطبوع بتسامح (`Object`) عن قصد، فلا يصطدم مضيف يبني على نسخة Vue مختلفة عن نسخة hikari بأخطاء تطابق أنواع VNode.

و`label` مطلوبة وهي نصّ الصفّ؛ وورقة الأنماط تقصّها بثلاث نقاط بدلاً من توسيع الصفّ. و`suffix` فتحة تُصيّر بعد التسمية — عدّ، أو تلميحة لوحة مفاتيح، أو علامة صحّ — وهي محتواك: فالمكوّن لا يضيف إليها أي تنسيق، فامنحها حبراً باهتاً إن وجب أن تُقرأ ثانوية.

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## الحالات: نشط وخطر ومعطَّل

يملك الصفّ ثلاث خصائص حالة، كلها بصرية:

- `active` توسم الصفّ الحالي — الوجه النشط في التركيب: غسلة أساسية خافتة، وإطار قوي، ونصّ أساسي، وتسمية أثقل. وهو وجه «أنت هنا» لقائمة تختار صفّاً واحداً؛ وليس مفتاح تبديل ولا يستطيع الصفّ أن يضغط نفسه إيقافاً.
- `danger` تصبغ الصفّ للإجراءات المدمِّرة (تسجيل الخروج، الحذف). وهي تكتب `data-danger` (خطّاف الحالة في التركيب — وهو ما ترسمه الأوراق فعلاً) والصنف القديم `hk-menu-action-item--danger` معاً — ولا يزال الـ tsx يُصدره، محفوظاً للتوافق فقط، ولا ورقة أنماط تستهدفه (معلن في ترويسة `HkMenuActionItem.scss`) — وتتحوّل غسلة التحويم حمراء معها.
- `disabled` تكتب سمة `disabled` الأصلية، فيعتمّ الصفّ إلى 45% ويتجاهل الضغطة ويغادر ترتيب Tab.

وبلا أيّ منها يكون الصفّ الوجه الساكن. وعند تحويم المؤشّر يأخذ الغسلة الأساسية الخفيفة في التركيب وإطاراً متوسطاً — إلا أن يكون نشطاً، فالنشط يغلب التحويم، أو معطّلاً، فيخرج من الغسلة تماماً. وداخل لوحة سفلية أو متن حوار هاتف تُسجَّل الحالة نفسها في تركيب سياق اللوحة، فيتوسّع الصفّ إلى هندسة اللمس (ارتفاع أدنى 44px، وخانة أيقونة 20px) بلا أي استعلام وسائط خاص به.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## التفاعل

الضغطة تُطلق حدث `click` واحداً يحمل `MouseEvent` الأصلي. والمكوّن لا يحفظ حالة ولا ينتقل إلى أي مكان، والصفّ المعطَّل لا يُطلق أبداً لأن الزرّ الأصلي يبتلع الضغطة قبل أن يعمل المعالج.

وسلوك لوحة المفاتيح سلوك الزرّ نفسه: فـ Tab تبلغ الصفّ (ما لم يكن معطّلاً)، ويضغطه Enter أو Space، ويرسم `:focus-visible` حلقة التركيز 2px في التركيب مُزاحة 2px لتبقى داخل صندوق الصفّ. أما مفاتيح تنقّل القائمة — الأسهم وHome/End والكتابة للاختيار — فغير منفّذة هنا؛ ومضيف القائمة الذي يحتاجها عليه أن ينقل التركيز بين الصفوف بنفسه.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

لا يوسم الصفّ نفسه نشطاً إلا لأن المضيف يقارن التسمية المضغوطة بالحالية: فالضغط لا يبدّل شيئاً على الصفّ.

## إمكانية الوصول

- الصفّ `<button type="button">` حقيقي، فهو قابل للتركيز ويُضغط بـ Enter أو Space ويُعلَن زراً. واسمه الذي يُنطق به هو نصّ التسمية زائد ما تحمله فتحة اللاحقة — فعدّ يُقرأ بعد التسمية («Share shift S») أمر عادي، والرمز `aria-hidden` لا يُسهم بشيء.
- `role="menuitem"` تعِد بقائمة لا ينشئها المكوّن. فداخل حاوية `role="menu"` يُتوقّع بلوغ عنصر القائمة بمفاتيح الأسهم مع إدارة الحاوية للتركيز؛ وهذا الصفّ يترك ذلك للمضيف. وخارج حاوية كهذه يظل الدور مُعلَناً، فيُقرأ الصفّ عنصر قائمة في مجموعة بلا دلالات قائمة — ولهذا تضع كل الأمثلة هنا الصفوف في قائمة `role="menu"` مسمّاة.
- `active` بصرية فحسب. فالصفّ لا يكتب `aria-current` ولا `aria-selected` ولا `aria-pressed`، فلا تستطيع التقنية المساعِدة تمييز الصفّ الحالي عن غيره؛ وحين يهمّ ذلك سمِّ الحالة في التسمية أو وسم الصفّ من جهة المضيف.
- `danger` لون لا كلمة. فالقصد المدمِّر يبلغ التقنية المساعِدة عبر التسمية وحدها، فعلى التسمية أن تقول ما يحدث («Delete workspace» لا «Delete»).
- `disabled` تستعمل السمة الأصلية، فيغادر الصفّ ترتيب Tab ويُعلَن غير متاح. فالصفّ المعطَّل غير قابل للبلوغ لا خطأ يجرّبه المستخدم.
- تُرسم حلقة التركيز داخل الصفّ (`outline-offset: -2px`)، فتبقى ظاهرة حين يلتصق الصفّ بحافّة لوحة.

## المكوّنات ذات الصلة

- [MenuIdentityItem](./menu-identity-item.md) — صفّ الصورة الرمزية/الاسم فوق صفوف الإجراء هذه، بالحشوة نفسها وبلا تفاعل خاص به.
- [MenuSection](./menu-section.md) — التتابع المعلَّق `role="group"` من الصفوف الذي يعيش فيه هذا الصفّ عادةً.
- [NavItem](./nav-item.md) — صفّ التنقّل بصيغتيه المرساة والأكورديون، حين يجب أن يرتبط صفّ إلى مكان أو يفتح قائمة فرعية.
- [NavSidebar](./nav-sidebar.md) — شريط جاهز من صفوف التنقّل، حين تكون القائمة شريطاً جانبياً للتطبيق لا قائمة منبثقة.
