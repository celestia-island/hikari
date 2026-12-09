---
title: قائمة (Rust)
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust) قائمة (Rust)

`Menu` حاوية القائمة الأقدم في crate Rust: `<ul role="menu">` تأتي قائمة أصنافها من لوحة الألوان (`hk-menu`، زائد علامات inline / mode / compact / popover) وأبناؤها صفوف. و`MenuItem` صفّ واحد و`SubMenu` مجموعة صفوف قابلة للطيّ. وتوثّق هذه الصفحة **مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير)** — فهو يُبقي صفحات Rust القائمة قابلة للبناء؛ أما الأسطح الجديدة فينبغي أن تستعمل قائمة Vue، [HkMenu](./menu.md).

وليس لـ `MenuItem` و`SubMenu` صفحات خاصة بهما؛ فهما موثّقان هنا مع الحاوية التي تعطيهما سياقهما.

- الاسم المشترك هو الفخّ. فـ [HkMenu](./menu.md) قائمة متتالية خاصة بـ Vue مبنية على سطح القائمة المنسدلة؛ أما `Menu` هذه فقائمة Rust مضمّنة بمكوّنات صفوفها الخاصة، و**لا شيء في Vue نظير لها**.
- استعملها أثناء ترحيل صفحة Rust تُصيّر هذا الشكل بالفعل: قائمة إجراءات أو روابط ساكنة مرئية دائماً. ولقائمة تنفتح من مُشغّل استعمل [HkMenu](./menu.md) في Vue؛ ولحاوية قائمة بلا صفوف خاصة بها استعمل [MenuPanel](./menu-panel.md) الحالية.
- الحالة الفرعية التي تحتاجها القائمة الحيّة — أي صفّ نشط وأي مجموعة مفتوحة — مُغلَقة داخل هذه المكوّنات؛ ولا يرى المضيف شيئاً منها. اقرأ القسم الثالث قبل الاعتماد على الاختيار.

## الاستيراد

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

كلّها دوال عادية تأخذ بنية خصائصها: `Menu(MenuProps { … })` و`MenuItem(MenuItemProps { … })` و`SubMenu(SubMenuProps { … })`. وبنى الخصائص الثلاث في التمهيد؛ أما `MenuMode` و`MenuItemHeight` فليستا. ولكل حقل قيمة افتراضية إلا `MenuItem::height` و`SubMenu::height` — فهذان لا يعلنان `#[default]`، فعلى بلوك `rsx!` لصفّ أن يسمّي ارتفاعاً (`MenuItemHeight::Default` أو أحد تعدّدي الكثافة).

ويأخذ `Menu` و`SubMenu` معاً عنصر `children`. اكتبه **عارياً** (`children: rsx! { … }`) على `Menu` وعلى `SubMenu`؛ و`Some(…)` حول أيّهما خطأ نوعي.

## الحاوية والأنماط والكثافة

يبني `Menu` قائمة أصناف واحدة على `<ul>` الخاص به: `hk-menu`، و`hk-menu-inline` عند `inline`، وصنف النمط (`hk-menu-vertical` افتراضياً، و`hk-menu-horizontal` تحت `MenuMode::Horizontal`)، و`hk-menu-compact` عند `compact`، و`hk-menu-popover` عند `in_popover`، ثم `class`. وتحمل `<ul>` `role="menu"` وتُصيّر `children` حرفياً — فالحاوية لا تضيف صفوفاً ولا فواصل ولا عناوين من عندها.

و`default_active` تبذر إشارة لا يقرأها أي صفّ، و`mode` و`compact` مفتاحا العرض، و`glow` / `in_popover` تمرّ فقط عبر سياق يقرأه `MenuItem` (انظر أدناه). و`on_select` مصرَّحة ولا تُستدعى أبداً: فلا صفّ يبلّغ إليها باختيار.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## الصفوف: `MenuItem` و`SubMenu`

يُصيّر `MenuItem` العنصر `li.hk-menu-item[role="menuitem"]` مع `data-key` = `item_key`، وراية التعطيل كسمة (غير قياسية) `aria_disabled` = `"true"` / `"false"`، ومعالج نقر، وفي داخله `div.hk-menu-item-inner` يحمل `span.hk-menu-item-icon` اختيارية حول `icon` و`span.hk-menu-item-content` حول `children`. وتُلحَق `class` بأصناف الصفّ الخاصة، و`height` تضيف واحداً من `hk-menu-height-default` / `-compact` / `-extra-compact`.

ولا يجري نقر الصفّ إلا حين لا يكون معطّلاً: فينادي `onclick` بحدث الفأرة، ثم — إن كان الصفّ داخل `Menu` بـ `request_close` — ينادي ردّ نداء الإغلاق ذلك. وهذا هو الجزء الوحيد من سلوك القائمة على مستواها الذي يشارك فيه الصفّ، ووُجد للحالة المنبثقة: فالصفّ المضغوط داخل منبثقة يغلق المنبثقة.

ويُصيّر `SubMenu` العنصر `li.hk-menu-submenu[role="none"]` مع `data-key`، وشريط عنوان، و`<ul role="menu">` متداخلة. وشريط العنوان `div` (لا زرّ) يحمل صنف الارتفاع، وسمة `aria_disabled` نفسها، والأيقونة الاختيارية، و`span` بالنصّ `title`، ورمز `Arrow` يشير إلى الأسفل وهو مفتوح وإلى اليمين وهو مغلق. وضغطة العنوان تبدّل إشارة مبذورة من `default_expanded` ما لم تكن المجموعة معطّلة. وظهور القائمة المتداخلة مكتوب مضمّناً: `display: block` / `none`، و`opacity` 1 / 0، و`translateX(0)` / `translateX(-8px)`، زائد `padding-left: 1em` ثابت — و`aria-hidden` الخاصة بها تتبع حالة الفتح.

و`item_key` و`level` محمولان وغير مقروءين للتخطيط: فالتداخل هو `children` المضيف لا `level`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` افتراضياً `false`، فيُصيّر كلا المجموعتين أعلاه قائمتيهما المتداخلتين مغلقتين؛ اضبطها `true` (كما تفعل المجموعة الأولى في المثال التالي) لترى الصفوف. والإغلاق من جديد ضغطة المستخدم، واللقطة لا تنفّذها أبداً.

## حالة لا يبلغها المضيف

ثلاث قطع من الحالة تعيش داخل هذه المكوّنات ولا تُعرَض:

- **المجموعات المفتوحة.** يملك `SubMenu` إشارته الخاصة؛ فالضغطة تقلبها ولا يبلّغ شيء بالقيمة الجديدة. فلا يستطيع المضيف قراءة ما إذا كانت مجموعة مفتوحة، ولا فتحها من الخارج، ولا حفظ الاختيار.
- **الاختيار.** تبذر `Menu::default_active` إشارة لا يقرأها أي صفّ، و`MenuItem` بلا خاصية `active` وبلا صنف نشط: فلا صفّ يمكن أن يبدو مختاراً. و`on_select` لا تُستدعى أبداً، فعلى المضيف أن يملك تصوّره الخاص عن «الصفّ الحالي» ويرسمه في `class` أو في `children` الصفّ.
- **التوهّج.** تقرّر `MenuItem::glow` و`Menu::glow` / `Menu::in_popover` هل يُلفّ الصفّ بزينة `Glow`: فـ `should_glow` هي راية الصفّ نفسه أو (القائمة في منبثقة وتوهّج القائمة مفعّل). أما عنوان `SubMenu` فيمرّ دائماً عبر غلاف التوهّج، وغلافه يُسقط أيضاً الراية `block` التي يضبطها غلاف `MenuItem`، فالغلافان ليسا بالشكل نفسه تماماً.

و`request_close` ردّ نداء `Callback<()>` على القائمة يناديه كل `MenuItem` ممكن بعد معالجه الخاص؛ أما `SubMenu` فلا يقرأه ولا يمرّره أسفل، فصفّ داخل مجموعة لا يغلق القائمة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Menu`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**الخصائص** — `MenuItem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**الخصائص** — `SubMenu`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

تختلف المجموعتان في `default_expanded` وحده: فالأولى تُصيّر قائمتها المتداخلة بـ `display: block`، والثانية بـ `display: none` و`aria-hidden="true"`. وتلك الراية هي الاختلاف كلّه — فلا حركة ولا قياس.

## إمكانية الوصول

- الحاوية `ul[role="menu"]` حقيقية، وكل `MenuItem` هو `li[role="menuitem"]`، و`SubMenu` هو `li[role="none"]` يلفّ شريط عنوان و`ul[role="menu"]` متداخلة. والأدوار موجودة، لكن لا شيء ينفّذ السلوك الذي تعِد به: لا تنقّل بمفاتيح الأسهم، ولا `tabindex` متجول، ولا `aria-activedescendant`، ولا إدارة تركيز، ولا معالجة لمفتاح Menu. فلا يبلغ مستخدم لوحة المفاتيح الصفوف إلا إن جعلها المضيف قابلة للتركيز.
- عنوان `SubMenu` `div` لا زرّ: فلا دور له ولا `tabindex` ولا تنشيط بلوحة المفاتيح، فلا تُفتح مجموعة إلا بمؤشّر. وحالة فتحه لا تُعلَن أيضاً — فالقائمة المتداخلة تحمل `aria-hidden`، لكن العنوان لا يحمل `aria-expanded` ولا يتحكّم بهدف `aria-controls`.
- تبلغ راية التعطيل DOM كالسمة **`aria_disabled`** — بشرطة سفلية، لأن المصيّر يكتبها هكذا — فلا ترى التقنية المساعِدة `aria-disabled` إطلاقاً؛ ومعالج نقر الصفّ يفحص الراية فعلاً، لكن العنصر يبقى قابلاً للتركيز ولا شيء في DOM يعلن الحالة لقارئ الشاشة، فالصفّ المعطَّل معتم بصرياً وصامت فيما عدا ذلك.
- رمز السهم داخل عنوان `SubMenu` SVG مضمّن بلا `aria-hidden`، فقد يتوقّف عليه قارئ الشاشة ولا يعلن شيئاً.
- يُدخل غلاف التوهّج `div` بين `li` ومحتواه حين يتوهّج صفّ؛ وهذا عرض فحسب، لكنه عنصر آخر يجب حسابه حين ينسّق المضيف الصفوف بمحدّدات من نوع `:first-child`.

## المكوّنات ذات الصلة

- [HkMenu](./menu.md) — القائمة الحالية على جانب Vue: منبثقة متتالية أو صيغة شريط جانبي مضمّن، وليست نظيراً لهذا المكوّن.
- [MenuPanel](./menu-panel.md) — حاوية القائمة اليوم في اللغتين، حين تكون القائمة لوحة صفوف عادية مفتوحة دائماً.
- [MenuActionItem](./menu-action-item.md) — تركيب الصفّ الحالي لإجراء في قائمة، بخانة الأيقونة والحالات التي تفتقدها هذا السطح.
- [NavItem](./nav-item.md) — صفّ تنقّل يختار عنصره من ماهية الصفّ، إن كانت القائمة مسارات لا إجراءات.
