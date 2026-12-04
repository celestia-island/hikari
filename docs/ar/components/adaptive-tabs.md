---
title: AdaptiveTabs تبويبات متكيّفة
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs تبويبات متكيّفة

`HkAdaptiveTabs` قائمة تبويبات واحدة برسمين. على مساحة عرض عريضة *هي* شريط تبويبات: مجموعة الحبّات المتعارف عليها بمؤشر منزلق، والتنقّل بمفاتيح الأسهم، وفتحات الأيقونة لكل مفتاح. وتحت 768px تنطوي القائمة نفسها في مشغّل بنمط قائمة اختيار يعرض أيقونة التبويب النشط وتسميته وسهماً صغيراً، وقائمته المنبثقة تسرد الخيارات صفوفاً — وعلى الهاتف ترتفع تلك المنبثقة لوحاً سفلياً.

- عقد القيمة لا يتغيّر شكله أبداً: فـ `modelValue` زائد `update:modelValue` يقودان الشكلين، فيبقى رابط عميق مثل `?tab=` أو قيمة مربوطة بمخزن عاملةً عبر نقطة الانقطاع.
- استعمله لمجموعة الأزرار التي تثبّتها زخرفة الصفحة في فتحة وسط الترويسة أو التذييل، حيث يكون شريط عشر تبويبات مضغوطاً على هاتف إسرافاً في المساحة. أما الشريط الذي يجب أن يبقى شريطاً، بسلوك تمريره وإجراءات طرفيه، فهو `HkTabs` نفسه؛ وحقل القائمة المنسدلة العادي هو `HkSelect`.
- وهو يركّب ولا يعيد التنفيذ: فالذراع العريض `HkTabs`، والذراع الضيق `HkButton` زائد `HkSelectPanel`، وهذا المكوّن لا يملك إلا الفرع وصفوف الخيارات.

## الاستيراد

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

يُصدَّر المكوّن باسم `HkAdaptiveTabs` وبالاسم البديل القصير `HAdaptiveTabs`. وهذه الصفحة خاصة بـ Vue: فلا نظير لها في Rust، وسطح التبويبات في الـ crate هو `SegmentedTabs`، وهو يحاكي شريط `HkTabs` المكتبي وحده — فلا نقطة انقطاع فيه ولا مشغّل ولا لوح.

`tabs` مصفوفة من `TabItem` (`{ key, label, icon?, badge?, disabled? }`، وهو النوع نفسه الذي يأخذه `HkTabs`). والمفاتيح المكرّرة تُسقَط (الأولى تفوز) بدل رسم صفوف مكرّرة، وكلٌّ من `ariaLabel` وشعار بلا `label` ميسَّر يثير تحذيراً في الكونسول في بيئة التطوير فقط — وصفوف اللوح والشريط تتناصفان تلك القواعد.

والأمثلة مكتوبة كصادرات افتراضية كتليّة (`export default { setup() { return () => … } }`) لأنها تحمل `ref`؛ والمثال العديم الحالة يُكتب كدالة سهمية. وكل من الشكلين يفي بعقد الوحدة في صدَف المستندات.

## قائمة واحدة، فرعان

الفرع هو `useBreakpoint().isMobile`، أي عرض مساحة العرض تحت 768px — وهو العتبة نفسها التي تستخدمها عائلة الألواح في المكتبة، فيَقدُم الشكل الضيق بالضبط حين تَقدُم الألواح. ولا شيء في القيمة ولا في الأيقونات ولا في الشعارات يختلف بين الذراعين:

- يرسم الذراع العريض `HkTabs` مع تمرير `variant` و`block` و`renderPanels` و`ariaLabel`، وتمرير كل فتحة إليه — بما فيها فتحات `icon-<key>` لكل مفتاح؛
- يرسم الذراع الضيق `HkButton` (شفاف، صغير) يحمل أيقونة التبويب النشط، وتسميته، وسهماً `ChevronDown` يدور حين يكون المنتقي مفتوحاً؛ والزر `aria-haspopup="dialog"` مع `aria-expanded` تابع لحالة الفتح؛
- وصفوف الذراع الضيق أزرار تحمل `data-checked` على الخيار الحالي و`disabled` على التبويب المعطّل؛ والضغط على أحدها يغلق المنتقي ويُطلق `update:modelValue` ما لم يكن التبويب معطّلاً أو حالياً بالفعل.

و`variant` وضع عمل الذراع العريض — `pill` (الافتراضي، بدلالات `tablist` / `tab` / `aria-selected`) أو `segmented` (`radiogroup` / `radio` / `aria-checked`). والذراع الضيق يتجاهلها: فالشريط المنطوي منتقٍ واحد أياً كان.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## الأيقونات والشعارات تركب الشكلين

رمز التبويب يأتي من فتحة `icon-<key>` حين تزوّدها، ومن `TabItem.icon` فيما عدا ذلك — بالأولوية نفسها في الذراعين، فلا يفقد تبويب أيقونته حين تنطوي القائمة أبداً. والفتحة المسمّاة تغلب vnode المدخل، وهو ما يتيح للمضيف تبديل رمز دون إعادة بناء المصفوفة.

و`TabItem.badge` يركب [CornerBadge](./corner-badge.md) في الذراعين: بجانب التسمية على الشريط العريض، وبجانب تسمية الصف في المنتقي. ويطبّق المكوّن قواعد الشريط نفسها على الصفوف كي لا ينحرف الشكلان — فعدّ الصفر ما زال يُرسم (`showZero`: فعدّ التبويب معلومة حضور، لا ضجيج إشعار)، والافتراضي للمزاحة يتبع الموضع (فعلامات الجانب تلتصق، وعلامات الزاوية تُبقي خلوصاً 4px)، والتبويب بلا تسمية لا شعار له، لأن الشعار يرتكز على تسمية. مرّر `badge.label` دائماً (اسماً ميسَّراً مثل "3 active")، وإلا فالعلامة زخرفة بـ `aria-hidden` والعدّ لا يُعلَن في أي مكان.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## اختيار متغيّر، والخصائص الغائبة عن قصد

يجعل `block` الشريط العريض يملأ صفه (تخطيط صف النموذج)، ويقرّر `placement` أين تفتح المنبثقة الضيقة نسبةً إلى المشغّل — `bottom-start` افتراضاً (فتح للأسفل)، أو `bottom-center`، أو `bottom-end`، أو نظيرها `top-*` لمشغّل مثبّت أسفل مساحة العرض، مثل مجموعة وسط التذييل. والمنبثقة تنقلب تلقائياً حين لا يستطيع الجانب المختار استيعابها.

و`renderPanels` افتراضها هنا `false`، لا `true` كما في `HkTabs`: فهذا المكوّن يرسم مشغّلات، وفتحات الألواح لا تُدار هنا — فمرّر `true` فقط حين يزوّد المضيف فتحات الألواح للذراع العريض. وعناصر تحكّم السطح الخاصة بـ `HkTabs` لا تُمرَّر إطلاقاً: `disabled` (الشريط كله)، و`scrollable`، و`scrollbar`، و`startAction` / `endAction`، و`mergeKeys`. فمجموعة زخرفة الصفحة لا تعطّل نفسها كلياً ولا تحمل زخارف شريط؛ وإن كنت تحتاج إليها فأنت تريد `HkTabs` مباشرةً.

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## تحت نقطة الانقطاع

الذراع الضيق هو غرض المكوّن، ولقطة على مساحة عرض سطح مكتب لا تُظهره: فالفرع يُقرأ من `window.innerWidth`، فلا يتغيّر الشكل إلا حين تكون النافذة ضيقة فعلاً. غيّر الحجم إلى أقل من 768px فينطوي الشريط في المشغّل؛ واضغطه فتنفتح قائمة الخيارات لوحاً.

وتفصيلان يجعلان التبديل آمناً. عبور نقطة الانقطاع في أي اتجاه **يعيد ضبط راية الفتح**، لأن تبديل الفرع يفكّ تركيب اللوح في الدفعة نفسها ولا يستطيع مراقب الإغلاق على الهاتف داخل اللوح أن يعمل عبر فك تركيبه هو — وبدون إعادة الضبط فإن العودة إلى مساحة عرض ضيقة تعيد فتح اللوح بلا طلب، وتلك الإعادة تترك أيضاً مدخلاً زائداً في سجل الحارس الخلفي. وتسمية المشغّل تعود إلى `modelValue` الخام حين لا يطابق أي تبويب تلك القيمة، فالقيمة من رابط عميق متقادم ما زالت تعرض شيئاً بدل زر فارغ.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## إمكانية الوصول

- يسمّي `ariaLabel` أسطح الذراع الضيق الثلاثة دفعةً واحدة — زر المشغّل، وعنوان ترويسة اللوح، و(عبر `HkTabs` في الذراع العريض) الشريط نفسه. وإغفاله يثير تحذيراً في التطوير، ويبقى المشغّل واللوح بلا اسم.
- يحافظ الذراع العريض على دلالات `HkTabs`: `role="tablist"` مع `role="tab"` و`aria-selected` في وضع `pill`، و`role="radiogroup"` مع `role="radio"` و`aria-checked` في وضع `segmented`، وتنقّل بالأسهم وHome وEnd مع فهرس تبويب متنقّل، وتخطّي التبويبات المعطّلة.
- المشغّل الضيق زر بـ `aria-haspopup="dialog"` و`aria-expanded` حيّ، فيُعلَن وضع الفتح ولو كان دوران السهم مرئياً فقط؛ والسهم نفسه بـ `aria-hidden`.
- صفوف الذراع الضيق أزرار، لا عناصر `role="option"`: فالحالي يحمل `data-checked` (خطاف صنف)، لا `aria-checked`. فالمنتقي حوار أزرار لا صندوق قائمة، فيُعلَن الخيار الحالي عبر موضعه وتسميته لا عبر حالة تحديد — فاحرص على أن تكون التسميات متمايزة بما يكفي.
- الشعار بلا `label` بـ `aria-hidden`، ويُطلق تحذير في التطوير: فالعدّ سيكون موجوداً بصرياً وفي لا مكان في شجرة إمكانية الوصول. مرّر `badge.label` مع العدّ مدمجاً فيه ("12 unread").
- تُسقَط المفاتيح المكرّرة بصمت في الإنتاج (ويعيّنها تحذير في التطوير)؛ والإسقاط أأمن من رسم صفين يتشاركان هوية، لكن تصادم المفاتيح خلل في المضيف دائماً.

## المكوّنات ذات الصلة

- [CornerBadge](./corner-badge.md) — علامة العدّ التي يركبها `TabItem.badge` في الشكلين.
- [NavSidebar](./nav-sidebar.md) — شريط التنقّل الجاهز، حين يختار المبدّل صفحة لا تبويباً.
- [NavItem](./nav-item.md) — صف التنقّل الواحد، حين يكون المبدّل مقصداً في شريط جانبي.
- `HkTabs` — الشريط الذي يغلّفه هذا المكوّن على مساحات العرض العريضة، بخيارات التمرير والزخرفة التي لا يمرّرها عن قصد.
- `HkSelect` — حقل القائمة المنسدلة العادي، حين لا يوجد شريط تبويبات يُطوى إطلاقاً.
