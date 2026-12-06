---
title: Drawer درج
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer درج

`HkDrawer` هو النافذة الراسية: لوحة تنزلق من إحدى الحواف الأربع فوق خلفية معتِمة ومُعتِّمة خلفياً. يحمل قواعد النافذة نفسها التي لدى [HkModal](./modal.md) — شريط عنوان بزر ✕، ومتن قابل للتمرير، وشريط تذييل اختياري، وحبس التركيز، وEscape والرفض بالنقر على الطبقة، وسجلّ إيماءة الرجوع — لكن هندسته تأتي من الحافة التي يرسو عليها لا من إطار متمركز.

- استعن به حين يكون السطح **شريطاً جانبياً** (تنقّل، أو مرشّحات، أو لوحة تفاصيل بجانب القائمة) أو **لوحة** متعمَّدة يجب ألا تبدو حواراً — لوحة إعدادات، أو سلسلة تعليقات، أو مجموعة مرشّحات.
- واستعن بـ [Modal](./modal.md) حين يجب أن تبدو المهمة مقاطعةً، وبـ [AdaptiveDialog](./adaptive-dialog.md) حين تكون اللوحة السفلية هي جواب *الهاتف* على حوار متمركز لا الشكل المقصود في كل عرض.
- `side="bottom"` هي صيغة لوحة الهاتف في العائلة: ترسو على فجوة اللوحة المشتركة، وتُقيَّد بصيغة المنفذ في العائلة، وتكدّس المنطقة الآمنة لشريط الصفحة الرئيسية في تذييلها. أما الأرصفة الجانبية (`left` / `right`) فتحفظ هندستها المكتبية على الهواتف.

## الاستيراد

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

صيغة Rust دالة عادية، `Drawer(DrawerProps { … })`. وداخل `rsx!` يمكن حذف كل خاصية، والدرج المغلق لا يرسم شيئاً. و`HkPad` هي نوع الخصائص الوحيد خارج تضمين الحزمة — فهي في `hikari_components::utils` لا في التمهيد.

## الجوانب والأحجام والطبقة

`side` يأخذ `left` / `right` (الافتراضي) / `top` / `bottom`. و`size` هو طول اللوحة على **محور رسوّها**: فعلى الجانبين العموديين يصير `width` بـ `max-width: 85vw`، وعلى الأفقيين `height` بـ `max-height: 70vh`. فـ `size="480px"` تعني شريطاً بعرض 480px على `right` وشريطاً بارتفاع 480px على `top`، مقيَّداً بسقف 70vh. وسلاسل أطوال CSS هي العقد — فقد ذهبت الإعدادات المسمّاة `small` / `medium` / `large` في الدرج القديم المتقاعد.

`overlay` يرسم الخلفية المعتِمة ويغذّي `aria-modal` أيضاً؛ وإطفاؤه يترك اللوحة وحدها على الصفحة، وهذا الشكل الصحيح لشريط دائم والشكل الخطأ لأي شيء حواري. والنقر على الطبقة يرفض حين تكون `closable` **و**`overlay` مفعّلتين معاً. ولا يوجد في Vue علم منفصل لتلك البوابة؛ وتضيف صيغة Rust `mask_closable` فوقهما (افتراضياً `true`، فتطابق السلوك الافتراضي في Vue) والنقر يحتاج `closable && overlay && mask_closable`.

`padding` يعيد ضبط المتن عبر رمز `--hk-pad` المشترك (`none` / `xs` / `sm` / `md` / `lg`)؛ وتركه غير مضبوط يحفظ حشو 1rem في الورقة للمتن. ومضيف Rust يكتب `Some(HkPad::Sm)` ويستورد النوع من `hikari_components::utils`؛ والسياج أدناه يترك الخاصية خارجاً فتبقى داخل التمهيد. و`panelClass` هو المخرج للوحة المنقولة — فالسمات تمرّ إلى جذر المكوّن لا إلى لوحة داخل جذر الطبقات — وتُلحق بعد معدّل الجانب، وهكذا يضبط المضيفون تجاوزات حشو المتن والتذييل.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

البطاقتان اللوحة المفتوحة نفسها مرسومة ساكناً: `hk-drawer-panel hk-drawer-left`، بعرض 288px، مقيَّدة بـ 85vw. و`drawer_panel_style(side, size)` و`drawer_panel_classes(side, panel_class)` في جانب Rust توأما `panelStyle` وقائمة الأصناف في Vue، إن أراد المضيف التفكير في الهندسة بلا رسم.

## الترويسة والمتن وشريط التذييل

تُرسم الترويسة حين يكون `title` **أو** فتحة `header` موجوداً. والفتحة **تستبدل** امتداد العنوان لا تنضمّ إليه — ولهذا تركّب [AdaptiveDialog](./adaptive-dialog.md) كتلة `title + slot` الخاصة بها لهيكل الهاتف. وزر ✕ يقعد في الطرف النهائي من ذلك الشريط كلما كانت `closable` صحيحة؛ ومع `closable: false` لا رفض للشريط، ولا يغلق Escape ولا الطبقة الدرج بعد ذلك.

والمتن هو منطقة التمرير (`.hk-drawer-body-wrap` يوضعه، و`.hk-drawer-body` منطقة التمرير)، وشريط التذييل لا يوجد إلا حين تُمرَّر فتحة `footer` — لا توجد خاصية `footerActions` هنا، فالمنادي الذي يريد صفّ إجراءات يكتبه في الفتحة.

**[D]** فروق مرئية في صيغة Rust:

- **لا حركة؛ وصنف الانتقال يبقى.** فآلة السطح في Vue تطبّق زوجاً `-from` ثم `-to` لانتقال واحد وتترك اللوحة المفتوحة بلا صنف إضافي. أما النظير فبلا مشغّل انتقالات، فتحمل اللوحة المفتوحة صنفها `-enter-active` طوال عمرها، وتحمل الطبقة صنفها الخاص. لا شيء يتحرّك إلى الداخل (فبلا إطار `-from` لا حالة بداية يُستكمل منها) ولا شيء يتحرّك إلى الخارج (فالإغلاق يزيل اللوحة فوراً — ولا يُصدر صنف خروج إطلاقاً). وأثر جانبي مرئي: قاعدة `-enter-active` (التحويل وحده) **تستبدل** انتقال `width` / `height` المعلن على `.hk-drawer-panel`، فالمضيف الذي يحرك تغيير `size` يفقد ذلك التحوّل ما دامت اللوحة مفتوحة. وهذا خسارة وفاء لا ميزة — فالنظير لا يحوّل الأحجام بنفسه أبداً.
- **لا نطاق z.** تكتب Vue `z-index` للطبقة واللوحة من مدير المنبثقات (اللوحة = الطبقة + 1). والنظير لا يكتب شيئاً: فترتيب DOM — الطبقة، ثم اللوحة — وسياق التكديس في المضيف هما ما يقرّر. والمضيف الذي يحتاج نطاقاً يحصره عبر `panel_class` أو رموزه الخاصة.
- **لا `<Teleport>`.** فكالدرج في نظير `Modal` يرسم في مكانه؛ والورقة تجعل الطبقتين أصلاً `position: fixed`.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## الأرصفة الأربعة، وما كل واحد منها له

`bottom` هو الرصيف الوحيد الذي تختلف **هندسة هاتفه** عن هندسته المكتبية: فعند 767px أو أقل يتوقف عن أن يكون شريطاً مثبّتاً عادياً وينضم إلى عائلة اللوحة — فيرسو على الخطّاف المشترك `--hk-sheet-bottom-gap`، ويُقيَّد بصيغة العائلة (`100vh`/`100dvh` ناقص الإزاحة العلوية) بـ `!important` فيخسر `max-height` المضمَّن الآتي من `size`، ويأخذ استدارة العائلة 12px، ويكدّس المنطقة الآمنة لشريط الصفحة الرئيسية في حشو تذييله. أما الأرصفة الجانبية فتحفظ هندستها في كل عرض، بما في ذلك عقد تذييلها.

`top` هو الشريط المنسدل (شريط أدوات، أو شريط إشعار) ويشترك مع `bottom` في قواعد الهندسة الأفقية، دون معالجة اللوحة الهاتفية للعائلة. و`left` / `right` هما الشريطان: لوحة مستديرة على حافتها الداخلية، وحدّ على الحافة الداخلية، وسقف 85vw نفسه.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## التفاعل

تُبقي البطاقة التفاعلية `modelValue` في `ref`: فزر ✕ والنقر على الطبقة وEscape كلها تُطلق `false`، والمضيف يكتبه عائداً. وتدفع Vue أيضاً سجلّ `backGuard` في التتبّع عند الفتح (مفعّل افتراضياً، مرهون بـ `closable`) فيغلق إيماءة الرجوع في النظام الدرجَ بدل التنقّل في الصفحة، وتعيد التركيز إلى من فتحه بعد الخروج. وصيغة Rust ليس فيها هذا ولا ذاك — فـ `on_close` فيها قناة الرفض الوحيدة، واللقطة لا تشغّلها أبداً. على شاشة اللمس، يتبع الدرج الأيسر أو الأيمن السحب الأفقي أيضًا: تجاوز 35% من عرض اللوحة — أو سحبة سريعة — يغلقه، والدفع الأقصر يعيده إلى مكانه.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**الخصائص** — `Drawer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## إمكانية الوصول

- اللوحة هي الحوار: `role="dialog"`، و`aria-modal` مربوطة بـ `overlay` (فلوحة مع إطفاء الخلفية تُعلَن غير حوارية)، و`aria-label` من `title`، و`tabindex="-1"` حتى تستطيع أخذ التركيز. وتُسقط Vue سمة `aria-label` كلياً حين لا عنوان، فالدرج بلا عنوان بلا اسم — والدرج الذي يأتي عنوانه من فتحة `header` عليه أن يسمّي نفسه بطريقة أخرى (`aria-labelledby` على محتواك، أو عنوان).
- تحصر Vue Tab داخل اللوحة، وتركّز أول عنصر قابل للتركيز حين يهبط طور الفتح، وتعيد التركيز إلى من فتحه بعد الخروج؛ وزر ✕ زر حقيقي اسمه من مفتاح الترجمة `hikari::drawer.close` ("Close"). وEscape يغلق ما دامت `closable`، وهو يتنازل لعنصر تحكّم متداخل استهلك المفتاح أصلاً.
- الطبقة سطح رفض بالمؤشر بلا دور وبلا وقفة Tab؛ ومسار لوحة المفاتيح إلى النتيجة نفسها هو Escape. والنقر على الطبقة مرهون بـ `closable` (و بـ `overlay`)، فشريط غير قابل للإغلاق لا يمكن رفضه بنقرة عابثة.
- على الهاتف يكون الرصيف الأسفل لوحةً لا صفحة ملء الشاشة: فيبقى مقيَّداً تحت الإزاحة العلوية فيظلّ هيكل مكدّس النوافذ فوقه مرئياً، ويبقي تذييله المنطقة الآمنة لشريط الصفحة الرئيسية خالية.
- **[D]** تكتب لوحة Rust `aria-label` *بلا شرط* — `aria-label=""` حين لا عنوان للدرج — لأن سمات rsx لا يمكن حذفها شرطياً. ولا يمكنك الوصول إلى السمة من المضيف لإضافة واحدة؛ فسمِّ درجاً ترويسته من الفتحة وحدها من داخل محتواه. وتتجاهل التقنيات المساعدة التسمية الفارغة، فالنتيجة العملية حوار بلا اسم لا حوار مسمّى خطأً.
- لا تشحن لوحة Rust حبس Tab ولا استعادة تركيز، وEscape لا يصلها إلا ما دام التركيز داخل اللوحة — فصفحة Rust وحدها يجب أن تنقل التركيز إلى الدرج بعد فتحه (واللوحة قابلة للتركيز عبر `tabindex="-1"`).
- على أجهزة اللمس، تكون اللوحة اليمنى أو اليسرى أيضًا سطح إغلاق بالسحب (35% من العرض، أو سحبة سريعة). وكالطبقة العلوية، لا تستجيب إلا للمؤشر: مسار لوحة المفاتيح للإغلاق يبقى Escape، وتخضع هذه الحركة لـ `closable`.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار المتمركز بقواعد النافذة نفسها.
- [AdaptiveDialog](./adaptive-dialog.md) — حوار يستخدم رصيف هذا الدرج الأسفل كهيكل هاتفه.
- [ConfirmDialog](./confirm-dialog.md) — تأكيد مدمج حين يكون القرار اختياراً بين زرين.
- [ProgressDialog](./progress-dialog.md) — نافذة تقدّم غير قابلة للإغلاق.
- [MenuPanel](./menu-panel.md) — حاوية الصفوف التي تملأ عمادةً متن الشريط الجانبي.
