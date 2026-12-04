---
title: SidebarRailSwap تبديل سكة الشريط الجانبي
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap تبديل سكة الشريط الجانبي

`HkSidebarRailSwap` هو تسليم المحتوى في شريط جانبي قابل للطيّ: تعطيه كثافتَي متن شريط جانبي — السكة الأيقونية والعمود بعرض كامل — فيبدّلهما عبر تلاشٍ بالعتامة، وكل جيل مثبَّت بعرضه. وهو يغلق الخلل الذي كان في كل سكة مكتوبة يدوياً: فعرض اللوحة يُحرَّك بينما تتغيّر الكثافة فوراً، فيُعاد تخطيط متن واحد مركَّب بعرض محرَّك — صفوف العرض الكامل تُضغط داخل لوحة ما زالت 56px عند التمدّد، وتنزلق خارج لوحة ما زالت عريضة عند الطيّ.

- والتبديل النصف المحتوِي من قدرة السكة؛ والمفتاح بالتحويم الذي يقوده [SidebarRailToggle](./sidebar-rail-toggle.md)، والحاوية القاطعة التي يجب أن يجلس فيها التبديل `.hk-sidebar-rail-clip` في مضيف السكة (انظر عقد المضيف أدناه). وتركّب [Sidebar](./sidebar.md) الاثنين عند ضبط `collapsible`، فلا تجمع هذا يدوياً إلا في مضيف مخصّص.
- ولعرضين يتبادلان في موضعهما ببساطة بلا عرض، فالتلاشي الأساسي هو `HkCrossfade` — وهذا المكوّن يركّبه بدل اختراع تلاشٍ ثانٍ.
- ولشريط جانبي تنطوي أقسامه إلى ترويسات داخل عمود واحد، فذلك أكورديون لا قلب كثافة؛ وهذا المكوّن لا يبدّل إلا متناً بمتن.

## الاستيراد

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `SidebarRailSwap(SidebarRailSwapProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية؛ و`rail` المحذوفة `false` والعروض ترجع إلى `56px` / `280px`، وهي افتراضيات Vue نفسها. وشكل Rust للتبديل **متحكَّم به** لا ذاتيّ الدفع: فالمضيف الذي يريد التلاشي يمرّر `phase` / `previous` / `previous_key` إلى آلة حالته (انظر القسم الأخير).

## جيلان وتلاشٍ واحد

يختار `rail` الجيل على المسرح: فـ `true` السكة الأيقونية (الكثافة المطويّة)، و`false` الشريط الجانبي الكامل، بما في ذلك الالتقاء. ويُرسم الجيل داخل عنصر مفتاحي `data-crossfade-key` فيه `"rail"` أو `"full"`، وجيل السكة — وجيل السكة وحده — يحمل `data-rail="true"`. فاحصر لباس الكثافة على ذلك الغلاف، لا على جذر التبديل أبداً: فسمة على مستوى المضيف تنقلب مع الحالة وتعيد تنسيق النسخة المغادرة المجمَّدة في وسط التلاشي.

والعروض سلاسل CSS معتمة مثبَّتة سطرياً على الجيل. وتركها غير مضبوطة يستخدم `56px` / `280px`؛ ومرجع `var()` يمرّ كما هو، فالمضيف الذي يعيد ضبط عرض لوحته عبر رمز لا يحتاج إلا تمرير الرمز نفسه. فأعطِ التبديل العرض الذي تستقرّ عليه لوحته فعلاً — فالورقة تُنقص التبديل ليتّسع أوسع جيل، وهو ما يجعل ضمان "عرض المحتوى الأصلي" بنيوياً لا لكل إطار.

وعيّنة TSX أدناه تقود `rail` من مربّع اختيار ليُشاهد التبادل؛ وعيّنة Rust الحالتان المستقرّتان جنباً إلى جنب، لأن اللقطة لا تُشغّل معالج حدث أبداً.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## عقد المضيف

يُصدر التبديل صنفين ينتميان إلى الورقة المشتركة في عائلة السكة لا إلى ورقته: فـ `hk-sidebar-rail-swap` تركب جذر التلاشي و`hk-sidebar-rail-generation` تلفّ المتن. ولا يُعلن أي منهما هنا — فمكوّن Vue يستورد `HkSidebarRail.scss` للهندسة ولا يشحن ورقة خاصة به، و`styles()` في نظير Rust فارغة للسبب نفسه. وقاعدتان تتبعان ذلك، وعلى المضيف إقامتهما:

- يجب أن يكون التبديل **ابناً مباشراً** لـ `.hk-sidebar-rail-clip`. فقاعدة القياس في الورقة مُحدِّد ابن؛ والتبديل المتداخل بمستوى أعمق لا يحصل على مسار مرن وينطوي إلى عرض محتواه داخل العمود القاطع.
- وتحتاج القاطعة سلفاً `.hk-sidebar-rail-host`، وهو ما يحمل عرض اللوحة ورموز السكة.

وفي أدناه ذلك التركيب مصغَّراً: فالقاطعة تُعطى نافذة 120px، وكل جيل داخلها مثبَّت بعرضه (`56px` للسكة، و`200px` للكامل)، فيجد القاطع ما يقطعه. وعيّنة Rust ترسم الجيلين في تلك القاطعة الواحدة جنباً إلى جنب — فـ `rsx!` لا يستطيع التفريع على متغيّر مضيف داخل العنصر، ولا يجوز أن يعيش `let` فيه، فالمتنان يُبنيان قبل `rsx!`.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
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
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**الخصائص** — `SidebarRailSwap`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## ما تكلّفه القلبة، وأين يختلف الشكلان

كل قلبة **تركّب الجيل الداخل جديداً**، كما يفعل تبديل لوحة تبويب: فالمتن المتمرّر يبدأ نسخته الداخلة من الأعلى، والحالة غير المتحكَّم بها داخل الفتحة لا تنتقل. وعلى المضيفين الذين يحتاجون حالة تنجو من قلبة أن يرفعوها فوق التبديل (مخزن provide/inject) بدل إبقائها في مرجع نسخة داخل الفتحة. وحالة طيّ القائمة نفسها هي الاستثناء الموثَّق وليست من فعل هذا المكوّن — فصدف السكة يحفظها فوق التبديل.

والتركيز الكلفة الأخرى. فعندما ينتهي التلاشي يُفكّ تركيب الجيل المغادر مع `inert` و`aria-hidden` عليه، فيُزال تركيز أي سليل مركَّز؛ ومسارات الإغلاق الخاصة بطقم السكة تسلّم التركيز إلى مفتاحها، أما المضيف المخصّص الذي يقود مسارات إغلاقه فيملك ذلك التسليم.

وطبقة طيران الأيقونات — أيقونات تنزلق من مواضعها الممدَّدة إلى عمود السكة — في Vue وحدها، عبر `useRailIconFlight`؛ وهي ليست من خصائص التبديل نفسه، وعلى الأيقونة المشتركة أن تحمل `data-flip-icon="<row key>"` (تطبعها القوائم) لتشارك. **[D]** ويعلن نظير Rust مفردات الطيران ورياضيات توقيته (`RAIL_FLIP_ICON_ATTR`، و`rail_flight_window_ms`، و`rail_flight_sweep_ms` وما إليها) لكنه لا يشحن طيراناً: فالمنتَج المشحون لا DOM له ليقيس أو يستنسخ، فالتلاشي هو التسليم هناك.

**[D]** والتلاشي نفسه **متحكَّم به** في Rust لا مملوك: فـ `Crossfade` المنعكسة لا خطافات انتقال، فيمرّر التبديل `phase` / `previous` / `previous_key` وعند الافتراضي `Idle` يُركَّب جيل واحد بالضبط. **[D]** ومعامل `{ rail }` في الفتحة الافتراضية لا نظير له في tairitsu — فـ `children` يُرسم كما هو، فالمضيف يفرّع على قيمة `rail` نفسها. **[D]** والعرض الفارغ لا يرسم عرضاً سطرياً إطلاقاً في Rust (بينما كانت Vue تصدر `style=""` فارغة).

## إمكانية الوصول

- لا يضيف التبديل دوراً ولا اسماً ولا علامة معمارية خاصة به؛ فغلاف الجيل `div` عادي، فدلالات الشريط الجانبي نفسها (`<nav>`، و`aria-label`، وقائمة الروابط) تسافر مع المتن الذي ترسمه فيه.
- ويحمل الجيل المغادر `inert` و`aria-hidden` على مدى التلاشي، فيسمع مستخدم قارئ الشاشة شريطاً واحداً، لا نسخة متقادمة منه أبداً، وضغطة Tab لا تبلغ النسخة المجمَّدة.
- ولأن ذلك التجميد يزيل تركيز أي شيء مركَّز داخل النسخة المغادرة، فحرّك التركيز عمداً عند الطيّ: فطقم السكة يسلّمه إلى مفتاحه عندما تكون العقدة المركَّزة قد عاشت داخل النافذة المبدَّلة — فالمفتاح عنصر التحكم الذي يحتاجه المستخدم تالياً.
- والحركة المخفَّفة تحفظ تبادل عتامة قصيراً وتقتل انزلاقات العرض، فينحطّ التسليم إلى انخفاض سريع؛ ولا تضغط المحتوى أبداً، وهو مقصود تثبيت كل جيل بعرضه.

## المكوّنات ذات الصلة

- [SidebarRailToggle](./sidebar-rail-toggle.md) — المفتاح الدائري بالتحويم الذي يقلب `rail` على مضيف السكة.
- [Sidebar](./sidebar.md) — اللوحة التي تركّب المفتاح وهذا التبديل عندما تكون قابلة للطيّ.
- [DockBar](./dock-bar.md) — مظهر عائم لحافة؛ والتبديل محتوى لوحة في التدفّق بدلاً منه.
- [ScrollContainer](./scroll-container.md) — منطقة التمرير التي يُوضع فيها متن شريط جانبي طويل عادةً.
- `HkCrossfade` — ذرّة التلاشي في الموضع نفسه التي يُبنى عليها هذا المكوّن.
