---
title: MenuPanel
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel

`HkMenuPanel` is the detachable menu container: one `div` that lays its rows out in a column and owns the one layout constraint a menu list keeps getting wrong. An admin drawer nests three paddings (drawer body, sidebar panel, nav row), so a footer menu built by hand used to need per-app CSS to line its left edge up with the nav items above it. The panel owns that instead: it pads with the same inline inset as the nav rows and its rows carry the nav row's own padding, so menu rows land on the nav text edge wherever the panel is placed.

- The Vue form is a pure shell: no drawer or popover dependency, no state, no emits. Drop it into a drawer footer, a popup body, a dropdown, or any other host as the vertical list of rows.
- The rows are other components: [MenuActionItem](./menu-action-item.md) for an action, [MenuIdentityItem](./menu-identity-item.md) for a person or workspace header, [MenuSection](./menu-section.md) for a captioned run.
- For a menu that opens from a trigger and cascades, use [HkMenu](./menu.md) — it draws its own rows and does not use this panel. The Rust crate's older inline menu is [Menu (legacy)](./menu-legacy.md).

## Import

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

The Rust form is a plain function, `MenuPanel(MenuPanelProps { … })`. Inside `rsx!` every prop may be omitted: `label` defaults to `None` (no `aria-label` attribute at all, matching Vue's `undefined`) and `children` to the empty vnode. Both forms ship the same stylesheet, so the class names are literal and identical: `.hk-menu-list` on both sides.

## The shell, and what the stylesheet owns

Both forms render the same three things and nothing else: a `div` with the class `hk-menu-list`, `role="menu"`, and the `aria-label` — written only when `label` is not nullish — around whatever rows the host passes.

Everything visible comes from the sheet:

- the panel is a flex column with a 4px gap, so rows stack tightly without the host adding spacing;
- its inline padding is `--hk-menu-panel-inset` (12px by default, 8px vertically), which is the nav sidebar body's own inset — override the token to re-anchor the panel against a different container;
- the panel republishes `--hk-menu-section-gap` at its own 4px row rhythm, so a [MenuSection](./menu-section.md) moved into the panel matches the rows around it instead of using the section grammar's smaller default.

An empty `label` is **kept**, not dropped: Vue writes `aria-label=""` for `""`, and the Rust form does the same for `Some("")` — only `None` omits the attribute.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## Rows: who offers a mirror, and who does not

The panel's own surface is identical on the two sides; the rows are not.

- `MenuIdentityItem` and `MenuSection` have Rust mirrors in this crate, sharing these sheets, so the Rust example above uses them directly and the two previews draw the same header row and the same captioned bands.
- `MenuActionItem` has **no** Rust mirror. In a Rust panel an action row is host markup: a `button` carrying the action row's classes, which is what the fence above writes. That is not a gap the panel can close — the panel only lays rows out, it never draws them.
- The Vue row emits its `click` and handles its own `disabled`; the Rust row is whatever element the host put there, so a disabled action row there means a `disabled` attribute (or an omitted handler) on the host's own button.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

The `active` / `danger` / `disabled` faces are the shared menu-item grammar's `[data-active]` / `[data-danger]` / native `disabled` attributes — in Rust they are the host's to stamp, which is why the fence writes them by hand.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**Props** — `MenuPanel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## Accessibility

- The panel is the menu surface: `role="menu"`, named by `label` when one is given. An unnamed panel is an unnamed menu — pass a label ("Account menu", "Row actions") so a screen reader can tell several lists on one page apart.
- The role comes with a keyboard contract the shell does not implement: no arrow-key navigation, no `tabindex` management, no `aria-activedescendant`. The host's rows provide whatever keyboard behaviour exists, which is why an action row should be a real `button` rather than a `div`.
- An empty `label` still writes `aria-label=""`, which names the menu with the empty string rather than leaving it unnamed — omit the prop instead of passing `""` when there is nothing to say.
- On the Rust side the shell renders exactly the same attributes, so the same three points apply; the rows are host markup there and carry their own roles.

## Related components

- [MenuActionItem](./menu-action-item.md) — the action row the panel is usually filled with.
- [MenuIdentityItem](./menu-identity-item.md) — the identity header row, mirrored in Rust.
- [MenuSection](./menu-section.md) — the captioned run of rows, which picks up the panel's `--hk-menu-section-gap`.
- [HkMenu](./menu.md) — the cascading, trigger-driven menu; not built on this panel.
