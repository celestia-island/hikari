---
title: Corps À propos
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody Corps À propos

`HkAboutBody` est la carte d'identité de marque à l'intérieur de [AboutModal](./about-modal.md) : la marque du logo, le nom de l'application et la ligne de version, la phrase de crédits, les lignes de version de composants, les groupes de licences et de liens, les mentions légales et le pied de copyright. Il est exporté à part parce qu'un hôte qui possède déjà un cadre — le volet de réglages du bureau en est l'exemple permanent — monte ce corps directement au lieu d'ouvrir une fenêtre ; le dialogue modal et le volet rendent alors une implémentation plutôt que deux qui dérivent.

- Montez-le quand la surface est déjà un volet, un tiroir ou une surcouche de borne, et que seul le *contenu* est voulu. Montez [AboutModal](./about-modal.md) quand l'hôte a aussi besoin de la fenêtre centrée et de sa machinerie de fermeture.
- Le corps ne porte aucun état d'ouverture : il peint ce qu'on lui donne, et c'est à l'appelant de décider où il vit et quand il disparaît.
- Pour une puce de version qui se contente d'ouvrir le dialogue, voir la bande `footer` de [StatusBar](./status-bar.md) — cette page est la carte elle-même.

## Importation

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` est livré dans le barillet Vue sous ce nom et sous `HAboutBody`, avec les interfaces `HAbout*` que prennent ses tableaux. Côté Rust, `AboutBody` est un **membre de `theme::`**, et ce placement est toute l'histoire de l'importation : le prelude publie le type de props, et seulement le type de props. Compilation des graphies plausibles contre cet arbre :

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`, le compilateur pointant `AboutModalProps` comme nom le plus proche, parce que le bloc `rsx!` se résout par le prelude et que le prelude n'a que `AboutBodyProps`.
- `rsx! { theme::AboutBody { … } }` et `use hikari_components::theme as th;` + `th::AboutBody` → `error: unexpected token` sur le `::` : un bloc de composant accepte un identifiant nu, pas un chemin.
- Un `use` écrit après le `use hikari_components::*;` global est masqué, donc aucun import tardif ne répare l'une ou l'autre graphie.

Ce qui compile, et ce qu'utilise chaque barrière ici, c'est **l'appel de fonction avec chemin pleinement qualifié** : `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` dans une aide renvoyant un `VNode`, l'aide embarquée comme enfant `{expr}` d'un vrai élément bâti avec `tairitsu_vdom::VElement`. Le type `AboutBodyProps` lui-même est préludé, donc un hôte qui ne nomme que le type n'a pas besoin du chemin.

## Le bloc d'identité

La carte commence toujours par l'en-tête : la marque du logo — `logoSrc` rend une `img` avec `src` et `alt=""`, sinon une tuile tenant le premier caractère d'`app_name` mis en capitale, et un nom vide laisse la tuile nue — puis le nom de l'application en `h2` et la ligne de version. La ligne de version est le mot localisé « Version » plus `version`, et `tagline`, quand il est posé et non vide, la rejoint derrière un `·` `aria-hidden`.

`app_name` et `version` valent tous deux la chaîne vide par défaut dans le miroir alors que Vue les marque obligatoires, si bien qu'un hôte Rust distrait obtient un titre vide plutôt qu'une erreur de compilation — passez les deux. `description` est une seconde ligne centrée sous le bloc de crédits et est indépendante de l'en-tête.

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

`description` seul ouvre aussi le bloc de crédits même sans aucun crédit — la barrière est `credits.len() > 0 || description is non-empty`, donc une chaîne `description` vide n'apporte rien tandis qu'une non vide rend le bloc à elle seule.

## Crédits, lignes de spécification et liens

La ligne de crédits est une phrase assemblée de parties, pour qu'un hôte puisse la formuler et l'ordonner par locale : une partie est soit une suite de `text` littéral, soit un `name`, et un `name` avec un `href` devient un vrai lien avec la `face` propre à la partie, tandis qu'un nom sans `href` se rend comme texte simple `.s-about-modal-credit-name`. Les parties sans aucun des deux champs sont écartées avant la construction de la ligne, et une ligne dont aucune partie ne survit ne se rend pas du tout.

La carte de spécification est `component_versions` : une ligne par composant, un libellé plus une cellule de valeur. La cellule de valeur tient la `value` monospace et, quand il est posé, une pastille de teinte `meta` ; une **`value` vide supprime la cellule monospace**, ce qui est la forme voulue pour un composant qui n'a aucune version à rapporter — la ligne se lit alors comme le seul libellé de la pastille de teinte. `meta_tone` vaut `neutral` (par défaut), `positive`, `caution` ou `danger`, et il n'est jamais déduit du texte.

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

Les deux cartes bâtissent les mêmes phrases à partir des mêmes parties. La seule différence visible est celle du miroir : un lien à icône seule imprime le nom de la marque en texte (voir les écarts ci-dessous), ce qui est aussi pourquoi les noms de crédit ci-dessus sont du texte simple plutôt que des puces, sauf si une `face` en demande une.

## Liens, mentions légales, arrière-plan et les écarts du miroir

`licenses` et `links` se rendent chacun comme un groupe de puces quand leur liste brute n'est pas vide, le filtre de visibilité s'appliquant à l'intérieur de chaque groupe : une entrée qui ne porte ni `label` ni `icon` est écartée, si bien qu'aucune ancre invisible mais focalisable avec une URL brute comme nom ne peut être livrée. `face` est la présentation — `chip` (par défaut, l'étiquette ghost), `plain` (texte nu) ou `accent` (texte nu dans la couleur primaire) — et le nom accessible se résout comme `aria_label`, puis le libellé, puis le nom de marque de l'icône, puis le `href` brut.

`footer_links` sont les mentions légales et ont deux formes : `filings_as_chips` les rend comme leur propre groupe de puces `data-slot="filings"` (la direction bureau), tandis que le défaut rend la rangée de texte nue `.s-about-modal-footer-links` (la direction dialogue modal). Le copyright est inconditionnel : une `Badge` atténuée lisant `© {year} {holder}`, où le titulaire est `copyright` ou sinon `app_name`.

**[D]** Là où le miroir s'écarte de Vue, délibérément : il n'y a **aucun glyphe de marque** — l'ensemble lucide empaqueté n'a pas de marque GitHub, donc un lien à icône seule montre « GitHub » comme texte au lieu d'une marque ; `backdrop` est un `Element` (Vue prend une fabrique) et repose sur une couche sœur rognée et inerte au pointeur, `aria-hidden` ; l'année est calculée depuis `platform::now_timestamp()` par un convertisseur calendaire pur au lieu de `new Date().getFullYear()` ; et les règles de visibilité, d'ARIA et de teinte sont exportées comme fonctions pures (`about_visible_links`, `about_link_aria_label`, `about_meta_tone`, …) pour qu'un hôte puisse précalculer les mêmes décisions. Une asymétrie de plus vaut d'être dite franchement : `children` (le contenu de queue de l'hôte, le slot par défaut de Vue) est un `Option<Element>` dans le miroir, ajouté après le pied de copyright.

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

L'entrée à icône seule du miroir imprime « GitHub » là où Vue dessinerait la marque ; tout le reste — les deux faces de puce, le groupe de puces des mentions, la surcharge du titulaire de copyright — se rend identiquement. `backdrop` est délibérément omis des deux cartes : c'est un sous-arbre décoratif et rien de lui n'est visible dans une capture statique.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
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

**Propriétés** — `AboutBody`

| Propriété | Type | Défaut | Description |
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

## Accessibilité

- La carte ouvre sur un `h2` tenant le nom de l'application et se termine par un élément `footer` avec la pastille de copyright ; la ligne de version est un `p`. Un lecteur peut naviguer par titre vers l'identité au lieu d'avoir à entendre d'abord la prose des crédits.
- Chaque lien est un vrai `<a href>` avec `target="_blank"` et `rel="noopener noreferrer"`. Un lien libellé prend son libellé comme nom ; un lien à icône seule prend l'`aria_label` explicite, sinon le nom de marque de l'icône ; une entrée sans libellé ni icône est filtrée, donc il n'y a aucune cible focalisable dont le seul nom soit une URL brute.
- Le `·` avant la tagline est `aria-hidden`, si bien que la ligne de version se lit « Version 0.12.3, The island console ». L'`img` du logo porte `alt=""` et la tuile à lettre est du texte décoratif.
- La carte de spécification est du balisage `span` dans des lignes `div` — ni un tableau ni une liste de description — donc rien ne l'annonce comme un ensemble. Un hôte qui a besoin que les lignes de version soient introduites comme un groupe devrait poser son propre titre libellé au-dessus de la carte au lieu de compter sur les lignes.
- Quand `backdrop` est posé, il se rend `aria-hidden="true"` dans une couche rognée et inerte au pointeur, si bien qu'une illustration décorative n'entre jamais dans l'arbre d'accessibilité ni dans l'ordre de tabulation.
- Le corps lui-même ne porte ni repère, ni rôle, ni nom : c'est du contenu, et ce qui l'enveloppe (le dialogue, un volet de réglages) possède le repère et le nom accessible.

## Composants associés

- [AboutModal](./about-modal.md) — la fenêtre centrée qui monte ce corps ; elle possède le titre, le ✕, la pression sur la surcouche et la largeur.
