---
title: تبويبات (Rust)
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs (Rust) تبويبات (Rust)

`Tabs` حاوية التبويبات الأقدم في crate الخاص بـ Rust: صندوق `.hk-tabs` يحمل `.hk-tabs-nav` المشغّلات وشريط حبر، و`.hk-tabs-content` اللوحات. و`TabPane` الابن الذي يوفّر مشغّلاً واحداً ولوحة واحدة. وتوثّق هذه الصفحة **مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير)** — فهو يُبقي صفحات Rust القائمة قابلة للبناء؛ والأسطح الجديدة ينبغي أن تستخدم شريط Vue، [HkTabs](./tabs.md).

و`TabPane` لا صفحة خاصة به: يُوثَّق هنا مع الحاوية التي تقوده.

- والاسم المشترك هو الفخ. فـ [HkTabs](./tabs.md) ونظيرها في Rust `SegmentedTabs` هما الزوج الحالي (دلالات `tablist` / `tabpanel`، ومؤشر حبّة منزلق، وتنقّل بمفاتيح الأسهم). أما هذه `Tabs` فمكوّن Rust أقدم غير ذي صلة، و**لا شيء في Vue يعكسه**: فلا متغيّر `HkTabs` يرسم هذا الشكل.
- ومتغيّرات `TabPosition` المعلنة الفارغة (`Right` / `Bottom` / `Left`) لا تغيّر إلا اسم صنف، و`on_change` لا تُستدعى أبداً — فالسطح حاوية ساكنة لا مبدّل عامل. فاقرأ القسمين الثاني والثالث قبل أن تعتمد على أي منهما.
- فامدد يدك إليه أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً؛ والزوج الجديد هو [HkTabs](./tabs.md) على جانب Vue، ونظيرها في Rust `SegmentedTabs` يغطي المتغيّر المقسَّم وحده.

## الاستيراد

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

كلتاهما دالة عادية، `Tabs(TabsProps { … })` و`TabPane(TabPaneProps { … })`. و`TabsProps` و`TabPaneProps` في الـ prelude؛ أما `TabPosition` فليست. وداخل `rsx!` يجوز حذف كل خاصية: فـ `default_active` ترجع إلى `""`، و`tab_position` إلى `TabPosition::Top`، و`animated` إلى `true`، و`class` / `children` إلى السلسلة الفارغة / الـ vnode الفارغ. وفتحتا العنصر مطلوبتان عملياً — فـ `Tabs` لا `#[default]` على `children`، فأعطها كتلة أبناء `rsx!`، مكتوبةً **عارية** (`children: rsx! { … }`)، لا مغلَّفة في `Some(…)`.

**أمثلة Rust لهذا المكوّن لا تستطيع عبور بوابة التوثيق.** فـ `Tabs` ترسم `props.children` **مرتين** (مرة داخل `.hk-tabs-nav-list`، ومرة داخل `.hk-tabs-content`)، وكل `TabPane` يقرأ علم نشاطه من سياق توفّره `Tabs`. والسياج يُغلَّف بجسم مكوّن واحد يتبعه نداء `render_to_html()` واحد، لكن `TabPane` الذي يبنيه السياج يُبنى قبل أن يقدّم `Tabs` السياق (`#[component]` ينفّذ جسمه عند بناء الـ VNode)، فيُنذر:

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

و`:134:54` في ذلك التقرير مخرَج rustc نفسه: فالعمود يشير إلى بداية نداء `expect(`، لا إلى سلسلة الرسالة.

كل نصف يُعرض على حدة — `Tabs` بطفل فارغ، و`TabPane` مع `provide_context(Signal::new(…))` مبذور يدوياً — لكن السياج لا يستطيع تضمينهما إلا ببذر الـ signal يدوياً قبل بناء الابن — وهو شكل لا ينتجه تدفق المكوّن الطبيعي. فلهذا لا تحمل هذه الصفحة **أي سياج** للمكوّن الأصيل في الحزمة: فشكل الاستدعاء والترميز الناتج موصوفان نثراً وفي شيفرة سطرية أدناه.

## ما ترسمه الحاوية

تكتب `Tabs` قائمة أصناف واحدة على الجذر — `hk-tabs`، وصنف الموضع (`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`)، و`hk-tabs-animated` عند صدق `animated`، ثم `class` — ولا شيء آخر يُشتقّ من الخصائص.

وفيها ابنان بترتيب ثابت:

- `.hk-tabs-nav` يحمل `.hk-tabs-nav-list[role="tablist"]`، وأبناءه `props.children` **مرة أخرى**، و`.hk-tabs-ink-bar`. وشريط الحبر يحمل `transform: translateX(...)` حرفياً — فسلسلة العنصر النائب تمرّ كما هي، فلا يوضّع شيئاً؛ ولا مسح قياس في Rust.
- و`.hk-tabs-content` تحمل `role="tabpanel"` و`props.children` مرة أخرى.

ولأن منطقة المحتوى قائمة الأبناء نفسها كالملاحة، فـ `Tabs` لوحاتها `TabPane`s يكون لكل لوحة زوج مشغّلات ومتن في **المنطقتين** معاً. ولا قاعدة ظهور لكل لوحة داخل الحاوية: فالشيء الوحيد الذي يقرّر حالة فتح لوحة هو `aria-hidden` / الصنف النشط في `TabPane` نفسه، ومنطقة المحتوى ترسم ما أنتجه `children`. فخطّط المنطقتين بنفسك إن أردت لوحة واحدة ظاهرة بالضبط.

## `TabPane` والسياق الذي يحتاجه

`TabPane` غير مكتفٍ بذاته. فهو يستدعي `use_context::<Signal<String>>()` و**يُذرع** عندما لا يوفّر له شيء:


```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
لا توفّر ذلك السياق إلا `Tabs`، وما دامت `Tabs` نفسها ترسم فقط — فشكل الاستدعاء المقصود `TabPane` ابناً مباشراً لـ `Tabs` ترسم، لا `TabPane` وحدها أبداً ولا `TabPane` تُقيَّم قبل رسم الحاوية نفسها. وتبذر `Tabs` الإشارة من `default_active` ولا تكتبها مرة أخرى، فاللوحة النشطة **ثابت وقت التركيب**: لا سبيل إلى تغيير التبويب الظاهر من الخارج، ولا حدث يُبلِّغ بتغيّر.

واللوحة ترسم عقدتين في شظية واحدة:

- `div.hk-tabs-tab[role="tab"]` بـ `data-key` = `item_key`، و`aria-selected` = نشط، و`aria-disabled` = `disabled`، وأصناف `hk-tab-active` / `hk-tab-disabled` حسب الحال، و`span.hk-tabs-tab-icon` اختيارية حول `icon`، و`span.hk-tabs-tab-label` تحمل `tab`؛
- `div.hk-tabs-tabpane[role="tabpanel"]` بـ `data-key`، و`aria-hidden` = `"true"` وهي غير نشطة، وصنف `hk-tabpane-active` / `hk-tabpane-inactive`، وأبناؤها تُرسم **وهي نشطة فقط** (فمتن اللوحة الخاملة الـ vnode الفارغ داخل العنصر).

وتُقارن `item_key` بـ `default_active` للحاوية كسلسلة عادية — وهي أيضاً هوية اللوحة الوحيدة: فلوحتان تتشاركان مفتاحاً تكونان نشطتين معاً.

وشكل الاستدعاء المقصود الحاوية بخصائصها (`default_active`، و`tab_position`، و`animated`، و`class`، و`on_change`) وكتلة `children` **عارية** واحدة تحمل اللوحات، وكل لوحة تحمل `item_key`، و`tab`، و`disabled`، و`icon`، وكتلة `children` عارية، و`class`.

## الخصائص التي لا تتحرّك

لا تغيّر `TabPosition::Right` / `Bottom` / `Left` إلا صنف موضع الجذر. فالملاحة ما تصنعه ورقة الأنماط من صنف الموضع، وشريط الحبر فارغ دائماً، ومنطقة المحتوى تتبع الملاحة دائماً — فالمتغيّرات الثلاثة تختلف في اسم الصنف لا في التخطيط.

و`animated` كذلك لا تضيف أو تُسقط إلا `hk-tabs-animated`؛ ولا كود Rust هنا يقرأ شريط الحبر أو يقيس لوحة. و`on_change` معلنة ولا تُستدعى أبداً: فلا مكوّن يوصّلها بشيء، والتحديد لا يتغيّر أصلاً (انظر أعلاه).

و`TabPane::icon` عنصر `Element` حرّ، يُغلَّف في خلية الأيقونة بقرب 16px كما هو؛ فارسم الرمز بالمقاس الذي تريده. و`disabled` تبلغ `aria-disabled` وصنفاً، لا سمة `disabled` حقيقية — فالمشغّل `div`، فيبقى قابلاً للتركيز ويبدو قابلاً للنقر ولا شيء يمنع ضغطة.


<!-- api:start -->
## API

### Rust

**الخصائص** — `Tabs`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**الخصائص** — `TabPane`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- الدوران الجزء الجيد في هذا السطح: فالملاحة تحمل `role="tablist"`، وكل `TabPane` يُسهم بـ `role="tab"` مع `data-key` و`aria-selected`، ومتنه `role="tabpanel"` بـ `aria-hidden` وهو خامل. فقارئ الشاشة ينال النمط رغم أن الحالة البصرية لا تقودها الحاوية.
- **الأسماء غائبة.** فقائمة التبويبات بلا `aria-label` وكل تبويب بلا `id` / `aria-controls`؛ واللوحة بلا `aria-labelledby`. ولا جانب يربط تبويباً بلوحته، فلا تستطيع التقنيات المساعِدة وصل نصفَي النمط، وصفحة بأشرطة عدة تعطي `tablist`s عدة بلا اسم.
- **التعطيل ليس تعطيلاً.** فـ `disabled` تكتب `aria-disabled` على `div[role="tab"]`؛ ولا `disabled` أصلية، ولا إدارة `tabindex`، ولا معالج، فالحالة تُعلَن ولا تُنفّذ.
- **لا شيء قابل للتشغيل بلوحة المفاتيح.** فـ `div`s بدور لا تحمل تنشيطاً أصلياً؛ ولا مشي بمفاتيح الأسهم، ولا `tabindex` متجول، ولا إدارة تركيز. فالشريط خامل إلا أن يضيف المضيف سلوكاً، ولا يستطيع المضيف إضافته بلا نموذج تحديد عامل — وهذا المكوّن لا يملكه.
- **محتوى مكرَّر.** ولأن الأبناء نفسهم يُرسمون في المنطقتين، فاللوحات حاضرة مرتين في المستند عندما تُستخدم الحاوية كما صُمّمت. فعدّ التبويبات واللوحات في DOM قبل شحن صفحة مبنية عليها.

## المكوّنات ذات الصلة

- [HkTabs](./tabs.md) — الشريط الحالي، على جانب Vue، ونظيره في Rust `SegmentedTabs` للمتغيّر المقسَّم.
- [Menu (Rust)](./menu-rust.md) — الحاوية الأصيلة الشقيقة في العائلة نفسها: العصر نفسه، والانحراف نفسه عن لقبها في Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — الجواب الحالي لشريط تبويبات يجب أن يُبقي خياراته قابلة للوصول على شاشة ضيّقة.
