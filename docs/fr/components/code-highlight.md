---
title: Coloration syntaxique
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight Coloration syntaxique

`CodeHighlight` est une **carte** de code : un en-tête avec un libellé de langage et un contrôle de copie, une gouttière de numéros de ligne facultative, et la source dans un `pre > code` portant une classe `language-<lang>` pour qu'un colorateur externe puisse la décorer. C'est le rendu côté Rust d'un bloc de code, né dans la famille documentation et éditeur avant l'existence des pages de composants.

Cette page documente une **surface de migration héritée**. Il n'y a pas de `HkCodeHighlight` dans `packages/vue/src` et aucun jumeau Vue du tout : le moteur de rendu Vue du code, ce sont les blocs barrières de `HkMarkdownRenderer` (la coloration passant par l'infrastructure paresseuse `useHighlight`) et `HkToolBlock`, dont aucun ne mire l'habillage de cette carte. Le composant Rust est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour que son remplacement éventuel dispose d'un contrat explicite à partir duquel migrer ; **considérez sa forme comme figée, et non comme le patron maison des nouvelles interfaces de code.**

- Quand le remplacement par barre d'onglets est arrivé, la direction est l'inverse : [Terminal](./terminal.md) et le moteur de rendu Markdown possèdent les surfaces *vivantes*, et un hôte qui a besoin d'une carte de code aujourd'hui la bâtit à partir de `SectionCard` + `MarkdownRenderer` plutôt que de livrer ce composant à un nouvel endroit.
- Un **diff** n'est pas ce composant : [DiffViewer](./diff-viewer.md) analyse et replie les changements.
- Une session **interactive** est [Terminal](./terminal.md) ; cette carte est du texte statique.

## Importation

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` est une fonction ordinaire à la racine de la crate, `CodeHighlight(CodeHighlightProps { … })`, et `CodeHighlightProps` est dans le prelude. `CodePalette` est un nom de racine de crate qui n'est **pas** dans le prelude — importez-le depuis `hikari_components::*` si vous le nommez. Il n'y a pas d'importation TSX sur cette page parce qu'il n'y a rien à importer côté Vue.

## L'en-tête et ses deux groupes

L'en-tête est facultatif (`show_header`, `true` par défaut). Quand il se rend, le groupe de **gauche** tient le libellé et toute marque supplémentaire que l'hôte y a amarrée, et le groupe de **droite** tient d'abord les `actions` de l'hôte, puis le contrôle de copie propre à la carte — l'ordre des actions d'en-tête de la famille, le contrôle propre à la carte étant le plus proche du coin.

Le libellé est `label` s'il est posé et le jeton `language` brut sinon. `language` fait double emploi : c'est le jeton visible **et** la classe `language-{lang}` sur l'élément `code`, qui est le point d'intégration d'un colorateur externe (Prism, highlight.js) — le composant lui-même ne livre aucun tokeniseur. `label_extra` est le slot après le libellé (pastilles, une indication `<kbd>`, une puce de nom de fichier).

`show_header: false` ferme **tout** l'en-tête — `actions` et le contrôle de copie sont limités à l'en-tête et disparaissent avec lui — si bien qu'un hôte qui le désactive doit rendre chaque action dont il a encore besoin.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

Cette carte à barrière unique est toute la forme par défaut du composant, et la barrière est unique à dessein : **il n'y a pas de pendant Vue à apparier**, et écrire un faux jumeau TSX serait la seule chose qu'une page héritée ne doit pas faire. La carte rendue porte `data-framed="true"`, `data-palette="tokyonight"`, un `.hk-code-highlight-header` avec le libellé `rust` et un bouton `Copy`, une gouttière de trois lignes et un `pre.hk-code-highlight-code > code.language-rust` contenant la source.

## Source, numéros de ligne et mode encadré

`code` est le texte source ; la gouttière le numérote de 1 à `line_count`, une `div.hk-code-highlight-line-number` par ligne, et la gouttière est entièrement sautée avec `line_numbers: false`. `framed` (`true` par défaut) garde la bordure, le rayon et l'ombre propres à la carte ; un volet intégré passe `false` pour que la carte extérieure possède le seul cadre. `max_height` pose un `max-height` plus `overflow-y: auto` sur la boîte de contenu, ce qui garde un long fichier dans un dialogue.

`code_html` est la soupape d'échappement pour un hôte qui a déjà coloré : un **balisage source** déjà coloré l'emporte sur `code` et est injecté comme HTML. Cela existe parce qu'un colorateur côté serveur (un pipeline syntect dans un moteur de rendu de documentation) ne peut pas confier à cette carte du texte nu sans perdre ses spans — le travail de la carte est l'habillage, et le balisage de jetons appartient à qui peut le produire. Balisage de confiance uniquement : il est injecté sans échappement.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

La seconde carte montre tous les slots d'en-tête à la fois : le libellé est le nom de fichier `src/main.rs` (qui supplante le jeton `rs`), la note « readonly » voyage dans `label_extra`, le bouton « Raw » de l'hôte se place **avant** le contrôle de copie dans le groupe de droite, le contenu est plafonné à `12rem` avec son propre défilement, et `palette: CodePalette::GithubLight` bascule l'attribut `data-palette` sur `github-light`. Le `language` atteint encore l'élément `code` comme `language-rs` même si le libellé visible ne l'affiche plus — les deux rôles sont indépendants.

## Palette, copie et un retour honnête

`palette` choisit l'un de six jeux de jetons autonomes — `TokyoNight` (par défaut), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` — chacun publié comme valeur de `data-palette` et donc comme jeu explicite de variables CSS. N'en choisir aucun laisse `data-palette` à sa valeur par défaut et la carte n'invente pas de CSS de palette, ce qui est délibéré : contrairement au `HkToolBlock` côté Vue (qui lit la famille `--code-*` du thème hôte), cette carte livre ses palettes comme contenu pour qu'un hôte Rust obtienne un bloc de code lisible sans fournisseur de thème.

`copyable` (`true` par défaut) ajoute le contrôle de copie ; `copy_as_icon` (`false` par défaut) le rend comme l'`IconButton` standard de la famille au lieu d'un bouton textuel. Les deux lisent la même clé `hikari.code.copy`. La **face du contrôle est constante** — elle ne bascule jamais sur « Copied », et il n'y a pas de minuteur de réinitialisation — et le résultat réel de l'écriture est poussé dans le magasin de notifications propre à la crate : un hôte qui rend le `ToastComponent` de la famille voit « Copied » ou « Copy failed », et un hôte qui n'en a pas n'entend rien du tout. Le clic est silencieux et le bouton ne ment jamais.

<!-- api:start -->
## API

### Rust

**Propriétés** — `CodeHighlight`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibilité

- Le contrôle de copie est un vrai `<button>` avec `aria-label` et `title` issus de la même clé i18n (`hikari.code.copy`), si bien que l'infobulle et le nom accessible s'accordent, et le mot visible « Copy » est un enfant du bouton plutôt que son seul nom. La variante à icône garde les deux mêmes attributs et cache son glyphe.
- Le libellé d'en-tête est un `<div>` ordinaire, pas un titre : une carte de code n'ajoute aucune entrée au plan. Une page qui a besoin du bloc dans son plan l'enveloppe dans une `SectionCard` titrée.
- Les numéros de ligne sont des `<div>` avec les chiffres en texte et sans rôle ; un lecteur d'écran lit la gouttière comme des nombres entrelacés avec le code, et c'est pourquoi `line_numbers: false` vaut la peine dans un document rendu où les nombres sont du bruit.
- `code_html` est injecté comme HTML de confiance et n'est **pas** assaini — tout ce qu'un hôte passe devient une partie du DOM, attributs compris. Passez du balisage que vous avez produit, jamais de la saisie utilisateur.
- Le résultat de la copie n'est annoncé que par le magasin de notifications : un hôte sans `ToastComponent` ne donne à un utilisateur de lecteur d'écran aucun retour d'une copie réussie ou échouée, et la face constante du bouton n'en donne aucun visuel non plus. Poussez votre propre annonce si cela compte.
- Il n'y a ni piège de clavier ni gestion du focus : les seules étapes sont les `actions` de l'hôte et le contrôle de copie, dans l'ordre de rendu.

## Composants associés

- [Terminal](./terminal.md) — la surface vivante dans laquelle on tape ; la destination naturelle d'un bloc de code qui cesse d'être statique.
