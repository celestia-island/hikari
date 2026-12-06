---
title: CornerText
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText

`HkCornerText` is one text lane for one corner of a header or footer band: an inline flow of entries that aligns itself to the corner, wraps between entries instead of inside them, and reads as chrome-quiet ink by default. It exists because the band's text lanes had drifted into per-app flex wrappers that squeezed whole compliance lines onto one `nowrap` row or clipped a second row outside a fixed-height band.

- Reach for it whenever chrome carries text that must survive a narrow window: filing numbers, a version string, a system name, a status chip riding the same lane.
- One instance is **one lane for one corner**. Stacking two instances in a column gives a corner two rows (identity above filings), each keeping the corner's alignment.
- The lane is content-only: it draws no background, border or padding of its own, so it is not a badge (see [Badge](./badge.md)) and not a status pill.

This component is **Vue only** — the Rust crate has no `CornerText` mirror.

## Import

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

Every prop is optional: `align` is `"start"`, `items` is `[]`, `as` is `"div"`, `muted` is `true`, and `ariaLabel` is unset. The same lane can be built two ways — a structured `items` list, or the default slot with arbitrary inline children — and the two combine, with `items` first.

## Alignment and wrapping

`align` is `"start" | "center" | "end"` and covers all six corners of a header/footer (left, centre and right on either band). It drives **both** the flex justification and the text alignment of wrapped rows, so a right-corner lane whose entries spill onto a second row still hugs the right edge — the symptom the component was written to fix.

Each entry is a `white-space: nowrap` atom. The lane wraps **between** atoms and never inside one, so a filing number can never break mid-sequence; the entry count and the available width decide how many rows the lane takes. Row gap and column gap are separate (`2px` and `var(--space-8, 0.5rem)`), and the lane is `max-width: 100%` with `min-width: 0`, so it fits its corner rather than pushing the band wider.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

The three instances share a deliberately narrow `280px` band: that is the point of the component — the first lane flows onto two or three rows, each still starting at the left edge, while the `end` lane's rows stay flush right.

## Entries, links and the empty case

An entry is `{ key, text, href? }`. With `href` it renders as `a.hk-corner-text-entry[data-link="true"]`, opening in a new tab with `rel="noopener noreferrer"` — the same contract the compliance filings follow elsewhere in the library. Without `href` it is a plain `span`.

`key` is the list key and is not rendered. Two entries may share a `text` as long as their keys differ.

The lane **paints nothing when it has nothing to paint**. The test is on the rendered nodes, not on the slot's existence: an `items` list of zero entries plus a slot that returns `[]`, `null`, `false`, `""` or a whitespace-only string produces no element at all, so a corner keeps no invisible box with flex margins. Numbers always count as content (`0` is real), and any element or component counts even when it renders nothing visible.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

The middle cell is empty on purpose: the lane was given a slot, and the slot painted nothing, so no box exists. The bottom cell shows the other side of the same test.

## Ink, landmarks and the `nav` tag

By default the lane is muted — `data-muted="true"` and `opacity: 0.6` — so chrome text stays quieter than page text. `muted={false}` drops the attribute and restores full ink for a corner that must carry emphasis.

`as="nav"` renders the lane as a `<nav>` instead of a `<div>`, which is the shape for a group of compliance links. The accessible name is taken from `ariaLabel` — but **only when `as` is `"nav"`**: on a `div` the prop is ignored, and on a `nav` without it the landmark is unlabelled. `as` accepts nothing but `"div"` and `"nav"`.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## Accessibility

- The lane's entries are inline text and anchors. The `nowrap` atom rule means an entry is announced as one uninterrupted string, which is exactly what a filing number wants.
- `ariaLabel` only reaches the DOM when `as="nav"`. A `div` lane has no name and no role — that is correct for decorative chrome text, and it is also why a lane of links should be a `nav` with a label so it can be skipped or jumped to.
- The link entries are ordinary anchors: keyboard-reachable in order, focus-visible styled by the sheet (`underline`), and they open a new tab without announcing it. Put the "new tab" hint in the entry text if it matters.
- `muted` is an `opacity: 0.6` on the lane, not a colour: on a light background that halves effective contrast. Check it before using the muted default for anything a visitor must read.
- The empty-lane test makes the lane disappear from the accessibility tree entirely when it has nothing to paint, so a corner never leaves an anonymous, nameless box in the reading order.
- Stacked lanes are separate elements in reading order (identity first, then filings) — the order is DOM order, and there is no group role tying them together.

## Related components

- [Badge](./badge.md) — a count or a state mark, when the corner text needs a box.
- [CopyBadge](./copy-badge.md) — a value the user is expected to copy rather than just read.
- [AuthScreen](./auth-screen.md) — the page shell whose footer carries its own compliance line.
