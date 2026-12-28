---
title: SettingsBody
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody

`HkSettingsBody` is the sectioned settings shell without the window: a left rail of section entries and a right pane showing the active section, which a host can mount inside its own page, route or drawer. It is the piece `HkSettingsDialog` wraps in a [Modal](./modal.md), so the page-embedded surface and the dialog share one implementation — the shapes host teams used to hand-roll per app ("the classic settings window" anatomy) are now one component.

- Reach for it when settings deserve their own page or route — a phone settings screen, a workspace preferences page — and a dialog would be the wrong container. In a window, mount the dialog instead; do not wrap this body in a modal of your own.
- The phone anatomy is its own thing: under the family breakpoint the rail moves to the top as a horizontally scrollable strip and the pane follows it, so a body embedded in a page gets the same responsive shell the dialog does.
- It is presentational about its content — one pane, no per-section storage. The vocabulary for what goes in the pane is `SettingsGroup` / `SettingsSub` / `SettingsHint`.

## Import

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` ships from the Vue barrel under that name and as `HSettingsBody`, alongside the `HkSettingsSection` shape. The Rust mirror is a **`theme::` member**: `SettingsBodyProps` and `SettingsSection` are published by the prelude, `SettingsBody` is not. The spellings that fail, compiled against this tree:

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`, because the component block resolves against the prelude's props set.
- `rsx! { theme::SettingsBody { … } }`, and an aliased module (`use hikari_components::theme as th;` + `th::SettingsBody`) → `error: unexpected token` at the `::`; blocks want a bare identifier.

The form that compiles — the one used in every fence on this page — is the function call: `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` inside a helper returning a `VNode`, embedded as an `{expr}` child of an element built by hand. The blanket `use hikari_components::*;` that opens every example cannot be out-run by a later `use`, so no alias repairs either failing form.

## Rail, sections and selection

`sections` is required and ordered: each entry is `{ key, label, icon?, disabled? }`. Vue's `icon` is a component and renders at 16px in the rail; the mirror's `icon` is a `Option<Element>` — a vnode the host builds — because a slot in tairitsu is an element, not a render function. A disabled entry renders but cannot be activated.

Selection is a controlled channel. In Vue, `section` is `v-model:section`: bind it and the host hears `update:section` on every press; leave it unbound and the component keeps the state internally. The landing default is the **first usable** section — never a disabled one — and Vue's watcher is immediate, so an opener that mounts already deep-linked onto `section="network"` wins over that default. A disabled or unknown key never activates: a deep link to one lands on the first usable section instead of a locked pane.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

The two cards take the same door: a bound key names the pane. Vue supplies one renderer per section key and the body picks `slots[active]`; the mirror takes a single `children` element, so a Rust host switches the pane content itself — it already owns the key, since the key is a controlled prop there.

## The pane and the scroll contract

The pane is the only scroller of the body, and the desktop rail scrolls independently. Vue implements both as `HkScrollContainer`s: the overlay scrollbar chrome replaces the native bars, the rail opts into a selection hint (an active entry scrolled out of the rail's band lights a feathered primary edge), and switching sections resets the pane to the top — arriving on a half-scrolled pane reads as a broken page. Inside the dialog the modal body's own scroller is made mathematically idle by the height rule the host passes, so there is exactly one scrollbar.

The phone branch is driven by the family breakpoint: under it the rail becomes a top strip of tabs that scrolls horizontally with edge fades, keeps the active tab in view, and renders the same disabled states, while the pane sits below it with a small gap. The root carries `data-phone` only on that branch, and the sheet's column layout keys on the attribute's presence.

**[D]** In the mirror, the rail and pane carry the sheet's viewport rhythm inline instead of through `HkScrollContainer` (there is no such mirror this wave) and scroll with the native bar; the pane swap hard-cuts rather than morphing, and the pane does not reset its own scroll on a switch; the phone branch is host-decided through the `phone` prop (`settings_phone_layout(viewport_width)` is the pure rule) rather than measured live; and the phone strip is a plain centered button band because `HTabs` has no mirror. Those are the four deltas a Rust host has to act on; everything else — the active-section resolution, the rail classes, the `aria-current` / `aria-disabled` attributes — is mirrored one-for-one.

```hikari rust
fn settings_body_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

The card asks the pure helper whether a 390px viewport is a phone, so the same decision a host would make on open or on resize is visible in the example; the unbound `section` then resolves to `general`, the first usable key.

## Standalone embedding versus the dialog

The body is deliberately usable without a window. On a page it owns nothing outside itself — no overlay, no height contract — so the host's own layout decides how tall it may grow; `style` is a free-form string on the root in the mirror (and attribute fallthrough in Vue, which is how the dialog passes `--hk-settings-height`). The dialog's contribution is exactly that height: a stable frame whose default `calc(70vh - 6.5rem)` leaves room for the title bar and paddings, so the modal body never scrolls and the pane always does.

There is one more Vue-side mechanism worth knowing before embedding: the body forwards a settled pane swap as the family's sheet protocol event (`hk-stepflow-swap`), which `HkModal` turns into a frame re-measure. On a page, no modal ancestor listens and the event bubbles nowhere — harmless, but it explains why the dialog's sheet grows correctly when a short section opens a tall one, and why a host that builds its own frame around this body has to re-measure itself.

`nav_label` is the accessible name of the desktop rail — pass it, both for the landmark and for the parallel strip on phones, which takes the same string.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

The embedded card pins its own height through `style:` instead of the dialog's `--hk-settings-height`, which is the shape a page-embedded body takes: the host owns the box, the body owns the rail and the pane.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:section` | `string` |

### Rust

**Props** — `SettingsBody`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## Accessibility

- The desktop rail is a `<nav>` named by `nav_label`; without the prop it is still a navigation landmark but unnamed, so a settings surface with several navigations on the page would be ambiguous. On phones the strip takes the same name.
- Entries are real `<button type="button">` elements: the active one carries `aria-current="true"`, a disabled one carries `disabled` plus `aria-disabled="true"`, and its handler returns before emitting. Rail icons sit in an `aria-hidden` span, so the label is the name.
- The active section is resolved to the first *usable* entry, so the pane a keyboard or screen-reader user lands in is never a locked one, and a deep link to a disabled or unknown key resolves to that same usable entry rather than presenting a dead pane.
- The pane itself carries no role and no name; whatever the host renders in it should open with a heading (`SettingsGroup`'s `h3` is the intended one) so the content has structure of its own.
- Vue resets the pane scroll on a section switch and keeps the active phone tab scrolled into view; the mirror does neither, so a host that switches panes on a Rust surface should reset its own scroll position.
- Nothing in the body announces a section change beyond the `aria-current` move on the button; a host that wants the change spoken should move focus into the new pane's heading.

## Related components

- [SettingsDialog](./settings-dialog.md) — the window that wraps this body, and where the stable frame height and the modal's dismissal contract live.
