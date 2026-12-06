---
title: SettingsGroup
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup

`HkSettingsGroup` is the card one set of controls lives in inside a settings pane: a `section` element carrying an optional `h3` title and then whatever the caller puts in it. It is one of the three content primitives of the settings surface — the others are `SettingsSub` for a titled block inside the card and `SettingsHint` for the muted line under a control — and it is used by [SettingsDialog](./settings-dialog.md) and by any page that mounts a settings body directly.

- A titled card in a configuration pane, a preference panel or a per-section page body. One card per subject ("Network", "Appearance", "Notifications"), with the controls under it.
- For a labelled sub-block inside a card — "Proxy" under "Network" — reach for `SettingsSub`; for the sentence that explains a control, `SettingsHint`. Those two slug pages are not part of this batch, keep the short names.
- The group is presentational: it stores nothing, reads no context, registers no styles of its own, and can be nested inside anything that accepts a `div`-level block.

## Import

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` is exported from the Vue barrel under its full name and the `HSettingsGroup` alias. On the Rust side `SettingsGroup` is a **`theme::` member**: the prelude publishes `SettingsGroupProps`, never the component. Compiled against this tree, the spelling that looks obvious is the one that fails:

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope` — the block resolves through the prelude, which has only the props type.
- `rsx! { theme::SettingsGroup { … } }` (or a `theme as th` alias followed by `th::SettingsGroup`) → `error: unexpected token` at the `::`; a block takes a bare identifier, not a path.

The form that compiles is the call path: `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`, invoked in a helper that returns a `VNode`, and that helper embedded as an `{expr}` child of a real element. Note that the blanket `use hikari_components::*;` at the top of every example cannot be out-run by a later `use`, so nothing else repairs the two failing spellings.

## A titled card

`title` is optional. When it is set to a **non-empty** string the card renders an `h3.hk-settings-group-title` and then the children; when it is unset or empty there is no heading node at all — the box still renders, it simply starts with its first child. That is the whole prop surface, and it is deliberate: the component gives you the card and the heading level, not the layout of what is inside it.

Because the title is an `h3`, a settings pane composed of groups has a real heading outline at the third level, which is what lets a screen-reader user jump between subjects instead of tabbing through every control. `SettingsSub` continues that outline at `h4`.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

Both cards are the same `section` with the same `h3` and one paragraph inside. The Rust side spells the child as `children:` because a tairitsu slot is an `Element`, not a list of children.

## An untitled card

Leaving `title` unset (or passing an empty string) drops the heading and keeps the frame. That is the shape to use when the surrounding pane already carried the section title — a dialog whose active section is "Network" does not need every card under it to repeat the word — or when the card is a grouping device for a run of rows rather than a titled subject.

The empty-string and unset cases are the same result in both implementations: Vue tests the title for truthiness when deciding whether to render the `h3`, and the mirror filters on `!text.is_empty()`. A host that passes `Some("")` from a variable therefore gets no heading rather than an empty one, which is the more predictable of the two possible contracts.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

The nesting shows the intended hierarchy: an untitled card holding body text plus a titled sub-block. The fragment wrapper is how the mirror stacks two siblings, since `children` is a single `Element`.

## Composition in a pane and the mirror's deltas

The group is what the settings pane is made of. A practical pane reads: one card per subject, each with a short lead sentence, the controls, and the `SettingsHint` lines under the controls that need explaining; sub-blocks inside a card when one subject has two audiences (proxy settings and certificate settings, say). The dialog does not enforce any of that — its pane slot renders whatever the host produces — but this vocabulary is what keeps a host from re-inventing the same boxes with inline styles.

**[D]** The mirror differs from Vue in three small, documented ways. There is a pure renderer, `settings_group_node(title, children)`, exported next to the component so a host can build the identical card off-tree (for a virtualized list, say) instead of only through a mount. The title gate is an explicit empty-string check rather than a truthiness test, so a host that interpolates an empty string into the prop gets no heading in either language. And the component carries no stylesheet of its own in either language; the `.hk-settings-group*` rules come from the settings sheet bundled with the dialog, which means a page that mounts a group **without** ever mounting `SettingsBody` or `SettingsDialog` gets the markup but not the dress.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

Two cards in the order a rail would present them, the first carrying a sub-block and a hint. Drop the `SettingsSub` and `SettingsHint` calls and you still have two valid cards — the vocabulary is composable, not mandatory.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Props** — `SettingsGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The card is a real `<section>` with an `<h3>` heading, so a settings pane built from groups has navigable structure rather than a wall of rows. An untitled card has no heading, which also means it contributes nothing to the outline — that is the intended use only when a surrounding heading already names the subject.
- The heading text comes verbatim from `title`, and there is no other accessible name on the section, so the title is what a screen reader announces for the region. Translating it is the host's job; nothing in the component localizes strings.
- The component adds no role, no landmark and no tab stop of its own: it is a plain block, and everything reachable inside it comes from the children (`SettingsSub` continues the outline at `h4`, the hint is a `p`).
- Because the card carries no interactive surface, there is nothing to focus and nothing to announce as busy, expanded or disabled — a host that needs those states places the control, not the card.
- The `.hk-settings-group*` styling arrives with the settings sheet, so a group mounted outside a settings surface looks like an unstyled `section` — worth knowing before judging an example's appearance rather than its markup.

## Related components

- [SettingsDialog](./settings-dialog.md) — the window and rail that host these cards, and the component that ships the settings sheet the card's classes depend on.
