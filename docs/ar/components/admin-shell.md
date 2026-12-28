---
title: صدَف الإدارة
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell صدَف الإدارة

`HkAdminShell` هو الوجه الإداري للصدَف المعمَّم في المكتبة: إطار بالارتفاع الكامل بترويسة علوية، وشريط جانبي اختياري على سطح المكتب (أو درج على الهاتف)، ومنطقة محتوى قابلة للتمرير بحشوتها الخاصة، وشريط تذييل ثابت لشريط الحالة. وهو غلاف رفيع فوق `HkFaceShell` في وضع **المستند** — فكل ما هو بنيوي يعيش في الصدَف الداخلي، وهذا المكوّن يضيف شيئاً واحداً بالضبط: قناة شريط الإجراءات التي تقرأها فتحة ترويسته.

- استعمله حين تحتاج صفحة وحدة تحكّم إلى الإطار الموثّق كاملاً: زخرفة في الأعلى، تنقّل في الجانب، منطقة محتوى واحدة قابلة للتمرير، وشريط حالة في الأسفل.
- أما الوجه الذي يملك شريط إجراءاته، أو لوحة رسم / مسرح ثلاثي الأبعاد يدير دورة حياة محتواه، فيستهلك `FaceShell` مباشرةً بدلاً من ذلك — ولهذا ليس وضع المسرح خاصية هنا.
- الأشرطة داخل الإطار مكوّنات عادية: ففتحة `header` تحمل عادةً `AdminHeader`، وفتحة `footer` تحمل عادةً `StatusBar`، والشريط الجانبي يحمل أي تنقّل تستخدمه وحدة التحكّم.

## الاستيراد

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` و`HkFaceShell` كلاهما في برميل Vue، مع أنواع حمولة الفتحات (`HkFaceShellSlots` و`HkFaceShellHeaderSlot`، …) التي يمكن لغلاف المضيف أن يكتب أنواعه عليها. وعلى جانب Rust فإن `AdminShell` مكوّن **في جذر الـ crate** وخصائصه في الـ prelude، فصيغة الكتلة في `rsx!` تعمل. وتُعيد وحدته تصدير الصدَف الداخلي أيضاً (`FaceShell` و`FaceShellProps` و`FaceShellContentMode` و`FaceShellRailStyle`) ومعاونات مسح الحشو، بما يحاكي ما يصدّره وحدة Vue من الموضع نفسه.

## الأُطر والفتحات والشيء الوحيد الذي يضيفه الغلاف

الإطار إطار الصدَف الداخلي: ترويسة علوية، وصف متن يحمل الشريط الجانبي ومنطقة المحتوى الرئيسية القابلة للتمرير، وتذييل ثابت يملؤه المضيف. وفتحاته `header` و`sidebar` و`user_panel` (تذييل الدرج) و`content` و`footer` و`overlays`. وفي Vue كل فتحة دالة مقيدة النطاق — فتستقبل `header` القيم `isDesktop` و`showHamburger` و`compact` و`onHamburger` و`onOpenDrawer` و(عبر هذا الغلاف) `actions`؛ وتستقبل `sidebar` القيمتين `collapsed` / `onNavigate`، وفي نسخة الدرج `inDrawer`. وفي النظير الفتحة عنصر `Element`، فيقرأ المضيف الكثافة من خصائصه ويغلق الدرج عبر `on_mobile_open_change(false)` بدل `onNavigate` المحقونة.

وما يضيفه غلاف Vue هو شريط الإجراءات: فينادي `provideActionBar()` ويسلّم الإجراءات المسجَّلة إلى فتحة الترويسة كقائمة vnodes مسطّحة، بترتيب الفتحات. **[D]** وتلك القناة لا يمكن محاكاتها — فمخزن provide/inject خطّاف مقيد بنطاق الرسم في إصدار tairitsu هذا — لذلك لا تتلقى فتحة `header` المنظورة أي وسيط `actions`، ويمرّر مضيف Rust كتلة إجراءاته إلى عنصر ترويسته مباشرةً. ومنطقة الوسط الحكاية نفسها من الجانب الآخر: فصدَف Vue يقرأ الشريط الموفَّر فوقه ويُمرّر `center`، بينما يأخذ النظير `center` على `AdminHeader` فقط.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

تصف البطاقتان الإطار نفسه. فبطاقة Vue تسلّم الترويسة إلى `HkAdminHeader` والتذييل إلى `HkStatusBar` لأنهما المكوّنان المقصود بهما الشريطان؛ وبطاقة Rust تحفظ حدود الفتحات نفسها بترميز عادي، لأن كل فتحة في النظير ليست إلا عنصراً.

## عقد الحالة الخاضعة للتحكم

يحفظ صدَف Vue راية درجه للهاتف وآليته للسكة (زمن التربّص والمهلة والتثبيت) داخل المكوّن. ولا يستطيع النظير ذلك — فالإشارات المقيدة بالنسخة يُعاد تخصيصها مع كل رسم في إصدار tairitsu هذا — لذا فكل ما كان الصدَف الداخلي يخزّنه **خاصية خاضعة للتحكم** هنا: `mobile_open` مع `on_mobile_open_change`، و`sidebar_rail_style` مع `on_sidebar_rail_style_change`، و`peeking`، و`pinning`، و`viewport_width` يغذّيها المضيف. وتظهر حواف مؤشر السكة ولوحة المفاتيح كـ `on_rail_pointer_enter` / `_leave` / `_move` و`on_rail_keydown`، فالمضيف الذي يريد سلوك التربّص بالتحويم ينفّذ الآلة بدل أن يتشعّب الإطار.

وهناك خاصيتان للحجم تهمّان كل مضيف: `viewport_width` (الافتراضية `0.0`، أي "لم يُقَس بعد"، وتُقرأ كسطح مكتب كي لا يومض الدرج في الرسم الأول) و`mobile_breakpoint` (الافتراضية `1024`). والصدَف الداخلي يقرّر سطح المكتب من الدرج بهذا الزوج، بينما يقيس جانب Vue النافذة الحيّة ويقيّد الرسم الأول بسطح المكتب كي يتوافق SSR والترطيب.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

نمط السكة وراية الدرج هما ما يكتبه المضيف عائدة؛ ولا شيء في الإطار يحفظهما، فوحدة التحكّم التي تتذكّر الطيّ عبر إعادة التحميل تخزّن القيمة بنفسها. وبطاقة Vue تربط `sidebarRailStyle` كخاصية أحادية الاتجاه. والقناة معلَنة ومُطلَقة من الصدَف الداخلي لا من هذا الغلاف، فمستمع مكتوب على `HkAdminShell` لا يجتاز فحص الأنواع (فيرفض vue-tsc `onUpdate:sidebarRailStyle` هناك بعبارة "does not exist on type …"). والمضيف الذي يحتاج إلى أن تُسمع القلبة يستعمل الصدَف الداخلي وقناته، أو يحتفظ بالغلاف ويعامل الخاصية كحالة يضبطها بنفسه؛ والنظير يصوغ الانفصال نفسه كخاصية زائد `on_sidebar_rail_style_change`.

## وضع المحتوى والحشو واختلافات الوجه

يعلن الغلاف خاصية `contentMode` مع أن الوجه الإداري هو وضع المستند بالتعريف: فالإعلان موجود كي لا تتسرّب سمة `content-mode="stage"` شارداً إلى الصدَف الداخلي (حيث *هي* خاصية) وتقلب الإطار بصمت. وفي النظير لا توجد خاصية كهذه إطلاقاً — فالإسقاط يثبّت `content_mode` على المستند — وهو الضمان نفسه من طريق أقوى.

و`contentPadding` يُطبَّق على غلاف داخلي، لا على حاوية التمرير، فلا تُقصّ ظلال البطاقات عند حواف مساحة العرض أبداً. و`contentBleedOnMobile` هو اختيار كل صفحة لوحات الرسم: تحت نقطة الانقطاع يُسقَط النصف الأفقي من الحشو وتبقى الخلوص الرأسي، وسلسلة حشو لا يستطيع الماسح إعادة كتابتها بأمان (كلمة CSS شاملة وحيدة، أو تعليق، أو تهريب بشرطة مائلة عكسية، أو `!important`، أو دوال أو اقتباسات غير متوازنة) تعود إلى القيمة الحرفية بدل المخاطرة بتصريح يُسقطه المتصفح كله. و`contentKey` يمرّر المحتوى عبر التلاشي المتبادل للعائلة فيتلاشى تبديل الصفحة بدل القطع الحاد.

**[D]** الاختلافات الموثّقة، باختصار: `sidebarPeekDelay` و`sidebarPeekGrace` متقاعدتان مع آلة التربّص (فتمرير قيمة بالمللي ثانية لا يضبط شيئاً، لأن مؤقتات التربّص تعيش في `useSidebarRail` الذي لا نظير له)؛ وقناة شريط الإجراءات غائبة كما وُصف أعلاه؛ و`onSidebarRailStyleChange` يحفظ معناه عبر الغلاف؛ و`contentMode` ليست خاصية لأن هذا الوجه *هو* وضع المستند. ويحمل الإطار أيضاً خطافات `data-*` الخاصة بالصدَف — فـ `data-shell-booting` موجود في Vue لبوّابة نقطة الانقطاع قبل التركيب ولا معنى له في النظير، حيث العرض خاصية من الرسم الأول.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

تُدخل البطاقة صفحة شبه لوحة رسم في النزيف على الهاتف وتحجز صراحةً ارتفاع شريط التذييل، وهي حالة "المضيف يثبّت شريطه الثابت خارج الإطار" التي وُجدت الخاصية من أجلها. وبلا فتحة تذييل وبلا الخاصية لا يُحجز شيء.

الـ`contentPadding` غير الممرر يسلم الهندسة لهامش المحتوى المتجاوب للصدفة الداخلية — هوامش جانبية تتبع نافذة العرض وسكة سحب على كل حافة؛ انظر [FaceShell](./face-shell.md). الـ`contentPadding` الصريح يبقى حكم المضيف حرفيا ولا يرسم أي chrome؛ الفقرات أعلاه تصف الشكل الصريح.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**الخصائص** — `AdminShell`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## إمكانية الوصول

- يرسم الإطار عناصر `header` و`main` و`footer` حقيقية حول المناطق التي يركّبها، فتصير الأشرطة معالم `banner` / `main` / `contentinfo` حين يكون الصدَف تخطيط الصفحة الأعلى؛ وتعشيشه داخل مقال أو قسم يقيّدها.
- الشريط الجانبي عنصر `<aside>` (أو غلاف مضيف السكة حوله) — معلَم `complementary` حين يُسمّى فقط، فالتنقّل بداخله ينبغي أن يبدأ بعنوان أو أن يحمل `nav` نفسه تسمية.
- درج الهاتف `Drawer` حقيقي بسلوك تركيزه وإغلاقه؛ والإطار لا يقرّر إلا متى يُركَّب. و`mobile_open` يتحكم به المضيف، فالمضيف الذي ينسى كتابة الراية عائدة يترك الدرج مفتوحاً خلف الستارة.
- زر القائمة الثلاثية الذي ترسمه فتحة الترويسة يأتي من عنصر التحكّم الخاص بالفتحة (`showHamburger`) — فالإطار لا يرسمه، واسم المبدّل الميسَّر مسؤولية الترويسة (`AdminHeader` يوفّر واحداً لزره هو).
- شريط التذييل `position: fixed` مع طبقة أدوات، فيُغطّى ما تمرّر تحته من محتوى بصرياً؛ وحجز ارتفاع الشريط (فتحة `footer` مملوءة، أو `footer_height` صريح) هو ما يبقي الصفوف الأخيرة قابلة للوصول.

## المكوّنات ذات الصلة

- [AdminHeader](./admin-header.md) — الشريط العلوي ثلاثي المناطق الذي يدخل فتحة `header` في هذا الصدَف، بزر القائمة الثلاثية للهاتف وقائمة المستخدم المنسدلة.
