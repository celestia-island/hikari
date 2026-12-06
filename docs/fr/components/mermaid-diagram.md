---
title: Diagramme Mermaid
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram Diagramme Mermaid

`HkMermaidDiagram` rend une chaîne source mermaid sous forme de vrai diagramme : l'analyse produit un modèle de nœuds et de liens disposé, et le modèle est peint sur la surface de plateau de la bibliothèque — une caméra monde avec déplacement et zoom, une mini-carte et des contrôles de zoom facultatifs. Il appartient au composite markdown-editor parce que [MarkdownRenderer](./markdown-renderer.md) le monte pour les barrières ` ```mermaid `.

Le composant n'embarque jamais l'analyseur. Un hôte qui veut des diagrammes installe un moteur sur `globalThis.hkMermaidParser` — exactement la convention qui procure la coloration syntaxique par `globalThis.hljs` — et un moteur de première partie est disponible derrière le sous-chemin `@celestia-island/hikari/mermaid`. Sans moteur, ou en cas d'échec d'analyse ou de type de diagramme non pris en charge, la source retombe sur un bloc de code ordinaire : jamais une surface cassée.

Cette page est **Vue uniquement** : `packages/components/src` ne déclare aucun `#[component] pub fn MermaidDiagram`, donc il n'y a pas de capture Rust pour elle. Chaque exemple ci-dessous est une barrière TSX.

### Quand l'utiliser

- Recourez-y directement quand un hôte a une source mermaid qu'il rend lui-même — un document de conception, une vue d'architecture — plutôt que dans un corps markdown.
- Dans du markdown, vous l'obtenez gratuitement par le moteur de rendu ; il vous suffit de savoir ce que l'hôte doit enregistrer.
- La caméra, l'échelle de zoom et la mini-carte sont le contrat du plateau, donc le vocabulaire d'interaction est le même que dans [Board](./board.md) ; cette page ne couvre que les parties propres au diagramme.

## Importation

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` est le texte mermaid brut et c'est la seule entrée obligatoire ; le composant l'analyse à chaque changement. Le registre des moteurs n'est pas réactif — enregistrez au démarrage, avant le rendu du premier corps, comme un hôte câble `hljs` — si bien qu'un diagramme monté avant que le moteur n'existe reste dans son état de chargement jusqu'à ce que le module du moteur se stabilise, puis s'analyse de lui-même.

## Source, moteurs et l'échelle de repli

L'analyse passe par `getMermaidEngine()`, qui lit le global. Le résultat est soit un document analysé (nœuds, liens, classes, notes, sous-graphes), soit un `null` d'une analyse échouée, soit `null` parce que le moteur n'était pas encore là — et ces deux derniers cas sont traités différemment à dessein. Tant que le module du moteur charge encore, le composant montre un indicateur plutôt que la source brute ; montrer le texte brut serait un aperçu malhonnête d'un diagramme qui va apparaître. Seul un échec **stabilisé** retombe sur le bloc de code.

Quand le repli se déclenche, il se rend comme une note encadrée (ou affleurante) contenant la source telle quelle, pour que le contenu ne soit jamais perdu — le lecteur voit la source au lieu d'une boîte vide.

Le moteur charge de façon asynchrone, donc une époque réactive relance l'analyse une fois qu'il se stabilise ; sans cela, la première analyse mettrait l'échec en cache pour toujours.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## Le plateau sur lequel il peint

Le modèle disposé devient des nœuds et des liens de plateau : les formes portent leurs propres peintres de contour — boîtes arrondies, losanges, pastilles, sous-routines, cylindres, hexagones, parallélogrammes, trapèzes, drapeaux et doubles cercles — et les liens portent leur style, leurs ancrages, leurs pointillés, leurs pointes de flèche et leurs libellés, multiplicités de classe comprises. L'encre des liens est réglée à 62 % de la couleur primaire plutôt que sur le défaut sobre du plateau, parce que les liens d'un diagramme *sont* son contenu et doivent tenir dans la même bande de lisibilité que les bordures des nœuds.

`height: "auto"` (par défaut) utilise la hauteur suggérée par la disposition, plafonnée par `maxHeight` (`40vh` par défaut ; `"none"` y renonce). Un nombre ou une longueur CSS explicite remplace les deux. Les défauts sont délibérément lisibles : un graphe haut se déplace avec un plancher à 50 % plutôt que de s'ajuster en miniature illisible, et `fitCap: 1` empêche un petit diagramme d'être agrandi au-delà de sa taille naturelle.

`framed` (`true` par défaut) donne à un diagramme autonome sa propre bordure ; une carte intégrée passe `false` pour que la carte extérieure possède le seul cadre. `grid` est désactivé par défaut — un diagramme n'est pas une carte.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## Habillage, interaction et les deux hôtes qu'il a

`interactive` filtre les gestes du canevas — glisser et zoomer à la molette — tandis que les appuis sur les nœuds fonctionnent dans les deux cas. `minimap` active la vue d'ensemble complète du plateau (carte des nœuds, rectangle de fenêtre vivant, geste de déplacement et contrôles de zoom) ; `minimapCollapsible` laisse cette carte se replier sur son bouton à icône standard, et `minimapFitReserve` empêche la caméra par défaut de garer les nœuds sous la vue d'ensemble.

La gouvernance du zoom est une échelle en pourcentages plutôt qu'une échelle abstraite : `minZoomPercent` (50), `maxZoomPercent` (200) et `zoomStepPercent` (5) sont les échelons, et `fitCap` (1) est le plafond de l'ajustement automatique.

Il y a deux entrées, et elles diffèrent. **Autonome**, l'hôte monte ce composant et possède chaque prop. **Dans du markdown**, [MarkdownRenderer](./markdown-renderer.md) le monte pour chaque barrière ` ```mermaid ` avec `minimap: false` et `interactive: true` — un contexte de rapport est un volet de lecture étroit où la vue d'ensemble est du bruit — et il *réutilise* un diagramme monté quand une réanalyse rencontre une barrière identique octet pour octet, si bien que le flux d'un corps ne re-dispose pas chaque diagramme au-dessus du paragraphe en croissance.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## Accessibilité

- Un diagramme rendu est `role="img"` avec un nom accessible construit à partir du type de diagramme et de sa première ligne source non commentaire (`mermaid graph diagram: graph TD`), si bien qu'un utilisateur de lecteur d'écran obtient une identité pour l'image et que le bloc de code n'est pas annoncé comme une pile de libellés.
- L'état de chargement est un `role="status"` nommé « Loading mermaid diagram » et contient un indicateur, si bien que l'attente est annoncée au lieu d'apparaître comme une boîte vide.
- Le repli est un `role="note"` tenant la source dans un `<pre><code>`, qui est annoncé comme du code et reste entièrement lisible — un échec d'analyse dégrade vers du texte plutôt que vers rien.
- Le canevas est un instrument de pointeur : le déplacement et le zoom sont des gestes de glisser et de molette sans équivalent clavier, et les contrôles de zoom que la mini-carte offre sont de vrais boutons nommés (« Zoom in », « Zoom out », « Reset view »). Un lecteur qui ne peut pas utiliser de pointeur peut encore atteindre les libellés des nœuds comme du texte par la couche de libellés du DOM du plateau.
- Dans un corps markdown, le diagramme est monté comme sa propre sous-application dans le HTML rendu, si bien que ses libellés participent à l'arbre d'accessibilité de la page comme n'importe quel autre contenu ; les liens propres au moteur de rendu et les nœuds du diagramme sont des chemins d'activation distincts.

## Composants associés

- [MarkdownRenderer](./markdown-renderer.md) — le moteur de rendu qui monte ce composant pour les barrières mermaid, et la page qui documente l'enregistrement du moteur qu'un hôte fait une fois.
