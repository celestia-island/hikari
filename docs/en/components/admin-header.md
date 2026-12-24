---
title: AdminHeader
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader

`HkAdminHeader` is the console's three-zone top bar: a start wing holding the hamburger and the signed-in identity (with the avatar trigger and the user dropdown), a centre wing for page-owned controls, and an end wing for the action cluster, the optional emergency stop and the theme toggle. It labels *where* you are, never *who* you are — the signed-in name lives in the dropdown's identity block, and the bar's own text is the current view's title.

- It is the `header` slot of [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md): the shell hands the bar its mobile hamburger and centre-group inputs, and the bar hands the shell back the drawer events it needs.
- On phones the bar switches to `avatarAction="drawer"` mode, where the avatar becomes the nav drawer's opener instead of a dropdown.
- The emergency-stop cluster is the one destructive control the bar owns; it is opt-in per host and off by default.

## Import

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` is in the Vue barrel as itself and as `HAdminHeader`, with the slot payload types a host wrapper can type against. On the Rust side `AdminHeader` is a **crate-root** component with preluded props, so the `rsx!` block form works; the supporting data types (`AdminHeaderGroup`, `AdminHeaderAvatarAction`, `LocaleOption`, `PopoverAnchorRect`) are crate-root too. The bar carries **no stylesheet in either language** — every class it writes is a host utility class from the admin token sheet — so a host that does not ship that chrome gets the markup and not the look.

## The three wings and the identity

The start wing holds, in order: the hamburger (when `show_hamburger`), the avatar trigger (when an identity is mounted), the drawer-mode spacer, and the title (menu mode only). Inside the dropdown surface, the bar renders the identity block — pending spinner or the profile card with name, email and group badges — then the menu rows in item order, then the host rows before `logout`, then the centre wing, then the end wing. On a menu that carries an identity (a name or an email), the Avatar row follows the `avatar-modal` slot's PRESENCE: a host that mounts no editor provides no slot and gets no row, while a provided slot keeps the row whatever its body renders. That rule governs the Avatar row alone — the language cascade, the frontend link, the host's own `user-menu-items` / `user-menu-extra` rows and logout follow their own props and slots. Two menu shapes carry no Avatar row by construction: while no identity has loaded yet, the menu lists the force-sign-out row alone, whatever slots the host supplies; and the branded desktop face (`brand` / `brandSrc` in menu mode) mounts no dropdown at all.

`manage-identity-mounting` is a real rule, not a default: the trigger renders only when the host supplied one of `username`, `user_email`, `avatar_url`, `signing_in_label`, or force-sign-out — matching Vue's `identityMounted` computed. The avatar letter falls back to `?` for an empty name in both implementations, and `avatar_url` renders an image with a controlled failure latch (`avatar_failed`), because a broken image is a state the host owns.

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

The title sits beside the avatar and is the current view, not the user; the group chip renders as a small badge inside the dropdown. Nothing about the dropdown is in this static frame — `user_menu_open` decides that, below.

## The dropdown, its anchor and its controlled state

`user_menu_open` is a controlled flag **in the mirror**; in Vue the bar owns the open state internally and there is no prop to seed or read it. A press on the avatar toggles it in `avatarAction="menu"` mode and emits `avatarClick` in `"drawer"` mode (the shell then opens the nav drawer, which carries the same user content in its `userPanel` footer). Rows report through `on_menu_select` with a key — `avatar`, `locale:<code>`, `go-to-frontend`, `logout`, `force-signout` — and the bar closes the dropdown on a row press, Escape, or the host writing the flag back; the mirror exposes that dispatch as the pure `admin_header_menu_action`.

`items` hands the whole row set to the host. When supplied, the dropdown renders EXACTLY those rows — cascades included — and every built-in row stands down: the Avatar row (and its `avatar-modal` trigger), the Language cascade (and its `locale-picker` trigger), the frontend link and logout, whatever their props and slots say. A row press re-emits as `select(key, item)` with the very row object the host passed (a cascade leaf carries its own row). This is the seat for a product whose faces must show ONE account menu: build the array once and mount it in every header. The pending-identity shape still wins — no name and no email leaves the single force-sign-out row, rendered OVER the host rows, and that one row keeps its built-in dispatch. The `item-trailing` slot is forwarded to the menu only while `items` is supplied; it is then consulted for every row the menu draws, that escape row included (return nothing for keys you do not own). The bar adds no meaning to any other host key: the built-in side effects stand down, so a host row keyed `logout` reports through `select` alone. The mirror takes the same rows as `items: Option<Vec<AdminHeaderMenuItem>>` and keeps the same two rules (host keys report through `on_menu_select` only; the escape row still dispatches).

The surface is anchored to a rect: `menu_anchor` is an optional `PopoverAnchorRect` (the mirror measures one from an element id through `feedback::popover::anchor_rect_from_element_id`), and without one the panel pins to the nearest positioned ancestor. `menu_offset` is the gap, defaulting to 6 like `HkMenu`'s.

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

The Vue card configures the dropdown's contents (groups, locales, row labels) but leaves its open state internal — in Vue the bar owns `userMenuOpen` and there is no prop to pre-open it. The Rust card passes `user_menu_open: true`, which the mirror accepts because it is a controlled prop there, so that card paints the open surface: identity block first, then the rows with the danger ink on sign-out and the check on the current locale. Put the two side by side and this is the one place the two APIs diverge in shape: Vue hides the dropdown engine (an `HkMenu` inside), the mirror exposes its state.

## The action cluster, the emergency stop and the deltas

`actions` (Vue) / `header_actions` (mirror) is a flat list of vnodes rendered as the end wing's cluster, in order. Inside `AdminShell` the Vue wrapper feeds that list from the action bar it provides, so most hosts never pass it; a face that consumes `FaceShell` directly passes its own.

The emergency stop is opt-in through `show_emergency_stop`, with a resting and an engaged label/tooltip pair (`emergency_stop_label` / `.._title` and the `.._active_label` / `.._active_title` variants), an `emergency_stop_active` ink (`is-active`), and `emergency_stop_loading` for the in-flight press. `emergency_stop_extra` renders after it, `theme_toggle` after that. `center` is the page-owned centre group (a filter strip, a segmented picker) — it arrives from the shell's centre channel in Vue and is a plain prop in the mirror.

**[D]** The documented deltas: `avatar_failed` and `menu_avatar_failed` are controlled props rather than internal image latches (the host resets them on a URL change); the dropdown *engine* is not mirrored — Vue's `HkMenu` owns the level path and the hover leave window, while the mirror renders one `hk-menu-level` on the select panel's surface and closes on a row press, Escape or the host's flag; `chrome` only selects the `--chrome` inset class, and the window controls themselves arrive through the host's own slots; the pending-identity cluster mounts on `on_force_sign_out.is_some()`, so a handler without a label still produces the trigger; and Vue's `user-menu-extra` tail band has no mirror yet.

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

The first card is the engaged emergency stop with a page-owned centre group; the second is the pending-identity drawer mode, where the avatar becomes the drawer opener and both the title and the identity stay out of the bar. The mirror's `signing_in_label` is the same opt-in: passing it mounts the cluster even with no username yet.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**Props** — `AdminHeader`

| Prop | Type | Default | Description |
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

## Accessibility

- The bar is a `<header>`; inside the shell's frame it is scoped to the shell rather than becoming the page's `banner`, which is the correct landmark for a chrome band that sits under a window title.
- The avatar trigger is a `<button>` with `aria-haspopup` and `aria-expanded` reflecting `user_menu_open`; its accessible name is the `avatar_trigger_label` prop (or Vue's `avatarTriggerLabel`), so a host that renders an avatar-only trigger must pass one, since an image with empty alt and a letter span give it no name.
- The hamburger is a real button with the hamburger glyph inside a label span, so its accessible name comes from the rendered text the host supplies; the shell only decides whether it shows.
- The dropdown surface carries a `role="menu"` level, one `hk-menu-row` button per item, a reserved check column (`data-on` / `data-checked`) and the danger ink on the logout row — the same grammar `HkMenu` renders, so a keyboard user meets a menu rather than a list of links.
- The emergency stop is a real button carrying `disabled` while loading and `is-active` while engaged; its visible label is `emergency_stop_active_label` in the engaged state and `emergency_stop_label` otherwise, and the `title` attribute carries the matching tooltip — both must be passed, because the component renders the strings verbatim rather than localizing them.
- The pending-identity block renders a spinner and the `signing_in_label` sentence in place of the menu rows, so the row actions are not announced while there is no identity to act on — the mode is announced by what is absent, not by a separate status message.

## Related components

- [AdminShell](./admin-shell.md) — the frame this bar is made for: it supplies the mobile hamburger inputs and the centre channel, and mounts the bar in its `header` slot.
