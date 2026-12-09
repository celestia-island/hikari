---
title: AuthScreen
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen

`HkAuthScreen` is the page-level shell of every Celestia auth page — login, register, OAuth authorize. It is three stacked flex rows: a header strip, a stage that holds the auth card, and a footer that carries the compliance lines. The stage is the only flexible row, so vertical centring is structural: whatever the header and footer grow to, the card sits in the middle of what remains.

- Reach for it when the surface is a whole page rather than a panel: it claims `min-height: 100dvh` and owns the header/footer geometry that a form card must not own.
- The centring contract is the reason the shell exists. Hosts had drifted (one app pinned the card to the top with a `2rem auto 0` margin, another derived a `calc(100dvh - footer - strip)` formula from its own chrome); the family-wide geometry lives here instead.
- The stage never caps its children's width — the card carries its own cap (`--hk-auth-card-max-width`, see [AuthCard](./auth-card.md)). A shell whose stage narrowed its child would fork that contract.
- This component is **Vue only**. The Rust crate has no `AuthScreen` mirror, so a Rust-rendered sign-in page builds the three rows itself.

## Import

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` has two props and three slots, and every one of them is optional — an empty `<HkAuthScreen />` is a valid centred stage with no header and no footer.

## The three rows, and when a row renders

The rows are decided independently:

- `div.hk-auth-screen-header` renders **only** when a `header` slot was given. It is a plain full-width strip: the brand row, a locale picker, whatever the host puts there.
- `main.hk-auth-screen-stage` always renders. It is the flexible middle row (`flex: 1 1 auto`) with `align-items: center` and `justify-content: center`, plus a `var(--space-24, 1.5rem)` padding, and it holds the default slot.
- `div.hk-auth-screen-footer` renders when **either** a `footer` slot was given **or** `compliance` has entries. The footer slot content comes first, then the compliance block.

That last condition is the one worth knowing: compliance lines alone are enough to produce a footer, and a footer slot alone produces one too. With neither, there is no footer element at all — not an empty padded strip at the bottom of the viewport.

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

The example boxes the shell, because the sheet claims `min-height: 100dvh` on the root: in a document stage the shell would take the whole preview area rather than sit inside it. The one in-tree consumer, [AuthHandoff](./auth-handoff.md), uses it the other way round — unboxed, as the entire page — which is the intended use. `min-height` is the reason a boxed instance still works at all: the root grows to the container instead of escaping it, so a host that mounts the shell inside a bounded pane gets a shell exactly as tall as the pane, not a page-sized overlay.

## The compliance footer

`compliance` is a list of `{ title, url? }` entries — an ICP filing number, a public-security filing, a system name. Every entry renders as one line of `0.75rem` muted text, centred, in its own column, so a filing number never wraps mid-sequence.

An entry with `url` renders as an `<a>` that opens in a new tab with `rel="noopener noreferrer"`; an entry without one renders as a `<span>`. The whole list is a `nav.hk-auth-screen-compliance`, and its accessible name comes from `complianceAriaLabel` — the landmark stays unlabelled when the prop is unset, which is deliberate (a nav of filing links is self-describing) and is the one thing a screen-reader host with its own localised wording should pass.

Deployments source the values from their own configuration; hikari renders what it is given and validates nothing.

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## Composing a sign-in page

A complete auth page is the shell plus [AuthCard](./auth-card.md) in the stage plus whatever chrome the host wants in the strips. The footer slot is where a "need an account?" link or a locale picker goes, above the filings.

Two consequences of the flex model:

- the stage's height is "the rest", so a very tall card makes the page scroll rather than compressing the card — there is no scroll container of the shell's own;
- `100dvh` (not `100vh`) keeps mobile browser chrome from clipping the footer, so the shell follows the visual viewport as the address bar collapses.

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibility

- The stage is a real `<main>` element, so a page whose shell is the root gets a `main` landmark for free. Mounting two shells on one page produces two `main` landmarks, which no page should have — one shell per document.
- The header strip is a `<header>` and the footer a `<footer>`: at the top level of the document those map to the `banner` and `contentinfo` landmarks. Nesting the shell inside an article or a section scopes them instead, so keep the shell outside any other landmark region.
- The compliance block is a `nav` with no name unless `complianceAriaLabel` is passed. A page with several `nav` landmarks (the filings plus a header menu) should name this one so a landmark jump can tell them apart.
- Filing links are ordinary anchors that open a new tab. Nothing announces the new tab in the link text — the `rel="noopener noreferrer"` is a security contract, not a hint. If the wording matters, put it in `title` ("opens the registry in a new tab").
- The whole footer is painted by `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` — muted ink, not a dedicated weak-ink token. On a page whose background is itself a tinted wash, that is the quietest text on screen — check the contrast if the filings are anything a visitor must read.
- The shell adds no focus management and no keyboard handling: focus order is simply the reading order of the three rows, which is also the visual order.

## Related components

- [AuthCard](./auth-card.md) — the card that belongs in the stage.
- [AuthHandoff](./auth-handoff.md) — the form-less sign-in screens, which already compose this shell.
- [CornerText](./corner-text.md) — the same chrome-quiet text lane for a header or footer corner of an in-app page.
