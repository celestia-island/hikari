---
title: ScrollProgressDock
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock

`HkScrollProgressDock` floats a small pill over a scrolling list naming the rows the reader can see — "Rows 11 → 20 of 340" — and turns that pill into a jump control. It is default-on and standalone: it sits between the scroll region and the list, senses the region, and describes whichever registered list is on screen without that list having to know the dock exists.

- For the scroll region under the list, use [HkScrollContainer](./scroll-container.md); a list that wants the pill just renders inside the dock's subtree.
- To pin a toolbar against the same viewport, use [HkScrollPin](./scroll-pin.md) — it is a different affordance, not a second version of the pill.
- To say that more content hides past an edge, that is [HkEdgeGlow](./edge-glow.md).

## Import

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

This page documents the Vue implementation only: `packages/components/src` ships no Rust scroll-progress dock, so every example below is TSX.

## Where the pill lives

`HkScrollContainer` provides its viewport and its host element unconditionally, so a dock inside a container senses that viewport and teleports its pill onto the host — absolute, bottom-centre, never scrolling away with the content. Standalone, outside any container, the dock has nothing to sense and stays lazy until it is handed a `viewport`: a non-null element wins over the provided one, and an omitted or explicit `null` defers to whatever container is above. The dock's own scope has no box at all, so a standalone consumer positions the pill itself — the examples below therefore put a dock inside a container, where the teleport lands on a relative host.

The pill appears only when three preconditions hold: something registered with the dock, the viewport actually overflows vertically, and the active list has at least one row. The band is the visible row range with partial rows counted; the denominator is the registered total, or the live DOM row count whenever the declared total is missing, not finite, below one, or smaller than the rows actually present — so a list that loaded more rows than it declared can never show a band past its own end.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

The pill of that example stays hidden on a first render: a pill needs a registered list, and a bare slot registers nothing. It also starts hidden even when a list is registered, and lights up only while the scroll offset is changing, fading out over the idle window afterwards — it is still hoverable when idle, so the jump surface is reachable without a prior scroll.

The example below therefore describes its rows through the dock's `selector` instead: any list component ships richer wiring — it injects the registrar the dock provides and hands over a handle with its root element and an authoritative total — which is exactly what `HkTable` does. A bare slot has no such infrastructure, but the selector grammar is enough for a hand-rolled roster.

## Rows, totals and the selector

Two knobs decide what a row is. `selector` (default `tbody tr`) picks the descendants that count for the band and for the fallback total; the default deliberately matches body rows only, because a plain `tr` would count the header row as row one and skew every index. A list that owns its row grammar hands the dock a handle with `getRows()` instead, which wins over the selector and accepts `undefined` to fall back to it — that is how a table whose section bands are body `<tr>`s, but not data rows, stays honest. Registration and unregistration also take effect immediately, so a list mounting into an overflowing viewport becomes describable without waiting for a scroll.

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` is the whole opt-in for a bare slot: point it at the element that is one row, and the dock counts, bands and jumps over those elements — the pill still appears only once a list registers, so pair this with a registering list component, or with a handle of your own.

The dock also stands down rather than competing with another one: `disabled` turns it off, a shell that closed the allowed switch turns every dock in the face off, and a nested dock under an enabled one renders its slot as a bare fragment, providing nothing and installing no listener. Of a chain of docks the outermost enabled one serves the subtree, so exactly one pill exists by default — and a hand-rolled composition keeps one dock per subtree for the same reason.

`takeover` is the one sanctioned exception, for a BOUNDED inner scroller. With `takeover: true` a dock serves its own subtree even while an outer dock is active: the document shell's fallback dock keeps describing the page, this dock describes the fixed-height region it wraps, and each paints its own pill. It is opt-in and scoped — [`HkDataTable`](./data-table.md) sets it for a `scrollDock` viewport — and it never bypasses the shell's allowed switch or `disabled`, so a face that turned the dock off still shows none.

## The jump surface

The pill is a real control, not decoration: it carries `role="button"`, a localized accessible name and the popover wiring. A hover-capable pointer opens the panel on hover with no delay; a click or tap opens it pinned, so it survives the pointer leaving. `Esc`, an outside click, a second pill press or a committed jump dismisses it. On mobile viewports the same surface rises from the bottom edge as a sheet instead of anchoring above the pill.

The panel shows the current band, a scrub slider whose every tick jumps live, and a row field with a Go button. A jump puts row N at the top of the viewport band. It is clamped to the loaded rows — a declared total larger than the delivered rows cannot be scrolled to until its rows exist — and it is instant rather than smooth, because the scrub emits on every tick and smooth scrolling would lag behind the gesture.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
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
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## Accessibility

- The band digits are decorative spans inside the pill: the accessible name of the trigger is the localized "Jump to row" label, not the numbers, so a screen reader announces a button rather than a string of digits.
- The pill is a focusable button: `Enter` and `Space` toggle the panel from the keyboard, and `Esc` closes it. The panel reports its own state through `aria-haspopup` and `aria-expanded` on the trigger.
- The jump panel reports the current band through a polite live region, so a scrub or a jump reads out the new range instead of leaving the user guessing where they landed.
- The slider carries its own accessible label, and the numeric field carries a field label, so both controls of the panel are named.
- The pill's jump moves the scroll offset without moving focus, so a keyboard user who jumps keeps the control they were operating.

## Related components

- [HkScrollContainer](./scroll-container.md) — provides the viewport and host the dock senses and teleports onto.
- [HkScrollPin](./scroll-pin.md) — sticky content at the same viewport edge, when the content should stay instead of being described.
- `HkTable` — a list large-component that registers its own row grammar with the dock.
