---
title: AboutModal
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal

`HkAboutModal` is the library's version / "About this build" window: a 30rem centred dialog whose entire content is the branding card — a logo tile or image, the app name and version, the credits sentence, a spec card of component versions, license and site link rows, the legal filings and the copyright line. That card is `AboutBody`, and the dialog is nothing more than a [Modal](./modal.md) that mounts it, so the About dialog and the desktop settings pane render one body instead of two drifting copies.

- Reach for it from a menu's "About" row, a footer version chip, or the help button every console eventually grows. The surface is read-only: no form, one way out.
- Compose `AboutBody` directly when the host already owns a frame — a settings pane, a kiosk overlay, a drawer. The window chrome, the dismissal paths and the width all belong to [Modal](./modal.md); this page documents the dialog's own props and the card's contract.
- A version chip that opens this window is not this component: it is a button in a header or a band, e.g. the version cell of [StatusBar](./status-bar.md).

## Import

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` is in the Vue barrel under its full name and the `HAboutModal` alias. The Rust mirror is a `theme::` member: it is neither at the crate root nor in the prelude, and the fence checker pins that down hard enough to be worth writing out. Compiling the three obvious spellings against this tree:

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`, with the note that the nearest name is `AboutModalProps`. `rsx!` resolves component blocks through the prelude's props set, and only the `*Props` type is preluded.
- `rsx! { theme::AboutModal { … } }`, and `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token` pointing at the `::`. A component block takes a bare **identifier**, never a path.
- A late `use hikari_components::theme::AboutBody;` (or `AboutModal`) cannot chase the prelude away either: every example starts with the blanket `use hikari_components::*;`, the `rsx!` macro still consults the prelude's props set, and a second `use` of the same leaf name is shadowed by it.

So the fence spelling is the function call with the full path — `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })` — inside a helper that returns a `VNode`, with `tairitsu_vdom::VElement` building any wrapper and the helper embedded as an `{expr}` child of a real element. `AboutModalProps` itself *is* in the prelude, so the plain `AboutModalProps { … }` shape is available; naming the component is what needs the path.

## Closed by default, and what dismissal means

`open` is a controlled flag whose default is `false`, and a closed dialog returns an empty vnode — a host mounts it once and flips the flag. Nothing inside manages its own visibility and there is no imperative `show()`.

The one exit channel is `on_open_change`: the ✕ in the title bar and a press on the overlay both call it with `false`, and the host writes `open` back. Nothing in the body emits anything, and every link in the card opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`) rather than navigating the window — so reading a link never dismisses the card by accident. Escape and the overlay press belong to the mirrored `Modal`; see [Modal](./modal.md) for the full dismissal and focus contract.

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

The card above is the resting state — `open` unset, so the fragment is empty and the page is the only thing on screen. The Rust card that follows passes `open: true` and shows what the host renders after it writes the flag back.

## Identity, credits and the spec card

The header is fixed and ordered: the logo mark (`logoSrc` as an `img` with `alt=""`, otherwise a tile with the app name's first letter uppercased), the app name as an `h2`, then the version line built from the localized "Version" word plus `version`. `tagline` joins that line after an `aria-hidden` `·` separator.

The credits block opens when `credits` is non-empty or `description` is non-empty, and closes otherwise. A credit is either a literal `text` run or a `name`; a `name` with an `href` is a real link, one without is a plain `.s-about-modal-credit-name` span, and a part with neither is dropped. The spec card is one label/value row per component: `value` renders in the mono cell, `meta` is a separate tone pill, and an **empty `value` drops the mono cell entirely** — that is how a component with nothing to report reads as one red `danger` label instead of an `unknown` version string.

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
            hikari_components::theme::AboutComponentVersion {
                label: "WebUI".to_string(),
                value: "0.12.3".to_string(),
                meta: Some("production".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
            },
            hikari_components::theme::AboutComponentVersion {
                label: "Node engine".to_string(),
                value: String::new(),
                meta: Some("not wired up".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
            },
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
Both branches of the row contract are visible there: a version with a positive environment pill, and an unwired engine whose empty value removes the mono cell. The tone is a controlled value (`meta_tone`), never inferred from the text — a host that passes the word `"unknown"` gets that word in the mono face instead of the label-only shape.

## Links, filings and the frame's deltas

Licenses and external links share one renderer. Each non-empty list becomes a chip group (`data-slot="licenses"` / `"links"`), an entry with neither a `label` nor an `icon` is filtered out — the filter exists precisely so no invisible-but-focusable anchor with a raw URL as its only name can ship — and `face` chooses the presentation: `chip` (the default ghost tag), `plain` (bare text), or `accent` (bare text in the primary colour). The accessible name is resolved in one order: explicit `aria_label`, then the label, then the brand name of an icon-only entry, then the raw `href`.

`filings_as_chips` moves the legal links (`footer_links`) out of the bare footer-text row and into their own `data-slot="filings"` chip group; the desktop surface's standing direction is chips, the modal's default is the plain row. The copyright footer always renders as a muted `Badge` reading `© {year} {holder}`, where the holder falls back to the app name.

**[D]** Four differences between the Vue dialog and the Rust mirror, all deliberate:

- **No brand glyph.** The packed lucide set has no GitHub mark, so the leading icon never renders and `s-about-modal-link-has-icon` is never emitted. An icon-only link would then be invisible but focusable, so the mirror prints the brand *name* ("GitHub") as its visible text — the same string Vue uses as its accessible name.
- **`backdrop` is an `Element`, not a factory.** Vue takes `() => unknown` so the layer can rebuild a live subtree; the mirror takes the subtree itself and still owns only the clipping and pointer-inertness.
- **The year is clock-converted.** Vue reads `new Date().getFullYear()`; the mirror runs `platform::now_timestamp()` through a pure civil-calendar converter, so the value is deterministic under test and still live in the browser.
- **The title fallback is the i18n bundle.** The mirror reads `components.hk.aboutModal.title` through `hikari-i18n` rather than Vue's context; the frame itself is the mirrored `Modal`, which is why `content_class`, the header slots and the window-level material slot are absent here.

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

The icon-only entry prints "GitHub" as its link text (the mirror delta above) while carrying `aria-label="Project home"`; the labelled entries keep their own text as the accessible name, exactly as Vue resolves them. The filings appear as a `filings` chip group because `filings_as_chips` is set, and the credits line reads as one sentence because the `text` run and the names concatenate.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Props** — `AboutModal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Accessibility

- The window is the mirrored `Modal`: `role="dialog"`, `aria-modal="true"`, and an `aria-label` taken from the title (`title`, or the localized "About" fallback). A dialog with no title therefore has no accessible name — keep the fallback or pass one.
- The card starts with an `h2` carrying the app name, and the copyright closes it in a `footer` element containing a badge. A screen reader can jump to the heading instead of having to walk the credits prose.
- Every link is a real `<a href>` with `target="_blank"` and `rel="noopener noreferrer"`. A labelled link is named by its label; an icon-only link takes the explicit `aria_label`, else the brand name; an entry with neither label nor icon is removed before render, so there is never a focusable anonymous target.
- The spec card is row markup (`span`s), not a table or a definition list, so nothing announces it as a group. A host that needs the versions introduced as a set should put its own captioned heading above the window content.
- The `tagline` separator is `aria-hidden`, so the version line reads as "Version 0.12.3, The island console" instead of spelling the dot; the logo `img` carries `alt=""`, and the letter fallback is unlabelled body text.
- The mirrored frame ships `role`, `aria-modal` and `tabindex="-1"` but **no focus trap and no focus restore**: a Rust host places focus when the window opens, and returns it to its opener when `on_open_change(false)` fires.

## Related components

- [Modal](./modal.md) — the window this dialog wraps, and the owner of width, the ✕, the overlay press, Escape and the focus machinery the dialog delegates to.
