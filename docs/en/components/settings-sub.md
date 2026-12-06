---
title: SettingsSub
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub

`HkSettingsSub` is a titled sub-block inside a settings card: a `div` with an optional `h4` heading followed by whatever controls belong to that sub-subject. It sits one level below `HkSettingsGroup` — the card carries the section's subject, the sub-block carries one facet of it (the proxy under network, the sound cues under notifications) — and it belongs to the same vocabulary as `SettingsHint` for the muted line under a control.

- Use it when one card genuinely holds two groups of controls with different labels. If nothing distinguishes the two runs, plain paragraphs inside the card are enough and an extra heading only lengthens the outline.
- It is not a card: it draws no frame of its own in the settings sheet, so a sub-block nested inside a card reads as a block of that card rather than a second box.
- The rounding out pieces are `SettingsGroup` for the card and `SettingsHint` for the explanatory line; the slug pages for those are not in this batch, use the short names.

## Import

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` is in the Vue barrel as itself and as `HSettingsSub`. On the Rust side `SettingsSub` is a **`theme::` member**: only `SettingsSubProps` is preluded. Compiled against this tree, the natural spellings fail:

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`; the component block resolves against the prelude's props set.
- `rsx! { theme::SettingsSub { … } }`, or a module alias plus `th::SettingsSub` → `error: unexpected token` at the `::`; blocks accept a bare identifier only.

The working form is the call with the full path: `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` in a helper returning a `VNode`, embedded as `{expr}` children of an element. And because every example opens with the blanket `use hikari_components::*;`, a later `use` of the name is shadowed, so neither failing form can be repaired by re-importing.

## A titled sub-block

`title` is optional and the block always renders. With a non-empty title the component emits an `h4.hk-settings-sub-title` and then the children; with the title unset or empty there is no heading and the block starts at its first child. Vue's test is truthiness, the mirror's is a non-empty check — same result for every input a host can realistically pass.

The heading level is the point of the component. A settings pane composed as `SettingsGroup` (`h3`) → `SettingsSub` (`h4`) gives assistive technology a two-level outline under the dialog's own title, which is what makes a long pane navigable by heading rather than by tab.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

The Rust card stacks its two paragraphs in a `VNode::Fragment` because `children` is a single `Element`, not a list. The Vue card passes them as ordinary children.

## Nesting inside a card

The normal use is a sub-block inside a group, and the combination is what a real settings card looks like: a lead sentence, the general controls, then one titled run per facet, each with its own hint lines. Nothing enforces the nesting — the sub-block is a plain `div` — but staying inside a card is what keeps the pane's spacing regular, since the sheet's rules are written for that nesting.

A sub-block is also usable on its own in a non-settings surface, because it is only a `div` plus an optional `h4`. That is how a preference panel embedded in another page can still get a titled subdivision without pulling in the whole dialog.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

Two facets under one subject, one of them carrying a hint — the h3/h4 pair in the outline is what a reader jumps between. The Rust side builds bottom-up for readability; the rendered tree is the same nesting.

## Bare blocks and the mirror's deltas

With no title the sub-block still emits its `div.hk-settings-sub` wrapper, which is what a host should use when it wants the sheet's sub-block spacing without a visible label — a run of fields that belongs together but has no name worth printing. Vue skips only the `h4` in that case, never the wrapper, and the mirror does the same, so the box model is stable across hosts that title their runs and hosts that do not.

**[D]** The mirror exposes `settings_sub_node(title, children)` as a pure renderer beside the component, so a host can build the identical block off-tree. It also carries no stylesheet: the `.hk-settings-sub*` rules come with the settings sheet that the dialog and the body register, so a sub-block rendered on a page that never mounts either looks like an unstyled `div` with an `h4`. That is a packaging fact of the family, not a defect in this component, but it is the one thing that surprises hosts embedding a fragment of the vocabulary on its own.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

Both cards show that "unset" and "empty string" collapse to the same rendering, which matters for a host that interpolates a title from a variable: it never has to special-case `""`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Props** — `SettingsSub`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- With a title the block renders a real `h4`, one level under the card's `h3`, so the pane has a genuine two-level outline. Without a title there is no heading at all — the block then contributes nothing to the outline and is reachable only as content, which is the intended use for an unnamed run.
- The heading text is the `title` string verbatim; nothing localizes it, so a translated UI must translate in the host.
- The component adds no role, no landmark and no tab stop. Everything focusable inside it comes from the children, and the block itself never takes focus, announces busy state, or interferes with the surrounding form semantics.
- Because the wrapper is a `div`, a sub-block is not a landmark: a screen reader cannot jump to it as a region. The heading is the only navigation handle, which is the reason to set one when the run has a name.
- The `.hk-settings-sub*` styling ships with the settings sheet rather than with this component, so a sub-block outside a settings surface renders as plain markup — structure first, dress only in a settings pane.

## Related components

- [SettingsDialog](./settings-dialog.md) — the window whose pane these blocks fill, and the component that brings the settings sheet the block's classes rely on.
