---
title: Visionneuse de différences
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer Visionneuse de différences

`HkDiffViewer` rend un diff unifié sous forme de **morceaux groupés et repliables**. Il analyse le diff en morceaux, dessine chaque morceau comme une carte dépliable, et replie les régions inchangées entre les morceaux en lignes d'extension — si bien qu'un changement se voit toujours dans son voisinage plutôt que comme un `<pre>` plat de lignes teintées.

Le contenu inchangé ne fait pas partie d'un diff, donc l'extension est asynchrone côté Vue : passez `loadContext(start, count)` (numérotation en base 1, côté nouveau) et le composant récupère les lignes cachées à la demande par le transport que l'hôte utilise. Sans cela, les lignes d'extension se rendent comme des séparateurs statiques. Les échecs se rendent en ligne et le clic suivant retente.

- Un échantillon de code est [MarkdownRenderer](./markdown-renderer.md) ; un diff est un changement, et ce composant est le seul qui en analyse un.
- Une vue côte à côte n'est pas une fonctionnalité Vue : le miroir livre `diff_split_rows` comme extension Rust qui apparie chaque suite de suppressions avec la suite d'ajouts qui la remplace.
- Les deux formes partagent la même sémantique d'analyseur (`parse_unified_diff` / `compute_gaps` sont des portages directs de `diffParse.ts`), si bien qu'un diff qui s'analyse dans l'une s'analyse dans l'autre.

## Importation

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` est l'export par défaut du barillet pour le module. `DiffViewer` est une fonction ordinaire à la racine de la crate, `DiffViewer(DiffViewerProps { … })` ; `DiffViewerProps` est dans le prelude tandis que les formes de ligne (`DiffLineKind`, `DiffContextLine`) sont des noms de racine de crate.

## Morceaux, écarts et le repli brut

Le texte du diff passe par `parseUnifiedDiff` : les en-têtes de fichier sont sautés, les en-têtes de morceau (`@@ -a,b +c,d @@` avec une section facultative) sont analysés, et chaque ligne de corps est classée comme contexte, ajout (`+`) ou suppression (`-`). Les numéros de ligne anciens et nouveaux sont suivis indépendamment et sont en base 1 ; une ancre de morceau à compte zéro suit la règle habituelle du diff unifié ; le CRLF est toléré ; un morceau qui tombe sur une ligne inconnue s'y arrête plutôt que de faire échouer tout le document.

À partir des morceaux analysés, `computeGaps` dérive les **régions inchangées** entre eux, et `totalLines` (le compte actuel de lignes, côté nouveau) permet à la dernière région d'exister du tout — sans lui, il n'y a pas de région de queue. Chaque région connaît le morceau qu'elle précède, si elle s'ancre au début ou à la fin de ce voisinage, et combien de lignes elle contient.

Si l'entrée ne produit **aucun morceau du tout**, le composant ne rend pas rien : il dégénère en un `pre.hk-diff-viewer__raw` tenant le diff tel quel, pour qu'un collage inanalysable reste du texte lisible plutôt qu'une boîte vide.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

Les deux cartes rendent la même tête de morceau (`@@ -1,3 +1,4 @@` avec ses statistiques `+2` / `−1`), les cinq mêmes lignes avec leurs deux gouttières et leurs signes `+` / `−` / blancs, et le même séparateur de queue `5 unchanged lines` — parce que `total_lines` / `totalLines` vaut `9` et que le morceau en couvre quatre. Le séparateur de queue est ici un `div` **statique** (aucun gestionnaire d'extension n'a été passé), ce qui est le défaut honnête.

## Repli, extension et carte de défilement

`contextChunk` (40 par défaut) est le nombre de lignes qu'un clic d'extension révèle. La machine à états d'un écart côté Vue est `idle` → `loading` → soit plus de lignes révélées (soit `failed`, qui se rend en ligne et fait retenter le clic suivant). Les têtes de morceau sont des boutons : presser l'une replie ou déplie le corps de ce morceau, et la tête est le seul habillage d'un morceau — elle ne porte aucune étendue de document.

`scroll-map` est émis côté Vue précisément pour qu'un diff puisse piloter honnêtement un conteneur de défilement : les unités de document de la carte sont des **lignes de fichier côté nouveau** (les lignes supprimées n'en portent aucune — elles n'existent pas dans le fichier courant), ses unités DOM sont des pixels mesurés des lignes qui se rendent, et le total est **invariant au repli**, si bien qu'étendre une région déplace son étendue de l'échelon du séparateur sur de vraies lignes sans changer le document. Liez-la au `mapSegments` d'un conteneur de défilement et la barre de défilement reste une carte de tout le fichier, quoi qui soit replié.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

La carte Rust rendue porte deux morceaux et deux séparateurs d'écart interactifs (`37 unchanged lines` entre eux, `39 unchanged lines` après le second, que `total_lines: 80` fait exister) — et les deux cartes montrent les deux moitiés de l'interaction. La carte Rust passe `collapsed: Some(vec![1])`, si bien que son **second morceau est replié** : seule la tête est peinte, `aria-expanded="false"`, et le premier morceau garde son corps avec `aria-expanded="true"`. Elle câble aussi `on_toggle_hunk` et `on_expand_gap`, ce qui fait de ses séparateurs d'écart de vrais `button` avec `data-state="idle"` au lieu de div statiques. La carte TSX montre la moitié asynchrone : `loadContext` présent signifie que les mêmes séparateurs sont pressables et que le composant récupère à la demande.

**[D] l'état de repli est un prop en Rust et un `Set` en Vue, et la récupération devient une liste.** Vue garde `collapsedHunks` dans une `ref<Set<number>>` et possède le cycle de vie de la récupération (les états `loading` / `failed` appartiennent à l'aller-retour). Le miroir n'a aucun état de signal, donc `collapsed: Option<Vec<usize>>` est l'état de repli (`None` = chaque morceau ouvert), `on_toggle_hunk` rapporte l'index à basculer, et le récupérateur asynchrone plus `contextChunk` sont remplacés par une **liste `revealed` contrôlée** : l'hôte récupère et remet les lignes comme `DiffContextLine { new_no, text }`, et le miroir décide où elles se rendent par leur numéro de ligne côté nouveau dans chaque écart. Le séparateur d'écart n'a donc que deux états — `idle` (interactif, un gestionnaire `on_expand_gap` est présent) et `static` ; les états `loading` et `failed` n'ont aucun sens sans aller-retour. Un écart dont l'hôte a déjà couvert l'intervalle avec des lignes `revealed` perd entièrement son séparateur et rend ces lignes comme des lignes de contexte ordinaires.

**[D] pas de coloration syntaxique en Rust.** `language` est un prop réservé à Vue ; le miroir n'a aucun moteur de grammaire et ne le modélise pas, donc le texte des lignes est un nœud de texte ordinaire (échappé par tairitsu, jamais `innerHTML`). Vue colore paresseusement par l'infrastructure partagée `useHighlight` et recolore les lignes dès que la grammaire arrive, avec un mémo indexé par `(language, text)` qui est abandonné quand le module wasm arrive.

**[D] pas de `scroll-map` en Rust.** L'émission est une carte de *pixels mesurés* pour un conteneur de défilement ; sans moteur de mise en page, il n'y a rien à mesurer. Un hôte Rust qui a besoin d'une barre de défilement proportionnelle la bâtit à partir de `total_lines` et des intervalles de morceau.

**[D] pas d'`annotations` en Rust.** L'insigne en marge est une affordance interactive pour un consommateur qui possède un modèle de discussion (quelles lignes portent des fils, combien, lesquelles demandent attention) ; le miroir rend un diff et n'a pas ce modèle à interroger. Un hôte Rust qui en a besoin compose l'insigne hors du miroir.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**Propriétés** — `DiffViewer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Une tête de morceau est un `<button>` avec `aria-expanded` — `"true"` quand le corps est ouvert, `"false"` quand il est replié — et son contenu est le texte d'intervalle plus les statistiques `+n` / `−n`, si bien que le nom annoncé se lit `@@ -1,3 +1,4 @@ +2 −1`. L'état de repli est donc énoncé, pas seulement peint.
- Le chevron suit l'état (vers le bas quand c'est ouvert, vers la droite quand c'est replié) et il est décoratif ; rien ne dépend de le voir.
- Les numéros de ligne sont de simples `<span>`, un pour le côté ancien et un pour le côté nouveau, avec un span vide là où un côté n'a pas de numéro (une suppression n'a pas de nouvelle ligne). Ils se lisent comme du texte dans l'ordre du document, donc un lecteur d'écran entend `2`, *(vide)*, `−`, `println!("old");` pour une suppression — c'est la gouttière de signe qui porte le sens.
- Les séparateurs d'écart sont des `<button>` quand ils sont interactifs et des `<div>` quand ils sont statiques. Le libellé est le seul texte (`5 unchanged lines`), donc un séparateur actionnable annonce son compte et rien sur ce que fait sa pression ; gardez le contexte environnant (« load more context ») dans l'hôte si cette distinction compte. L'icône dedans est décorative.
- Le repli pour entrée inanalysable est un `<pre>` avec le diff brut — ni rôles, ni éléments interactifs, entièrement lisible comme texte ordinaire.
- Les têtes de morceau, les séparateurs d'écart interactifs et chaque insigne d'annotation sont focalisables ; les lignes elles-mêmes ne sont pas des étapes, si bien qu'un fichier long compte un nombre raisonnable d'étapes plutôt qu'une par ligne. Un lecteur d'écran entend le libellé de l'insigne entre le numéro de ligne et le signe.
- La carte de défilement (Vue) est un canal de données, pas une fonctionnalité d'accessibilité : elle améliore l'honnêteté de la barre de défilement pour les utilisateurs voyants et n'ajoute rien à l'arbre d'accessibilité.

## Composants associés

