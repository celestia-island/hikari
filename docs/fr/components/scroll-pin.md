---
title: ScrollPin Point d'ancrage de défilement
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin Point d'ancrage de défilement

`HkScrollPin` est du contenu collant avec un contrat d'espace blanc : le slot repose sur un bord de l'hôte de défilement marqué le plus proche et ne s'éloigne jamais, et la marge intérieure de l'hôte voyage avec lui, si bien qu'une barre d'outils épinglée ou un en-tête d'étapes garde son air au lieu de coller à l'en-tête au-dessus. C'est un simple enveloppe `position: sticky` — voilà tout ce qu'il rend, plus le contrat qui décide d'où vient l'espace blanc.

- Pour la région de défilement elle-même, utilisez [HkScrollContainer](./scroll-container.md) ; ce composant est ce que vous mettez dedans.
- Pour faire flotter une pastille ou un ancrage au-dessus d'une liste défilante, c'est [HkScrollProgressDock](./scroll-progress-dock.md), pas un point d'ancrage.
- Pour un en-tête qui appartient à une carte plutôt qu'à une région de défilement, le slot d'en-tête de la carte est le bon endroit.

## Importation

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

Cette page ne documente que l'implémentation Vue : `packages/components/src` ne livre aucun point d'ancrage de défilement Rust, donc chaque exemple ci-dessous est du TSX.

## Côtés

`side` est le bord de l'hôte de défilement contre lequel s'épingler : `top` (par défaut), `bottom`, `left` ou `right`. Un défileur vertical épingle en haut et en bas, un horizontal à gauche et à droite ; un côté qui contredit l'axe déclaré par l'hôte déclenche un avertissement de développement plutôt qu'une erreur d'exécution, pour qu'un désaccord reste visible pendant la construction.

Le point d'ancrage doit se trouver dans le flux de défilement de l'hôte — pas dans un ancêtre en `position: absolute` ou `position: fixed`, et pas derrière un ancêtre `overflow: hidden` entre lui et l'hôte, ce qui casserait le collage. L'empilement est géré pour vous : le point d'ancrage flotte au-dessus du contenu défilant, et un hôte peut retuner la couche par `--hk-scroll-pin-z` ou par le prop `z`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## Stratégies

`strategy` décide à qui appartient l'espace blanc que l'hôte réserve au contenu :

- `auto` (par défaut) lit l'hôte : un hôte qui peint lui-même ses gouttières (il porte un attribut `data-pad-cover` et déclare la valeur `--hk-scroll-pad-*` correspondante) se résout en `offset` ; tout autre hôte se résout en `bleed`.
- `offset` s'arrête sur la ligne de gouttière déclarée par l'hôte et laisse l'hôte peindre la zone au-dessus ou en dessous du point d'ancrage, si bien que le contenu défilé disparaît sous l'espace blanc au lieu de transparaître dans un interstice.
- `bleed` absorbe la marge intérieure en flux de l'hôte dans le point d'ancrage lui-même (marge plus marge négative), si bien que le fond propre au point d'ancrage peint sur la zone de marge et que l'espace blanc voyage avec le contenu épinglé. Ce n'est sûr que pour un point d'ancrage de bordure — un point d'ancrage `bleed` en haut doit être le premier élément du contenu défilant, un `bleed` en bas le dernier — parce que la marge négative chevaucherait sinon un frère précédent.
- `none` est un simple élément collant, à ras du bord, pour un hôte sans marge déclarée ou un consommateur qui se soustrait au contrat.

La stratégie résolue est écrite sur la racine comme `data-strategy`, pour que la feuille de style ait un seul commutateur sur lequel se brancher. La résolution a lieu une fois, au montage : un point d'ancrage qui change d'hôte doit être ré-indexé par le consommateur.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

Les deux points d'ancrage ci-dessus reposent sur une bordure du contenu défilant, ce qui rend `bleed` — la stratégie en laquelle `auto` se résout sur un hôte qui ne peint aucune gouttière propre — légitime pour eux. Une barre d'outils au milieu du flux devrait recevoir `strategy="none"`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## Accessibilité

- Le point d'ancrage n'ajoute ni rôle, ni nom, ni étape de tabulation propre : c'est une enveloppe. Tout ce qui atterrit dedans garde sa propre sémantique, si bien qu'une barre d'outils dans un point d'ancrage reste une barre d'outils, et que le contenu épinglé reste atteignable dans l'ordre de lecture.
- Le contenu collant reste où la mise en page le place, donc l'ordre du DOM est l'ordre de lecture : un point d'ancrage qui est le premier enfant du contenu défilant précède tout ce qu'il survole, dans l'arbre d'accessibilité comme à l'écran.
- Une ligne épinglée qui recouvre du contenu quand elle colle n'est qu'une surcouche visuelle ; dessous, le vrai contenu est encore présent dans l'arbre, si bien qu'un utilisateur de lecteur d'écran lit la liste complète sans avoir à faire défiler.
- Le composant avertit en développement quand l'hôte n'est pas marqué ou quand le côté contredit l'axe de l'hôte. Les deux avertissements pointent un vrai échec d'utilisabilité — un point d'ancrage sans contrat d'espace blanc affleure, et un point d'ancrage horizontal sur un défileur vertical ne colle jamais.
- Rien ici ne détient d'écouteur, donc le démontage ne demande aucun démontage et le point d'ancrage ne laisse aucun état derrière lui.

## Composants associés

- [HkScrollContainer](./scroll-container.md) — l'hôte de défilement marqué dans la fenêtre duquel ce point d'ancrage colle.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la pastille de bande de lignes ancrée au bord de la fenêtre.
- [HkEdgeGlow](./edge-glow.md) — la bande de bord peinte, pour du contenu qui se cache plutôt que de coller.
- [HkCard](./card.md) — la carte dont l'en-tête propre est une ligne fixe au-dessus d'un corps défilant.
