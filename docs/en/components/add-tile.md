---
title: AddTile
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile

`HkAddTile` is the dashed tile that invites an action — the empty state of a list or a panel, the "add one more" row at the end of a list, the drop zone for files. It is one element with three shapes: the centered block (the default), the slim `compact` row, and the `droppable` zone that also accepts file drags.

- The page's primary action is a [Button](./button.md) or an [HkFab](./fab.md); the add tile is for growing the content that is already on the screen.
- For a menu of several things to add, use a button with a menu; the tile carries one action.

## Import

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

This component ships in the Vue library only; it has no Rust mirror.

## Empty state

The default tile is a centered block — glyph above the caption — and the whole tile is the click target. `disabled` switches it off entirely.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## List end

`compact` turns the tile into a slim start-aligned row that reads as the last member of a list instead of a button floating under it.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## Interaction

`click` fires from the whole tile. The example appends a row on every press.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## Drop zone

`droppable` accepts file drags: the tile takes on the drag-over wash while files are over it, and a drop with at least one file emits `drop-files` with the `File[]` and the native event. Drops of anything but files are ignored, so the event always carries at least one file. The host decides what the files mean. Note the handler's name: the event is declared `drop-files`, so in TSX its prop is `onDrop-files`.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## Accessibility

- The tile is a real `<button type="button">`: it is focusable and reacts to Enter and Space; the caption is its accessible name.
- A disabled tile refuses drags as well as clicks — it never cancels `dragover`, so the browser disallows the drop.
- `icon` takes a component (lucide style); an `icon` slot replaces the default glyph with any renderable node.

## Related components

- [Button](./button.md) — an action that is not tied to a list.
- [HkFab](./fab.md) — the page-wide "create" action.
