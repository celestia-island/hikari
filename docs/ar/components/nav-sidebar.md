---
title: شريط تنقّل جانبي
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar شريط تنقّل جانبي

`HkNavSidebar` نطاق التنقّل الجاهز: أعطِه مدخلاً لكل مسار في التطبيق فيرسم صفاً لكل منها، ويعلّم الصف الذي يساوي مساره المسار الحالي، ويبلّغ عن الضغطة حدث تنقّل مع المسار الهدف. وهو أقصر طريق من مصفوفة مسارات إلى شريط جانبي عامل — فالصفوف [NavItem](./nav-item.md)، فيرث النطاق نحو ذلك الصف، واللوح المحيط به هو [Sidebar](./sidebar.md).

- حين يكون التنقّل لك — مجموعات وترويسات وتذييل وسكة أيقونات تنطوي — ابنِ الصفوف مباشرة من [NavItem](./nav-item.md) داخل [Sidebar](./sidebar.md)؛ فهذا المكوّن يرسم قائمة مسطّحة واحدة دائماً.
- ومسارات النطاق تُقارن سلاسلَ عادية، فهو يناسب مضيفاً يملك توجيهه. أما مسار الأسلاف فوق الصفحة فشأن [Breadcrumb](./breadcrumb.md).
- وخاصيتان فيه لا تفعلان ما توحي به أسماؤهما — `collapsed` لا يغيّر شيئاً في Vue، وصيغة Rust ترسم النطاق بلا اللوح. وكلتاهما موثّقة أدناه بدل أن تُترك لتكتشفها.

## الاستيراد

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الصيغة في Rust دالة عادية، `NavSidebar(NavSidebarProps { … })`؛ وخاصية `navItems` في Vue هي `items` هناك. وداخل `rsx!` يجوز إغفال كل خاصية، والقائمة المُغفَلة ترسم نطاقاً فارغاً.

## المداخل والمسار النشط والشعارات

كل مدخل `{ key, icon, label, route, disabled?, badge? }`. و`icon` *اسم* — أحد المفاتيح العشرين في جدول أيقونات المكوّن نفسه (`chart` و`plug` و`bot` و`cpu` و`zap` و`folder` و`radio` و`monitor` و`box` و`link` و`key` و`shield` و`bar` و`gauge` و`mic` و`settings` و`panels` و`bell` و`share` و`manifest`) — لا اسم مكوّن رمز؛ والمفتاح خارج الجدول لا يرسم أيقونة لكنه يحفظ خانة الأيقونة الفارغة، فتبقى التسميات مصطفّة.

و`currentRoute` يُقارن بمسار كل مدخل بتساوٍ حرفي تام: بلا مطابقة بادئة ولا تطبيع لشرطة نهاية، فـ `/dashboard/` و`/dashboard` مساران مختلفان. والضغطة تُطلق `navigate` بمسار المدخل المضغوط — فالنطاق لا يغيّر الصف النشط بنفسه أبداً، والمضيف هو من يقرّر هل يأخذ المسار مفعوله.

و`badge` يرسم حبّة صغيرة بعد التسمية، باسم ميسَّر "‹badge› pending" ("3 pending"). وتُتجاوَز حين تكون سلسلة الحبّة فارغة. وفي Vue ذلك النص مثبَّت إنجليزياً حرفياً؛ وصيغة Rust ترسم النص نفسه عبر حزمة الترجمة (`components.hk.navSidebar.badgePending`، `"{badge} pending"`)، فيستطيع المضيف ترجمته هناك.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## اللوح، ولماذا لا يفعل `collapsed` شيئاً

في Vue يُركَّب النطاق داخل `<HSidebar width="224px">`: فزخرفة اللوح وجسم التمرير والحدود لـ [Sidebar](./sidebar.md)، وهذا المكوّن لا يزوّد إلا الـ `<nav>` وصفوفه. وتلك العرض حرفي في المكوّن، فالنطاق دائماً بعرض 224px داخل أي عمود يمنحه المضيف.

و`collapsed` معلَنة على هذا المكوّن ثم لا تُمرَّر إلى اللوح إطلاقاً — فرسم Vue يمرّر `width` ولا شيء غيرها. ولذلك يبقى النطاق بعرضه الكامل وتسمياته ظاهرة أياً كان ما تقوله الراية، وصيغة Rust تحتفظ بالخاصية لتكافؤ السطح وتُنتج الرسم نفسه بدل اختراع تخطيط مطويّ لا تستطيع صيغة Vue إظهاره. وللحصول على سكة أيقونات استعمل سكة [Sidebar](./sidebar.md) الخاصة (خاصيتاها `collapsible` / `collapsed`)، أو ابنِ الصفوف بنفسك.

وصيغة Rust **لا** ترسم اللوح: فـ `Sidebar` في الـ crate مكوّن أصيل فيه (الأصل الذي سبق النظير)، فنظير `HkSidebar` غير متاح للتركيب بعد. و`NavSidebar` يرسم الـ `<nav>` بالضبط الذي يضعه Vue داخل اللوح ويترك اللوح للمضيف، ويُصدّر العرض الذي يجب أن يستعمله في `nav_sidebar_panel_width()` (`"224px"`).

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

الصفان أعلاه متطابقان عن قصد: فـ `collapsed` خامد على الجانبين.

## الأيقونات ومفردتان

Vue يحلّ مفتاح أيقونة كل مدخل إلى مكوّن lucide، فيرسم النطاق ما تحمله تلك المجموعة. ونظير Rust يحلّ المفاتيح العشرين نفسها على تعداد `MdiIcon` صغير عن قصد في الـ crate: فتسعة لهما نظائر تامة (`zap` و`mic` و`settings` و`panels` و`bell` و`box` و`chart` و`bar` و`manifest`) والأحد عشر الأخرى أقرب رمز في المجموعة الصغرى — فـ `plug` سهم ثنائي الاتجاه، و`folder` كتاب مفتوح، و`radio` سهم يمين، و`monitor` انقسام عمود، و`link` تفريعة، و`key` وسم، و`shield` دائرة صح، و`share` توسيع أفقي، و`cpu` / `bot` مكعّب وفقاعة محادثة. والمفتاح المجهول إخفاق على الجانبين ويترك خانة الأيقونة فارغة. و`nav_sidebar_icon(key)` هو التعيين الخالص إن احتاج المضيف وضع الرمز نفسه في موضع آخر.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `navigate` | — |

### Rust

**الخصائص** — `NavSidebar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## إمكانية الوصول

- النطاق معلم `<nav>`. وهو لا يحمل اسماً ميسَّراً خاصاً به على أي من الجانبين، وصفوفه أزرار لا روابط، فـ "التنقّل" ضغطة على زر تغيّر الصفحة بعدها: فالتقنية المساعِدة لا تعلنها تنقّلاً بين الصفحات.
- والصف النشط معلَّم بصرياً وبـ `data-active`، لا بـ `aria-current` — فتلك السمة تخصّ فرع `to` في [NavItem](./nav-item.md)، وهذا النطاق لا يستعمله. فالمسار الحالي تغيّر لون وسماكة وحدها.
- ومدخل `disabled` يرسم زراً معطّلاً أصلياً، فيتخطّاه ترتيب Tab ويُعلَن معطّلاً. (وفي فرعَي الرابط في [NavItem](./nav-item.md) تُبقي الراية نفسها الصف قابلاً للتركيز.)
- وحبّة الشعار لا تحمل `aria-hidden`؛ واسمها الميسَّر ("3 pending") يأتي من `aria-label` على الحبّة، فيُقرأ العدّ بعد التسمية لا جزءاً منها.
- وصيغة Rust لا تساهم إلا بالـ `<nav>` وصفوفه: فأي معلم يلفّه المضيف حوله، وسلوك التمرير والتركيز في اللوح نفسه، مسؤولية المضيف.

## المكوّنات ذات الصلة

- [NavItem](./nav-item.md) — الصف الواحد الذي يُبنى منه هذا النطاق، بمجموعة أكورديونه وصيغ رابطيه.
- [Sidebar](./sidebar.md) — اللوح وسكة الأيقونات التي يُركَّب فيها النطاق في Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — عنصر التحكّم الدائري الذي يطوي لوحاً إلى سكة أيقوناته.
- [Breadcrumb](./breadcrumb.md) — المسار فوق الصفحة، للهرمية لا لتنقّل التطبيق.
- [ModalBreadcrumb](./modal-breadcrumb.md) — شريط سلسلة النوافذ، حين يكون التنقّل المقصود مكدّس الطبقات المفتوحة.
