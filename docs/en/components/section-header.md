---
title: SectionHeader
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader

`HkSectionHeader` is the standard header of a section: a small semibold heading, an optional one-line description under it, a trailing actions cluster and, optionally, a leading icon and a count beside the heading. It exists because the same anatomy was hand-rolled dozens of times across the consumers with slightly different sizes and spacing; one component replaces that family, which is why it ships one Vue form and no Rust mirror.

- A header that also owns a body — a padded panel with its own border and footer — is [HkSectionCard](./section-card.md); this component is the caption row on its own, for panels whose chrome the host already draws.
- A whole content block with its own heading, description and body is `Section` on the Rust side.
- The heading level is `level`; when the caption should not join the document outline at all, pass `level="div"`.

## Import

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

There is no Rust counterpart: `packages/components/src` carries no `SectionHeader`, so a Rust host assembles the same row from its own `h3` and a flex row.

## Variants

Three variants, `default` (the dominant idiom), `micro` (a tiny uppercase eyebrow for dense panels) and `mono` (the mono-caption idiom ledgers and detail rails use). Each variant is a class on the root, `hk-section-header-{variant}`, and it only restyles the heading line — the row, the description and the actions keep their positions in all three.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## Description, count and actions

`description` renders as its own paragraph under the heading line, and the `description` slot does the same job with nodes instead of a string — the prop wins when both are given. `count` is a trailing number rendered beside the heading (the "12 total" idiom) that picks up the mono typeface in the `mono` variant. The `actions` slot is pushed to the trailing edge of the heading row and is the place for a small button or a toggle; it renders only when the slot is used. `dense` tightens the gap between the heading line and the description for compact panels.

The `icon` prop takes a component and is rendered in a muted span at 15px, so the header can carry a small leading mark without the host drawing its own row. The prop is a component rather than an icon name: the example passes a small render function, and a lucide export works the same way.

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## Heading level

`level` picks the element the heading is drawn with: `h2`, `h3` (the default) or `div`. The first two keep the caption in the document outline — choose the level that fits under the page's own headings — and `div` keeps the visual style while removing the caption from the outline, which is the right choice when the surrounding region already carries the accessible name.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## Interaction

The header owns no state, and its only own event is the local add verb: `add` emits `add` when the standard plus button is pressed. Everything in the `actions` slot remains the host's own control, wired by the host. The stage below puts an ordinary `HkButton` there and counts its presses at the call site, which is the whole interaction contract of the slot.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## Local add verb

`add` renders the standardized local add verb: a 24px ghost plus icon button at the leading edge of the actions cluster, emitting `add`. An icon-only button must announce what it acts on, so its accessible name defaults to the section `title` (`addLabel` overrides), and `addDisabled` gates it. Custom `actions` render after it. This is the grammar for a list's "add one more" inside editors, dialogs, wizards and cards — a labeled add button under the list is the retired form. A page-level create still belongs to the page action bar and never here.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**Emits** — `add`: the standard add verb was pressed (only rendered when `add` is set).

## Accessibility

- The heading is a real `h2` / `h3` by default, so it is the thing a screen-reader user jumps between; keep the levels consistent with the page's own outline, and reach for `level="div"` only when the region is already named by something else.
- `count` is a `span` inside the heading element, so a count is read as part of the heading name ("Members 12 total"). Keep it short enough that it does not bury the title.
- `description` is a `<p>` beside the heading rather than part of it, so long helper text does not lengthen the heading name; the `description` slot behaves the same way.
- The leading icon is decorative markup with no text and no role, so it is never the only cue for what the section is: the heading carries the meaning.
- The add verb is an icon-only button whose accessible name defaults to the section title, so it announces the section it acts on; `addLabel` overrides it when the verb's name must differ from the heading.

## Related components

- [SectionCard](./section-card.md) — the same caption anatomy wrapped around a padded body with header and footer chrome.
- [Card](./card.md) — the plain surface; give it a `title` when the caption belongs to the card's own header.
- `Section` — the Rust counterpart for a whole titled block, with `title` and `description` props.
