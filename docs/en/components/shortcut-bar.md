---
title: ShortcutBar
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` is the strip of shortcut buttons that sits above an on-screen keyboard in a remote session: one horizontally scrollable row of action buttons, each showing a label and an optional `HkKbd` chord. It owns no keyboard state and no transport — pressing a button emits `action(item)` and the host maps that item onto a key sequence or whatever action it names.

- Use it for the host's common-chord strip above a remote keyboard (the "Space / Ctrl+f / arrows" row): one press, one host action.
- The buttons are **action** buttons, not filter or toggle chips: nothing stays selected. When the strip picks a value or toggles filters, use [Tabs](./tabs.md) or [PillToggleGroup](./pill-toggle-group.md).
- This component is **Vue only** — it has no Rust mirror.

## Import

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` takes `items` (required), `ariaLabel` (required) and `disabled` (default `false`), and emits `action(item)`.

## Live example

The bar reports the pressed item and leaves what the shortcut means to the host. Here the handler only records the label and chord it received.

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

A disabled item or a disabled bar never emits; the example keeps **Undo** disabled while the other three buttons stay live.

## Layout and behavior

The bar lays its buttons in a single non-wrapping row that scrolls horizontally when the strip is wider than its track; the scrollbar is hidden and horizontal overscroll is contained. Every button is `flex: none`, so a long strip scrolls instead of squeezing the labels. Each item renders an optional decorative icon, the label and, when `chord` is set, an `HkKbd` keycap run.

`disabled` on the bar disables every button, while `disabled` on an item retires just that item. Both states forward to the native `disabled` attribute, and neither fires `action`. The `icon` field accepts a component or a Vue VNode and always renders `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## Accessibility

- The root is a `role="group"` named by the required `ariaLabel`; the host localizes that string.
- Every item is a native `<button type="button">` with the label as its accessible name, so Tab order, focus and Enter/Space activation come from the platform.
- The chord renders through `HkKbd`, which is `aria-hidden` by contract; a shortcut that must be announced belongs in the item label or the host's own description.
- The bar never exposes `aria-pressed` or a selected state: its items are actions, not toggles. Disabled items use the native `disabled` attribute.

## Related components

- [VirtualKeyboard](./virtual-keyboard.md) — the on-screen keyboard this strip usually sits above.
- [RemoteInputDock](./remote-input-dock.md) — the dock bar that hosts the keyboard panel.
- [ActionTileGrid](./action-tile-grid.md) — the action tile grid for one-shot remote commands.
