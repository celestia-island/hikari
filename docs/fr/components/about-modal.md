---
title: Dialogue À propos
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal Dialogue À propos

`HkAboutModal` est la fenêtre de version / « About this build » de la bibliothèque : un dialogue centré de 30 rem dont tout le contenu est la carte de marque — une tuile ou une image de logo, le nom et la version de l'application, la phrase de crédits, une carte de spécifications des versions de composants, des lignes de licence et de lien de site, les enregistrements légaux et la ligne de copyright. Cette carte est `AboutBody`, et le dialogue n'est rien de plus qu'un [Modal](./modal.md) qui la monte, si bien que le dialogue À propos et le volet de réglages du bureau rendent un seul corps au lieu de deux copies qui dérivent.

- Recourez-y depuis la ligne « About » d'un menu, une puce de version en pied de page, ou le bouton d'aide que toute console finit par avoir. La surface est en lecture seule : pas de formulaire, une seule issue.
- Composez `AboutBody` directement quand l'hôte possède déjà un cadre — un volet de réglages, une surcouche de borne, un tiroir. L'habillage de fenêtre, les chemins de fermeture et la largeur appartiennent tous à [Modal](./modal.md) ; cette page documente les props propres au dialogue et le contrat de la carte.
- Une puce de version qui ouvre cette fenêtre n'est pas ce composant : c'est un bouton dans un en-tête ou une bande, par exemple la cellule de version de [StatusBar](./status-bar.md).

## Importation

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

`HkAboutModal` est dans le barillet Vue sous son nom complet et sous l'alias `HAboutModal`. Le miroir Rust est un membre `theme::` : il n'est ni à la racine de la crate ni dans le prelude, et le vérificateur de barrières le fige assez durement pour que cela vaille d'être écrit. En compilant les trois graphies évidentes contre cet arbre :

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`, avec la note que le nom le plus proche est `AboutModalProps`. `rsx!` résout les blocs de composant par l'ensemble de props du prelude, et seul le type `*Props` y est préchargé.
- `rsx! { theme::AboutModal { … } }`, et `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token` pointant le `::`. Un bloc de composant prend un **identifiant** nu, jamais un chemin.
- Un `use hikari_components::theme::AboutBody;` (ou `AboutModal`) tardif ne peut pas non plus chasser le prelude : chaque exemple commence par le `use hikari_components::*;` général, la macro `rsx!` consulte toujours l'ensemble de props du prelude, et un second `use` du même nom de feuille est masqué par lui.

La graphie de barrière est donc l'appel de fonction avec le chemin complet — `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })` — dans une fonction d'aide qui renvoie un `VNode`, avec `tairitsu_vdom::VElement` bâtissant toute enveloppe et l'aide intégrée comme enfant `{expr}` d'un vrai élément. `AboutModalProps` est bien dans le prelude, si bien que la forme simple `AboutModalProps { … }` est disponible ; c'est nommer le composant qui demande le chemin.

## Fermé par défaut, et ce que signifie fermer

`open` est un drapeau contrôlé dont le défaut est `false`, et un dialogue fermé renvoie un vnode vide — un hôte le monte une fois et bascule le drapeau. Rien dedans ne gère sa propre visibilité et il n'y a pas de `show()` impératif.

Le seul canal de sortie est `on_open_change` : le ✕ de la barre de titre et une pression sur la surcouche l'appellent tous deux avec `false`, et l'hôte réécrit `open`. Rien dans le corps n'émet quoi que ce soit, et chaque lien de la carte s'ouvre dans un nouvel onglet (`target="_blank"`, `rel="noopener noreferrer"`) plutôt que de faire naviguer la fenêtre — si bien que lire un lien ne ferme jamais la carte par accident. Échap et la pression sur la surcouche appartiennent au `Modal` miré ; voir [Modal](./modal.md) pour le contrat complet de fermeture et de focus.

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

La carte ci-dessus est l'état au repos — `open` non posé, donc le fragment est vide et la page est la seule chose à l'écran. La carte Rust qui suit passe `open: true` et montre ce que l'hôte rend après avoir réécrit le drapeau.

## Identité, crédits et la carte de spécifications

L'en-tête est fixe et ordonné : la marque de logo (`logoSrc` comme `img` avec `alt=""`, sinon une tuile avec la première lettre du nom de l'application en majuscule), le nom de l'application en `h2`, puis la ligne de version construite à partir du mot localisé « Version » plus `version`. `tagline` rejoint cette ligne après un séparateur `·` en `aria-hidden`.

Le bloc de crédits s'ouvre quand `credits` n'est pas vide ou que `description` n'est pas vide, et se ferme sinon. Un crédit est soit une suite `text` littérale, soit un `name` ; un `name` avec `href` est un vrai lien, un nom sans `href` est un simple span `.s-about-modal-credit-name`, et une partie sans ni l'un ni l'autre est écartée. La carte de spécifications est une ligne libellé / valeur par composant : `value` se rend dans la cellule monospace, `meta` est une pastille de teinte séparée, et une **`value` vide écarte entièrement la cellule monospace** — c'est ainsi qu'un composant qui n'a rien à rapporter se lit comme un simple libellé `danger` rouge au lieu d'une chaîne de version `unknown`.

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
Les deux branches du contrat de ligne sont visibles là : une version avec une pastille d'environnement positive, et un moteur non câblé dont la valeur vide retire la cellule monospace. La teinte est une valeur contrôlée (`meta_tone`), jamais déduite du texte — un hôte qui passe le mot `"unknown"` obtient ce mot dans la face monospace au lieu de la forme libellé seul.

## Liens, enregistrements et les écarts du cadre

Les licences et les liens externes partagent un seul moteur de rendu. Chaque liste non vide devient un groupe de puces (`data-slot="licenses"` / `"links"`), une entrée sans `label` ni `icon` est filtrée — le filtre existe précisément pour qu'aucune ancre invisible mais focalisable dont le seul nom est une URL brute ne puisse partir — et `face` choisit la présentation : `chip` (l'étiquette ghost par défaut), `plain` (texte nu), ou `accent` (texte nu dans la couleur primaire). Le nom accessible se résout dans un ordre unique : `aria_label` explicite, puis le libellé, puis le nom de marque d'une entrée à icône seule, puis le `href` brut.

`filings_as_chips` sort les liens légaux (`footer_links`) de la ligne de texte de pied nue vers leur propre groupe de puces `data-slot="filings"` ; la direction constante de la surface bureau, ce sont les puces, et le défaut du dialogue modal est la ligne nue. Le pied de copyright se rend toujours comme un `Badge` atténué lisant `© {year} {holder}`, où le détenteur retombe sur le nom de l'application.

**[D]** Quatre différences entre le dialogue Vue et le miroir Rust, toutes délibérées :

- **Pas de glyphe de marque.** Le jeu lucide embarqué n'a pas la marque GitHub, donc l'icône de tête n'est jamais rendue et `s-about-modal-link-has-icon` n'est jamais émis. Un lien à icône seule serait alors invisible mais focalisable, donc le miroir imprime le *nom* de marque (« GitHub ») comme texte visible — la même chaîne que Vue utilise comme nom accessible.
- **`backdrop` est un `Element`, pas une fabrique.** Vue prend un `() => unknown` pour que la couche puisse rebâtir un sous-arbre vivant ; le miroir prend le sous-arbre lui-même et ne possède toujours que le rognage et l'inertie au pointeur.
- **L'année passe par l'horloge.** Vue lit `new Date().getFullYear()` ; le miroir fait passer `platform::now_timestamp()` par un convertisseur de calendrier civil pur, si bien que la valeur est déterministe sous test et toujours vivante dans le navigateur.
- **Le repli de titre est le paquet i18n.** Le miroir lit `components.hk.aboutModal.title` par `hikari-i18n` plutôt que par le contexte de Vue ; le cadre lui-même est le `Modal` miré, et c'est pourquoi `content_class`, les slots d'en-tête et le slot de matière au niveau de la fenêtre sont absents ici.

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

L'entrée à icône seule imprime « GitHub » comme texte de lien (l'écart du miroir ci-dessus) tout en portant `aria-label="Project home"` ; les entrées libellées gardent leur propre texte comme nom accessible, exactement comme Vue les résout. Les enregistrements apparaissent comme un groupe de puces `filings` parce que `filings_as_chips` est posé, et la ligne de crédits se lit comme une phrase parce que la suite `text` et les noms se concatènent.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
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

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propriétés** — `AboutModal`

| Propriété | Type | Défaut | Description |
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

## Accessibilité

- La fenêtre est le `Modal` miré : `role="dialog"`, `aria-modal="true"`, et un `aria-label` pris du titre (`title`, ou le repli localisé « About »). Un dialogue sans titre n'a donc aucun nom accessible — gardez le repli ou passez-en un.
- La carte commence par un `h2` portant le nom de l'application, et le copyright la clôt dans un élément `footer` contenant une pastille. Un lecteur d'écran peut sauter au titre au lieu de devoir parcourir la prose de crédits.
- Chaque lien est un vrai `<a href>` avec `target="_blank"` et `rel="noopener noreferrer"`. Un lien libellé est nommé par son libellé ; un lien à icône seule prend l'`aria_label` explicite, sinon le nom de marque ; une entrée sans libellé ni icône est retirée avant le rendu, si bien qu'il n'y a jamais de cible anonyme focalisable.
- La carte de spécifications est du balisage de lignes (`span`), pas un tableau ni une liste de définitions, donc rien ne l'annonce comme un groupe. Un hôte qui a besoin que les versions soient introduites comme un ensemble devrait placer son propre titre légendé au-dessus du contenu de la fenêtre.
- Le séparateur de `tagline` est en `aria-hidden`, si bien que la ligne de version se lit « Version 0.12.3, The island console » au lieu d'épeler le point ; l'`img` du logo porte `alt=""`, et le repli par lettre est du texte de corps sans libellé.
- Le cadre miré livre `role`, `aria-modal` et `tabindex="-1"` mais **aucun piège de focus et aucune restauration du focus** : un hôte Rust place le focus à l'ouverture de la fenêtre et le rend à son déclencheur quand `on_open_change(false)` se déclenche.

## Composants associés

- [Modal](./modal.md) — la fenêtre que ce dialogue enveloppe, et le propriétaire de la largeur, du ✕, de la pression sur la surcouche, d'Échap et de la machinerie de focus à laquelle le dialogue délègue.
