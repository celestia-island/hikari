---
title: 管理页头
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader 管理页头

`HkAdminHeader` 是控制台的三区顶栏：一个起始翼，装汉堡按钮与已登录身份（含头像触发器与用户下拉）；一个中翼，给页面自有的控件；一个末端翼，装动作簇、可选的紧急停止与主题切换。它标注你*在哪*，从不标注你*是谁*——已登录的名字住下拉的身份块里，而条自己的文本是当前视图的标题。

- 它是 [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) 的 `header` 插槽：外壳把移动汉堡按钮与中组输入交给这条栏，而这条栏把外壳需要的抽屉事件交回去。
- 手机上这条栏切换到 `avatarAction="drawer"` 模式，头像成为导航抽屉的打开者而不是下拉。
- 紧急停止簇是这条栏拥有的唯一破坏性控件；它按宿主选择加入，默认关闭。

## 导入

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` 以自身名字与 `HAdminHeader` 出现在 Vue barrel 里，连同宿主包裹可据此定型自身的插槽载荷类型。Rust 侧 `AdminHeader` 是 **crate 根**组件、props 在 prelude 里，所以 `rsx!` 块形式可用；配套数据类型（`AdminHeaderGroup`、`AdminHeaderAvatarAction`、`LocaleOption`、`PopoverAnchorRect`）也在 crate 根。这条栏在两种语言里都**不带样式表**——它写的每个类都是来自 admin token 样式表的宿主工具类——所以不发布那套装饰的宿主拿到标记，拿不到外观。

## 三个翼与身份

起始翼按顺序装着：汉堡按钮（`show_hamburger` 时）、头像触发器（挂了身份时）、抽屉模式的占位，以及标题（仅菜单模式）。在下拉表面里，条渲染身份块——挂起的转圈，或带名字、邮箱与组徽标的资料卡——然后是按条目顺序的菜单行，然后是 `logout` 之前的宿主行，然后是中翼，然后是末端翼。在带身份（名字或邮箱）的菜单上，「头像」行跟着 `avatar-modal` 槽是否存在走：没接编辑器的宿主不提供该槽，也就没有这一行；只要提供了槽，无论槽体渲染什么，这一行都在。这条规则只管「头像」行——语言级联、外链、宿主自己的 `user-menu-items` / `user-menu-extra` 行与退出，各随自己的 props 与插槽。有两种菜单形态天生没有「头像」行：身份尚未加载时，菜单只列强制退出一行，宿主提供什么插槽都一样；带品牌标的桌面形态（菜单模式下提供了 `brand` / `brandSrc`）则根本不挂下拉。

`manage-identity-mounting` 是一条真规矩，不是默认值：触发器只在宿主提供了 `username`、`user_email`、`avatar_url`、`signing_in_label` 之一，或强制登出时才渲染——与 Vue 的 `identityMounted` computed 一致。空名字时头像字母在两种实现里都回退到 `?`，而 `avatar_url` 渲染一张带受控失败闩锁（`avatar_failed`）的图，因为一张坏掉的图是宿主拥有的状态。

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

标题坐在头像旁边，它是当前视图而不是用户；组 chip 在下拉里渲染为一枚小徽标。下拉的任何东西都不在这张静态画面里——那由下面的 `user_menu_open` 决定。

## 下拉、它的锚点与它的受控状态

`user_menu_open` 在**镜像里**是受控标志；Vue 里这条栏在内部拥有打开状态，没有 prop 可以播种或读取它。在 `avatarAction="menu"` 模式下按头像会切换它，在 `"drawer"` 模式下发出 `avatarClick`（随后外壳打开导航抽屉，后者在它的 `userPanel` 页脚里携带同样的用户内容）。行通过 `on_menu_select` 带键上报——`avatar`、`locale:<code>`、`go-to-frontend`、`logout`、`force-signout`——而条在按行、Escape 或宿主写回标志时关闭下拉；镜像把那次分发暴露为纯函数 `admin_header_menu_action`。

`items` 把整组行交给宿主。提供它时，下拉**恰好**渲染这些行——级联也算在内——所有内建行全部退场：「头像」行（连同它的 `avatar-modal` 触发器）、语言级联（连同 `locale-picker` 触发器）、前端外链与退出，无论它们的 props 与插槽怎么说。按下一行会以 `select(key, item)` 重新发出，带的就是宿主传入的那个行对象（级联叶子带它自己的行）。这是「多个面必须显示同一个账户菜单」的产品的座位：数组只建一次，每个 header 都挂它。挂起身份的形态仍然优先——没有名字也没有邮箱时那一行强制退出渲染在宿主行之上，且只有它保留内建分发。`item-trailing` 插槽只在提供了 `items` 时才转发给菜单；转发后菜单画的每一行都会问它，那行逃生行也算在内（不属于自己的键就什么都别返回）。条对任何其他宿主键不附加含义：内建副作用全部退场，所以键为 `logout` 的宿主行只经 `select` 上报。镜像以 `items: Option<Vec<AdminHeaderMenuItem>>` 接收同样的行，并遵守同样的两条规则（宿主键只经 `on_menu_select` 上报；逃生行照常分发）。

表面锚定到一个矩形：`menu_anchor` 是一个可选 `PopoverAnchorRect`（镜像通过 `feedback::popover::anchor_rect_from_element_id` 从元素 id 量得），没有它时面板钉到最近的定位祖先上。`menu_offset` 是间隙，默认 6，与 `HkMenu` 一致。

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

Vue 卡片配置下拉的内容（组、语言、行标签）却让它的打开状态留在内部——Vue 里条拥有 `userMenuOpen`，没有 prop 能预先打开它。Rust 卡片传 `user_menu_open: true`，镜像接受它因为那是一个受控 prop，所以那张卡片画出打开的表面：先是身份块，然后各行，登出上是危险墨色、当前语言上有对勾。把两张并排放，这是两套 API 在形状上分歧的唯一一处：Vue 藏着下拉引擎（里面一个 `HkMenu`），镜像暴露它的状态。

## 动作簇、紧急停止与差异

`actions`（Vue）/ `header_actions`（镜像）是一列按顺序渲染为末端簇的平铺 vnode。在 `AdminShell` 里 Vue 包裹从它提供的动作栏喂那一列，所以大多数宿主从不传它；直接消费 `FaceShell` 的面传自己的。

紧急停止通过 `show_emergency_stop` 选择加入，带一对静止与已接合标签/提示（`emergency_stop_label` / `.._title` 与 `.._active_label` / `.._active_title` 变体）、一个 `emergency_stop_active` 墨色（`is-active`），以及给在飞按下的 `emergency_stop_loading`。`emergency_stop_extra` 渲染在它之后，`theme_toggle` 再之后。`center` 是页面自有的中组（一条筛选条、一个分段选择器）——在 Vue 里它从外壳的中央通道到来，在镜像里是普通 prop。

**[D]** 成文的差异：`avatar_failed` 与 `menu_avatar_failed` 是受控 props 而不是内部图像闩锁（宿主在 URL 变化时重置它们）；下拉*引擎*没有被镜像——Vue 的 `HkMenu` 拥有层级路径与悬停离开窗口，而镜像在所选面板表面上渲染一个 `hk-menu-level`，并在按行、Escape 或宿主标志时关闭；`chrome` 只选 `--chrome` 内缩类，窗口控件本身经宿主自己的插槽到来；挂起身份簇在 `on_force_sign_out.is_some()` 时挂载，所以只有处理函数没有标签时仍会产生触发器；而 Vue 的 `user-menu-extra` 尾带还没有镜像。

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

第一张卡片是已接合的紧急停止加一个页面自有的中组；第二张是挂起身份的抽屉模式，头像变成抽屉打开者，标题与身份都退出这条栏。镜像的 `signing_in_label` 是同样的选择加入：传它即便还没有用户名也会挂载那个簇。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**事件**

| 事件 | 载荷 |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**属性** — `AdminHeader`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The open view's title — the bar labels WHERE you are, never who you are (empty hides the node). |
| `show_hamburger` | `bool` | `false` | Show the hamburger (mobile: the shell's drawer trigger). |
| `compact` | `bool` | `false` | Compact bar (`s-glass-header--compact`). |
| `chrome` | `bool` | `false` | Chrome inset (`s-glass-header--chrome`): pass true iff the bar renders the window controls, so the right inset follows the window-controls contract instead of the content inset. **[D]** In the Vue form, chrome mode also makes the bar the caption band (it hangs `.hk-chrome-band`): it sits above every veil, and while a window is open it wears the band's window mask (blur + pointer block, drag preserved) — see [WindowControls](./window-controls.md). The Rust form adds the inset class only. |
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

## 无障碍

- 条是 `<header>`；在外壳的外框里它被限定在外壳内，而不是成为页面的 `banner`，那才是坐在窗口标题下方的装饰带正确的地标。
- 头像触发器是 `<button>`，带 `aria-haspopup` 与反映 `user_menu_open` 的 `aria-expanded`；它的无障碍名称是 `avatar_trigger_label` prop（或 Vue 的 `avatarTriggerLabel`），所以只渲染头像触发器的宿主必须传一个，因为空 alt 的图加一个字母 span 给不了它名称。
- 汉堡按钮是真按钮，汉堡字形在标签 span 里，所以它的无障碍名称来自宿主提供的渲染文本；外壳只决定它显不显示。
- 下拉表面带一个 `role="menu"` 层级、每个条目一个 `hk-menu-row` 按钮、一个预留的对勾列（`data-on` / `data-checked`）以及登出行上的危险墨色——与 `HkMenu` 渲染的是同一套语法，所以键盘用户遇到的是菜单而不是一堆链接。
- 紧急停止是真按钮，加载时带 `disabled`、接合时带 `is-active`；它的可见标签在接合态是 `emergency_stop_active_label`，否则是 `emergency_stop_label`，而 `title` 属性携带对应提示——两个都必须传，因为组件逐字渲染这些字符串而不本地化它们。
- 挂起身份块在菜单行的位置渲染转圈与 `signing_in_label` 那句话，所以没有身份可操作时行动作不被宣告——这个模式靠缺席的东西被宣告，而不是靠一条单独的状态消息。

## 相关组件

- [AdminShell](./admin-shell.md) — 这条栏为之而生的外框：它提供移动汉堡输入与中央通道，并在自己的 `header` 插槽里挂载这条栏。
