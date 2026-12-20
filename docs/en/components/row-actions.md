---
title: RowActions
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions

`HkRowActions` is the library's standard `⋯` at the trailing edge of a data row. It is one ghost icon button at the roster size step with a localized accessible name, and it comes in two modes: a **trigger** that only reports the press (`open`, carrying the button itself so a window can restore focus to it on close), and a **menu** that hosts an `HkMenu` popup over the items you hand it and reports the choice. The component exists because the same `HkIconButton` plus `MoreHorizontal` was hand-rolled in view after view; what it standardizes is the glyph, the size step, the label and the click isolation.

- Reach for it when a row's option menu should open beside the row it belongs to: table rows, panel rows, any list that is not a card list.
- It owns the affordance, never the destination. In trigger mode the consumer decides what opens; in menu mode the popup is the library's own, so a row that needs a window instead of a menu wants trigger mode.
- The press is stopped from reaching ancestors, so a trigger placed inside a clickable cell or row opens only itself. That is the same contract [CopyBadge](./copy-badge.md) follows, and the reason a row-level drill-through never fires twice.
- **Vue only.** There is no Rust form: `packages/components/src` ships no `RowActions`, and the mirror's card-list rows express their per-row controls through [ListRow](./list-row.md)'s own `actions` array. A Rust page renders its own `⋯` button and menu.

## Import

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

The component is a single default export from the barrel, so one import path covers both the component and the item type its `items` prop takes.

## The two modes

`label` is the trigger's accessible name and, in menu mode, the popup's title. Omitted, it falls back to the library's localized "Row actions" (`hikari::table.rowActions`), so an unnamed kebab never reaches the page.

`size` picks a step from `HkIconButton`'s ladder — `16 | 24 | 28 | 32 | 36 | 40`, default `28`, the roster step the row-manage pattern standardized on. The glyph follows the box: 14 units up to `28`, 16 from `32`, so a large trigger is not a small kebab in a big ring. `disabled` dims the trigger, swallows the press and blocks it from toggling the menu open.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

`opened` in that example is the point of trigger mode: the `open` payload is the trigger's own `<button>` element, so the caller can hand it to a manage window as the element to restore focus to when the window closes. It is never `null` — the component falls back to the clicked element if its own ref has not landed.

## Menu mode

Pass `items` and the same button becomes the menu's anchor: `aria-haspopup="menu"` and `aria-expanded` appear on the trigger, a press toggles the popup, and a chosen row emits `select` with the whole `HkMenuItem` (after the popup has closed itself). Every `HkMenuItem` field is available — `key`, `label`, `icon`, `danger`, `disabled`, `checked`, `badge`, nested `children` — because the popup is the real `HkMenu` and not a reduced copy of it.

`placement` positions the desktop popout: `bottom-end` by default, because rows sit at the table's trailing edge and a `bottom-start` panel would hang off the screen. Below the library-wide 768px breakpoint the same popup docks as a mobile bottom sheet on the shared panel surface, and the placement no longer applies.

A second press on the same `⋯` closes the menu. That is deliberate: the hand-rolled kebab-plus-menu pairs this component replaces toggled on re-click, and the anchor hit-containment inside the popup would otherwise swallow the press.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "198.51.100.11", state: "Running" },
  { name: "api-prod-02", address: "198.51.100.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## Accessibility

- The trigger is a real `<button type="button">` from `HkIconButton` with `aria-label` from `label` (or the localized "Row actions"), so a `⋯` with no visible text still has a name. Give it a per-row label ("Actions for api-prod-01") when several rows are on screen: "Row actions" repeated twenty times names nothing.
- In menu mode the trigger carries `aria-haspopup="menu"` and a live `aria-expanded`, so the open state is announced and the popup is identified before it opens. The popup itself is named by `label` (the sheet's header on mobile, the popout's label on desktop), and its rows are plain buttons reached with Tab rather than a `role="menu"` structure — the full contract is on [Menu](./menu.md).
- `disabled` puts the native `disabled` attribute on the trigger's `<button>` (through `HkIconButton`), so it is announced as unavailable and skips activation instead of silently swallowing a press. Use the menu's own per-item `disabled` when the trigger should stay reachable and only some entries unavailable.
- The trigger stops its click from propagating, which keeps a row-level action from also firing a row-level navigation. It does not stop keyboard events: a row that listens for Enter on its own keydown handler will still see the key — give such a row the target check that [ListRow](./list-row.md) documents.
- The glyph is decoration inside a named button; nothing is announced for it, and no state rides on the glyph's shape.

## Related components

- [ListRow](./list-row.md) — the card-list row, whose own `actions` array is the list-shaped version of this affordance.
- [Table](./table.md) — the container where a `RowActions` trigger is the habitual trailing cell.
- [Menu](./menu.md) — the popup that menu mode mounts, with its items, placement and keyboard contract.
- [IconButton](./icon-button.md) — the button this component composes; use it directly when the row control is not a `⋯`.
- [CopyBadge](./copy-badge.md) — the other interactive element that follows the same "stop the press" rule inside a cell.
