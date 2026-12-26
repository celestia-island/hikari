---
title: PopupSelect
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect

`HkPopupSelect` is a controlled selector: a field-shaped trigger plus an anchored list popout, with a bottom sheet on phones. It exists for dense rows that would read oversized as a stock `<select>` — a filter condition's value, a toolbar's unit, a table cell's owner — and it is the smallest component in this group that is a *complete control* rather than a surface.

- Reach for it where a native `<select>` cannot carry the row anatomy (a second description line, a checked marker, a scroll cap) and where the surrounding row already names the field (`hideLabel`). For a plain form field use [Select](./select.md); for a panel whose content is not a value list use [Popover](./popover.md).
- **It consumes the rest of this group.** In Vue it renders `HkPopover` for the layer (`placement="bottom"`, `offset: 4`, `backdrop: false`, `sheetOnMobile`, the field label as the sheet title) and `HkScrollContainer` for the scrolling viewport. In Rust it mounts the mirrored `Popover` with exactly those props — the anchored geometry comes from `feedback::popover::popover_position_style` through that mirror — so this page's surface behaviour is [Popover](./popover.md)'s, and the field behaviour is its own.
- The list rows carry the same `data-highlighted` / `data-select-index` / `data-checked` grammar as [SelectPanel](./select-panel.md); the two components are siblings, not layers of each other.

## Import

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

The Rust form is `PopupSelect(PopupSelectProps { … })`. Vue takes a default slot of `HkPopupSelectOption`s as well as the `options` prop; the Rust mirror renders `options` only. A custom row in that slot receives an `HkPopupSelectSlot` scope on every render — `select(value)` emits and closes, `close()` dismisses, and `highlight(i)` with `active(i)` moves and paints the keyboard cursor — the same wires the stock rows carry. The anchor is a `PopoverAnchorRect` (Vue measures its own `triggerRef`) and is passed through to the reused `Popover`.  ArrowUp/ArrowDown cycle the cursor by `options.length`, so a slot that adds rows beyond `options` leaves them reachable by pointer only; scroll-into-view keys on a row's `data-select-index`.

## The trigger: what it says, and how it steps

The trigger's text is the placeholder while the model is empty, otherwise the matching option's label, otherwise the raw value — `popup_select_display_label` is the exported statement of that fallback chain, and `popup_select_trigger_value` adds the last guard (an empty resolved label falls back to the placeholder again). The chevron is 16px at `md` and 14px at `sm`, and `data-state` reports `open` / `closed`.

The keys, re-expressed as the pure `popup_select_key_action(key, open)`:

- `Enter` / Space — toggle.
- `ArrowDown` / `ArrowUp` while **closed** — open (Vue then re-seeds the cursor from the model through a watcher; `popup_select_open_highlight` is that seed).
- `ArrowDown` / `ArrowUp` while **open** — step the cursor, wrapping.
- `Escape` while open — close **and consume**, so a surface hosting this selector keeps its own Escape; while closed — a quiet no-op that keeps bubbling.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

Both cards show the **closed** control: `div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]` with `span.hk-popup-select-value` reading "Inbox" and the chevron. That is not a limitation of the Rust example — it is the honest default, because `open` is `false` on both sides until someone opens it. The TSX card is live: press it, step with the arrows, pick a row; the Rust card renders the frame its props describe and reports the chosen value through `on_value_change`.

> **Provenance gap (Rust).** The reused `Popover` has no Teleport, so the layer paints in place with inline `position: fixed` geometry derived from `anchor`. Give a Rust `PopupSelect` an explicit `anchor` (as the second example below does) or the popover falls back to the stylesheet's default box — and in a static render the `data-hk-outside` shield attribute is absent (no page to listen on), which is expected, not broken.

## The open frame, and the row anatomy

An option with a `description` grows a two-line body (`span.hk-popup-select-item-body` → `-label` + `-desc`); an option without one keeps the **exact** stock row — a bare label span, no wrapper, no optical shift. That asymmetry is deliberate upstream (the R2 contract): the described anatomy must not leak into rows that have nothing to describe.

`open`, `highlighted_index` and `anchor` are controlled on the Rust side (`on_open_change` / `on_highlight_change` writers), because the crate stores nothing; Vue keeps all three in locals and coordinates instances through a module-level `activePopupId` singleton so only one popup is open at a time.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

The Rust card is the **open** frame, written as props: `open: true`, the cursor on row 1, and an anchor rect — because a snapshot cannot press a trigger. What it paints is the reused popover's layer (`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`) with `div.hk-popup-select-viewport` inside and one `div.hk-popup-select-item` per option, `data-highlighted` on the second and `data-checked` on the first. The TSX card starts closed — press it to see the same layer for real, with the two-line row and the stock rows side by side.

`[D]` **No cross-instance singleton.** Vue's `activePopupId` closes every other open popup when one opens. The Rust mirror stores nothing, so a host that wants "one open at a time" keeps a shared open id in its own state and renders the others closed.

`[D]` **No `scrollIntoView`.** Vue queries `[data-select-index="…"]` and scrolls the cursor into view; the mirror emits the same `data-select-index` hook so a host can, but the cursor itself only moves.

`[D]` **No `HkScrollContainer`.** That component has no Rust mirror, so `.hk-popup-select-viewport` is rendered directly with the container's two jobs written inline (`popup_select_viewport_style()`: the flex column, `--space-2` gap and inset, and `overflow-y: auto` so the panel's own 240px cap scrolls instead of clipping). The overlay-scrollbar chrome is absent by the same rule.

## Size, label, error and the no-caption variant

`size` is the density step: `md` is the form-field stock (2.5rem trigger) and `sm` the compact one (2rem) for dense rows — the same split `DatePicker` and `Input` carry. `error` colours the trigger (`data-error` keeps the message string verbatim) and renders a `p.hk-popup-select-error` line below the control. `required` appends the `*` marker inside the caption.

`hideLabel` suppresses the caption while keeping `label` **semantic**: the trigger takes it as `aria-label` and the sheet keeps it as its heading. That is the shape [FilterPanel](./filter-panel.md)'s `[field | operator | value]` grid needs — the field is already named in the row, so a second caption above the control reads as duplication.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

Both cards render the caption-less, erroring control: no `label.hk-popup-select-label`, `aria-label="Scope"` on the trigger instead, `data-error="Pick a scope before saving."` on it as well, and the message line below. Note what `required` does once `hideLabel` is on: the `*` lives inside the caption, so there is no caption to mark — the `required` flag has **no visible effect** in this shape on either side. If the shape must say "required", say it in the placeholder or in the error text.

`[D]` **Trigger markup differs below the sm step.** Vue renders `class={["hk-popup-select-trigger", ""]}` for `md` (an empty array entry); the Rust mirror drops the empty step so the class list never serializes a doubled space. Cosmetic, but it means a strict `class="…"` string comparison between the two trees will differ for every `md` selector.

`[D]` **The disabled attribute is serialized differently.** Vue renders the bare boolean `disabled`; the Rust mirror writes `disabled=""`. Both are valid HTML and both match `[disabled]`, but a host that queries or asserts on the exact attribute string will see a mismatch. Test with `[disabled]`, never `[disabled="true"]`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Props** — `PopupSelect`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Accessibility

- The trigger is a real `button type="button"`; when the caption is hidden it is named by `aria-label={label}`, so `hideLabel` never costs the control its name. Keep `label` set even when you hide it.
- The popup is [Popover](./popover.md)'s: a `role="dialog"` panel named by the field label, docked as a blocking sheet on phones with a grabber and a ✕. The rows themselves are plain divs carrying `data-*` markers — this control is a listbox in appearance only, and no `role="listbox"` / `aria-activedescendant` is emitted on either side. If a page needs listbox semantics, the host supplies them around this control.
- Arrow keys move a highlight that is a visual cursor, not the selection: the value changes only when a row is pressed or `Enter` is used, and `Escape` closes one layer only.
- `error` is rendered as text *and* as `data-error` on the trigger; the message is not wired to `aria-describedby` or `aria-invalid` on either side. If a validation failure must be announced, the surrounding form field has to carry it.
- `required` is visual: there is no `aria-required` on the trigger, and on the `hideLabel` shape the marker is not rendered at all.
- A `disabled` trigger does not open on click or on any key (`popup_select_key_action` is only consulted when not disabled) — but the caption is still rendered, so a disabled field keeps its name.

## Related components

- [Popover](./popover.md) — the layer this control mounts.
- [SelectPanel](./select-panel.md) — the other dropdown surface, for custom content instead of a value list.
- [Select](./select.md) — the stock field, when a native-looking control is enough.
- [FilterPanel](./filter-panel.md) — the row grid `hideLabel` was designed for.
