---
title: Éditeur Markdown (Rust)
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust) Éditeur Markdown (Rust)

`MarkdownEditor` est un composant natif de la crate Rust (l'original d'avant le miroir) : l'éditeur Markdown plus ancien de la crate Rust — un conteneur bordé avec une barre d'outils facultative, un sélecteur de mode (Édition / Aperçu / Double) et un moteur de rendu simplifié. Il garde les pages Rust existantes compilables, et il n'appartient au composite markdown-editor que par son nom.

Ce n'est **pas** un miroir de [MarkdownEditor](./markdown-editor.md). Le `HkMarkdownEditor` Vue est un composant différent avec une anatomie différente : un éditeur à deux volets dont les actions de barre d'outils sont de purs transformateurs de la sélection courante, un aperçu en direct par [MarkdownRenderer](./markdown-renderer.md), un contrôle de vue à trois voies, et un canal de rapport de dépôt d'images. Rien dans ce fichier n'est partagé avec lui.

### Quand l'utiliser

- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme ; pour du nouveau travail, utilisez le [MarkdownEditor](./markdown-editor.md) Vue.
- Il n'y a pas de côté Vue : `packages/vue/src/index.ts` n'exporte aucun `MarkdownEditor`, seulement `HkMarkdownEditor`.
- Son frère réservé à Rust, à coquille similaire, est [RichTextEditor](./rich-text-editor.md), qui a encore moins de comportement.

## Importation

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

Le composant se trouve dans `hikari_components::production` et est réexporté à la racine de la crate, donc les deux lignes ordinaires suffisent — c'est la rare page de la famille thème sans problème de portée. Chacun est une fonction ordinaire qui prend ses props directement : `MarkdownEditor(MarkdownEditorProps { … })`. Chaque champ a un défaut, donc dans `rsx!` chaque prop peut être omise ; un hôte qui construit `MarkdownEditorProps` à la main devrait l'importer depuis `hikari_components::production` comme le font les tests de la crate.

`mode` et `size` n'ont pas d'attribut `#[default(...)]` dans la déclaration de props, si bien que la macro `#[define_props]` les remplit depuis le `Default` propre à l'énumération — `Edit` et `Medium` — exactement comme les champs qui portent un attribut. Chaque champ de la structure a donc un défaut et `MarkdownEditorProps::default()` est toujours valide.

## La barre d'outils et le moteur de rendu simplifié

Avec `toolbar: true` (par défaut), le composant rend une rangée de neuf boutons de format plus un séparateur et trois boutons de mode. Les boutons de format sont Gras, Italique, Titre, Bloc de code, Lien, Image, Liste, Liste numérotée et Citation ; les boutons de mode sont Édition, Aperçu et Double, et l'actif porte une classe supplémentaire.

`[D]` Chaque bouton de format enveloppe **toute la valeur courante**, pas la sélection courante : presser Gras sur `abc` donne `**abc**`, Lien donne `[abc](url)`, Bloc de code enveloppe tout le texte dans un bloc à barrière. La sémantique de sélection de l'éditeur Vue ne s'applique pas ici, et c'est un défaut par rapport au standard de la famille plutôt qu'un choix de conception — les boutons se lisent comme des actions sur la sélection et se comportent comme des actions sur tout le document.

L'aperçu est `render_markdown_simple`, une passe de remplacement de chaînes, pas un analyseur markdown. Il échappe `<`, `>` et `&` ; il transforme `\n# ` en titres ; il convertit `render_markdown_simple``<``>``&``\n# ``**``*`` `` into `` / `` / `` with a blind replacement, and finally turns every newline into ``. The escaping runs first and the replacements after, so the emitted tags survive, but the result is unbalanced markup for any realistic document — a single `` produces an orphan `, avec un remplacement aveugle, puis il transforme chaque saut de ligne en `<br>`. L'échappement passe d'abord et les remplacements ensuite, si bien que les balises émises survivent, mais le résultat est du balisage déséquilibré pour tout document réaliste — un seul `**` produit un `<strong>` orphelin. Traitez l'aperçu comme illustratif seulement.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## Modes, dimensionnement et surcharge de hauteur

`mode` est le mode initial, pas une liaison vivante : le composant le copie dans un état interne au montage, et les boutons de mode de la barre d'outils mutent cet état interne. Un hôte qui re-rend avec un `mode` différent ne déplacera pas l'éditeur — c'est la déconnexion contrôlé/non contrôlé côté Rust qu'il vaut la peine de connaître avant de câbler.

`size` écrit l'une de trois classes avec une hauteur minimale — `150px`, `250px` ou `400px` — et `height` préfixe le style en ligne de la racine d'une déclaration `height: …;` brute, qui l'emporte sur le minimum. `class` est ajoutée après la classe de conteneur et c'est la soupape d'échappement pour un hôte qui veut son propre dimensionnement.

Le conteneur est une colonne flex : la barre d'outils garde sa hauteur naturelle et la région de contenu prend `flex: 1`, si bien que la racine est censée être bornée par l'hôte. Laissée sans borne, elle grandit à la hauteur du contenu.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## Contenu, rapport de changement et ce qui n'a pas de pendant

`value` amorce le signal de contenu ; `on_change` se déclenche avec la **valeur entière du champ** après chaque saisie, jamais le fragment inséré par la frappe — si bien qu'un hôte qui veut un diff doit garder lui-même la valeur précédente. L'édition se fait dans un textarea ordinaire, ce qui signifie que la pile d'annulation, le curseur et le défilement du navigateur sont ceux du navigateur, contrairement à la restauration de sélection pilotée par la barre d'outils de l'éditeur Vue.

`placeholder` va au textarea. Il n'y a ni `disabled`, ni mode lecture seule, ni canal de dépôt d'images, ni contrôle de vue séparé des boutons de mode, ni lien vers le moteur de rendu qu'utilise le reste de la famille. `line_numbers` est déclaré sur les props mais **aucun chemin de code ne le lit** — le poser ne change rien.

`[D]` Toute la surface est à sens unique : la crate Rust rend du balisage et rapporte par `on_change` ; il n'existe aucun mécanisme pour que l'hôte déplace le mode interne ou le contenu de l'éditeur après le montage, au-delà de le remonter.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `MarkdownEditor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- Les boutons de mode sont de simples `<button>` avec un texte visible (« Edit », « Preview », « Split »), donc ils sont nommés par leur libellé ; le mode actif n'est transmis que par une classe, **sans `aria-pressed`** — un utilisateur de lecteur d'écran ne peut pas dire quel mode est courant.
- Les neuf boutons de format sont des `<button>` sans libellé dont le seul nom est un `title` natif (« Bold », « Italic », « Heading », « Code Block », « Link », « Image », « List », « Numbered List », « Quote ») ; trois affichent un glyphe de texte (`H`, `Link`, `"`) et six une icône. Le `title` est le nom accessible en pratique, et c'est aussi l'infobulle du navigateur.
- Le textarea porte un `placeholder` mais **aucun nom accessible** — ni libellé, ni `aria-label` — donc un hôte qui en a besoin doit envelopper le composant ou fournir son propre texte.
- La région d'aperçu est un `div` ordinaire avec `dangerous_inner_html` : ses titres et emphases atteignent l'arbre d'accessibilité comme du balisage, mais il n'y a ni rôle de région, ni nom, ni annonce live quand le contenu change.
- Le focus n'est pas géré : les bascules de mode et les pressions de barre d'outils re-rendent le sous-arbre sans déplacer le focus, si bien qu'un utilisateur au clavier reste où le navigateur le laisse au lieu d'être emmené vers le textarea.

## Composants associés

- [MarkdownEditor](./markdown-editor.md) — l'éditeur Vue à deux volets dont ce composant partage le nom ; préférez-le pour du nouveau travail.
