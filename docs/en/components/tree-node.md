---
title: TreeNode
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode` in Vue and `TreeNode` in Rust are the same legacy tree row on two sides of the crate boundary: a hand-assembled `<li class="hk-tree-node">` — an arrow cell, an indented content strip, a label — plus, while open, a nested `<ul class="hk-tree-node-children">` of child rows built from its own data type. The prop surface is the same ten fields on both halves (`nodeKey` / `node_key`, `label`, `nodeChildren` / `node_children`, `icon`, `disabled`, `expanded`, `selected`, `level`, `class`, and the click report: Vue's `click` emit against Rust's `onclick`), and the open flag is internal on both — `expanded` seeds it once and no later prop change is read back. It is a legacy-parity mirror: it exists so a Rust page and a Vue page can draw the same rows, not so new surfaces should pick it.

- A tree a new surface should reach for is [Tree](./tree.md): a controlled, data-driven component with `role="tree"`, folding, selection and a keyboard cursor. `TreeNode` carries none of that machinery.
- A JSON payload rendered as a tree is [JsonTree](./json-tree.md); a very large flat-then-nested list is [VirtualTree](./virtual-tree.md); reordering rows by pointer is [DragDropTree](./drag-drop-tree.md).

## Import

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

The Rust form is four plain functions — `TreeNode(TreeNodeProps { … })` plus the three inner pieces, each taking its props struct; all four structs are in the prelude, while the data type `TreeNodeData` is not, so a host that builds one imports it from the crate root. Every field of `TreeNodeProps` has a default except `node_key` and `label`, so inside `rsx!` those two are the only required props. The Vue form is one component with the same fields in Vue's spelling, and `nodeChildren` taking `TreeNodeData[] | null` — `null` is Rust's `None`, and an *empty array* still makes a parent row.

## The row, and the state it keeps itself

Both halves render the same skeleton: the row is a `li` (Vue) / `li` (Rust) with `role="treeitem"`, `data-node-key`, `data-level`, and `hk-tree-node-parent` added when it was handed a `node_children`, plus `hk-tree-node-selected` / `hk-tree-node-disabled` from the flags. The content strip inside it (`div.hk-tree-node-content`) owns the press: on a parent it flips the open signal and reports the click (`click` / `onclick`); the arrow cell inside it toggles the same signal with `stop_propagation`, so a chevron press is never a row press. A disabled row swallows both, and its arrow renders as an empty `span.hk-tree-node-arrow-placeholder`.

The state attributes are the one place the halves still visibly differ — a defect the Rust half carries and the Vue half does not reproduce: Rust writes the three attributes through `rsx!` keys that stay **snake_case**, so the markup carries `aria_expanded` / `aria_selected` / `aria_disabled`, which assistive technology does not read. The chevron's `aria_hidden` had the same problem and **was fixed** in [#1833](https://github.com/celestia-island/hikari/pull/1833), so the chevron now hides from assistive technology exactly like its Vue counterpart. `data-level` never was part of the defect: the attribute writer takes the `usize` through its integer path and emits the **real** depth verbatim — a nested row carries `data-level="1"` — the same real depth the Vue half writes into `data-level` (verified against the rendered snapshot). The depth channel and the indentation are therefore shared: `data-level` plus the content strip's inline `padding-left: level * 24px`. Treat the three underscored spellings as bugs to fix in that component, not as a contract.

The open flag is **internal**: `expanded` seeds it (`use_signal(|| props.expanded)` in Rust, `ref(props.expanded)` in Vue) and the arrow and the content strip each flip that same cell — so a host can set the initial state but cannot read it back, and there is no event that reports a fold. The children are built from `node_children` at `level + 1`, and the recursion carries only the data fields: the parent's `icon`, `expanded`, `selected` and click report are dropped, so a nested row is always closed until someone clicks it.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

The snapshot is a still: `expanded: true` draws the open state and no press runs.

## The icon, the label and the three inner pieces

`icon` takes a rendered element in Rust (`Option<Element>`) and a component in Vue (`PropType<Component>`); either way it lands inside `span.hk-tree-node-icon` before the label. `TreeNodeLabel` — the label half — is a **fragment** of two spans: the icon cell (only when an icon was passed) and `span.hk-tree-node-label` with the text. It contributes no wrapper of its own, and neither half invents one.

`TreeNodeArrow` is the chevron cell: enabled, it renders `span.hk-tree-node-arrow` (plus `hk-tree-node-arrow-expanded` while open) holding a 14px chevron — pointing **down** when open and **right** when closed, which the Vue sheet paints as a rotation of the same glyph — sets `"aria-hidden": "true"` on the span (the underscore spelling of which **was fixed** in [#1833](https://github.com/celestia-island/hikari/pull/1833)), and stops propagation before toggling. Disabled, both halves render the placeholder span and wire no handler at all, which is why a disabled row has no chevron to click. `TreeNodeContent` is the row strip: `div.hk-tree-node-content`, `padding-left: {level * 24}px`, and `hi-tree-node-disabled` when disabled (the `hi-` prefix is the source's own spelling, not a typo here — the Vue mirror carries the same literal class on the strip).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## Using the pieces on their own (Rust half)

The three inner components are public and buildable on their own in Rust — a host that wants a different row grammar (a heavier indent, a label without a chevron) can assemble `TreeNodeContent` + `TreeNodeLabel` itself. The Vue mirror renders them inline and exports no separate pieces, so this is a Rust-only lane. Two things to know before doing that:

- `TreeNodeContent.onclick` and `TreeNodeArrow.onclick` are **not optional**: `EventHandler<MouseEvent>` without an `Option`, so an `rsx!` call must pass a handler **bare** — `onclick: noop.clone()`, not `Some(…)`. Each type also has a hand-written `Default` that installs an empty handler, so `..Default::default()` fills them.
- `TreeNodeContent.children` is optional, and `TreeNodeLabel.label` is **required** — a label row built without it does not compile.

The result is not a `TreeNode` any more: the parent class, `data-node-key`, `data-level` and the three ARIA attributes come from the outer `<li>`, so a hand-built row loses all of them and with them the little semantics the component had.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Props** — `TreeNode`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Props** — `TreeNodeArrow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**Props** — `TreeNodeContent`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**Props** — `TreeNodeLabel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The `li` is `role="treeitem"` but its container is the host's markup: neither half emits a `role="tree"` of its own, and the children `ul` is `role="group"` only while open. Wrap the top level yourself and put `aria-label` on that wrapper, since nothing in the component names the tree.
- **The halves differ in what a screen reader sees.** The Vue half writes proper `aria-expanded` / `aria-selected` / `aria-disabled`; the Rust half's attribute keys degrade to `aria_expanded` / `aria_selected` / `aria_disabled`, so no assistive technology reads its state. The chevron's `aria_hidden` **was fixed** in [#1833](https://github.com/celestia-island/hikari/pull/1833), so the glyph no longer leaks as an unlabelled element. `data-level` carries the real depth in **both** halves (Rust renders the `usize` verbatim — a nested row reads `data-level="1"`); `aria-level` is written by neither.
- `data-node-key` is the only stable handle a host has on a row, because neither half writes an `id`; `aria-activedescendant`-style wiring is impossible for the same reason.
- **No keyboard path exists on either half.** The `li` is not focusable and the content strip is a plain `div` with a click handler: no `tabindex`, no key bindings, no roving cursor. `Tree` adds exactly this (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, arrow keys); migrating is the way to get keyboard access.
- Disabled is announced nowhere: the row stays clickable in the DOM sense — the handlers check the flag rather than the browser — and the Vue sheet's `pointer-events: none` on the strip is paint, not semantics.

## Related components

- [Tree](./tree.md) — the supported both-language tree; the migration target for this component.
- [JsonTree](./json-tree.md) — a JSON payload as an expandable tree.
- [VirtualTree](./virtual-tree.md) — the legacy flattening tree for large data sets.
- [DragDropTree](./drag-drop-tree.md) — the legacy pointer reorder surface for tree rows.
