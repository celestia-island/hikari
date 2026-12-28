---
title: SettingsDialog
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog

`HkSettingsDialog` is the classic settings window: a [Modal](./modal.md) whose body is a left rail of section entries and a right pane showing the active section's content, with a stable frame height so the modal's own scrollbar never competes with the pane's. It is a thin wrapper over `SettingsBody` — the body is mountable in a page, the dialog is the same body inside a window — and the two content primitives that go in a pane are `SettingsGroup` and `SettingsSub`, with `SettingsHint` for the muted explanation line under a control.

- Reach for it when configuration has more than one section and the user needs to move between them without losing the page underneath. A single form is a plain modal; a settings *surface* is this.
- Under 768px the same shell flips to a top strip of section tabs above the pane; a host that wants a settings **page** on phones renders `SettingsBody` in its own route and never mounts this dialog there.
- The Rust mirror is a `theme::` component: `SettingsDialog`, `SettingsBody`, `SettingsGroup`, `SettingsSub` and `SettingsHint` are all members of `hikari_components::theme`, and the import section spells out exactly what that costs in a fence.

## Import

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

The Vue barrel exports the whole family and the `HkSettingsSection` shape. The Rust side is where the spelling matters: the preluded names are the **props** types (`SettingsDialogProps`, `SettingsBodyProps`, `SettingsGroupProps`, …), while the components themselves live in `theme::` and are reachable only by fully qualified path. Compiling the alternatives against this tree:

- `rsx! { SettingsDialog { … } }` after `use hikari_components::theme::SettingsDialog;` → `error: could not find SettingsDialog in this scope`; the macro resolves component blocks through the prelude, which publishes `SettingsDialogProps` and nothing named `SettingsDialog`.
- `rsx! { theme::SettingsDialog { … } }` and `use hikari_components::theme as th;` + `th::SettingsDialog` → `error: unexpected token` at the `::`; blocks take bare identifiers.
- A later `use` cannot win over the blanket `use hikari_components::*;` that every example opens with, so no alias or re-import fixes it.

The compilable form is the call: `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`, invoked inside a helper that returns a `VNode`, with the helper embedded as an `{expr}` child of an element. `SettingsSection` is a plain data struct at the crate root's re-export and needs no path.

## The window, the rail and the frame height

`open` is controlled with a `false` default and renders an empty vnode while closed; the ✕ and the overlay press come back through `on_open_change(false)`. `width` defaults to the settings-standard `58rem`, and `height` describes the **stable shell** the pane scrolls inside — its default `calc(70vh - 6.5rem)` accounts for a title bar plus paddings, and the dialog writes it as the `--hk-settings-height` custom property on the body root. Because the frame height is stable, the modal body's scroller stays idle and the pane is the only scrollbar.

`sections` is the rail, in order: each entry has a `key` (also the identity the active section is tracked by), a `label`, an optional `icon` and a `disabled` flag. The landing default is the **first usable** section, never a disabled one, and a disabled or unknown key never activates — a deep link to a locked pane lands on the first usable section instead of opening a dead one. The pane content is one slot: Vue renders `slots[activeKey]`, so the host supplies one renderer per section key; the Rust mirror takes a single `children` element and the host switches it, because the active key is a controlled prop there.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

With no `section` bound, the mirror resolves the active key on every render: `appearance` here, because `tokens` is disabled and `network` is only second. The disabled entry still renders in the rail, carrying `disabled` and `aria-disabled`, and its press is a no-op.

## Section state, the phone strip and the deltas

Selection is controlled through `section` + `on_section_change` in the mirror and `v-model:section` in Vue. A rail press emits the key and the host writes it back; the guard is applied on both sides, so a disabled entry cannot be selected even by a press that slipped past the button. Unbinding the key is the "internal state" mode in Vue; in the mirror an unbound `section` simply re-resolves to the first usable key each render.

`phone` is the shell's layout branch. Vue derives it from `useBreakpoint` (`window.innerWidth < 768`) and flips live on resize; the mirror has no breakpoint hook and takes the answer from the host — `settings_phone_layout(viewport_width)` is the pure rule to call. On a phone the desktop rail becomes a top strip and the root gains a `data-phone` attribute, which is what the sheet's column layout keys on; on desktop the attribute is absent entirely.

**[D]** The mirror's differences, all downstream of "no per-instance state, no timers" in this wave: there is no `HkScrollContainer` mirror, so the rail and the pane carry the sheet's viewport rhythm inline and scroll with the native bar; the pane swap hard-cuts instead of morphing (no `HkTransitionContainer`), and the pane does not reset its own scroll on a switch; the phone strip is a plain centered button band because `HTabs` has no mirror; and one `children` element replaces Vue's per-section slot channel. The dialog itself keeps the same delegation: title, `width` and `contentClass="hk-settings-host"` are handed to the mirrored `Modal`.

```hikari rust
fn settings_window_phone() -> VNode {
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

The phone card pins the section to `network` (a bound and usable key, so it wins over the first-usable default), names the navigation for assistive technology, and asks for a taller shell. Nothing else about the dialog changes — the branch is a host decision, not a media query.

## Content primitives: Group, Sub and Hint

The three vocabulary components are deliberately dumb: `SettingsGroup` is a `section` with an optional `h3` title and is the card a set of controls lives in; `SettingsSub` is a `div` with an optional `h4` title for a titled block inside that card; `SettingsHint` is a `p` for the one muted sentence under a control. Their titles are optional on text: Vue skips the heading node when the title is falsy, and the mirror skips it when the string is empty — an empty string renders *no* heading in both.

None of them stores anything or reads context, so they can be used in any pane, in a plain page, or nested inside each other in any order the copy needs. The dialog does not require them — it renders whatever the pane slot produces — but using them is what keeps a settings surface looking like a settings surface instead of a form dump.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

The card is the exact content a `children` prop would carry into the window above: a group titled "Network", a sub-block titled "Proxy" and the hint under it. Nesting is by `VNode::Fragment`, because each of the three takes a `children: Element` and the mirror has no slot syntax for a stack of siblings.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**Props** — `SettingsDialog`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## Accessibility

- The window is the mirrored `Modal`: `role="dialog"`, `aria-modal="true"` and an `aria-label` from the title. `title` defaults to the empty string here, so pass one — an untitled settings window has no accessible name.
- The desktop rail is a `<nav>` and takes its accessible name from `nav_label` (a prop, not a hard-coded string), so a screen reader announces it as "Settings sections" rather than an anonymous navigation region. Without the label it is still a landmark but unnamed.
- Rail entries are real `<button type="button">` elements. The active one carries `aria-current="true"`; a disabled one carries `disabled`, `aria-disabled="true"` and a press handler that returns early, so it is announced, is present, and cannot activate. The label is the button's text, and the icon sits in an `aria-hidden` span.
- The landing default is the first *usable* section, so the pane a keyboard user arrives in is never a dead one; a deep link to a disabled or unknown key resolves to the same first usable section instead of showing a locked pane.
- On phones the navigation becomes a strip of the same buttons above the pane; the branch is announced by placement and by the panel that follows it, and the `data-phone` attribute is presentational only.
- The three content primitives render `section > h3`, `div > h4` and `p`. They give the pane a heading outline, which is what makes a long settings pane navigable — keep the titles, do not flatten them into styled text.

## Related components

- [Modal](./modal.md) — the window frame this dialog delegates width, the ✕, the overlay press, Escape and the focus machinery to.
