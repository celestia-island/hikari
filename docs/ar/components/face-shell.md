---
title: هيكل الوظيفة
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell هيكل الوظيفة

`HkFaceShell` هو الإطار الوحيد الذي تعلّق عليه كل واجهة تطبيق كرومها: شريط ترويسة، وصف متن بشريط جانبي اختياري (أو درج على الهاتف)، ومنطقة محتوى إما تتمرّر داخل منفذ عرض محشوّ (**وضع document**) أو تُسلَّم المساحة كلها لتديرها بنفسها (**وضع stage**)، وشريط تذييل ثابت، وفتحة طبقات تُصيَّر أخيراً. و`HkAdminShell` هو هذا الصدَف مثبَّتاً على وضع document؛ أما وحدة تحكم تملك شريط إجراءاتها أو لوحة رسم تملك دورة حياة محتواها فتستهلك هذا المكوّن مباشرة.

- استهلكه مباشرة حين تكون الواجهة مسرحاً — لوحة ثنائية الأبعاد، أو مشهداً ثلاثي الأبعاد — أو حين تجلب الواجهة شريط إجراءاتها ولا يجب أن ترث قناة غلاف الإدارة.
- استهلك [AdminShell](./admin-shell.md) حين تكون الصفحة وحدة تحكم موثَّقة عادية: الإطار نفسه، مضافاً إليه توصيل شريط الإجراءات والغياب المقصود لوضع stage.
- الإطار **لا يشحن ورقة أنماط خاصة به** في أي من اللغتين: إنه يصيّر أصناف أدوات الإدارة الخاصة بالمضيف وبعض خطّافات التنسيق `hk-`، فالمضيف الذي لا يشحن ورقة الكروم تلك يحصل على البنية وليس عليها من الحُلّة شيء.

## الاستيراد

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` وأنواع حمولة فتحاته (`HkFaceShellSlots` و`HkFaceShellHeaderSlot` و`HkFaceShellSidebarSlot` و`HkFaceShellUserPanelSlot` و`HkFaceShellFooterSlot`) في برميل Vue، فيستطيع غلاف المضيف أن يطبع كائن `slots` الخاص به عليها ويحصل على تدقيق معاملات لكل فتحة. وفي جانب Rust يكون `FaceShell` مكوّناً في **جذر الحزمة** وخصائصه في التمهيد؛ ومعدّد الوضع هو `FaceShellContentMode` ومعدّد نمط السكة هو `FaceShellRailStyle`، وكلاهما في جذر الحزمة أيضاً.

## وضع document ووضع stage

تختار `content_mode` المضيفَ *حول* المحتوى لا المحتوى نفسه: ففي وضع document يُلفّ مسرح المحتوى في منفذ عرض قابل للتمرير (`overflow: auto`) داخل غلاف حشو، فتمرّر الواجهة الصفحة نيابةً عنك؛ وفي وضع stage يُصيَّر المسرح عارياً وتملك الواجهة التمرير ولوحات الرسم والطبقات العائمة. والمسرح نفسه واحد في الوضعين — فمع `content_key` يمرّ عبر التلاشي المتقاطع الخاص بالعائلة فيذوب تبديل الصفحة، ومن دونه تُصيَّر الفتحة مباشرة.

و`content_padding` خاصة بوضع document وحدها وتُطبَّق داخل منفذ العرض كي لا تُقصّ ظلال البطاقات عند الحافة. و`content_bleed_on_mobile` هي اشتراك لوحة الرسم لكل صفحة: تحت نقطة الانكسار يُسقَط الشطر الأفقي من الحشو بينما تبقى المهلة الرأسية؛ وقيمة حشو لا يستطيع الماسح إعادة كتابتها بأمان تعود إلى قيمتها الحرفية.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

بطاقة document صفحة وحدة تحكم عادية: محشوّة وقابلة للتمرير ومفتاحية كي يتلاشى تغيير المسار تلاشياً متقاطعاً. والفتحة في Vue دالة تتلقّى حمولة الكثافة؛ وفي النظير الفتحة عنصر، فيقرأ المضيف الكثافة من خصائصه الخاصة.

## فتحة الطبقات، ولماذا يوجد وضع stage

وضع stage هو الفرق الذي وُجد هذا المكوّن من أجله. فاللوحة أو لوحة الرسم أو المشهد ثلاثي الأبعاد يجب أن يملأ المنطقة تحت الكروم بلا غلاف حشو ولا منفذ عرض قابل للتمرير خاص بالإطار — فالمشهد يدير الاثنين، لأن عجلة فأرة فوق سطح رسم يجب أن تقرّب لا أن تمرّر صفحة. وتمرير `contentMode: FaceShellContentMode::Stage` (في Vue: `contentMode="stage"`) يُسقط الغلافين ويصيّر مسرح المحتوى مباشرة داخل العنصر الرئيسي.

و`overlays` تُصيَّر بعد شريط التذييل، داخل جذر الصدَف، فالطبقات العائمة التي تملكها واجهة — لوحة أدوات، أو خريطة مصغّرة، أو كومة تنبيهات عابرة — تجلس فوق أشرطة الإطار نفسه دون أن تُنقَل بـteleport إلى أي مكان.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

اسمان جديران بالانتباه في ذلك السياج: `content_mode` هي تهجئة النظير لـ`contentMode` في Vue، ومتغيّر المعدّد هو `FaceShellContentMode::Stage`. وفتحة الطبقات `Option<Element>`، فتحتاج `Some(…)`.

## الشريط الجانبي والدرج والسكة

الشريط الجانبي اختياري وله حياتان. على سطح المكتب يُصيَّر `<aside>` بعرض `sidebar_width` (افتراضياً `224px`) ويُخفى كلياً حين تُضبط `sidebar_collapsed`؛ وعلى الهاتف (تحت `mobile_breakpoint`، افتراضياً `1024`) ينتقل إلى `Drawer` يفتحه المضيف عبر `mobile_open` ويسمع عنه عبر `on_mobile_open_change`. و`nav_title` يسمّي الدرج، و`drawer_panel_class` تضيف خطّاف تحديد نطاق إلى لوحه، و`user_panel` تذييل الدرج.

و`sidebar_collapsible` تشترك في قدرة سكة الأيقونات: `aside.hk-sidebar-rail-host` يحمل لوح السكة وأجيال التلاشي المتقاطع والمقلّب، مع `sidebar_collapsed_width` (افتراضياً `56px`) عرضاً للسكة. وتقود Vue ذلك الشكل الهندسي بـ`useSidebarRail` (مكوث التحويم، والمهلة، وEscape، والتثبيت)؛ والنظير يعكس الشكل الهندسي ويعرض مُدخلات الآلة خصائصَ واستدعاءات عكسية — `rail_style` و`peeking` و`pinning`، وحواف المؤشر ولوحة المفاتيح.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

بطاقة Vue تقرأ كثافتها من حمولات الفتحات (`collapsed` و`peeking` و`inDrawer`)؛ وبطاقة Rust تحمل القيم نفسها في جانبها (`rail_style` و`peeking` والعرض الذي غذّتها به)، لأن فتحات النظير عناصر لا تحمل معاملات.

## الحالة ومنفذ العرض والاختلافات الموثَّقة

`viewport_width` هي جواب النظير عن القياس الحيّ في Vue: فـ`0.0` تعني "لم يُقس بعد" وتُقرأ على أنها سطح مكتب، فلا يومض الرسم الأول بالدرج الهاتفي، ويغذّي المضيف العرض المقيس بعد ذلك. أما Vue فتفتقيس النافذة الحيّة، وتقيّد الرسم الأول بسطح المكتب كي يتفق SSR والعميل، وتوسم نافذة ما قبل التركيب بـ`data-shell-booting` كي يمكن إبقاء الشريط الجانبي المضغوط خارج شاشة الهاتف بـ CSS.

**[D]** وبقية الاختلافات كما يذكرها ترويسة ملف النظير نفسه: آلة السكة للمضيف (فالمكوث والمهلة وEscape والتثبيت خصائصُ مُتحكَّم بها مع استدعاءات عكسية)؛ وتبديل السكة ومقلّبها مؤلَّفان من نظيريهما، والتبديل يأخذ الجيل `Element` عادياً، فالمعامل `{ rail }` المحدَّد النطاق زال؛ والفتحات المحدَّدة النطاق تصير حالة مُتحكَّم بها (`sidebar` / `user_panel` عنصران، والكثافة تأتي من الخصائص)؛ و`contentKey` تقبل رقماً في Vue و`String` هنا (والمضيف ينسّقها، والقيمة هوية فقط)؛ ولا teleport للدرج الهاتفي (فاللوح `position: fixed` في ورقته)؛ وخطّاف `onTransitionend` في `transitions` لا نظير محمول له، فالمضيف الذي يثبّت اللوح ينهي نافذة التثبيت بنفسه.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```
## هامش المحتوى المتجاوب

الصدفة التي لا تمرر `contentPadding` ترسم هندستها المتجاوبة الخاصة: `1.5rem` من الخلوص العمودي وهامش محتوى على كل جانب يتبع نافذة العرض — `clamp(16px, 4vw, 128px)`، من أرضية 16px للهاتف حتى 128px على شاشة حائط. كل حافة محتوى تحمل حينها سكة سحب: سحب أي سكة يضبط عرضا يدويا واحدا مشتركا لهذا الجهاز — يتحرك الهامشان معا ويبقيان متساويين — مقيّدا حيا ضمن `[16px, min(128px, 10vw)]` (قيمة محفوظة على شاشة عريضة تتقلص كلما ضاقت نافذة العرض)، محفوظا بوصفه القيمة الواحدة في تخزين السمة، ويعود إلى الصيغة بنقرة مزدوجة على أي سكة، أو بتركيز السكة والضغط على Delete أو Backspace. السكة separator حقيقي: الأسهم تحركها (Shift يوسع الخطوة)، والعرض المشترك الحالي هو قيمة الـseparator. السكك مسماة لكل جانب لتقنيات المساعدة، وقيمة الـseparator تحمل وحدتها بالبكسل، وDelete/Backspace على سكة مركزة يعيد ضبط الهامش المشترك.

التحويم أو التركيز بلوحة المفاتيح (focus-visible) أو سحب أيٍّ من السكتين يشعل الزوج المتماثل معا: مقبضا السكتين ورساما [EdgeGlow](./edge-glow.md) المشتركان يضيئان في آنٍ واحد كتوهج داخلي خافت على طول حافتي المحتوى (لا يضيء جانب واحد أبدا بمفرده)، والسحب يحرّك حافتي المحتوى معا. السكك والتوهج موجودان في تخطيط المستند المكتبي فقط: الهاتف يحتفظ بأرضية الصيغة 16px بلا أي chrome، ووجه المسرح يملك هندسته كليا، والصدفة التي تمرر `contentPadding` صريحا تأخذه حرفيا ولا ترسم السكك ابدا — الـpadding الصريح هو حكم المضيف. `contentPaddingAdjustable` (مفعل افتراضيا) هو الخيار لمن يريد الـpadding المتجاوب دون chrome السحب. Delta [D]: مرآة Rust ترسم نفس صيغة الـpadding المتجاوب، لكن السكك والعرض اليدوي والتوهج chrome زمن تشغيل Vue لا تعيد انتاجه.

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
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**الخصائص** — `FaceShell`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

منفذ عرض بعرض 390px مع ضبط `mobile_open` هو شكل الهاتف: الشريط الجانبي المكتبي زائل والدرج (بعنوان "Navigation") يحمل التنقّل. والراية مُتحكَّم بها، فضغطة داخل الدرج تريد إغلاقه تعود `on_mobile_open_change(false)`.

## إمكانية الوصول

- يصيّر الإطار عناصر `header` و`main` و`footer` حقيقية، فتصير الأشرطة معالم `banner` / `main` / `contentinfo` حين يكون الإطار التنسيق الأعلى للصفحة؛ وتداخله داخل مقال أو قسم يحصرها فيه.
- الشريط الجانبي `<aside>` — معلم `complementary` فقط حين يُسمّى — فالتنقّل داخله يجب أن يحمل عنواناً أو يجب تسمية التنقّل. ومضيف السكة يحفظ عنصر `aside` نفسه.
- الدرج الهاتفي هو `Drawer` المعكوس: إنه يملك السلوك الحواري للوح، بينما يملك هذا الإطار متى يُركَّب فقط. ولأن `mobile_open` مُتحكَّم بها، فإن نسيان إعادة كتابة الراية يترك الدرج مفتوحاً فوق المحتوى.
- لا يرسم الإطار زر القائمة المنسدلة؛ ففتحة `header` تتلقّى `showHamburger` / `onHamburger`، وعنصر التحكم الذي يصيّره المضيف هناك يملك اسمه المتاح (في Vue: مقلّب `Header` له وسمه الخاص).
- شريط التذييل ثابت في مستوى z الخاص بشريط الأدوات. وحجز ارتفاعه — فتحة `footer` مملوءة، أو `footer_height` صريحة — هو ما يبقي آخر صفوف المحتوى بلوغة فوقه.
- لا يحمل الإطار أي إدارة تركيز خاصة به: ترتيب التركيز يتبع DOM (ترويسة، فشريط جانبي/درج، فمحتوى، فتذييل)، وحبس الدرج الخاص هو السلوك الحواري الوحيد الحاضر.

## المكوّنات ذات الصلة

- [AdminShell](./admin-shell.md) — هذا الإطار مثبَّتاً على وضع document، بقناة شريط إجراءات الإدارة وبلا وضع stage.
