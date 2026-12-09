---
title: AboutBody
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody

`HkAboutBody` is the branding card inside [AboutModal](./about-modal.md): the logo mark, the app name and version line, the credits sentence, the component-version rows, the license and link groups, the legal filings and the copyright footer. It is exported on its own because a host that already owns a frame — the desktop settings pane is the standing example — mounts this body directly instead of opening a window; the modal and the pane then render one implementation rather than two that drift.

- Mount it when the surface is already a pane, a drawer or a kiosk overlay and only the *content* is wanted. Mount [AboutModal](./about-modal.md) when the host needs the centred window and its dismissal machinery too.
- The body carries no open state: it paints whatever it is given, and it is the caller's job to decide where it lives and when it goes away.
- For a version chip that merely opens the dialog, see the `footer` band of [StatusBar](./status-bar.md) — this page is the card itself.

## Import

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` ships in the Vue barrel under that name and as `HAboutBody`, together with the `HAbout*` interfaces its arrays take. On the Rust side `AboutBody` is a **`theme::` member**, and that placement is the whole import story: the prelude publishes the props type, and only the props type. Compiling the plausible spellings against this tree:

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`, with the compiler pointing at `AboutModalProps` as the nearest name, because the `rsx!` block resolves through the prelude and the prelude has only `AboutBodyProps`.
- `rsx! { theme::AboutBody { … } }` and `use hikari_components::theme as th;` + `th::AboutBody` → `error: unexpected token` on the `::`: a component block accepts a bare identifier, not a path.
- A `use` written after the blanket `use hikari_components::*;` is shadowed, so no late import repairs either spelling.

What compiles, and what every fence here uses, is the **function call with a fully qualified path**: `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` inside a helper returning a `VNode`, the helper embedded as an `{expr}` child of a real element built with `tairitsu_vdom::VElement`. The `AboutBodyProps` type itself is preluded, so a host that names the type alone does not need the path.

## The identity block

The card always starts with the header: the logo mark — `logoSrc` renders an `img` with `src` and `alt=""`, otherwise a tile holding the first character of `app_name` uppercased, and an empty name leaves the tile bare — then the app name as an `h2` and the version line. The version line is the localized word "Version" plus `version`, and `tagline`, when set and non-empty, joins it behind an `aria-hidden` `·`.

`app_name` and `version` both default to the empty string in the mirror even though Vue marks them required, so a forgetful Rust host gets an empty heading rather than a compile error — pass both. `description` is a second, centered line under the credits block and is independent of the header.

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

`description` alone also opens the credits block even with no credits at all — the gate is `credits.len() > 0 || description is non-empty`, so an empty description string contributes nothing while a non-empty one renders the block on its own.

## Credits, spec rows and links

The credits line is a sentence assembled from parts so a host can phrase and order it per locale: a part is either a literal `text` run or a `name`, and a `name` with an `href` becomes a real link with the part's own `face` while a name without one renders as `.s-about-modal-credit-name` plain text. Parts with neither field are dropped before the line is built, and a line with no surviving part does not render at all.

The spec card is `component_versions`: one row per component, a label plus a value cell. The value cell holds the mono `value` and, when set, a `meta` tone pill; an **empty `value` drops the mono cell**, which is the deliberate shape for a component that has no version to report — the row then reads as the tone-pill label alone. `meta_tone` is `neutral` (default), `positive`, `caution` or `danger`, and it is never inferred from the text.

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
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
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

The two cards build the same sentences from the same parts. The one visible difference is the mirror's: an icon-only link prints the brand name as text (see the deltas below), which is also why the credit names above are plain text rather than chips unless a `face` asks for one.

## Links, filings, backdrop and the mirror's deltas

`licenses` and `links` each render as a chip group when their raw list is non-empty, with the visibility filter applied inside each group: an entry that carries neither a `label` nor an `icon` is dropped, so no invisible-but-focusable anchor with a raw URL as its name can ship. `face` is the presentation — `chip` (default, the ghost tag), `plain` (bare text) or `accent` (bare text in the primary colour) — and the accessible name resolves as `aria_label`, then the label, then the icon's brand name, then the raw `href`.

`footer_links` are the legal filings and have two shapes: `filings_as_chips` renders them as their own `data-slot="filings"` chip group (the desktop direction), while the default renders the bare `.s-about-modal-footer-links` text row (the modal direction). The copyright is unconditional: a muted `Badge` reading `© {year} {holder}`, where the holder is `copyright` or else `app_name`.

**[D]** Where the mirror departs from Vue, deliberately: there is **no brand glyph** — the packed lucide set has no GitHub mark, so an icon-only link shows "GitHub" as its text instead of a mark; `backdrop` is an `Element` (Vue takes a factory) and rides a clipped, pointer-inert sibling layer, `aria-hidden`; the year is computed from `platform::now_timestamp()` through a pure calendar converter instead of `new Date().getFullYear()`; and the visibility/aria/tone rules are exported as pure functions (`about_visible_links`, `about_link_aria_label`, `about_meta_tone`, …) so a host can pre-compute the same decisions. One more asymmetry is worth stating plainly: `children` (the host tail content, Vue's default slot) is an `Option<Element>` in the mirror, appended after the copyright footer.

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

The mirror's icon-only entry prints "GitHub" where Vue would draw the mark; everything else — the two chip faces, the chip group of filings, the copyright holder override — renders identically. `backdrop` is deliberately left out of both cards: it is a decorative subtree and nothing about it is visible in a static snapshot.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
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

### Rust

**Props** — `AboutBody`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- The card leads with an `h2` holding the app name and ends in a `footer` element with the copyright badge; the version line is a `p`. A reader can navigate by heading to the identity rather than having to hear the credits prose first.
- Every link is a real `<a href>` with `target="_blank"` and `rel="noopener noreferrer"`. A labelled link takes its label as the name; an icon-only link takes the explicit `aria_label`, else the icon's brand name; an entry with neither a label nor an icon is filtered out, so there is no focusable target with only a raw URL as its name.
- The `·` before the tagline is `aria-hidden`, so the version line reads as "Version 0.12.3, The island console". The logo `img` carries `alt=""` and the letter tile is decorative text.
- The spec card is `span` markup inside `div` rows — not a table and not a description list — so nothing announces it as a set. A host that needs the version rows introduced as a group should put its own labelled heading above the card instead of relying on the rows.
- When `backdrop` is set it renders `aria-hidden="true"` inside a clipped, pointer-inert layer, so decorative artwork never enters the accessibility tree or the tab order.
- The body itself carries no landmark, role or name: it is content, and whatever wraps it (the dialog, a settings pane) owns the landmark and the accessible name.

## Related components

- [AboutModal](./about-modal.md) — the centred window that mounts this body; it owns the title, the ✕, the overlay press and the width.
