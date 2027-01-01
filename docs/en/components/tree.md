---
title: Tree
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree

`HkTree` is the library's nested row view: you hand it an array of nodes (`{ id, label, children }` plus four paint fields), and it renders one `div.hk-tree-row` per visible node, recursing only into the nodes that are open. Each row is a chevron toggle, an optional leading icon, and a label — or, with `tag` / `tagLabel`, a toned chip beside or instead of that label. The **same stylesheet** ships on both sides (`HkTree.scss`, vendored into the Rust crate and drift-guarded), so the two forms paint identically.

- A node whose content is **JSON** — showing an object or array with type hints and copy-on-click — is [JsonTree](./json-tree.md); this page is the general row tree.
- The legacy tree surfaces ([TreeNode](./tree-node.md), [VirtualTree](./virtual-tree.md), [DragDropTree](./drag-drop-tree.md)) are separate components with their own data types, and each now ships on **both halves** as a legacy-parity mirror (`HkTreeNode` / `TreeNode`, `HkVirtualTree` / `VirtualTree`, `HkDragDropTree` / `DragDropTree`) — it exists so a Rust page and a Vue page can draw the same rows, not as the pick for new surfaces.
- The row grammar is the same one [NavItem](./nav-item.md) uses for sidebar links — chevron cell, icon cell, ellipsized label — but a nav row navigates and a tree row opens. The icon cell is sized by the component's `data-size` ladder — `.hk-tree-icon` draws at 14px on `xs`, 16px on `sm` and 18px on `md` — and the glyph carries Vue's `size: 13` width/height pair on the svg itself (a retuned ladder step moves the cell around it, not the glyph).

## Import

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

The Rust form is a plain function, `Tree(TreeProps { … })`, and it is a **controlled** component: Vue keeps its open set in a local `ref<Set>`, the mirror takes it as the `expanded_keys` prop and reports every transition through `on_toggle`. `TreeItem` (the row data) and the `tree_*` helpers are published by the crate root only — they are **not** in the prelude, so the import block above matters. Inside `rsx!` every prop may be omitted, including `nodes`; an empty tree renders the root and nothing else.

## Expanding and collapsing

In Vue the open set is private: `expanded` is a `ref<Set<string>>` created at setup, the chevron press flips it and emits `toggle` with the node payload, and no prop can read or seed it except `defaultExpandAll`, which seeds **every parent** once — the walk runs on mount and again whenever `nodes` changes, but `ensureExpanded` bails out as soon as the set is non-empty (`if (expanded.value.size > 0) return;`). Collapse everything by hand and the next `nodes` update re-expands the whole tree; mutate the array in place and the `watch` never fires at all.

The mirror cannot keep that set either (a `use_signal` allocates a fresh signal on every render), so `expanded_keys` is the state and `on_toggle` hands you the pressed row's **id**. The fold itself is **native** (W289): an expandable node renders as `<details class="hk-tree-node" [open]>` with the whole row on a `<summary class="hk-tree-row">` and its children in `div.hk-tree-children`, so a static `render_to_html()` embed — the docs pages included — folds without a runtime, keyboard included. The summary's own `onclick` rides alongside the native toggle and never stops it: a runtime host still receives `on_select` + `on_active_change` for the row and, under `expand_on_click`, the toggle (or lazy `on_load`) request, and re-renders its controlled frame; a static embed drops the handler and lets the browser fold. One deliberate DOM difference from Vue's per-state tree: a closed node's children are **always in the DOM** (the closed `<details>` hides them natively) — that is what makes a static page foldable. Vue's `defaultExpandAll` has no prop counterpart — a controlled component cannot seed itself — so call `tree_expandable_keys(&nodes)` once and pass the result as `expanded_keys`; it is the same document-order walk Vue runs, and it includes a lazy parent that has nothing loaded yet.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

The snapshot above is a still: the Rust form draws the open state it is handed and runs no *handler*. Because the fold is native `<details>`, pressing a container's summary in the browser does open it; the two states are still shown as two frames so a static reader sees both.

## Click behaviour and selection

A row press emits `select` with the node payload; with `expandOnClick` it **also** toggles a parent, so the same press both selects and opens. The chevron press is separate and stops propagation (the row handler never sees it), so a chevron press toggles without selecting.

The mirror keeps the two names but changes the payload to the row **id** (`on_select` / `on_toggle`, both `EventHandler<String>`), and adds a selection state Vue does not have: Vue only emits, it paints nothing and keeps no set. `selected_keys` is a controlled prop, a selected row reports `data-selected` and `aria-selected="true"`, and a parent rolls its subtree up through `tree_selection_state` onto `data-selection="all|partial"`. Both markers are paint-inert — the canonical sheet has no selected-row or checkbox rule — so there is no checkbox markup on the row; take the subclass to paint the state yourself.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## Status, chips and sizes

`status` is a free-form paint token that lands on the row as `data-status`; the sheet knows six of them — `completed` (dimmed, struck-through label), `failed` (danger text), `in_progress` / `running` (medium weight), `warning` (warning text) and `muted` (dimmed) — and any other string is simply inert. `tag` turns the label itself into a chip, `tagLabel` keeps the plain label and prepends a chip; when both are set `tagLabel` wins. `size` is `xs` / `sm` / `md` and defaults to **`sm`** on both sides (row height 22 / 28 / 34px, label 0.75 / 0.75 / 0.875rem).

On the Rust side the types differ rather than the behaviour: `icon` is a typed `MdiIcon` drawn at Vue's `size: 13` instead of a component, a `TreeItem` is a `Vec<TreeItem>` of children instead of an optional array, and the legacy `TreeNodeData::disabled` field is gone — Vue expresses "inactive" with `status`, which the sheet actually paints.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## Interaction: the chevron, and the cursor the mirror adds

Vue has no keyboard support at all: the tree root does not take focus, rows are plain `div`s, and the only way to open a node is its chevron. The mirror adds the standard tree cursor on the focusable root (`role="tree"`, `tabindex="0"`, `aria-activedescendant` pointing at the host-prefixed row id): ArrowDown / ArrowUp walk the flattened list without wrapping, ArrowRight opens a closed parent and otherwise steps into an open one, ArrowLeft closes an open parent and otherwise steps out to it, Home / End jump to the ends, and Enter or Space select. The resolution lives in `tree_keydown_action` and is reported through `on_active_change`; `id_prefix` keeps the row ids unique when several trees share a page.

A row click also reports the active row, so the cursor follows the pointer and a host never wires the two separately. In the Rust form the same two reports (`on_select`, then `on_active_change`) ride the summary's `onclick` for a container row and the row `div`'s `onclick` for a leaf; under `expand_on_click` a container click additionally requests the toggle (`on_toggle`), or the lazy load (`on_load`) for a parent with nothing loaded yet.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

The Rust form is declarative only — the snapshot runs no handler — so the same states are reached by passing the props the host would have stored. The native `<details>` fold is the one interaction a static snapshot *does* answer in the browser; everything else (select, activate, the controlled toggle) needs a runtime host.

## Lazy loading and the visible list

Lazy loading is a mirror extension: Vue always receives the whole tree. A node built with `.expandable()` is declared as a parent with nothing loaded yet, renders the parent chevron, and an **expansion request** on it emits `on_load` once while `lazy` is on — the only fetch trigger. `loading_keys` marks the rows being fetched as `data-loading`, which is paint-inert (the sheet has no spinner). Nothing is allocated or remembered inside the component: the host fills `children` and drops the key. `tree_ancestor_path` gives the ancestors of a node so a host can open the chain to it; `tree_subtree_keys` gives a node's whole subtree, which is what the selection roll-up consumes.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**Props** — `Tree`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## Accessibility

- The root is `role="tree"` with `tabindex="0"` and no accessible name of its own — there is no `aria-label` prop, so the tree is announced as an unnamed tree. Name it from the surrounding heading or put the label in the host's own markup above it.
- Each row is `role="treeitem"` with `aria-level`. Children of an open node live in a `div.hk-tree-children` **wrapped in `role="group"`** (the ARIA tree shape `treeitem > group > treeitem`), so assistive technology gets both the level number and a declared group boundary; the guide line is decorative CSS.
- The chevron `span` has no `aria-expanded` and no label in either form: the open state is the `data-open` attribute and a rotated glyph, which is visual only. **In Rust the container row is a native `<summary aria-expanded>`**: focusable, folded with Enter / Space, and announced from the `<details>` element's own semantics (a static embed does not re-sync the `aria-expanded` attribute on a user fold — the native disclosure announcement is the authoritative one), in addition to the tree cursor (ArrowRight / ArrowLeft). In Vue rows are plain `div`s and there is no keyboard path at all — the Rust mirror is ahead of the Vue half here.
- In Vue nothing in the tree is focusable — the root takes no tab stop and no row is a control — so a Vue tree is pointer-only. The mirror's focusable root, `aria-activedescendant` and cursor are the accessible path, and `aria-selected` / `data-selected` are the only announced selection facts.
- The icon cell is a decorative glyph with no label, and a status row is announced only as its label text: `completed` / `failed` / `muted` never become words, so a host that needs the state spoken must put it in the label or a sibling text.

## Related components

- [JsonTree](./json-tree.md) — the same row grammar applied to a JSON payload: containers, type hints and copy-on-click.
- [NavItem](./nav-item.md) — the sidebar row, with link and accordion branches instead of tree semantics.
- [TreeNode](./tree-node.md) — the legacy node with its own arrow / content / label parts, mirrored on both halves (`HkTreeNode` / `TreeNode`).
- [DragDropTree](./drag-drop-tree.md) — the legacy reorder surface, mirrored on both halves (`HkDragDropTree` / `DragDropTree`), when rows must be moved as well as opened.
