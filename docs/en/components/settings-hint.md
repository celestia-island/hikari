---
title: SettingsHint
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint

`HkSettingsHint` is the small muted explanation line under a control in a settings pane: one `p` element, the sentence a host would otherwise stuff into a label's tooltip or a placeholder. It is the smallest member of the settings vocabulary — `SettingsGroup` for the card, `SettingsSub` for a titled block — and it exists so that "why this control exists" and "what happens when you change it" read as plain prose inside the pane instead of hiding behind an icon.

- Use it for the consequence or the caveat that does not belong in the control's label and is too long for a hint attribute: "Applies to every outgoing request", "Requires a workspace restart".
- Do not use it as an error channel: a hint is static text with no live region and no status role, so a validation message belongs to the field's own error surface, not here.
- It is deliberately not a tooltip or a popover — nothing opens, nothing is hovered, nothing is focusable.

## Import

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` is exported from the Vue barrel as itself and as `HSettingsHint`. On the Rust side `SettingsHint` is a **`theme::` member** and `SettingsHintProps` alone is preluded, so the direct spellings fail when compiled:

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope` — `rsx!` resolves component blocks against the prelude's props set, which has only the props type.
- `rsx! { theme::SettingsHint { … } }`, and the alias form `use hikari_components::theme as th;` + `th::SettingsHint` → `error: unexpected token` at the `::`; a component block takes a bare identifier, not a path.

The compilable spelling on this page is the call: `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` inside a helper returning a `VNode`, embedded as `{expr}` children of a real element. The blanket `use hikari_components::*;` that opens every example is what shadows any later re-import, so no alias fixes the two failing forms.

## One sentence under a control

The component takes one prop and one only: `children`. It renders `<p class="hk-settings-hint">` with that content inside and nothing else — no wrapper `div`, no icon, no hidden live-region node. That is the entire API surface, and it is intentional: a hint is text, and every decision about *which* text belongs to the host.

The class puts the line in the sheet's muted, smaller type. Anything richer than a sentence — a link, a code sample, a pair of values — still works as children (the paragraph is ordinary flow content), but a host that finds itself putting blocks in a hint is usually reaching for `SettingsSub` instead.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

Both cards are the same single paragraph. In Vue the text is the default slot; in the mirror it is `children`, which is why the Rust card spells it as a named field.

## Placement: under a field or under a block

A hint belongs immediately after the control it explains, inside the same block, so the reading order is control → consequence. When several hints accumulate under one run of fields, the run usually wants a `SettingsSub` title so the group of explanations has a name; a pane with five unlabelled mute lines is harder to scan than one with two titled runs.

Placing the hint *before* the control is a different statement — it becomes a lead sentence for the block rather than a footnote for the field. Both are valid; what is not valid is the hint becoming the only place a required behaviour is stated, because muted text is easy to skip.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

The pair sits in one titled run, each hint directly under its own label — the reading order is the point. The Rust card passes the labels through `Input`'s `label` prop — the same field component the TSX form composes them from.

## Text, tone and the mirror's deltas

The hint is intentionally monochrome. There is no tone prop, no severity and no icon: the sheet's muted colour is the only signal, and the sentence has to carry the meaning. A host that needs a warning in the pane should say so in words ("Changing this restarts the workspace") rather than expect the component to colour it — and if the warning is actionable, it belongs next to the action, not in muted text.

**[D]** Two documented differences from the Vue side. The mirror ships a pure renderer, `settings_hint_node(children)`, beside the component so a host can build the identical line off-tree, and it passes the child vnode through untouched rather than re-wrapping text. As with the rest of the vocabulary, the `.hk-settings-hint` styling arrives with the settings sheet that the dialog or the body registers — a hint rendered on a page that mounts neither is a plain paragraph.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

Both cards show the two realistic lengths: one clause and one sentence pair. Anything longer than that reads as prose in the pane and probably belongs in documentation the pane links to instead.

<!-- api:start -->
## API

### Vue

### Rust

**Props** — `SettingsHint`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The hint is a `<p>` with no role, no `aria-live` and no focusability. It is read in document order after the control it follows, which is exactly why placement matters: a hint read before its control explains the wrong thing.
- It is not wired to the control as a description — there is no `aria-describedby` relation and no id convention. A host that wants a screen reader to announce the explanation with the field must set `aria-describedby` itself and give the hint wrapper an id by wrapping it, because the component renders no id.
- Because the text is muted by style only, the sentence remains in the accessibility tree at full strength; muting is a visual treatment, not an exposure decision.
- Do not use it as an error or status channel: it has no live region, so a message swapped into it is not announced. Validation feedback belongs on the field's own error surface.
- The one-content contract means a host cannot accidentally put a `<button>` in and expect it to be announced as an action — it would be a button inside a paragraph. Reach for `SettingsSub` when the block needs controls.

## Related components

- [SettingsDialog](./settings-dialog.md) — the settings window whose pane these lines annotate, and the component that registers the settings sheet that gives a hint its muted type.
