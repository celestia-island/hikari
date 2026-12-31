---
title: ActionTileGrid
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` is a grid of action tiles: pressable buttons with an icon over a label and an optional description, used for one-shot remote actions such as "switch orientation", "show all windows" and "show desktop". It holds no selection state — every press emits `action(item)` and the host performs the work.

- Use it for a group of one-shot commands on a remote surface, laid out in a fixed or adaptive CSS grid.
- It is not a selection grid: no tile stays selected and no check cell is drawn. To pick a value out of a set use `HkSelectionGrid`; to add or drop items use [AddTile](./add-tile.md).
- This component is **Vue only** — it has no Rust mirror.

## Import

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` takes `items` (required), `label` (required), `columns` (`2`, `3` or `4`, default `2`), `minItemWidth` and `dense` (default `false`), and emits `action(item)`.

## Live example

Each tile reports its own item when pressed; the host decides whether that means an orientation lock, a node action or anything else.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

The disabled **Lock screen** tile is visible but cannot be pressed, while the danger-toned **Show desktop** tile still emits like any other tile.

## Layout and behavior

Each tile is a full-width `button.hk-action-tile` with the icon over the label and the optional description below it. `columns` sets a fixed CSS grid of `2`, `3` or `4` equal tracks; setting `minItemWidth` switches to adaptive tracks where every track is at least that wide (capped at the container width) and takes precedence over `columns`. `dense` tightens padding and gap. Below 640px the fixed 3- and 4-column grids collapse to two columns, and below 420px every fixed grid collapses to one column.

An item's `disabled` forwards to the native button attribute and suppresses `action`. `tone: "danger"` paints the tile with the existing danger tokens and adds no new colours; the icon field accepts a component or a Vue VNode and renders `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## Accessibility

- The root is a `role="group"` named by the required `label`; the host localizes that string.
- Every tile is a native `<button type="button">` whose accessible name is the label, so focus, Tab order and Enter/Space activation come from the platform.
- The icon wrapper is `aria-hidden`, so assistive technology reads the label once, never a duplicate icon name.
- The grid exposes no `aria-pressed` or selection state: these are actions, not toggles. A disabled tile uses the native `disabled` attribute and fires no `action`.

## Related components

- [ShortcutBar](./shortcut-bar.md) — the shortcut chip strip above the remote keyboard.
- [AddTile](./add-tile.md) — the dashed add / drop tile for growing a list.
- [SectionCard](./section-card.md) — the section shell that usually groups a row of action tiles.
