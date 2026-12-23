---
title: Menu
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu

`HkMenu` is the library's cascading menu: give it one entry per action (and `children` on the ones that branch) and it renders a menu — an anchored popout on desktop, a stack of bottom sheets on mobile — one level at a time, with the deep levels anchored to the row that opened them. The presentation is not this component's own: every level renders through `HkSelectPanel`, the same dropdown surface the library's selects use, so outside-click closing, Escape, the popup z-stack and the per-level back-guard entry are shared rather than re-implemented.

- Its other variant, `variant="sidebar"`, is not a popup at all: it is an inline vertical nav list with collapsible groups, for a drawer or a settings rail with nothing to open. Pass `branchMode="cascade"` to send branch rows through the secondary layer instead of folding them inline — an anchored side cascade on desktop and a bottom-sheet layer on phones (`HkSelectPanel`, one per level), while the root rows stay inline.
- The rows are drawn by this component; the single-row grammar belongs to [MenuActionItem](./menu-action-item.md) (an action row), [MenuIdentityItem](./menu-identity-item.md) (a person / workspace header row) and [MenuSection](./menu-section.md) (a captioned run), and the plain container those rows live in is [MenuPanel](./menu-panel.md).
- The Rust crate's `Menu` shares this page's name and is a different component: see [Menu (Rust)](./menu-rust.md).

## Import

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` is Vue-only — the Rust crate has no mirror of it (its `Menu` is a Rust-crate-native component, the pre-mirror original). The public `HkMenuItem` type is exported beside the component.

## Items, cascade and the active row

An item is `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`. `icon` is a **component**, not a name (pass the imported glyph, e.g. `Settings`), drawn at 16px in the row's icon cell; `iconNoScale` marks a glyph whose size carries meaning (a status dot) so the sidebar's rail flip travels it without tweening it. `badge` is a right-aligned count pill and only the sidebar variant renders it. An item with a non-empty `children` is a branch, not an action.

`open` is required and controlled: the menu renders the panel tree while it is true and stays mounted for one leave window (320ms) after it flips false, so the panels can animate shut. A close — an outside click, Escape, a leaf selection — emits `update:open` with `false`; the host writes the value back. A leaf press also emits `select` with the item's key and the item itself. The sidebar variant ignores `open`: its inline root and cascade layers stay live, and it emits no `update:open`.

`checked` opts a level into the leading check column: `checked: true` draws the mark, a `false` item draws an empty placeholder so labels stay aligned, and `"auto"` reserves the column only when some item of that level sets `checked` at all. A plain action menu therefore shows no check column.

`activeKey` (sidebar variant) marks the current row; groups containing it open by themselves on mount, so a fresh sidebar shows where you are. Under `branchMode="cascade"` groups do not fold or auto-expand, so an `activeKey` inside a branch opens nothing (the matching row still carries the active state).

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

The sidebar variant is the part of `HkMenu` that renders without an anchored surface, so it is what the preview shows. An item with `checked` set renders the check cell (the `Check` glyph above is the same mark); both `checked` values draw the column.

## Anchoring, placement and the panel cap

The popup variant is never rendered inline: `HkMenu` renders `HkSelectPanel`s, and each one teleports itself to the document body. That has three consequences:

- **the host must supply an anchor.** `anchorRef` is an `{ getBoundingClientRect(), contains() }` object — real elements qualify, and so does a synthetic anchor. With `null` the panel has no placed side to hang from and is only clamped into the viewport, so pass an anchor whenever the menu hangs off a trigger.
- `placement` picks the base side (`bottom-start` by default, plus the other `*-start` sides) and `offset` the gap (6px by default); `autoFlip` (default `true`) moves a panel whose placed side cannot host it to the opposite vertical side, and `matchAnchorWidth` makes the popout take the anchor's width.
- `maxHeight` caps **the desktop popouts of every level** (a CSS length such as `min(18rem, 45dvh)`); the mobile sheets ignore it because a sheet hugs its content up to the family's 80%-of-viewport ceiling. `aboveChrome` teleports the panels to the top root so a menu whose trigger lives on a window caption band paints above the band instead of under it.

Because the popout is teleported, an example of the popup variant shows **nothing in its own box**: the card captures its own subtree, and the panels are not in it — on the docs site they paint over the page instead. The examples on this page stay on the sidebar variant, which renders inline, and exercise the same item model.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` turns the accordion into a table of contents — every group starts open and only a user collapse closes one. `collapsed` switches the sidebar to its icon-rail mode: rows become centred icon buttons whose label lives in a tooltip, badges degrade to a corner dot, and a group header becomes a caret row that still opens its children recursively. An icon-less leaf falls back to its label's first character, so no destination disappears behind a missing glyph.

## Slots: header, pinned header and before-item

The root level takes three slots, and every row of every level takes one more (the sidebar icon rail excepted).

- `header` is a scrolling band **above** the rows, inside the panel's scroll region — the place for a section label or an identity card.
- `pinnedHeader` is chrome that must not scroll: forward a live-filter search field here and the list scrolls under it instead of taking it along.
- `before-item` is scoped (`{ key }`) and is called right before **each root row**; its nodes are spliced in as that row's immediate predecessors, with no wrapper and no divider, so the host supplies the row markup. It exists for the one-off row that must sit directly above another one — an account action above "Log out". It is inert in cascade levels, in mobile sub-sheets and when a default slot replaces the item model.
- `item-trailing` is scoped (`{ item, level }`) and is called for every row of the popup levels (branch or leaf) and for every leaf row, cascade-mode branch row and group toggle of the expanded sidebar variant — the root popout, cascade panels, mobile sub-sheets and the expanded sidebar alike (the collapsed icon-rail mode reads no lane: an icon-only row has no room for a control). Its nodes render as a trailing lane at the row's end, so a host control (a row's ⋯ more button, a switch) follows its row wherever the menu draws it. Empty output — `[]`, `undefined`, or the comment vnode a template `v-if` leaves behind — leaves the row untouched. A popup row that receives nodes cannot stay a `<button>` — an interactive element must not nest inside one — so it renders as `div[role="menuitem"]` with `tabindex` and the same Enter / Space activation as the button it replaces, answering the row's own keys only. A sidebar row that receives nodes STAYS a native `<button>` and the lane becomes its SIBLING inside a layout-only wrapper (`.hk-menu-sidebar-lane`) — no ARIA role is borrowed, so a group toggle's `aria-expanded` keeps meaning and the lane's control stays in the accessibility tree. The lane stops clicks and those two keys at its own wrapper, so the control never also fires the row; every other key bubbles on to the panel.

Cascade levels and mobile sub-sheets carry neither `header` nor `pinnedHeader`.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

The sidebar variant reads the same `header` slot — its own band above the rows, with the same wrapper class — so an account menu keeps one grammar whether it pops up on desktop or sits in a drawer. **`pinnedHeader` and `before-item` belong to the popup variant's root level only**; the sidebar ignores them. `item-trailing` is read by every level of both variants — popup branch and leaf rows, expanded sidebar leaf rows, cascade-mode branch rows and group toggles; the icon rail is not.

## Behaviour the panel machinery hands you

Several behaviours follow from rendering through `HkSelectPanel` rather than from anything `HkMenu` does itself:

- **Desktop cascade.** A branch press opens (or switches to) a nested panel anchored to that row — to its right, flipping left when the viewport runs out. Hovering a sibling branch switches the open submenu to it; hovering a row at a level collapses everything deeper. Leaf presses emit `select` and close the menu.
- **Mobile sheets.** Below the library-wide 768px breakpoint every level, the root included, docks as its own bottom sheet with a scrim, a grabber and the panel title. Each level owns one back-guard history entry, so the system back gesture closes exactly one level.
- **Outside clicks are attributed by depth.** A capture-phase listener records the deepest menu level a click landed in, and a panel's own close request is ignored while the click clearly belongs to a deeper panel — the panels are teleported siblings, not nested DOM, so the shallow ones would otherwise tear down under the deep one.
- **A leaf press cancels the back-guard rewind** before closing, because an async navigation must not be bounced back by the deferred `history.go(-n)`.

`mobileBreakpoint` is kept for API compatibility and no longer decides anything — the shared panel surface owns that decision. `title` names the sheet's header and the popout's accessible name; `collapsed`, `defaultExpandGroups` and `activeKey` are sidebar-only.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## Accessibility

- The popup variant's levels are `HkSelectPanel`s: the root takes `title` as its accessible name, a cascade level takes the name of the branch row that opened it, and a mobile sheet takes the row's label as its header. Without a `title` the desktop popout is unnamed.
- `HkMenu` renders its rows as plain buttons (`button.hk-menu-row`) inside that panel — not as a `role="menu"` / `role="menuitem"` structure. The panel supplies the container semantics (a dialog on mobile sheets, with the title as its name) but no menu arrow-key navigation, so do not promise Menu-key behaviour: rows are reached with Tab.
- A popup row that carries an `item-trailing` lane is the one exception to the button rule: it is a `div[role="menuitem"]` with `tabindex="0"`, activated by Enter and Space exactly like the button it replaces; a `disabled` such row drops the tabindex and keeps `aria-disabled`. In the sidebar variant the lane row stays a native `<button>` (with `aria-disabled` when disabled) and the lane is its sibling inside `.hk-menu-sidebar-lane`. The lane's control is a regular focusable control of its own in both variants, and the row does not react to it.
- The sidebar variant is a `<nav>` named by `title` (falling back to the literal "menu"). Its rows are buttons, and its group toggles are buttons carrying `aria-expanded` and `aria-haspopup="true"` — the open/closed state is announced, and the fold is a height transition that honours reduced-motion and the global animation switch. Under `branchMode="cascade"` the branch rows are buttons carrying `aria-expanded` plus `aria-haspopup="dialog"` on phones (the secondary layer is a bottom sheet) or `aria-haspopup="menu"` on desktop (an anchored side cascade); the inline fold and its group toggle are replaced.
- In rail mode every row takes its label (plus the badge count) as `aria-label` through a tooltip, and the active row also carries `aria-current="page"`, so an icon-only column stays readable.
- `checked` on a sidebar row draws a check cell that is `aria-hidden`; the state is not stated in the row's accessible name, so pair a visual check with wording in the label when the state matters.
- A `disabled` row is a natively disabled button; `danger` is colour only, so a destructive row needs wording that says so.

## Related components

- [Menu (Rust)](./menu-rust.md) — the Rust `Menu` / `MenuItem` / `SubMenu`: same name, a different, non-mirrored component.
- [MenuPanel](./menu-panel.md) — the plain menu container both languages ship, for a menu that is always open.
- [MenuActionItem](./menu-action-item.md), [MenuIdentityItem](./menu-identity-item.md), [MenuSection](./menu-section.md) — the rows and the captioned run this menu's grammar is built from.
- [NavSidebar](./nav-sidebar.md) and [NavItem](./nav-item.md) — the navigation band and row, when the list is routes rather than actions.
