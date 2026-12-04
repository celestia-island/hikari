---
title: SidebarRailToggle مفتاح سكة الشريط الجانبي
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle مفتاح سكة الشريط الجانبي

`HkSidebarRailToggle` الزر الدائري الصغير الذي يطوي شريطاً جانبياً إلى سكته الأيقونية ويعيده. وهو يعبر حافة اللوحة المقابلة للمحتوى — فمركز الدائرة على خط الحافة، فنصفها يعلّق فوق المحتوى — وغير مرئي وغير قابل للنقر إلى أن تُحوَّم منطقة الشريط الجانبي أو تُركَّز. والهندسة والكشف والتلاشي تعيش في ورقة السكة، لا في ترميز هذا المكوّن.

- وعنصر التحكم ينتمي إلى لوحة قادرة على السكة. ففي Vue تركّبه خاصية `collapsible` في [Sidebar](./sidebar.md) من أجلك وتوصل النقرة بآلة حالة السكة؛ وهذه الصفحة توثّق الزر الذي تحصل عليه عندما يضعه المضيف بنفسه.
- وتسليم المحتوى بين السكة والكثافتين الكاملتين هو `SidebarRailSwap`؛ وهذا المكوّن لا يطلب إلا القلب. واللوحة وآلة الحالة [Sidebar](./sidebar.md).
- وهذا عنصر تحكم في المظهر لا صف تنقّل: وللصفوف داخل اللوحة استخدم [NavItem](./nav-item.md) أو [NavSidebar](./nav-sidebar.md).

## الاستيراد

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `SidebarRailToggle(SidebarRailToggleProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، و`expanded` المحذوفة `true` — وهو الافتراضي نفسه في Vue.

## الحالة واتجاه الرمز

`expanded` تصف *الشريط الجانبي* لا الزر: فـ `true` (الافتراضي) تعني أن اللوحة بالعرض الكامل وأن الضغط سيطويها، و`false` تعني أنها سكة أيقونية وأن الضغط سيمدّها. والضغط يُطلق `toggle` بلا حمولة؛ ولا يقلب المكوّن شيئاً بنفسه، فالمضيف يملك الحالة ويمرّر القيمة الجديدة عائدةً.

والرمز يتبع ذلك الاتجاه — وهو اتجاه *الفعل* لا اللوحة. فبالعرض الكامل يُظهر الزر السهمين المتلاقيين (›‹، "اضغط الشريط للداخل")؛ وعلى السكة يُظهرهما متباعدين (‹›، "دعه يعود للخارج"). والزوج متناظر بالانعكاس، فتخطيط من اليمين إلى اليسار لا يحتاج قلب رمز، والسهمان يُرسمان بلا جذع ليُقرآ كضغط لا كسهمين إلى وجهة.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

عيّنة Vue حيّة: فالضغط يُطلق `toggle` ويقلب المضيف علمه، فينعكس الرمز والتسمية. ولقطة Rust ساكنة — لا تُشغّل معالجاً — فتُظهر الحالتين جنباً إلى جنب؛ ومضيف حيّ يخزّن `expanded` بالطريقة نفسها ويتلقّى القلب عبر `on_toggle`.

إحدى العيّنتين مرسومة على صندوق فاتح عادي لا شريطاً جانبياً حقيقياً، فلا شيء محوَّم والمنطقة بلا صنف `hk-sidebar-rail-host`: فالدائرتان عند `opacity: 0`. وهما عنصر التحكم الحيّ متلاشياً — حرّك المؤشر فوق الصندوق (أو Tab إليه) فيظهران.

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

## أين يجب أن يجلس: الكشف واختبار الإصابة

الزر `opacity: 0; pointer-events: none` إلى أن تُفعَّل منطقة سلفه. ومحددات الكشف مرساة على سلف يحمل `hk-sidebar-rail-host`:

فعلى مضيف لا يحمل ذلك الصنف يُرسم عنصر التحكم غير مرئي وغير قابل للوصول — حاضراً في الترميز، لكن لا يُرى ولا يُنقر. و`Sidebar` تطبع الصنف بنفسها عند ضبط `collapsible`؛ وعلى مضيف مخصّص إضافته. والصنف نفسه يعلن رموز الهندسة التي يقرؤها موضع الدائرة (`--hk-sidebar-rail-toggle-size: 24px`، و`--hk-sidebar-rail-border-width: 1px`)، فإعادة الضبط يجب أن تنزل على المضيف أو بينه وبين المفتاح، لا على سلف فوقه أبداً.

ولأن الدائرة تجلس على سطح تحويم السكة نفسه، فمؤشر مستقرّ على الزر كان سيسلّح التقاء التحويم في اللوحة ويفتح الدرج تحت المؤشر. فيمنع المضيفون ذلك بإدخال اختبار احتواء هندسي في آلة الحالة: `isPointerOverRailToggle(host, x, y)` يبحث عن `.hk-sidebar-rail-toggle` داخل المضيف ويُبلِّغ هل النقطة ضمن بكسلين من صندوقه. والهندسة لا `event.target` بالقصد — فقبل الكشف يكون الزر `pointer-events: none`، فهدف المؤشر هو العنصر تحته، واختبار احتواء على الهدف كان سيقول "ليس على المفتاح".

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

المضيف أعلاه يحمل أسماء أصنافه للعرض وحده (فهو لا يضبط `hk-sidebar-rail-host`)، فالزر يُعرض هنا بأنماط المستند نفسه؛ واختبار الإصابة هو الجزء الجدير بالقراءة — فهو النداء نفسه الذي تجريه [Sidebar](./sidebar.md) في كل حركة مؤشر ودخول.

## الاسم الذي يمكن الوصول إليه والحالة

الدائرة زر أيقونة عادي عند درجته 24px بالمتغيّر الشبح، وزوج الأسهم 14px. والشكل الدائري غير مدمج: فـ `.hk-icon-button` ترسم زواياه من `--hi-icon-button-radius`، وقيمتها الافتراضية زاوية 8px. وتعاود ورقة السكة توجيه ذلك المتغيّر على `.hk-sidebar-rail-toggle .hk-icon-button`، فالزر دائري فقط داخل غلاف `.hk-sidebar-rail-toggle` — وهو ما يرسمه هذا المكوّن دائماً.

والاسم الذي يمكن الوصول إليه يأتي من جدول الترجمة ويتبع الحالة — `hikari::sidebar.collapse` ("Collapse sidebar") بالعرض الكامل، و`hikari::sidebar.expand` ("Expand sidebar") على السكة — فالزر يصف دائماً الفعل الذي سينفّذه. و`aria-expanded` تُرسم دائماً `"true"` / `"false"` حرفياً، بينما سمة `data-expanded` للغلاف موجودة بالعرض الكامل وحده؛ فترميز الحالة للورقة، وحالة ARIA للتقنيات المساعِدة.

والاسم يُحلّ بالبحث، فالسلاسل نفسها في الشكلين؛ ويقرأ نظير Rust مفاتيح حزمته (`components.hk.sidebarRailToggle.*`) بالكلمة الإنجليزية نفسها كبديل، وعلى من يشحن مدخلات اللغة أن يُبقي عائلتي المفاتيح متزامنتين.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `toggle` | — |

### Rust

**الخصائص** — `SidebarRailToggle`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## إمكانية الوصول

- عنصر التحكم `<button type="button">` حقيقي، فيُوصل إليه بـ Tab، ويُضغط بـ Enter أو Space، ولا يرسل نموذجاً أبداً.
- واسمه يذكر دائماً الفعل للحالة الحالية ("Collapse sidebar" / "Expand sidebar")، وهو ما يحتاجه مستخدم قارئ الشاشة قبل الضغط؛ والأسهم نفسها `aria-hidden`.
- و`aria-expanded` تعكس الحالة على الجانبين. ولاحظ الاتجاه: فهي تُبلِّغ هل *الشريط الجانبي* ممدَّد، فالزر بالعرض الكامل المعلن "Collapse sidebar" يحمل أيضاً `aria-expanded="true"` — متّسق مع عنصر تحكم بالكشف، لكن الاسم والحالة يشيران في اتجاهين متعاكسين — وذلك التعاكس يتبع بالبناء من تسمية الفعل ونشر حالة اللوحة، وليس خللاً.
- والمسار اللوحي إلى الزر يمرّ بكشف `:focus-within` في المنطقة: فالتنقّل إلى الشريط الجانبي بـ Tab يجعل الدائرة مرئية، ويبلغها Tab بترتيب المستند (فهي آخر ابن للوحة، بعد المقتطع). والمضيف المخصّص الذي يرسم المفتاح خارج منطقة قابلة للتركيز يفقد تلك الأداة.
- وضغط Escape ما دام درج الالتقاء بالتحويم مفتوحاً يُغلق الالتقاء؛ وذلك الربط ينتمي إلى آلة الحالة في [Sidebar](./sidebar.md) لا إلى الزر.

## المكوّنات ذات الصلة

- وصندوق الدائرة 24px، وهو أقل من إرشاد هدف اللمس 44px. وحلقتها ترسمها ورقة الأنماط بظل شعري، وتغيّرات حبرها عند التحويم والتركيز تأتي من عائلة زر الأيقونة، فتبقى مقروءة بذلك المقاس — لكن على تخطيط لمس وحده ينبغي للمضيف أن يضعها في مساحة إصابة أكبر.
- [Sidebar](./sidebar.md) — اللوحة القادرة على السكة التي تركّب هذا الزر وتكشفه وتملك حالة الطيّ.
- [SidebarRailSwap](./sidebar-rail-swap.md) — تسليم محتوى السكة/الكامل الذي تقوده قلبة.
- [NavItem](./nav-item.md) — الصفوف داخل اللوحة، بكثافتَي أيقونتها وكاملتها.
- [NavSidebar](./nav-sidebar.md) — نطاق جاهز من تلك الصفوف.
