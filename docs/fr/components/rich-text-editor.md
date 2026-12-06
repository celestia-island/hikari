---
title: Éditeur de texte enrichi
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor Éditeur de texte enrichi

`RichTextEditor` est un conteneur stylé réservé à Rust qui ressemble à un éditeur de texte enrichi : un cadre bordé avec une barre d'outils facultative de trois boutons (B / I / U) et une zone de contenu affichant le texte courant. Il appartient au composite markdown-editor comme frère de l'éditeur Rust, et c'est le composant le plus mince de ce groupe.

L'en-tête du composant le dit franchement : c'est une **implémentation basique** qui fournit un conteneur stylé avec une interface de barre d'outils, et un hôte qui veut une vraie édition de texte enrichi — `contenteditable`, `execCommand`, un modèle d'édition — devrait plutôt intégrer ProseMirror, Tiptap ou Quill. Les boutons ne portent aucun gestionnaire.

### Quand l'utiliser

- Recourez-y seulement si une page Rust le monte déjà et que la coquille visuelle est tout ce dont cette page a besoin ; rien ici n'édite.
- Les éditeurs qui fonctionnent sont [MarkdownEditor](./markdown-editor.md) (Vue, deux volets) et son homonyme hérité Rust [MarkdownEditor (ancien)](./markdown-editor-legacy.md).
- Il n'y a pas de côté Vue : `packages/vue/src/index.ts` n'exporte aucun `RichTextEditor`, et aucun `HkRichTextEditor` n'existe.

## Importation

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` se trouve dans `hikari_components::production` et est réexporté à la racine de la crate. Chaque champ a un défaut — `content` et `placeholder` sont des chaînes vides, `toolbar` est actif, et `height`, `class` et `style` sont vides — donc `RichTextEditorProps::default()` rend toujours un composant valide.

## Le cadre et la barre d'outils

La racine est le conteneur `.hk-rich-text-editor` : bordé, arrondi, avec une mise en avant `:focus-within`. C'est un bloc ordinaire, pas une colonne flex, donc la hauteur naturelle du contenu fixe la boîte sauf si `height` est fourni.

`toolbar` (actif par défaut) rend une rangée de trois boutons libellés `B`, `I` et `U`. Ils sont inertes : pas d'`onclick`, pas d'état, aucun effet sur le contenu. Ils existent pour que la coquille se lise comme un éditeur, et l'en-tête du composant est explicite sur le fait qu'il s'agit d'un conteneur stylé plutôt que d'un éditeur qui fonctionne.

`[D]` C'est toute la barre d'outils. Les actions de l'éditeur Vue sont réelles (de purs transformateurs de la sélection) et celles de l'éditeur Rust hérité sont réelles (enveloppement de toute la valeur) ; ces trois-là sont de la décoration.

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## Contenu, hauteur et soupape d'échappement de style

`content` est copié dans un signal interne au montage et imprimé comme texte du corps de l'éditeur. Il n'y a ni canal de changement, ni élément de saisie, ni surface d'édition : le corps est un `div` dont le texte est le contenu, et un hôte qui re-rend avec un `content` différent ne le déplace pas, parce que le signal n'a été amorcé qu'une fois.

`height` est préfixé au style en ligne de la racine en `height: …;` et `style` est ajouté tel quel après, si bien que les deux se composent : un hôte qui veut une boîte fixe plus sa propre marge passe les deux. `placeholder` est déclaré sur les props mais **aucun chemin de code ne le lit** — la règle CSS qui montrerait un substitut d'état vide par `attr(data-placeholder)` a besoin d'un attribut que le composant n'écrit jamais, donc le poser ne change rien.

Parce que `style` est une chaîne brute écrite dans l'attribut style de la racine, ce composant est le seul endroit de la famille où le texte CSS d'un hôte entre directement dans le balisage ; traitez-le comme la responsabilité de l'hôte.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## Classe, style et ce qui manque

`class` est ajoutée après la classe de conteneur, si bien qu'un hôte peut cibler le cadre sans le forker. La feuille compilée style le conteneur, la barre d'outils, les trois boutons (y compris un état de survol qui teinte de la couleur primaire) et les marges de paragraphe du corps.

Tout ce dont un éditeur a besoin au-delà de la coquille est absent : pas de curseur, pas de sélection, pas d'annulation, pas de gestion du collage, pas d'état de mise en forme, pas de gestion d'images, pas de mode lecture seule et aucun événement. Les règles CSS des paragraphes (`.hk-rich-text-editor-editor p`) et du substitut d'état vide décrivent un DOM que ce composant ne produit jamais — il écrit du texte, jamais d'éléments paragraphe, et jamais l'attribut `data-placeholder` — si bien que ces règles restent mortes pour tout consommateur.

`[D]` Pour une page Rust qui a réellement besoin d'édition, le [MarkdownEditor (ancien)](./markdown-editor-legacy.md) est le composant qui a un textarea et un canal de changement ; celui-ci n'a ni l'un ni l'autre.

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `RichTextEditor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibilité

- Le conteneur est un `div` ordinaire **sans rôle, sans nom ni tabindex** : il n'est annoncé ni comme éditeur, ni comme zone de texte, ni comme région, et un utilisateur au clavier ne peut pas le focaliser. Le texte qu'il montre est lu comme du texte libre dans l'ordre du document.
- Les trois boutons de la barre d'outils sont de vrais `<button>` mais ne portent qu'un `B` / `I` / `U` visible comme nom — ni `aria-label`, ni `title`, ni `aria-pressed` — si bien qu'un utilisateur de lecteur d'écran entend « B », « I », « U » sans aucune indication que cela signifierait gras, italique et souligné s'ils faisaient quelque chose.
- Ils sont aussi atteignables dans l'ordre de tabulation même si les activer ne fait rien, ce qui est la pire combinaison : des étapes de focus qui promettent une action et n'en livrent aucune.
- Il n'y a ni région live, ni champ d'édition, ni annonce de changement, parce qu'il n'y a pas d'édition : le contenu est du texte statique une fois monté.
- Un hôte qui a besoin d'une surface d'édition accessible ne devrait pas utiliser ce composant ; l'éditeur Rust hérité a au moins un vrai `<textarea>`, et l'éditeur Vue nomme son textarea et sa région d'aperçu.

## Composants associés

- [MarkdownEditor (ancien)](./markdown-editor-legacy.md) — l'éditeur Rust avec un vrai textarea et un canal de changement, quand une page Rust a réellement besoin de saisie.
