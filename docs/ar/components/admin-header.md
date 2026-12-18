---
title: ترويسة الإدارة
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader ترويسة الإدارة

`HkAdminHeader` هو الشريط العلوي ثلاثي المناطق في وحدة التحكّم: جناح بداية يحمل زر القائمة الثلاثية وهوية المستخدم المسجَّل (مع مشغّل الصورة الرمزية وقائمة المستخدم المنسدلة)، وجناح وسط لعناصر التحكّم التي تملكها الصفحة، وجناح نهاية لكتلة الإجراءات ومفتاح الإيقاف الطارئ الاختياري ومبدّل السمة. وهو يسمّي *أين* أنت، لا *من* أنت — فالاسم المسجَّل يعيش في كتلة الهوية داخل القائمة المنسدلة، ونص الشريط نفسه هو عنوان العرض الحالي.

- وهو فتحة `header` في [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md): فيمنحه الصدَف مُدخلات زر القائمة الثلاثية للهاتف ومنطقة الوسط، ويمنحه الشريط عائدة أحداث الدرج التي يحتاجها.
- على الهواتف ينتقل الشريط إلى وضع `avatarAction="drawer"`، حيث تصير الصورة الرمزية فاتحة درج التنقّل بدل قائمة منسدلة.
- وكتلة الإيقاف الطارئ هي عنصر التحكّم التدميري الوحيد الذي يملكه الشريط؛ وهي اختيارية لكل مضيف ومعطّلة افتراضياً.

## الاستيراد

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` في برميل Vue باسمه وباسم `HAdminHeader`، مع أنواع حمولة الفتحات التي يمكن لغلاف المضيف أن يكتب أنواعه عليها. وعلى جانب Rust فإن `AdminHeader` مكوّن **في جذر الـ crate** وخصائصه في الـ prelude، فصيغة الكتلة في `rsx!` تعمل؛ وأنواع البيانات المساندة (`AdminHeaderGroup` و`AdminHeaderAvatarAction` و`LocaleOption` و`PopoverAnchorRect`) في جذر الـ crate أيضاً. والشريط لا يحمل **ورقة أنماط في أي من اللغتين** — فكل صنف يكتبه صنف أدوات من ورقة رموز الإدارة — فالمضيف الذي لا يشحن تلك الزخرفة ينال الترميز لا المظهر.

## الأجنحة الثلاثة والهوية

يحمل جناح البداية، بالترتيب: زر القائمة الثلاثية (حين يكون `show_hamburger`)، ومشغّل الصورة الرمزية (حين تكون هوية مركَّبة)، وفاصل وضع الدرج، والعنوان (في وضع القائمة وحده). وداخل سطح القائمة المنسدلة يرسم الشريط كتلة الهوية — دوّارة الانتظار أو بطاقة الملف الشخصي بالاسم والبريد وشعارات المجموعات — ثم صفوف القائمة بترتيب العناصر، ثم صفوف المضيف قبل `logout`، ثم جناح الوسط، ثم جناح النهاية. في قائمة تحمل هوية (اسمًا أو بريدًا)، يتبع صف «الصورة الرمزية» وجود slot `avatar-modal`: المضيف الذي لا يملك محرّرًا لا يوفّر السطح ولا يظهر لديه هذا الصف، والسطح الموفَّر يُبقي الصف مهما رسم جسمه. هذه القاعدة لا تحكم إلا صف «الصورة الرمزية» — سلسلة اللغة، والرابط الخارجي، وصفّا `user-menu-items` / `user-menu-extra` الخاصان بالمضيف، وتسجيل الخروج تتبع كلٌّ منها خصائصها وسطوحها. هناك شكلان من القوائم لا يحملان صف «الصورة الرمزية» بحكم البناء: ما دامت الهوية لم تُحمَّل بعد، تعرض القائمة صف تسجيل الخروج القسري وحده مهما وفّر المضيف من أسطح؛ وواجهة سطح المكتب ذات العلامة (`brand` / `brandSrc` في وضع القائمة) لا تركّب القائمة المنسدلة أصلًا.

`manage-identity-mounting` قاعدة حقيقية لا افتراض: فالمشغّل يُرسم فقط حين يزوّد المضيف بأحد `username` أو `user_email` أو `avatar_url` أو `signing_in_label` أو الخروج القسري — بما يطابق `identityMounted` المحسوبة في Vue. وفي كلا التنفيذين يعود حرف الصورة الرمزية إلى `?` حين يكون الاسم فارغاً، و`avatar_url` يرسم صورة بمزلاج فشل خاضع للتحكم (`avatar_failed`)، لأن الصورة المكسورة حالة يملكها المضيف.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    avatarUrl="https://example.com/avatar.png"
    userGroups={[{ id: "admins", name: "Administrators" }]}
    onLogout={() => {}}
    onHamburger={() => {}}
    showHamburger
  />
);
```

```hikari rust
fn top_bar() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        avatar_url: "https://example.com/avatar.png".to_string(),
        user_groups: vec![],
        signing_in_label: None,
        show_hamburger: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {top_bar()} } }
```

العنوان يجلس بجانب الصورة الرمزية وهو العرض الحالي، لا المستخدم؛ وحبّة المجموعة تُرسم شعاراً صغيراً داخل القائمة المنسدلة. ولا شيء يتعلق بالقائمة المنسدلة في هذا الإطار الساكن — `user_menu_open` هي التي تقرّر ذلك، أدناه.

## القائمة المنسدلة ومرتكزها وحالتها الخاضعة للتحكم

`user_menu_open` راية خاضعة للتحكم **في النظير**؛ أما في Vue فيملك الشريط حالة الفتح داخلياً ولا توجد خاصية لتهيئتها أو قراءتها. والضغط على الصورة الرمزية يقلبها في وضع `avatarAction="menu"` ويُطلق `avatarClick` في وضع `"drawer"` (ثم يفتح الصدَف درج التنقّل الذي يحمل محتوى المستخدم نفسه في تذييل `userPanel`). وتُبلّغ الصفوف عبر `on_menu_select` بمفتاح — `avatar`، و`locale:<code>`، و`go-to-frontend`، و`logout`، و`force-signout` — ويغلق الشريط القائمة المنسدلة عند ضغطة صف أو Escape أو كتابة المضيف الراية عائدة؛ ويعرض النظير ذلك الإيفاد كدالة نقية `admin_header_menu_action`.

السطح مرتكز على مستطيل: `menu_anchor` مستقبل اختياري من نوع `PopoverAnchorRect` (ويقيس النظير واحداً من معرّف عنصر عبر `feedback::popover::anchor_rect_from_element_id`)، وبدونه يثبت اللوح على أقرب سلف موضَّع. و`menu_offset` هي الفجوة، وافتراضها 6 مثل افتراض `HkMenu`.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    userGroups={[{ id: "admins", name: "Administrators" }, { id: "ops", name: "Operations" }]}
    localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    currentLocale="en"
    goToFrontendLabel="Go to frontend"
    logoutLabel="Sign out"
    onLocaleSelect={() => {}}
    onLogout={() => {}}
  />
);
```

```hikari rust
fn open_dropdown() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        user_groups: vec![],
        locale_options: vec![LocaleOption {
            code: "en".to_string(),
            label: "English".to_string(),
        }],
        current_locale: Some("en".to_string()),
        go_to_frontend_label: Some("Go to frontend".to_string()),
        logout_label: Some("Sign out".to_string()),
        user_menu_open: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {open_dropdown()} } }
```

بطاقة Vue تضبط محتويات القائمة المنسدلة (المجموعات واللغات وتسميات الصفوف) لكنها تترك حالة فتحها داخلية — ففي Vue يملك الشريط `userMenuOpen` ولا توجد خاصية لفتحها مسبقاً. وبطاقة Rust تمرّر `user_menu_open: true`، وهو ما يقبله النظير لأنها خاصية خاضعة للتحكم هناك، فترسم تلك البطاقة السطح المفتوح: كتلة الهوية أولاً، ثم الصفوف مع حبر الخطر على تسجيل الخروج وعلامة الصح على اللغة الحالية. وضع البطاقتين جنباً إلى جنب، وهذا هو الموضع الوحيد الذي تختلف فيه واجهتا البرمجة في الشكل: Vue يخفي محرّك القائمة المنسدلة (`HkMenu` في الداخل)، والنظير يعرض حالته.

## كتلة الإجراءات والإيقاف الطارئ والاختلافات

`actions` (في Vue) / `header_actions` (في النظير) قائمة مسطّحة من vnodes تُرسم ككتلة جناح النهاية، بالترتيب. وداخل `AdminShell` يغذّيها غلاف Vue من شريط الإجراءات الذي يوفّره، فلا يمرّرها معظم المضيفين؛ أما الوجه الذي يستهلك `FaceShell` مباشرةً فيمرّر قائمته الخاصة.

والإيقاف الطارئ اختياري عبر `show_emergency_stop`، مع زوجي تسمية/تلميح لحالة السكون وحالة التعشيق (`emergency_stop_label` / `.._title` والمتغيران `.._active_label` / `.._active_title`)، وحبر `emergency_stop_active` (`is-active`)، و`emergency_stop_loading` للضغطة الجارية. و`emergency_stop_extra` يُرسم بعده، ثم `theme_toggle`. و`center` هي مجموعة الوسط التي تملكها الصفحة (شريط مرشّحات، منتقي مقسَّم) — تصل من قناة الوسط في الصدَف في Vue، وهي خاصية عادية في النظير.

**[D]** الاختلافات الموثّقة: `avatar_failed` و`menu_avatar_failed` خاصيتان خاضعتان للتحكم لا مزلاجَي صورة داخليين (فالمضيف يعيد ضبطهما عند تغيّر عنوان URL)؛ و*محرّك* القائمة المنسدلة غير منظور — فـ `HkMenu` في Vue يملك مسار المستويات ونافذة مغادرة التحويم، بينما يرسم النظير `hk-menu-level` واحداً على سطح لوح الاختيار ويغلق عند ضغطة صف أو Escape أو راية المضيف؛ و`chrome` لا يختار إلا صنف الإدراج `--chrome`، وعناصر تحكّم النافذة نفسها تصل عبر فتحات المضيف الخاصة؛ وكتلة الهوية المعلَّقة تُركَّب على `on_force_sign_out.is_some()`، فمعالج بلا تسمية ما زال ينتج المشغّل؛ وشريط الذيل `user-menu-extra` في Vue لا نظير له بعد.

```hikari tsx
import { HkAdminHeader, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkAdminHeader
      title="Providers"
      username="ada"
      userEmail="ada@example.com"
      actions={[<HkIconButton icon="Settings" aria-label="Settings" key="s" />]}
      showEmergencyStop
      emergencyStopActive
      emergencyStopActiveLabel="Stop engaged"
      emergencyStopLabel="Stop all jobs"
      emergencyStopLoading={false}
      onEmergencyStop={() => {}}
    />
    <HkAdminHeader avatarAction="drawer" signingInLabel="Signing in…" onAvatarClick={() => {}} />
  </div>
);
```

```hikari rust
fn action_wing() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        show_emergency_stop: true,
        emergency_stop_active: true,
        emergency_stop_active_label: "Stop engaged".to_string(),
        emergency_stop_label: "Stop all jobs".to_string(),
        center: Some(tairitsu_vdom::VNode::Text(VText::new("Region: cn-east"))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {action_wing()} } }
```

البطاقة الأولى هي الإيقاف الطارئ المشتبك مع مجموعة وسط تملكها الصفحة؛ والثانية وضع الدرج للهوية المعلَّقة، حيث تصير الصورة الرمزية فاتحة الدرج ويبقى العنوان والهوية خارج الشريط. و`signing_in_label` في النظير هو الاختيار نفسه: تمريره يركّب الكتلة حتى دون اسم مستخدم بعد.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `showHamburger` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `chrome` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<VNode[]>` | `() => []` | — |
| `username` | `String` | `""` | — |
| `avatarUrl` | `String` | `""` | — |
| `userEmail` | `String` | `""` | — |
| `userGroups` | `Array as PropType<{ id: string; name: string }[]>` | `() => []` | — |
| `avatarAction` | <code>String as PropType&lt;"menu" &#124; "drawer"&gt;</code> | `"menu"` | — |
| `signingInLabel` | `String` | `undefined` | — |
| `onForceSignOut` | `Function` | `undefined` | — |
| `forceSignOutLabel` | `String` | `undefined` | — |
| `showEmergencyStop` | `Boolean` | `false` | — |
| `emergencyStopActive` | `Boolean` | `false` | — |
| `emergencyStopActiveLabel` | `String` | `""` | — |
| `emergencyStopActiveTitle` | `String` | `""` | — |
| `emergencyStopLabel` | `String` | `""` | — |
| `emergencyStopTitle` | `String` | `""` | — |
| `emergencyStopLoading` | `Boolean` | `false` | — |
| `avatarMenuLabel` | `String` | `undefined` | — |
| `avatarTriggerLabel` | `String` | `undefined` | — |
| `localeMenuLabel` | `String` | `undefined` | — |
| `localeOptions` | `Array as PropType<LocaleOption[]>` | `() => []` | — |
| `currentLocale` | `String` | `undefined` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `logoutLabel` | `String` | `undefined` | — |
| `adminGroupLabel` | `String` | `undefined` | — |
| `goToFrontendLabel` | `String` | `undefined` | — |
| `brandSrc` | `String` | `undefined` | — |
| `brandAlt` | `String` | `""` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**الخصائص** — `AdminHeader`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The open view's title — the bar labels WHERE you are, never who you are (empty hides the node). |
| `show_hamburger` | `bool` | `false` | Show the hamburger (mobile: the shell's drawer trigger). |
| `compact` | `bool` | `false` | Compact bar (`s-glass-header--compact`). |
| `chrome` | `bool` | `false` | Chrome inset (`s-glass-header--chrome`): pass true iff the bar renders the window controls, so the right inset follows the window-controls contract instead of the content inset. |
| `header_actions` | `Vec<Element>` | `[]` | The action cluster (Vue: `actions`, the action-bar channel's rows). |
| `header_action_slots` | `Vec<(PageActionRegistration, Element)>` | `[]` | The header action cluster WITH slot identity (Vue: the ranked `provideActionBar` registrations, relayed as the header slot's `actions` VNodes). |
| `username` | `String` | `""` | Signed-in name: the avatar fallback letter, the dropdown identity block and the pending-state branch. |
| `avatar_url` | `String` | `""` | Avatar image URL (empty renders the letter fallback). |
| `user_email` | `String` | `""` | Signed-in email (the dropdown identity block's second line). |
| `user_groups` | `Vec<AdminHeaderGroup>` | `[]` | Permission groups (the dropdown's badge row). |
| `avatar_action` | `AdminHeaderAvatarAction` | `AdminHeaderAvatarAction::Menu` | What the avatar trigger does (Vue: `avatarAction`). |
| `signing_in_label` | `Option<String>` | `None` | Pending-identity label (also the opt-in that mounts the cluster while the identity is still loading). |
| `force_sign_out_label` | `Option<String>` | `None` | Pending-state escape hatch label (see `AdminHeaderProps::on_force_sign_out`). |
| `show_emergency_stop` | `bool` | `false` | Show the emergency-stop button. |
| `emergency_stop_active` | `bool` | `false` | The stop is currently engaged (`is-active`). |
| `emergency_stop_active_label` | `String` | `""` | Engaged label (Vue: `emergencyStopActiveLabel`). |
| `emergency_stop_active_title` | `String` | `""` | Engaged tooltip (Vue: `emergencyStopActiveTitle`). |
| `emergency_stop_label` | `String` | `""` | Resting label (Vue: `emergencyStopLabel`). |
| `emergency_stop_title` | `String` | `""` | Resting tooltip (Vue: `emergencyStopTitle`). |
| `emergency_stop_loading` | `bool` | `false` | Busy state: renders `is-loading` and disables the button. |
| `avatar_menu_label` | `Option<String>` | `None` | Dropdown label overrides (fall back to the i18n bundle). |
| `avatar_trigger_label` | `Option<String>` | `None` | Accessible label for the avatar trigger (`aria-label`). |
| `locale_menu_label` | `Option<String>` | `None` | Language row label override. |
| `locale_options` | `Vec<LocaleOption>` | `[]` | The offered locales (the Language cascade); empty hides the row. |
| `current_locale` | `Option<String>` | `None` | The active locale code (the cascade's check). |
| `logout_label` | `Option<String>` | `None` | Logout row label override. |
| `admin_group_label` | `Option<String>` | `None` | The "Administrators" chip label override. |
| `go_to_frontend_label` | `Option<String>` | `None` | "Go to frontend" row label: the row is hidden unless provided. |
| `avatar_failed` | `bool` | `false` | CONTROLLED trigger-image failure latch (Vue: `avatarFailed` inside HkAvatarButton). |
| `menu_avatar_failed` | `bool` | `false` | CONTROLLED dropdown-image failure latch (Vue: `menuAvatarFailed`). |
| `user_menu_open` | `bool` | `false` | CONTROLLED dropdown visibility (Vue: `userMenuOpen`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the dropdown against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `menu_offset` | `f64` | `6.0` | Gap between the bar and the surface (Vue: HkMenu's `offset` default 6). |
| `center` | `Option<Element>` | `None` | Page-owned centre group (filter strips, segmented pickers). |
| `emergency_stop_extra` | `Option<Element>` | `None` | Extra controls appended after the emergency stop. |
| `theme_toggle` | `Option<Element>` | `None` | The right wing's trailing control (Vue: `slots['theme-toggle']`). |
| `avatar_modal` | `Option<Element>` | `None` | Host-owned avatar editor, rendered after the bar (Vue: the scoped `avatar-modal` slot — the host owns its open state, see the header). |
| `menu_identity` | `Option<Element>` | `None` | Host-owned identity block for the dropdown (Vue: the `identity` slot). |
| `user_menu` | `Option<Element>` | `None` | Host-owned dropdown body; wins over the built-in rows. |
| `user_menu_items` | `Option<Element>` | `None` | Host-owned account rows seated directly above the logout row (Vue: the `user-menu-items` slot, carried by HkMenu's `before-item` splice). |
| `items` | `Option<Vec<AdminHeaderMenuItem>>` | `None` | Host-owned dropdown rows (Vue: the `items` prop). |
| `on_hamburger` | `Option<EventHandler<()>>` | `None` | Hamburger pressed (Vue: the `hamburger` emit). |
| `on_avatar_click` | `Option<EventHandler<()>>` | `None` | Avatar trigger pressed in DRAWER mode (Vue: the `avatarClick` emit). |
| `on_user_menu_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired dropdown state (Vue: HkMenu's `update:open`). |
| `on_menu_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row key; see `admin_header_menu_action` for the dispatch Vue performs on the same key. |
| `on_force_sign_out` | `Option<EventHandler<()>>` | `None` | The pending-state escape hatch (Vue: the `onForceSignOut` function prop; its PRESENCE mounts the cluster). |
| `on_emergency_stop` | `Option<EventHandler<()>>` | `None` | Emergency stop pressed (Vue: the `emergencyStop` emit). |
| `on_locale_select` | `Option<EventHandler<String>>` | `None` | A language child was chosen (Vue: the `localeSelect` emit). |
| `on_go_to_frontend` | `Option<EventHandler<()>>` | `None` | The frontend row was chosen (Vue: the `goToFrontend` emit). |
| `on_logout` | `Option<EventHandler<()>>` | `None` | The logout row was chosen (Vue: the `logout` emit). |
| `on_avatar_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (sets the controlled `avatar_failed`). |
| `on_menu_avatar_error` | `Option<EventHandler<()>>` | `None` | The dropdown image failed to load (sets `menu_avatar_failed`). |

<!-- api:end -->

## إمكانية الوصول

- الشريط عنصر `<header>`؛ وداخل إطار الصدَف يُقيَّد بالصدَف بدل أن يصير `banner` للصفحة، وهو المعلم الصحيح لشريط زخرفة يجلس تحت عنوان نافذة.
- مشغّل الصورة الرمزية عنصر `<button>` بـ `aria-haspopup` و`aria-expanded` يعكسان `user_menu_open`؛ واسمه الميسَّر خاصية `avatar_trigger_label` (أو `avatarTriggerLabel` في Vue)، فالمضيف الذي يرسم مشغّلاً بصورة رمزية وحدها عليه تمرير أحدهما، لأن صورة بنص بديل فارغ و`span` لحرف لا يمنحانه اسماً.
- زر القائمة الثلاثية زر حقيقي يحمل رمز القائمة الثلاثية داخل `span` للتسمية، فيأتي اسمه الميسَّر من النص المرسوم الذي يزوّده المضيف؛ والصدَف لا يقرّر إلا ما إذا كان يظهر.
- سطح القائمة المنسدلة يحمل مستوى `role="menu"`، وزر `hk-menu-row` واحداً لكل عنصر، وعمود علامة صح محجوزاً (`data-on` / `data-checked`)، وحبر الخطر على صف تسجيل الخروج — وهي القواعد نفسها التي يرسمها `HkMenu`، فيلقى مستخدم لوحة المفاتيح قائمة لا قائمة روابط.
- الإيقاف الطارئ زر حقيقي يحمل `disabled` أثناء التحميل و`is-active` أثناء التعشيق؛ وتسميته المرئية `emergency_stop_active_label` في حالة التعشيق و`emergency_stop_label` فيما عدا ذلك، وسمة `title` تحمل التلميح المطابق — ويجب تمريرهما كليهما، لأن المكوّن يرسم السلاسل حرفياً بدل ترجمتها.
- ترسم كتلة الهوية المعلَّقة دوّارة انتظار وجملة `signing_in_label` مكان صفوف القائمة، فلا تُعلَن إجراءات الصفوف ما دامت لا هوية يُعمل عليها — والوضع يُعلَن بما يغيب، لا برسالة حالة منفصلة.

## المكوّنات ذات الصلة

- [AdminShell](./admin-shell.md) — الإطار الذي صُنع له هذا الشريط: يزوّده بمُدخلات زر القائمة الثلاثية للهاتف وقناة الوسط، ويركّب الشريط في فتحة `header`.
