---
title: NavItem صف تنقّل
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem صف تنقّل

`HkNavItem` صف واحد في قائمة تنقّل — وهو يختار عنصره من *ماهية* الصف: `<button>` لإجراء داخل الصفحة، أو `<a>` لمقصد، أو مجموعة أكورديون أبناؤها روابط مقاطع. والفروع الثلاثة كلها تتشارك نحواً واحداً للصف (رموز مقاييس من ورقة عنصر القائمة في المكتبة)، فشريط جانبي مصنوع من هذه الصفوف يحافظ على ارتفاع واحد وخانة أيقونة وغسلة تحويم واحدة أياً كان ما يرتبط به كل صف.

- الصف مقصد واحد أو مجموعة واحدة. والنطاق الذي يكدّس الصفوف في شريط جانبي للتطبيق ويضبط المسار النشط عنك ويُطلق حدث تنقّل هو [NavSidebar](./nav-sidebar.md).
- واللوح القابل للتمرير الذي يسكنه مكدّس من الصفوف هو [Sidebar](./sidebar.md)؛ وهذه الصفحة تغطي الصف وحده.
- والسهم التابع هو سهم اليمين في مجموعة أيقونات المكتبة ويدور ربع دورة حين تنفتح مجموعة؛ فعنصر تحكّم المجموعة هو الصف نفسه، لا زر كشف منفصل.

## الاستيراد

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

الصيغة في Rust دالة عادية، `NavItem(NavItemProps { … })`. وداخل `rsx!` يجوز إغفال كل خاصية. والنظير يعيد تسمية خاصية `children` المصفوفية في Vue إلى `sub_items` — فـ `children` يحفظ معناه كفتحة (الفتحة الافتراضية في Vue) — وينقل قطعتين من حالة Vue الداخلية إلى خصائص، وهو موضوع القسم الثالث أدناه.

## أي عنصر يرسمه الصف

يُقرَّر الفرع بترتيب ثابت: قائمة صفوف الأبناء غير الفارغة تغلب `to`، و`to` يغلب `href`، والصف الخالي من الجميع زر عادي. والفرع يهمّ بما يتجاوز الترميز:

- فرع `to` يحمل `aria-current="page"` ما دام `active`، وفرع `href` لا؛
- وفرعا الرابط يُطلقان `click`، والرابط المعطّل يحفظ شكل `href` لكنه يُعتَّم ويبتلع الضغطة (`aria-disabled` زائد بوابة ورقة الأنماط)، بينما الزر المعطّل يحمل السمة الأصلية `disabled` ولذلك يتخطّاه ترتيب Tab؛
- وفرع المجموعة يرسم غلافاً `div` حول زرّه، والأبناء لا وجود لهم إلا ما دامت المجموعة مفتوحة.

وكل `to` / `href` يمرّ عبر قائمة URLs المسموح بها في المكتبة (تمرّ `http:` و`https:` و`mailto:` و`tel:` والمسارات الجذرية `/` ومقاطع `#` و`./` / `../`؛ وما عداها يصير `"#"` الخامدة). وصفوف الأبناء استثناء: فهي ترتبط دائماً بـ `#<child.id>` في المستند نفسه، لأن المقطع لا يحمل مخطّطاً.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## فتحتا الأيقونة والتسمية

محتوى الصف فتحتان، كل واحدة ملفوفة في span خاصتها فقط حين تحمل شيئاً: `icon` للرمز الرائد و`default` للتسمية. وورقة الأنماط تملك خانة الأيقونة (16px) وتقصّر التسمية بعلامة حذف، فالاسم الطويل يُقصر بدل أن يوسّع الصف.

وصف الابن له خانة ثالثة خاصة به: `badge`، وهي حبّة صغيرة مدفوعة إلى الطرف الداخلي. والحبّة لا وجود لها إلا في صفوف الأبناء — فـ `NavItemChild` في Vue هو الموضع الوحيد الذي تُقرأ فيه — فالصف من المستوى الأعلى الذي يحتاج عدّاً يضعه في فتحة التسمية بدلاً منها.

وفي نظير Rust الأيقونة `MdiIcon` مصنَّفاً لا مكوّناً، و`icon_slot: Some(empty_vnode())` يُبقي عن قصد خانات أيقونة فارغة، وهو ما يفعله اختبار حضور الفتحة في Vue حين لا تُعيد دالة الفتحة شيئاً.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## مجموعة الأكورديون، وسبيلا قيادتها

في Vue حالة فتح مجموعة الأكورديون خاصة: فالمكوّن يحمل مرجعاً `expanded` يبدأ مغلقاً، وزر المجموعة يقلبه، وصفوف الأبناء تظهر داخل المجموعة. ولا شيء خارجياً يستطيع قراءة الحالة، ولا حدث يبلّغ عن القلب — وضغطة الزر لا تبلغ `click` المُطلق إطلاقاً (فمعالج المجموعة نفسه يعمل بدل معالج الصف). ولذلك لا يستطيع المضيف الذي يجب أن يعرف هل مجموعة مفتوحة أن يحصل على ذلك من هذا المكوّن في Vue؛ فإما يعيد تركيب المجموعة بقائمة أبنائه الخاصة، أو يستعمل ترميز أكورديون خاصاً به.

ولا يستطيع نظير Rust إبقاء تلك الحالة داخل المكوّن — فخطافات جسم المكوّن في الإطار محدودة النطاق بالرسم — فيكشف الراية خاصيةً محكومة: `expanded` يقول هل يُرسم فتح المجموعة، والضغة تستدعي `on_toggle` بالقيمة التي *كانت* ستأخذها (`!expanded`). والمضيف يخزّن الراية ويعيد تمريرها. وينتج عن القيد نفسه اختلافان آخران في النظير: فـ Vue يختبر حضور مصفوفة الأبناء، فـ `[]` الفارغة ما زالت ترسم قوقعة الأكورديون، بينما يختبر النظير الخلوّ (`Vec` في Rust لا يميّز "غائب" من "فارغ")؛ ورمز السهم ترميز أيقونة المكتبة مركَّباً على مضيف خامل في الطلاء، وهو تفصيل رسم لا تفصيل سلوك.

ولأن النظير لا يملك حالة، فإن `NavItem` بـ `sub_items` و`expanded: false` يرسم القوقعة المطويّة وبلا أبناء في اللقطة أدناه — والسهم هو الفرق المرئي الوحيد بين الصفين إلى أن يقلب المضيف الراية.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**الخصائص** — `NavItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## إمكانية الوصول

- العنصر يتبع وظيفة الصف، فتأتي الدلالات الأصلية مجاناً: فالزر يُضغط بـ Enter أو Space، والرابط يُتبع بـ Enter، وحالة التعطيل تبلغ التقنية المساعِدة عبر `disabled` (زر) أو `aria-disabled` (رابط).
- و`active` على صف `to` يضيف `aria-current="page"`. أما `active` نفسه على صف `href` أو زر عادي فيغيّر المظهر وحده — فتلك الفروع بلا دلالات صفحة حالية — فالاختيار الذي يعلّم الموقع الحالي ينبغي أن يُبنى بـ `to`.
- وزر المجموعة `<button type="button">` مسمّى بفتحة تسميته، والسهم يُدوَّر بصنف لا يُعلَن؛ والزر لا يحمل `aria-expanded` في أي من الصيغتين، فحالة فتح مجموعة الأكورديون وإغلاقها بصرية وحدها اليوم.
- وحلقة التركيز مرسومة داخل صندوق الصف نفسه (`outline-offset: -2px`)، ما يُبقيها مرئية لصفوف الأبناء الواقعة داخل كتلة الأبناء المُزاحة.
- والرابط المعطّل يبقى في ترتيب Tab مع أنه لا يُتبع؛ والزر المعطّل لا. فاختر الفرع عن قصد حين يكون الصف غير متاح لا غير بالغ.

## المكوّنات ذات الصلة

- [NavSidebar](./nav-sidebar.md) — النطاق الجاهز لهذه الصفوف، بمطابقة المسارات وحدث تنقّل.
- [Sidebar](./sidebar.md) — اللوح القابل للتمرير الذي يحمل مكدّس صفوف، مع سكة أيقونات اختيارية.
- [Breadcrumb](./breadcrumb.md) — المسار الأفقي، للهرمية فوق الصفحة لا للتنقّل داخلها.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — عنصر التحكّم الدائري الذي يطوي لوح صفوف إلى سكة أيقوناته.
