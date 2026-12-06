---
title: MasterDetail
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail

`HkMasterDetail` is the family's standard two-pane roster-plus-detail console — an inbox, a replay browser, an audit log, a mod roster: any list where picking one row shows it beside the list. One full-height flex row the **host bounds** (`height: 100%` on the root): the roster column is a fixed flush sidebar, the detail region takes the rest, scrolls internally and carries **no card chrome** — no radius, no shadow, no gutter. The page itself never scrolls.

- Reach for it when a row and its content have to be visible at the same time and the rosters are long enough to need their own scroll.
- The detail is a **layout region**, not a floating card. That is a recorded product decision, so do not wrap the pane in one.
- Selection is the host's: the component gets `detailOpen` and hands back `close`. It never owns which row is selected.
- A page that swaps between roster and detail rather than showing both is [AdaptiveDialog](./adaptive-dialog.md); a grid of records is [AdminTablePage](./admin-table-page.md).

## Import

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` has **no Rust counterpart** — the crate ships no `MasterDetail` — so all three sections below are TSX fences.

## The two panes, the head band and the close affordance

The roster column is `listWidth` wide (default `"20rem"`) with a 1px separator; the detail takes the remaining width. `listWidth` takes a plain CSS **width**, not a grid track: a value that looks like a track (`minmax(…)`, `1fr`, `repeat(…)`) is rejected and replaced with `20rem`, with one dev-only warning per distinct bad value. The retired grammar was a track, which is invalid as a width — the browser dropped the declaration and the column collapsed.

The detail pane's head band (`.hk-master-detail-detail-head`) renders only when it has something in it: the host's `actions` slot, the close affordance, or both. The close affordance itself renders only while a detail is **open** and a `close` listener is bound — a pane the host cannot deselect has no button to press, and a closed pane has nothing to dismiss. Actions come before the close button.

`detailTitle` is required: it names the detail region and, in the narrow window form, becomes the window's visible title.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## Narrow viewports: the two forms

Below `splitAt` (default `768`, the family phone breakpoint) there are two narrow forms, and which one applies is about **dismissal**, not width:

- A host that binds `close` can deselect, so the detail rides `HkModal` (which docks as a bottom sheet on phones). The modal stays **mounted** and is driven by `detailOpen`, so closing runs the window's own exit motion and restores focus — unmounting it mid-close would strand keyboard focus on `<body>`.
- A host that binds **no** `close` cannot deselect. A modal would trap the user behind its scrim, focus trap and body-scroll lock, so the detail becomes the entire column instead — host-owned navigation, no overlay at all.

### Why the form is re-decided per render

That decision is re-read on every render, on purpose: `instance.vnode.props.onClose` is an untracked read, so a computed would latch the first answer and a host that binds `close` after mount would be stuck in the wrong form.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

Resize the preview under 768px and the same markup becomes a bottom sheet; delete the `onClose` binding and it becomes an in-flow column instead. Nothing else about the component changes.

## The empty state, the scroll rail and the slots

When `detailOpen` is false on the wide layout, the detail pane renders `HkEmptyState` (`boxed`, with `emptyTitle` / `emptyDescription` / `emptyIcon`) instead of the detail — a blank right half would read as a broken layout. `emptyTitle` falls back to the localized "Nothing selected".

Both in-flow forms own an **overlay scrollbar rail** attached to the pane, never to the scrolling box, because a track inside a scrolling box would travel with the content. The narrow **window** form has none of its own: `HkModal`'s body scrolls, and its rail is the modal's.

The three slots are plain renders and the pane hands out **no state**: `list` is the roster column, `detail` is the selected body, `actions` are trailing head actions (rendered before the close affordance).

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` forces the narrow in-flow form in any real viewport, which is the easiest way to see that the pane's rail and scrolling still work without a roster beside them.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Accessibility

- The detail region is a `section` with `role="region"` named by `detailTitle`, so it is a landmark a screen reader user can jump to — that is why `detailTitle` is required rather than optional.
- The close affordance is an icon-only `HkIconButton` whose `aria-label` is `closeLabel` (localized "Close" by default), and it is only rendered when a `close` listener exists and a detail is open — a control that cannot do anything is never in the tab order.
- In the narrow window form the same `closeLabel` is forwarded to the modal's own close button, so a host's custom label reads identically in both forms.
- The roster column has **no** built-in role or name: the `list` slot's content owns its semantics (a `ul`, a table, a `HkScrollContainer`). The component does not label it.
- The empty state is `HkEmptyState`, which names itself from `emptyTitle`; the host's `list` slot should say which pane is which if the two are ambiguous to a screen reader.
- The pane's scroll rail is decorative chrome; scrolling itself is native, so a keyboard user moves through the pane with normal focus, not with the rail.

## Related components

- [AdminTablePage](./admin-table-page.md) — the roster page: a full-page list with a header and states, when the detail does not need to stay on screen.
