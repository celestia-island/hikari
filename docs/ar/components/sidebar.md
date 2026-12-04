---
title: Sidebar شريط جانبي
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar شريط جانبي

`HkSidebar` هو اللوحة المرساة التي تعيش فيها قائمة تنقّل: نطاق `<header>`، ومتن `<body>` يتمرّر، ونطاق `<footer>`، داخل `<nav>` داخل `<aside>`. وهو يملك ثلاثة أشياء يظلّ يعبث بها اللوح المكتوب يدوياً — شريط تمرير تراكبي يتبع المتن عبر تغيّرات الكثافة، وموضع تمرير ينجو من الطيّ، ومع `collapsible` قدرة السكة الأيقونية كلها: المفتاح المكشوف بالتحويم، ودرج الالتقاء بالتحويم، وتسليم العرض بين السكة والكثافتين الكاملتين.

- ومع `mobile` تصير اللوحة نفسها درجاً بملء الشاشة: يقلبها المضيف، ونقرة على منطقة التراكب تُطلق `close`.
- والصفوف داخل المتن [NavItem](./nav-item.md)s، أو نطاق كامل منها من [NavSidebar](./nav-sidebar.md). ومسار فتات فوق الصفحة هو [Breadcrumb](./breadcrumb.md).
- وهذه الصفحة في Vue وحدها: فـ `Sidebar` في crate الخاص بـ Rust مكوّن قديم لا علاقة له بهذا، موثَّق في [Sidebar (legacy)](./sidebar-legacy.md)، فلا نظير لهذه اللوحة. ولمفتاح السكة نفسه انظر [SidebarRailToggle](./sidebar-rail-toggle.md)؛ ولتسليم محتواها [SidebarRailSwap](./sidebar-rail-swap.md).

## الاستيراد

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## النطاقات والعرض والفتحات

ثلاث فتحات تملأ اللوحة: `header` (نطاق ثابت فوق المتن)، و`default` (المتن المتمرّر)، و`footer` (نطاق ثابت تحته). ويجوز حذف أي منها؛ والمتن يأخذ دائماً المساحة بين النطاقات الموجودة.

و`width` عرض التخطيط بالعرض الكامل (الافتراضي `280px`) و`collapsedWidth` عرض السكة الأيقونية (الافتراضي `56px`). وما دامت اللوحة مرساة، يُكتب عرض المضيف السطري وعرض اللوحة نفسها سطرياً، فتأخذ اللوحة مقاسها داخل أي عمود يعطيها المضيف ويتحرّك الطيّ كعرض لا كإعادة تركيب للتخطيط. ويغذّي عرض السكة أيضاً رمز `--hk-sidebar-rail-w` في الورقة، الذي يحسب إزاحة المتن السطرية فيبقى صف الأيقونة وحده مربّعاً تاماً بأي عرض تختاره.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## السكة القابلة للطيّ

`collapsible` قدرة السكة الاختيارية. وبلاها تكون اللوحة شريطاً جانبياً ساكناً عادياً: فـ `collapsed` لا تبدّل إلا لباس سكة عرضية 56px، بلا مفتاح ولا التقاء. ومعها تحدث أربعة أشياء:

- يُركَّب [SidebarRailToggle](./sidebar-rail-toggle.md) داخل اللوحة، يعبر حافتها المقابلة للمحتوى، وغير مرئي حتى تُحوَّم المنطقة أو تُركَّز؛
- وما دامت مطويّة يفتح مؤشر مستقرّ على السكة لمدّة `peekDelay` ms (الافتراضي 400) اللوحة كـ **التقاء** — تراكب ينزلق فوق المحتوى بينما يبقى صندوق التخطيط بعرض السكة، فلا يزحف عمود المحتوى أبداً؛
- ومغادرة المنطقة تبدأ `peekGrace` (الافتراضي 150) قبل أن يُغلق الالتقاء، وإعادة الدخول داخل تلك النافذة تلغيه، فحركة مؤشر قطرية لا ترمش؛ وEscape تُغلق التقاءً مفتوحاً فوراً؛
- وتصير `collapsed` **قناة v-model**: فالمفتاح يقلب الحالة الداخلية ويُطلق `update:collapsed`. وتحفظ الخاصية تلك الحالة متزامنة عند وصول تغيير خارجي، فالمضيف الذي يحفظ العلم يستطيع مواصلة تمريره عائدةً.

وفتحة المتن محدودة النطاق: تستقبل `{ collapsed, peeking, closePeek }`. و`collapsed` الكثافة التي تملك الجيل الحالي — فارسم صفوف الأيقونة وحدها وهي صحيحة والصفوف الكاملة وهي خاطئة — و`closePeek` يتيح لنقرة صف أن تُزيل الالتقاء كما يفعل معالج التنقّل في الهيكل نفسه.

و`peekDelay` و`peekGrace` مِقودا التوقيت، وآلة الحالة تقيّدهما عند الصفر. فـ `peekDelay` بصفر تفتح الالتقاء بمجرد أن يسلّحه المؤشر، بلا مكث؛ و`peekGrace` بصفر تُغلقه لحظة مغادرة المؤشر، بلا نافذة إعادة دخول.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## التمرير ودرج الهاتف

المتن منطقة التمرير الوحيدة: فالترويسة والتذييل يحفظان ارتفاعهما الطبيعي، ويحصل المتن على شريط تمرير تراكبي ملتصق بالنطاق، فيُشارك المظهرَ مع كل حاوية تمرير أخرى بدل إعادة تنسيقه لكل لوحة. ويُحفظ موضع التمرير عند استبدال المتن ويُستعاد في الجيل الداخل، ولهذا لم يعد الطيّ أو الالتقاء يقذف تنقّلاً طويلاً إلى الأعلى. وينتهي المتن أيضاً بذيل تمرير (24px افتراضياً، `--hk-sidebar-scroll-tail`) فتنتهي قائمة متمرّرة كلياً نهاية مرئية فوق الحافة بدل ملامستها.

ويستبدل `mobile` اللوحة بدرج ثابت يغطي منفذ العرض بخلفيته الخاصة؛ وحينها لا يكتب المكوّن أي عرض سطري إطلاقاً، ونقرة على الخلفية نفسها (`event.target === event.currentTarget`) تُطلق `close`. والشكل المحمول لا يتخطّط مطويّاً أبداً — فالدرج هو الشكل المحمول، وقدرة السكة تُتجاهل هناك بدل أن تُطبَّق نصفاً.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## إمكانية الوصول

- اللوحة `<aside>` تحوي `<nav>`؛ ولا واحدة منهما تأخذ اسماً يمكن الوصول إليه من المكوّن، فعلامة التنقّل بلا اسم. وفي صفحة بأكثر من تنقّل ينبغي للمضيف أن يسمّي المنطقة.
- ومفتاح السكة زر حقيقي مسمّى "Collapse sidebar" / "Expand sidebar" ويحمل `aria-expanded`؛ ويُكشف بـ `:focus-within`، فالتنقّل إلى الـ aside بـ Tab يرسمه والتبويب التالي يبلغه. وعندما يُخرج الإطار التركيز من التقاء يُغلق، يسلّمه للمفتاح بدل أن يسقط إلى `<body>`.
- وEscape تُغلق التقاءً مفتوحاً وتوقف اللوحة الحدث فلا تراه الطبقات الخارجية أيضاً. وذلك الربط موجود فقط ما دام `collapsible` مفعّلاً والتخطيط غير محمول.
- والمتن المتمرّر غير قابل للتركيز افتراضياً: فأي مستخدم لوحة مفاتيح يبلغ محتواه عبر الصفوف، لكنه لا يمرّر المتن إلا بتركيز شيء داخله — فاللوحة لا تضيف محطة تمرير خاصة بها.

## المكوّنات ذات الصلة

- ودرج الهاتف تراكب ملء منفذ العرض بلا مصيدة تركيز وبلا `aria-hidden` على الصفحة خلفه، فالصفحة تحته تبقى في شجرة إمكانية الوصول وفي ترتيب التبويب. ونقل التركيز إلى الدرج عند الفتح، وإغلاقه بـ Escape، للمضيف؛ والمكوّن لا يُبلِّغ إلا بنقرة خلفية كـ `close`.
- و`collapsed` بلا `collapsible` عرضية: فلا شيء يعلن حالة السكة، والتسميات ما يرسمه المضيف في المتن.
- [NavItem](./nav-item.md) — الصف الذي يُملأ به المتن عادةً، بكثافتَي أيقونته وكاملته.
- [NavSidebar](./nav-sidebar.md) — نطاق صفوف جاهز، يُركَّب داخل هذه اللوحة في Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — المفتاح الدائري الذي تركّبه هذه اللوحة عند ضبط `collapsible`.
- [SidebarRailSwap](./sidebar-rail-swap.md) — تسليم محتوى السكة/الكامل الذي تركّبه اللوحة داخلياً.
- [Breadcrumb](./breadcrumb.md) — المسار فوق عمود المحتوى الذي ترسو اللوحة بجانبه.
