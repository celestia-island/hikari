---
title: PageHeader
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader

`HkPageHeader` is the shared in-page shell header for admin and backend pages: a big `h1` title with an optional icon, subtitle, lead and title-extra on the left, and a right-aligned tool row in the `actions` slot. **Pages own their actions** — the top app bar carries identity and navigation only, and this band carries the page's own tools.

- Reach for it at the top of every admin sub-page so the anatomy stays the same across the console: one heading, one optional subtitle, one tool cluster.
- The `dense` variant is the compact form for pages that already have a lot of chrome above the content.
- A roster page that already composes a header is [AdminTablePage](./admin-table-page.md); a dialog's title bar is the dialog's own.

## Import

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

The Rust form is a plain function, `PageHeader(PageHeaderProps { … })`. `title` is a required prop in Vue and a plain `String` (default `""`) in Rust, because the props macro makes every field total; inside `rsx!` every other prop may be omitted.

## Title, icon, subtitle and the `dense` variant

The heading is a real `h1.hk-page-header-title` holding the title text in `span.hk-page-header-title-text`, with two optional decorations around it: `icon` (a component in Vue, a prebuilt node in Rust) lands in `span.hk-page-header-icon`, a bare 1.75rem box the glyph sits inside (no tinted plate — the primary glyph color is the whole accent), and a `lead` slot rides **before** the icon (a back affordance, typically) while staying inside the heading so the heading semantics survive.

`subtitle` is a `p` under the heading, rendered only when it is non-empty. `dense` appends `hk-page-header-dense` — a smaller title with tighter spacing — and is the only variant.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### The one DOM delta

**[D]** The Rust title span carries `title="{title}"`, so a title the sheet clips (`text-overflow: ellipsis; white-space: nowrap`) stays reachable on hover. Vue ships the same ellipsis with **no** tooltip. That tooltip is the component's only DOM delta, and it is deliberate — the mirror's header records it as `[D]`.

## The actions row, the lead and the title extra

`actions` is the right-aligned tool cluster: buttons, an overflow trigger, the page's own count readout. It is rendered only when the slot carries content, so a `v-if`-ed-out cluster leaves no empty band. In Vue the check is `slots.actions` (the wrapper appears for a provided-but-empty slot); in Rust an empty node — the `Element` default, an empty fragment or blank text — counts as **absent**, because a vnode cannot tell "slot provided but empty" from "no slot".

`titleExtra` sits after the title text inside the `h1`: inline chips, a status badge, a mono id. `lead` is the leading control described above. Both are `Option<Element>` on the Rust side for the same reason as `actions`.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## The icon node and the fallthrough class

`icon` is the one prop whose type really differs: Vue takes a `Component` and calls `h()` on it, while Rust takes an already-built `Element` and drops it into the same `span.hk-page-header-icon` box. The box — its 1.75rem bare tile, deliberately plateless — belongs to the sheet, not to the glyph, so both forms look the same as long as the glyph is sized reasonably.

The two icon systems are also different: Vue pages use lucide components, Rust pages use `Icon { icon: MdiIcon::… }`. Pick a glyph with the same meaning on both sides (the pairs in this page use the authored-SVG / lucide equivalents) rather than mirroring a name that does not exist.

`class` on the Rust side is appended **last**, after the base class and the dense modifier — Vue merges the fallthrough class itself. That is the escape hatch for spacing one header differently without forking the sheet.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";
import { Users } from "lucide-vue-next";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      icon={Users}
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::AccountGroup, size: 16 } }),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**Props** — `PageHeader`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node rendered inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding BEFORE the icon inside the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## Accessibility

- The title is a real `h1`, so every page that mounts this header has exactly one top-level heading — that is the component's main accessibility contribution, and it is why `title` is required in Vue.
- `lead` and `titleExtra` sit **inside** the `h1`, so a back button placed in `lead` becomes part of the heading's text content. Give that control an `aria-label` (as the example does) and keep its visible text out of the heading flow.
- The icon tile is decoration: the glyph is rendered as-is with no `aria-hidden`, so an icon component that renders an unnamed `svg` adds nothing; a component that renders text would be announced inside the heading.
- The `actions` wrapper is only rendered when the slot has content, so an empty tool row never creates an unlabeled region or a stray tab stop.
- `subtitle` is a `p`, not a second heading — a page that needs a `h2` under the title writes it in the body.

## Related components

- [AdminTablePage](./admin-table-page.md) — the roster page that composes this header, its count readout and the three body states in one unit.
