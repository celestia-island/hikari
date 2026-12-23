---
title: قائمة
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu قائمة

`HkMenu` هي القائمة المتتالية في المكتبة: أعطها مدخلاً واحداً لكل إجراء (`children` على التي تتفرّع) فتُصيّر قائمة — منبثقة مرتكزة على سطح المكتب، ومكدّساً من اللوحات السفلية على الهاتف — مستوى واحداً في كل مرة، مستوياتها العميقة مرتكزة على الصفّ الذي فتحها. أما العرض فليس للمكوّن نفسه: فكل مستوى يُصيّر عبر `HkSelectPanel`، وهو سطح القائمة المنسدلة نفسه الذي تستعمله القوائم المنسدلة في المكتبة، فيكون الإغلاق بالنقر خارجاً وEscape ومكدّس z للمنبثقات ومدخل حماية الرجوع لكل مستوى مشتركةً لا معاد كتابتها.

- صيغته الأخرى، `variant="sidebar"`، ليست منبثقة أصلاً: بل قائمة تنقّل رأسية مضمّنة بمجموعات قابلة للطيّ، لدرج أو شريط إعدادات لا شيء فيه يُفتح.
- الصفوف يرسمها هذا المكوّن؛ وتركيب الصفّ الواحد ينتمي إلى [MenuActionItem](./menu-action-item.md) (صفّ إجراء) و[MenuIdentityItem](./menu-identity-item.md) (صفّ ترويسة شخص / مساحة عمل) و[MenuSection](./menu-section.md) (تتابع بتعليق)، والحاوية العادية التي تعيش فيها تلك الصفوف هي [MenuPanel](./menu-panel.md).
- `Menu` في crate Rust تشترك في اسم هذه الصفحة وهي مكوّن مختلف: انظر [Menu (Rust)](./menu-rust.md).

## الاستيراد

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` خاصّ بـ Vue — فلا نظير له في crate Rust (فـ `Menu` فيها مكوّن أصيل في الحزمة، وهو الأصل الذي سبق النظير). والنوع العام `HkMenuItem` يُصدَر بجانب المكوّن.

## العناصر والتتالي والصفّ النشط

العنصر هو `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`. و`icon` **مكوّن** لا اسم (مرّر الرمز المستورد، مثل `Settings`)، ويُرسم بحجم 16px في خانة الأيقونة في الصفّ؛ و`iconNoScale` توسم رمزاً حجمه ذو دلالة (نقطة حالة) فيسافر مع انقلاب الشريط في الوضع الجانبي دون تدرّج في حجمه. و`badge` حبّة عدّ محاذاة لليمين ولا تُصيّرها إلا صيغة الوضع الجانبي. والعنصر ذو `children` غير الفارغة فرعٌ لا إجراء.

و`open` مطلوبة ومضبوطة: فتُصيّر القائمة شجرة اللوحات ما دامت صحيحة وتبقى مركَّبة نافذة خروج واحدة (320ms) بعد أن تنقلب كاذبة، لتستطيع اللوحات أن تتحرّك إغلاقاً. والإغلاق — نقرة خارجاً أو Escape أو اختيار ورقة — يُطلق `update:open` بـ `false`؛ والمضيف يكتب القيمة عائدةً. وضغطة الورقة تُطلق أيضاً `select` بمفتاح العنصر والعنصر نفسه.

و`checked` تُدخل المستوى في عمود علامة الصحّ الأمامي: فـ `checked: true` ترسم العلامة، والعنصر `false` يرسم بديلاً فارغاً لتبقى التسميات مصطفة، و`"auto"` تحجز العمود فقط حين يضبط عنصر ما في ذلك المستوى `checked` أصلاً. فقائمة إجراءات عادية لا تُظهر عمود صحّ بالتالي.

و`activeKey` (في صيغة الوضع الجانبي) توسم الصفّ الحالي؛ والمجموعات التي تحتويه تنفتح بنفسها عند التركيب، فيُظهر شريط جانبي جديد أين أنت.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

صيغة الوضع الجانبي هي الجزء من `HkMenu` الذي يُصيّر دون سطح مرتكز، فهي ما تعرضه المعاينة. والعنصر المضبوط عليه `checked` يُصيّر خانة الصحّ (ورمز `Check` أعلاه هو العلامة نفسها)؛ وكلا قيمتَي `checked` ترسمان العمود.

## الارتكاز والتموضع وسقف اللوحة

لا تُصيّر صيغة المنبثقة مضمّنة أبداً: فـ `HkMenu` تُصيّر `HkSelectPanel`، وكل واحدة تنقل نفسها إلى متن المستند. ولهذا ثلاث نتائج:

- **على المضيف أن يوفّر مرتكزاً.** `anchorRef` كائن `{ getBoundingClientRect(), contains() }` — فالعناصر الحقيقية مؤهَّلة، وكذلك المرتكز المصطنع. ومع `null` لا ضلع موضوعاً للوحة تتعلّق به وتُحصر في منفذ العرض فحسب، فمرّر مرتكزاً كلما تعلّقت القائمة بمُشغّل.
- `placement` تختار الضلع الأساسي (`bottom-start` افتراضياً، زائد بقية الأضلاع `*-start`) و`offset` الفجوة (6px افتراضياً)؛ و`autoFlip` (افتراضية `true`) تنقل لوحةً لا يتّسع لها ضلعها الموضوع إلى الضلع الرأسي المقابل، و`matchAnchorWidth` تجعل المنبثقة تأخذ عرض المرتكز.
- `maxHeight` تحدّ **المنبثقات المكتبية في كل المستويات** (طول CSS مثل `min(18rem, 45dvh)`)؛ أما لوحات الهاتف فتتجاهلها لأن اللوحة تلتصق بمحتواها حتى سقف العائلة البالغ 80% من منفذ العرض. و`aboveChrome` تنقل اللوحات إلى الجذر الأعلى لترسم قائمةٌ مُشغّلها على شريط عنوان نافذة فوق الشريط لا تحته.

ولأن المنبثقة منقولة، لا يُظهر مثالُ صيغة المنبثقة **شيئاً في صندوقه الخاص**: فالبطاقة تلتقط شجرتها الفرعية وحدها، واللوحات ليست فيها — ففي موقع التوثيق ترسم فوق الصفحة بدلاً من ذلك. وتبقى الأمثلة في هذه الصفحة على صيغة الوضع الجانبي، وهي تُصيّر مضمّنة، وتستعمل نموذج العنصر نفسه.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

تحوّل `defaultExpandGroups` الأكورديون إلى جدول محتويات — فكل مجموعة تبدأ مفتوحة ولا يغلق واحدة إلا طيّ المستخدم. و`collapsed` تبدّل الشريط الجانبي إلى نمط شريط الأيقونات: فتصير الصفوف أزرار أيقونية في الوسط تسميتها في تلميح، وتتحوّل الشعارات إلى نقطة زاوية، ويصير ترويسة المجموعة صفّ سهم يُفتح أبناؤه تكراريّاً رغم ذلك. والورقة بلا أيقونة ترتدّ إلى أول محرف من تسميتها، فلا تختفي وجهة خلف رمز ناقص.

## الفتحات: الترويسة والترويسة المثبّتة وما قبل العنصر

يأخذ المستوى الجذري ثلاث فتحات.

- `header` شريط متمرّر **فوق** الصفوف، داخل منطقة تمرير اللوحة — مكان تسمية قسم أو بطاقة هوية.
- `pinnedHeader` زينة يجب ألا تتمرّر: مرّر إليها حقل بحث بترشيح حيّ فيتمرّر التصفّح تحتها بدلاً من أن يأخذها معه.
- `before-item` ذات نطاق (`{ key }`) وتُستدعى مباشرةً قبل **كل صفّ جذري**؛ وتُغرَز عقدها كسوابق مباشرة لذلك الصفّ، بلا غلاف ولا فاصل، فيوفّر المضيف ترميز الصفّ. ووُجدت للصفّ الاستثنائي الذي يجب أن يجلس مباشرةً فوق صفّ آخر — إجراء حساب فوق «Log out». وهي خاملة في مستويات التتالي، وفي اللوحات الفرعية للهاتف، وحين تستبدل فتحة افتراضية نموذج العناصر.

ولا تحمل مستويات التتالي واللوحات الفرعية للهاتف لا `header` ولا `pinnedHeader`.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

تقرأ صيغة الوضع الجانبي فتحة `header` نفسها — شريطها الخاص فوق الصفوف، بصنف الغلاف نفسه — فتحتفظ قائمة حساب بتركيب واحد سواء انبثقت على سطح المكتب أو جلست في درج. **أما `pinnedHeader` و`before-item` فتنتميان إلى المستوى الجذري لصيغة المنبثقة وحده**؛ والشريط الجانبي يتجاهلهما.

## سلوك تُسلّمه آلية اللوحة

عدّة سلوكيات تنبع من التصيير عبر `HkSelectPanel` لا من شيء تفعله `HkMenu` نفسها:

- **التتالي على سطح المكتب.** ضغطة فرع تفتح (أو تبدّل إلى) لوحة متداخلة مرتكزة على ذلك الصفّ — إلى يمينه، وتنقلب يساراً حين ينفد منفذ العرض. وتحويم فرع شقيق يبدّل القائمة الفرعية المفتوحة إليه؛ وتحويم صفّ في مستوى يطوي كل ما هو أعمق. وضغطات الورق تُطلق `select` وتغلق القائمة.
- **لوحات الهاتف.** تحت نقطة الكسر 768px على مستوى المكتبة يرست كل مستوى، بما فيه الجذري، كلوحة سفلية خاصة به بحجاب ومقبض وعنوان اللوحة. ولكل مستوى مدخل حماية رجوع واحد، فيغلق إيماءة الرجوع في النظام مستوى واحداً بالضبط.
- **النقرات الخارجية تُنسب بالعمق.** فيسجّل مستمع في مرحلة الالتقاط أعمق مستوى قائمة وقعت فيه النقرة، ويُتجاهَل طلب إغلاق اللوحة طالما كانت النقرة تنتمي بوضوح إلى لوحة أعمق — فاللوحات أشقّاء منقولون لا DOM متداخل، وإلا لهدمت اللوحات السطحية تحت العميقة.
- **ضغطة الورقة تلغي إرجاع حماية الرجوع** قبل الإغلاق، لأن انتقالاً غير متزامن يجب ألا يُرتدّ بـ `history.go(-n)` المؤجّل.

و`mobileBreakpoint` محفوظة للتوافق مع الواجهة البرمجية ولم تعد تقرّر شيئاً — فسطح اللوحة المشترك يملك ذلك القرار. و`title` تسمّي ترويسة اللوحة السفلية والاسم الذي يُنطق به للمنبثقة؛ و`collapsed` و`defaultExpandGroups` و`activeKey` خاصة بالوضع الجانبي.

## إمكانية الوصول

- مستويات صيغة المنبثقة `HkSelectPanel`: فالجذر يأخذ `title` اسماً يُنطق به، ومستوى تتالٍ يأخذ اسم صفّ الفرع الذي فتحه، ولوحة الهاتف تأخذ تسمية الصفّ ترويسةً لها. وبدون `title` تكون المنبثقة المكتبية بلا اسم.
- تصيّر `HkMenu` صفوفها أزراراً عادية (`button.hk-menu-row`) داخل تلك اللوحة — لا بُنية `role="menu"` / `role="menuitem"`. فاللوحة توفّر دلالات الحاوية (حواراً في لوحات الهاتف، بعنوانه اسماً له) لكن لا تنقّل قائمة بمفاتيح الأسهم، فلا تعِد بسلوك مفتاح Menu: فالصفوف تُبلَغ بـ Tab.
- صيغة الوضع الجانبي `<nav>` تسمّيها `title` (وترتدّ إلى «menu» حرفياً). وصفوفها أزرار، ومفاتيح مجموعاتها أزرار تحمل `aria-expanded` و`aria-haspopup="true"` — فتُعلَن حالة الفتح/الإغلاق، والطيّ انتقال ارتفاع يحترم الحركة المخفّفة ومفتاح الحركة العام.
- في نمط الشريط يأخذ كل صفّ تسميته (زائد عدّ الشعار) كـ `aria-label` عبر تلميح، ويحمل الصفّ النشط أيضاً `aria-current="page"`، فيبقى عمود أيقوني فقط مقروءاً.
- `checked` على صفّ في الوضع الجانبي ترسم خانة صحّ `aria-hidden`؛ ولا يُذكَر الحالة في الاسم الذي يُنطق به للصفّ، فاقرن الصحّ المرئي بصياغة في التسمية حين تكون الحالة مهمة.
- الصفّ `disabled` زرّ معطّل أصلياً؛ و`danger` لون فحسب، فالصفّ المدمِّر يحتاج صياغة تقول ذلك.

## المكوّنات ذات الصلة

- [Menu (Rust)](./menu-rust.md) — `Menu` / `MenuItem` / `SubMenu` في Rust: الاسم نفسه، ومكوّن مختلف لا نظير له.
- [MenuPanel](./menu-panel.md) — حاوية القائمة العادية التي تشحنها اللغتان، لقائمة مفتوحة دائماً.
- [MenuActionItem](./menu-action-item.md) و[MenuIdentityItem](./menu-identity-item.md) و[MenuSection](./menu-section.md) — الصفوف والتتابع المعلَّق الذي يُبنى منه تركيب هذه القائمة.
- [NavSidebar](./nav-sidebar.md) و[NavItem](./nav-item.md) — الشريط والصف التنقّليان، حين تكون القائمة مسارات لا إجراءات.
