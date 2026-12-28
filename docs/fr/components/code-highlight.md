---
title: Coloration de code
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` est une **carte** de code : un en-tête avec un libellé de langage et un contrôle de copie, une gouttière de numéros de ligne optionnelle, et la source dans un `pre > code` portant une classe `language-<lang>` pour qu'un highlighter externe puisse la décorer. Elle existe dans les deux moitiés de la bibliothèque — `CodeHighlight` en Rust et `HkCodeHighlight` en Vue — comme un seul contrat visuel et comportemental.

C'est une **paire entretenue**, et non un retrait : la même carte des deux côtés, tenue à un seul contrat. La décision de l'utilisateur (2026-12-13, reconfirmée le 2026-12-14) est que les deux moteurs de rendu restent à égalité — *两边要对等* — et les deux moitiés existent désormais. `CodeHighlight` en Rust et `HkCodeHighlight` en Vue rendent depuis **une seule** feuille de style (`HkCodeHighlight.scss`, canonique dans le paquet Vue ; la crate compile son miroir vendored), avec les mêmes noms de classes, les deux mêmes groupes d'en-tête, la même gouttière et le même corps `pre > code`, le même contrôle de copie et les six mêmes jeux de jetons de palette. La carte de code de l'assistant d'inscription de chest est le premier consommateur Vue : elle rend des commandes d'installation d'une ligne (PowerShell / CMD / Bash) et s'appuie sur le contrôle de copie de la carte, en haut à droite. `lagrange` — le générateur de site de documentation qui rendait autrefois chaque carte de code via ce composant Rust — portait sa **propre** copie de la carte dans lagrange #262 et ne dépend plus de cette crate ; cette migration est indépendante de cette paire. Les deux moitiés sont documentées ici, et la section API présente chaque prop face à son homologue.

- Un **diff** n'est pas ce composant : [DiffViewer](./diff-viewer.md) analyse et replie les changements.
- Une session **interactive** est [Terminal](./terminal.md) ; cette carte est du texte statique.
- Le code **entre barrières dans un document rendu** relève de [MarkdownRenderer](./markdown-renderer.md) ; cette carte est le bloc autonome qu'un hôte place lui-même.

## Import

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` est une fonction ordinaire à la racine de la crate, `CodeHighlight(CodeHighlightProps { … })`, et `CodeHighlightProps` est dans le prélude. `CodePalette` est un nom de la racine de la crate qui n'est **pas** dans le prélude — importez-le depuis `hikari_components::*` si vous le nommez. La forme Vue est un composant exporté par le barrel du paquet, et elle prend les mêmes champs à la graphie de Vue : `codeHtml` pour `code_html`, `lineNumbers` pour `line_numbers`, `showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` pour leurs équivalents snake_case, `labelExtra` / `actions` en slots nommés — avec les mêmes valeurs par défaut des deux côtés.

## L'en-tête et ses deux groupes

L'en-tête est facultatif (`show_header`, par défaut `true`). Quand il se rend, le groupe de **gauche** porte le libellé et les marques supplémentaires que l'hôte y a amarrées, et le groupe de **droite** porte d'abord les `actions` de l'hôte, puis le contrôle de copie de la carte — l'ordre d'action d'en-tête de la famille, le contrôle propre à la carte étant le plus près du coin.

Le libellé est `label` s'il est défini, sinon le jeton `language` brut. `language` joue un double rôle : c'est le jeton visible **et** la classe `language-{lang}` sur l'élément `code`, qui est le point d'intégration d'un colorateur externe (Prism, highlight.js) — le composant lui-même ne livre aucun tokeniseur. `label_extra` est l'emplacement après le libellé (badges, une indication `<kbd>`, une puce de nom de fichier).

`show_header: false` ferme **tout** l'en-tête — `actions` et le contrôle de copie appartiennent à l'en-tête et disparaissent avec lui — un hôte qui le désactive doit donc rendre lui-même chaque action dont il a encore besoin.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

Cette carte Rust et sa moitié Vue réunies sont toute la forme par défaut du composant. La carte rendue porte `data-framed="true"`, `data-palette="tokyonight"`, un `.hk-code-highlight-header` avec le libellé `rust` et un bouton `Copy`, une gouttière de trois lignes et un `pre.hk-code-highlight-code > code.language-rust` tenant la source.

La même carte avec `wrap` activé — un exemple vivant par moitié :

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## Source, numéros de ligne et mode encadré

`code` est le texte source ; la gouttière le numérote de 1 à `line_count`, un `div.hk-code-highlight-line-number` par ligne, et la gouttière est entièrement omise avec `line_numbers: false`. `framed` (par défaut `true`) garde la bordure, le rayon et l'ombre propres à la carte ; un panneau embarqué passe `false` pour que la carte extérieure possède le seul cadre. `max_height` pose `max-height` plus `overflow-y: auto` sur la boîte de contenu, ce qui permet à un long fichier de rester dans une boîte de dialogue. `wrap` (par défaut `false`) passe au retour à la ligne : la règle `.hk-code-highlight-wrap` de la feuille donne au code `white-space: pre-wrap` et `overflow-wrap: anywhere`, si bien qu'une commande d'installation d'une ligne de plusieurs centaines de caractères reste lisible au lieu de déborder au-delà du bord droit de la colonne de code — exactement la forme des commandes de l'assistant chest.

`code_html` est l'échappatoire pour un hôte qui a déjà coloré : le **balisage source** déjà coloré gagne sur `code` et est injecté comme HTML. Cela existe parce qu'un colorateur côté serveur (une chaîne syntect dans un moteur de rendu de documentation) ne peut pas confier du texte brut à cette carte sans jeter ses spans — le travail de la carte est l'habillage, et le balisage des jetons appartient à qui sait le produire. Balisage de confiance uniquement : il est injecté sans échappement.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

La seconde carte montre tous les emplacements d'en-tête d'un coup : le libellé est le nom de fichier `src/main.rs` (qui l'emporte sur le jeton `rs`), la note « readonly » chevauche dans `label_extra`, le bouton « Raw » de l'hôte siège **avant** le contrôle de copie dans le groupe de droite, le contenu est plafonné à `12rem` avec son propre défilement, et `palette: CodePalette::GithubLight` bascule l'attribut `data-palette` sur `github-light`. Le `language` atteint toujours l'élément `code` en `language-rs` bien que le libellé visible ne le montre plus — les deux rôles sont indépendants.

## Palette, copie et un retour honnête

`palette` choisit l'un de six jeux de jetons autonomes — `TokyoNight` (par défaut), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` —, chacun publié comme valeur de `data-palette` et donc comme jeu explicite de variables CSS. La racine de la carte **rendue** porte toujours le jeu par défaut (le composant émet `data-palette`, et les règles de jetons s'appuient sur cet attribut), si bien que n'en choisir aucun peint quand même des jetons lisibles ; les six jeux sont livrés comme contenu pour qu'un hôte Rust n'ait pas besoin de fournisseur de thème. **Chaque règle de la feuille de la carte est portée sous `.hk-code-highlight`**, y compris la correspondance jetons→variables pour les vocabulaires Prism (`.token-*`) et syntect (`.comment`, `.keyword`, …) : la feuille est enregistrée dans le bundle de l'hôte par `register_all()`, et des sélecteurs nus comme `.label` / `.tag` / `.number` repeindraient le document de l'hôte lui-même. Un hôte qui ne rend jamais de carte n'obtient ni règles ni propriétés personnalisées `:root`. (La voie indépendante du code entre barrières côté Vue, [MarkdownRenderer](./markdown-renderer.md), colore via un `hljs` global fourni par l'hôte ; les deux ne partagent aucun vocabulaire de palette.)

`copyable` (`true` par défaut) ajoute le contrôle de copie ; `copy_as_icon` (`false` par défaut) le rend comme l'`IconButton` standard de la famille au lieu d'un bouton textuel, et `copy_icon_size` choisit le barreau de cette icône. Le libellé du contrôle de copie lui-même lit `components.hk.code.copy`, et son résultat `components.hk.code.copyOk` / `components.hk.code.copyFailed` (l'orthographe du catalogue de composants de la crate ; un hôte fournit les traductions via son propre bundle). La **face du contrôle est constante** — elle ne bascule jamais sur « Copied », et il n'y a pas de minuteur de réinitialisation — et le résultat réel de l'écriture est poussé dans le magasin de notifications propre à la crate sous `components.hk.code.copyOk` / `components.hk.code.copyFailed` : un hôte qui rend le `ToastComponent` de la famille voit « Copied » ou « Copy failed », et un hôte qui n'en a pas n'entend rien du tout. Le clic est silencieux et le bouton ne ment jamais.

Côté Vue, les deux mêmes visages : le bouton texte, et — avec `copyAsIcon` — le `HkIconButton` ghost de la famille portant le glyphe de copie, dimensionné par `copyIconSize`. Son nom accessible et son infobulle viennent de clés existantes du catalogue (`hikari::protocol.copy` pour le bouton texte, `hikari::clipboard.clickToCopy` pour la face icône), et l'écriture passe par `useClipboardWithToast(useToast())` : le résultat est le toast partagé de la famille (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`) et non une surface locale. Le visage y reste constant lui aussi : aucun basculement vers « Copied », aucun minuteur de remise à zéro.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibilité

- Le contrôle de copie est un vrai `<button>` avec `aria-label` et `title` issus de la même clé i18n (`components.hk.code.copy`), si bien que l'infobulle et le nom accessible s'accordent, et le mot visible « Copy » est un enfant du bouton plutôt que son seul nom. La variante à icône garde les deux mêmes attributs et cache son glyphe.
- Le libellé d'en-tête est un `<div>` ordinaire, pas un titre : une carte de code n'ajoute aucune entrée au plan. Une page qui a besoin du bloc dans son plan l'enveloppe dans une `SectionCard` titrée.
- Les numéros de ligne sont des `<div>` avec les chiffres en texte et sans rôle ; un lecteur d'écran lit la gouttière comme des nombres entrelacés avec le code, et c'est pourquoi `line_numbers: false` vaut la peine dans un document rendu où les nombres sont du bruit.
- `code_html` est injecté comme HTML de confiance et n'est **pas** assaini — tout ce qu'un hôte passe devient une partie du DOM, attributs compris. Passez du balisage que vous avez produit, jamais de la saisie utilisateur.
- Le résultat de la copie n'est annoncé que par le magasin de notifications : un hôte sans `ToastComponent` ne donne à un utilisateur de lecteur d'écran aucun retour d'une copie réussie ou échouée, et la face constante du bouton n'en donne aucun visuel non plus. Poussez votre propre annonce si cela compte.
- Il n'y a ni piège de clavier ni gestion du focus : les seules étapes sont les `actions` de l'hôte et le contrôle de copie, dans l'ordre de rendu.
- Côté Vue, la face icône est un vrai `<button>` dont `aria-label` et `title` viennent de `hikari::clipboard.clickToCopy` ; le glyphe vit dans la boîte d'icône du bouton et ne porte aucun nom accessible propre.

## Composants liés

- [Terminal](./terminal.md) — la surface vivante, dans laquelle on tape ; la destination naturelle d'un bloc de code qui cesse d'être statique.
- [MarkdownRenderer](./markdown-renderer.md) — la voie du code entre barrières à l'intérieur des documents rendus.
