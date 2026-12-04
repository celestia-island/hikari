---
title: EdgeGlow Lueur de bord
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow Lueur de bord

`HkEdgeGlow` est le seul peintre de lueur de bord de la bibliothèque : une bande de dégradé estompée posée le long d'un ou plusieurs bords de son parent positionné. Les surfaces de défilement s'en servent pour dire que du contenu se cache encore au-delà d'un bord ; tout autre élément qui rogne — un diagramme, un carrousel, un en-tête fixe — peut le monter directement au lieu de réécrire la même recette de pseudo-élément.

- La bande à l'intérieur d'une région de défilement est normalement montée pour vous : [HkScrollContainer](./scroll-container.md) la peint pour `fade` et `overflowGlow`.
- Ce n'est pas un voile : la bande colle à un bord et s'estompe vers l'intérieur, elle ne teinte ni ne givre jamais toute la surface, donc une surcouche devant tout le reste est un autre composant.
- Un filet qui sépare deux blocs plutôt que de dissoudre un bord est une règle, pas une bande — utilisez [HkDivider](./divider.md).

## Importation

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

Cette page ne documente que l'implémentation Vue : `packages/components/src` ne livre aucune lueur de bord Rust, si bien que tous les exemples ci-dessous sont des TSX.

## Bords

`edges` prend des côtés physiques — `top`, `bottom`, `left`, `right` — jamais des côtés logiques en ligne ou de bloc. C'est délibéré : les consommateurs qui ont besoin d'un peintre sont les affordances de défilement, et le conteneur de défilement résout déjà lui-même le sens d'écriture et projette ses début et fin en ligne détectés sur le côté physique dans la même passe où il dérive les bandes, si bien qu'un bord logique ici ferait diverger le composant de la géométrie qu'il peint.

La valeur par défaut éclaire les deux bords horizontaux du flux de lecture (`top` et `bottom`). Les bandes se rendent dans l'ordre canonique `top`, `bottom`, `left`, `right` quel que soit l'ordre de la liste de l'appelant, si bien que le DOM est stable d'un rendu à l'autre. Un tableau vide monte la racine inerte sans bandes, ce qui permet à une option de désactiver sa bande sans monter et démonter le peintre.

La racine est en `position: absolute; inset: 0`, si bien que l'hôte doit être positionné. Montez-la comme dernier enfant de cet ancêtre positionné — typiquement après la fenêtre défilante — pour qu'elle peigne au-dessus du contenu.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## Taille, estompe et couleur

`size` est l'épaisseur de la bande mesurée depuis le bord vers l'intérieur et `feather` la distance sur laquelle les deux extrémités en ligne de la bande se dissolvent ; les deux valent par défaut le jeton partagé `--space-24`, et `feather: "0"` rétablit des extrémités nettes. `color` est l'encre du dégradé au bord — il s'estompe vers du transparent vers l'intérieur — et vaut par défaut le jeton primaire à 32 %, le poids qu'expédie le rail de réglages.

Chaque réglage est une chaîne ordinaire dans l'espace des valeurs CSS, si bien que la forme habituelle est une variable du consommateur avec la valeur de la bibliothèque en repli : un hôte pose `var(--my-glow-size, var(--space-24))` et thème la bande depuis n'importe où dans l'arbre. L'estompe des extrémités est un masque plutôt qu'un second dégradé, ce qui garde la géométrie exacte sur les moteurs sans composition de masques.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## Animation et empilement

`animate` ajoute la respiration partagée — l'opacité oscille entre 0,62 et 1 et revient en 2,6 secondes, boucle CSS infinie. Elle est désactivée par défaut à dessein : une bande statique est une indication d'état (« la ligne sélectionnée est au-delà de ce bord »), et une indication qui pulse attire l'attention sur la mauvaise chose ; une bande animée est de l'habillage ambiant (« il y a encore du contenu au-delà de ce bord pendant que la bande défile »).

Le peintre n'est que décoration : il est `aria-hidden`, `pointer-events: none`, ne contient rien de focalisable et n'a pas de mise en page propre. Son `z-index: 2` le garde sous l'habillage de barre de défilement en surcouche (10) et le bouton de retour en haut (11) qui doivent rester interactifs, et la boucle est enregistrée auprès du bus d'animation de l'hôte, si bien qu'un commutateur global d'animation la met en pause, tout comme `prefers-reduced-motion: reduce`.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## Accessibilité

- Le peintre est `aria-hidden="true"` dans son propre balisage, si bien qu'il n'apporte rien à l'arbre d'accessibilité : ni nom, ni rôle, ni annonce. Un utilisateur de lecteur d'écran n'est jamais prévenu que du contenu se cache au-delà d'un bord.
- Cela signifie que l'information que la lueur transmet visuellement n'a aucun jumeau accessible. Si « il y a encore du contenu » compte pour un utilisateur au clavier ou de lecteur d'écran, la surface ARIA propre à la région de défilement est l'endroit où la porter — une région nommée issue de [HkScrollContainer](./scroll-container.md), ou une ligne de statut rendue par l'hôte.
- `pointer-events: none` empêche la bande d'avaler les clics sur ce qu'elle recouvre, si bien qu'une bande de bord ne devient jamais une zone morte pour le contenu dessous.
- La boucle de respiration est désactivée sous `prefers-reduced-motion: reduce` et par le commutateur global d'animation de l'hôte ; le défaut statique ne bouge jamais.

## Composants associés

- [HkScrollContainer](./scroll-container.md) — monte ce peintre pour le fondu, l'indication de sélection et la lueur de débordement.
- [HkScrollPin](./scroll-pin.md) — l'autre affordance de bord : du contenu qui reste au lieu de se dissoudre.
- [HkDivider](./divider.md) — la règle en filet, pour une séparation nette.
- [HkCard](./card.md) — la surface bordée dans laquelle un cadre rogné se place habituellement.
