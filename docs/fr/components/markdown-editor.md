---
title: Éditeur Markdown
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor Éditeur Markdown

`HkMarkdownEditor` est l'éditeur markdown à deux volets standard de la famille. À gauche un zone de texte ; au-dessus une barre d'outils dont chaque action est une transformation de chaîne pure sur la sélection courante ; à droite le rendu vivant de cette source par [MarkdownRenderer](./markdown-renderer.md). Un contrôle segmenté à l'extrémité droite de la barre d'outils choisit quels volets s'affichent — la source seule, les deux, ou le rendu seul.

L'éditeur ne possède délibérément aucun modèle de document, aucune persistance et aucun chemin de téléversement. Les images déposées et collées sont *rapportées* (un événement `imageDrop` par fichier) et jamais intégrées ni téléversées : c'est l'hôte qui possède le téléversement et insère son propre marqueur.

C'est un **composite**. Ses quatre enfants ont chacun une page :

- [MarkdownRenderer](./markdown-renderer.md) — le moteur de rendu qui peint le volet d'aperçu.
- [MermaidDiagram](./mermaid-diagram.md) — la surface de diagramme en laquelle devient une barrière ` ```mermaid `, quand l'hôte a enregistré un moteur.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — l'éditeur Rust plus ancien, du même nom et sans code partagé.
- [RichTextEditor](./rich-text-editor.md) — la coquille de barre d'outils réservée à Rust, un autre composant sans côté Vue.

### Quand l'utiliser

- Recourez-y quand l'utilisateur écrit du markdown et veut voir le résultat sans quitter le champ ; un éditeur de modèle, un composeur de message, un corps de rapport.
- Un rendu en lecture seule est [MarkdownRenderer](./markdown-renderer.md) seul — ce composant est la moitié d'édition.
- Le comportement à trois volets n'est pas un mode que l'utilisateur choisit dans le modèle de données : `view` est un prop et le contrôle émet `update:view`, donc c'est l'hôte qui décide si le choix est mémorisé.

## Importation

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

Les deux côtés passent de simples props. `[D]` Les deux noms décrivent **des composants différents**, pas deux graphies d'un même : l'export Vue est `HkMarkdownEditor` (et c'est la page principale du composite), tandis que le `MarkdownEditor` de racine de crate est l'éditeur natif de la crate Rust plus ancien (l'original d'avant le miroir) documenté comme [MarkdownEditor (Rust)](./markdown-editor-rust.md). Il n'y a aucun miroir Rust de `HkMarkdownEditor` ; le bus Rust des exemples de cette page est cet original, et chaque différence est marquée plus bas.

Les deux aides pures que ce module exporte — `applyWrap` et `applyLinePrefix` — sont utilisables seules par un hôte qui veut la même sémantique de sélection dans sa propre barre d'outils.

## Les deux volets et les trois vues

`view` vaut `"text"`, `"both"` (le défaut) ou `"preview"`. Le volet de source reste **monté** et se cache seulement en vue aperçu, parce que démonter la zone de texte jetterait son historique d'annulation, son curseur et sa position de défilement à chaque aller-retour ; le volet d'aperçu est sans état et ne se monte que tant qu'il s'affiche.

La géométrie est un contrat ici : la racine est en `overflow: hidden` et chaque enveloppe de volet est un élément flex en `min-height: 0`. Un hôte qui borne la racine — une chaîne `flex: 1` + `min-height: 0`, ou une hauteur explicite — obtient deux volets qui défilent en eux-mêmes sous le rail en surcouche maison, si bien qu'un long rendu ne fait jamais grandir l'éditeur au-delà de son hôte. Un hôte qui laisse la racine prendre la taille de son contenu obtient un plancher de 12 rem et l'éditeur peut grandir avec le rendu.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## La barre d'outils et les transformations de sélection pures

Chaque action de mise en forme est une fonction pure de `(source, selectionStart, selectionEnd)` qui renvoie la source réécrite plus la sélection à restaurer : `applyWrap` pour le gras `**`, l'italique `*`, le barré `~~` et le code en ligne, `applyLinePrefix` pour les lignes de puce, numérotées, de titre et de citation. Une liste numérotée numérote ses lignes à partir de 1. L'action **lien** est la seule enveloppe qui sort le curseur du texte enveloppé : la sélection devient le texte du lien et le curseur se gare toujours dans l'emplacement d'URL vide.

L'action est désactivée tant que le volet de source est caché, puisqu'une action de mise en forme sans sélection visible se lirait comme un no-op. Après une action, la zone de texte reprend le focus et la sélection restaurée, une passe plus tard, pour que la frappe suivante atterrisse là où l'utilisateur l'attend.

`[D]` La barre d'outils Rust (celle de l'original d'avant le miroir) est un autre animal : ses actions enveloppent **toute la valeur courante** plutôt que la sélection — presser gras sur `abc` produit `**abc**`, pas une paire de marqueurs autour d'un passage surligné — et elle n'a aucune règle de curseur lien / URL. La sémantique de sélection de la barre Vue est le standard de la famille ; celle de l'original est conservée telle quelle.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## Contrôle de vue, images et l'état désactivé

Le contrôle de vue est la bande de pastilles à choix unique de la famille : le sélecteur montre une des trois pastilles et une pression remplace la sélection, en émettant `update:view`. Soumettre une liaison périmée (le `view="split"` retiré) échoue au validateur de props en développement au lieu de rendre silencieusement aucune pastille active.

`imageDrop` (actif par défaut) rapporte les fichiers image déposés par glisser et collés par un événement `imageDrop` par fichier. Le composant n'intègre ni ne téléverse jamais : il ne réclame que les charges d'image, laisse tout le reste retomber sur le défaut du navigateur, et marque le volet de source pendant qu'un glisser est dessus. L'hôte écoute, téléverse et insère son propre marqueur.

`disabled` se propage ensemble à la zone de texte, aux actions de mise en forme et aux pastilles de vue, pour que tout l'éditeur se lise comme inerte plutôt que comme un champ à barre d'outils vivante. `placeholder` va à la zone de texte, et la zone de texte porte son propre nom accessible au lieu de compter sur le substitut.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- La zone de texte porte un nom accessible explicite (« Message body »), un nommage sans `<label>` réel qui fonctionne quand même pour un lecteur d'écran, et `placeholder` n'est qu'indicatif.
- Le volet d'aperçu est un `role="region"` nommé « Preview », si bien qu'un utilisateur de lecteur d'écran peut sauter dans le résultat rendu au lieu de le parcourir à la tabulation comme du texte libre.
- Les actions de mise en forme sont des boutons à icône avec des noms accessibles (« Bold », « Italic », « Strikethrough », « Inline code », « Link », « Heading », « Bullet list », « Ordered list », « Quote ») ; leur icône est en `aria-hidden`, donc le nom est la seule annonce.
- Les pastilles de vue sont des pastilles `role="group"` avec `aria-pressed` ; la pastille active est la seule pressée, si bien que la vue courante est énoncée plutôt que suggérée par la position.
- La désactivation est collective : la zone de texte est nativement `disabled` et les boutons et pastilles portent l'attribut désactivé, donc rien de la barre d'outils ne reste atteignable pendant que le champ est inerte.
- La mise en avant de dépôt est un attribut, pas un indice uniquement de couleur, et une image déposée produit un événement au niveau de l'hôte sans changement du DOM propre à l'éditeur — donc aucun changement d'état silencieux qu'un utilisateur voyant verrait et qu'un utilisateur de lecteur d'écran manquerait.
- `[D]` L'éditeur Rust natif rend des `<button>` sans libellé dont le `title` est le seul nom (« Bold », « Italic », …), et ses boutons de mode (« Edit », « Preview », « Split ») n'ont pas d'`aria-pressed` ; sa zone de texte a un substitut mais aucun nom accessible. Un hôte purement Rust doit fournir les noms lui-même.

## Composants associés

- [MarkdownRenderer](./markdown-renderer.md) — le moteur de rendu d'aperçu que monte cet éditeur, et le composant à utiliser quand le contenu est en lecture seule.
