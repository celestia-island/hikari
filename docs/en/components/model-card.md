---
title: ModelCard
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard

`HkModelCard` is the dense model card for a tier-grouped model grid. It is a presentation shell with four lanes: a leading identity lane (`title` slot), an optional actions lane (`actions`), an optional caption (`caption`, typically which provider a merged card came from) and an optional footer (`footer`, usage and capability hints). The capability tier rides the card as an inset leading stripe in one of three colors; it is the only thing the card interprets.

- Reach for it when a roster of models is shown as a grid and each entry carries its own controls — a serving switch being the canonical one. The card stays out of the way: it owns the frame, the accent and the hover, not the content.
- `disabled` dims the card and drops the accent but **deliberately keeps the controls operable**, because the serving switch inside the card is exactly what un-disables it. It is not `pointer-events: none`.
- A model with its own full-page detail is a [PageHeader](./page-header.md) plus whatever body that page owns; a single model's share of usage is [GaugeRing](./gauge-ring.md).

## Import

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` has **no Rust counterpart** — grep the crate for a `ModelCard` function and there is none — so the three sections below are TSX fences only.

## The tier stripe and the four lanes

`tier` is one of `deep`, `normal`, `basic` and only drives `--hk-model-card-accent`, the inset 2px stripe down the leading edge: primary, success, and a muted 45% wash. Leave it out and no stripe is painted at all — an untiered card is a legitimate state, not a missing value. The acceptance criterion on the roster side is the host's (`HkUsageFlow`'s roster, for instance, is a different shape entirely).

The lanes are all slots, and each one disappears when it renders nothing: `actions` right of the title, `caption` under the top row, `footer` at the bottom. A card with only a title is a card with only a title — there is no empty band.

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## Disabled, hoverable and interactive

Three flags change what the card *looks* like and one changes what it *claims*:

- `hoverable` (default `true`) is border-color-on-hover only. The card never transforms, so a hover never displaces a neighbor or reflows the grid — that is a recorded product decision, not an oversight.
- `disabled` dims the card (`opacity: 0.5`), removes the accent, and clears both `data-hoverable` and `data-interactive` — but leaves the pointers alone.
- `interactive` adds the clickable presentation: `cursor: pointer`, `user-select: none`, and a `:focus-visible` outline. It does **not** add a role, a tabindex or key handling — the card stays a `div`, so an interactive card is only reachable and operable if the host wires it.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## The click event, and why `interactive` is presentation only

`HkModelCard` declares exactly one emit, `click`, and it fires on **every** press whether or not `interactive` is set — the flag only changes the cursor, the selection behavior and the focus ring. The event carries the raw `MouseEvent`, so a host that cycles state on click keeps the semantics (and the accessibility wiring) on its own side.

This is stated in the prop's own documentation and it is worth taking literally: an `interactive` card with no role is not a button. The safe shapes are (a) put a real control in the `actions` slot and leave `interactive` off, or (b) give the surrounding host a real button and let the card be decoration. Do not use `interactive` as a substitute for either.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

The pressed card and the button above set the same `ref`; only the button is keyboard operable. That is the honest demonstration of the flag: `interactive` gives you the cursor and the ring, the real control gives you the interaction.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## Accessibility

- The card renders a `div` with no role, no name and no tabindex in every mode, including `interactive`. Nothing about it is announced beyond the text in its slots.
- `data-interactive` ships a `:focus-visible` outline, but no code path ever focuses the card — the outline only appears if the host makes the element focusable itself.
- `disabled` is a visual state (`data-disabled`, opacity, no accent); it puts `aria-disabled` on nothing, so assistive technology does not know the model is switched off. The visible caption should say so in words ("paused") for the same reason.
- The tier stripe is the only difference between `deep`, `normal` and `basic` — a color-only channel. Surface the tier as text in a slot when the distinction is load-bearing.
- The card's click handler fires on the whole surface, so a host that puts a real `<button>` in the `actions` slot gets two overlapping hit targets; stop propagation in the button or omit `interactive`.

## Related components

- [GaugeRing](./gauge-ring.md) — the per-model figure that belongs beside a roster of these cards, when "how much of the quota" is the question the card's footer is hinting at.
