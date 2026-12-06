---
title: Conteneur de défilement
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer Conteneur de défilement

`HkScrollContainer` est l'hôte de défilement de la bibliothèque : une boîte qui transforme son slot par défaut en l'unique région de défilement d'une surface, remplace la barre de défilement native par l'habillage en surcouche, et détecte la géométrie de défilement vivante pour que tout ce que l'hôte accroche autour du bord — un fondu, une lueur, un ancrage, un signal de retour en haut — puisse y réagir. Utilisez-le partout où le contenu dépasse sa boîte et où la mise en page environnante ne doit pas bouger.

- Pour une carte dont le corps défile dans son propre habillage, utilisez [HkCard](./card.md) avec `scrollable` ; c'est la carte qui possède le défilement là.
- Pour épingler une barre d'outils ou un en-tête d'étapes contre le bord pendant que le contenu défile dessous, mettez-le dans [HkScrollPin](./scroll-pin.md) à l'intérieur de ce conteneur, pas dans une enveloppe en position absolue.
- Pour nommer la bande de lignes visibles d'une liste qui défile, enveloppez le contenu dans [HkScrollProgressDock](./scroll-progress-dock.md).
- Les fondus et lueurs de bord sont peints par [HkEdgeGlow](./edge-glow.md) ; ce conteneur le monte pour vous tant que `fade` ou `overflowGlow` est actif.

## Importation

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

Cette page ne documente que l'implémentation Vue : `packages/components/src` ne livre aucun conteneur de défilement Rust, donc chaque exemple ci-dessous est du TSX.

## Axe, débordement et le fondu

`axis` choisit la direction de défilement — `vertical` (par défaut), `horizontal` ou `both`. Le conteneur écrit le débordement détecté par axe sur sa racine comme `data-h-overflow` / `data-v-overflow`, chacun valant `none` / `start` / `end` / `both`, pour qu'un hôte puisse styler une affordance de bord en CSS pur. La détection utilise une zone morte de 1 px, si bien qu'une mise en page sous-pixel ne rapporte jamais de débordement.

`fade` masque la fenêtre sur les côtés où du contenu se cache encore. `fadeDistance` (96 par défaut) est la distance cachée en pixels sur laquelle une bande allumée s'approfondit d'une coupe nette à la bande pleine, si bien que tirer la bande agrandit le fondu de queue et que revenir en arrière le résorbe ; `0` ou une valeur négative dégénère en la forme binaire où tout bord allumé saute directement à la bande pleine.

Un conteneur a besoin d'une boîte bornée de son contexte — un étirement de grille, une hauteur maximale, un parent flex — sinon il n'y a rien à faire défiler.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

L'exemple horizontal est le cas pour lequel existent la barre de défilement en surcouche et les fondus d'axe en ligne : une bande plus large que sa boîte. `align="center"` y est aussi valide et centre le contenu qui tient, tandis que le contenu qui déborde retombe sur le début en ligne — le centrage sûr que `justify-content: center` ne peut pas donner, parce qu'il rogne au lieu de faire défiler.

## Ancrages, indications de sélection et lueur de débordement

Trois opt-ins reposent sur la détection. `overflowGlow` allume les bords physiques qui cachent encore du contenu et respire, pour les surfaces qui ont retiré la barre native et doivent encore dire « il y en a plus » ; `selectionHint` allume le bord haut ou bas quand un descendant correspondant à `selectionSelector` (par défaut `aria-current`, `aria-selected="true"` ou `.is-active`) se trouve hors de la bande visible. Les deux montent le peintre partagé [HkEdgeGlow](./edge-glow.md) comme enfant non défilant de la racine, et c'est pourquoi la bande ne s'éloigne jamais avec le contenu.

Les slots `dockTop` / `dockBottom` tiennent un ancrage qui reste épinglé pendant que le contenu défile : dans le `dockMode="pin"` par défaut, l'ancrage est un frère flex non défilant de la fenêtre, si bien que la fenêtre rétrécit de sa hauteur et que la hauteur de fenêtre restante se voit sous un contenu court. `dockMode="ride"` monte l'ancrage bas dans le flux à la place, après le contenu, derrière un espaceur de bloc exactement à la hauteur mesurée de l'ancrage — un contenu court traîne l'ancrage juste dessous lui, un contenu long obtient le même air en fin de défilement. `ride` est ignoré sur `axis="horizontal"`, et il est documenté comme non pris en charge avec `autoFollow`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

Un ancrage épinglé est un frère flex : la boîte que vous donnez au conteneur est toute la surface, l'ancrage en prend sa propre hauteur, et le contenu défile dans ce qui reste. `dockFade` est actif par défaut et s'applique à un ancrage épinglé : le bord bas se dissout dessous en cours de défilement, puis la bande se retire une fois que la dernière ligne est à ras, pour qu'une liste arrêtée ne reste pas ombrée en permanence.

## Clavier, nommage et l'API exposée

`keyboardScroll` (actif par défaut) rend la fenêtre focalisable avec `tabindex="0"` et gère les flèches, Page précédente / Page suivante, Début et Fin — mais seulement tant que la fenêtre elle-même détient le focus, si bien qu'un input ou un bouton intérieur garde ses propres touches. Un modificateur maintenu fait sortir, pour que l'IME et le zoom du navigateur soient intacts. `scrollRole` et `scrollLabel` nomment la fenêtre ; utilisez un rôle non-live comme `region` pour du contenu en flux, parce que `log` et `feed` annoncent chaque ligne ajoutée.

Le composant expose une surface impérative : `scrollTo`, `scrollToElement`, `scrollToEnd`, `scrollToStart`, `getScrollElement`, `getScrollTop`, `refresh`, `getOverflow`, `isNearEnd`, `recheck` et une ref `backTopVisible`. `approachEnd` plus `approachDistance` émettent `approachEnd` quand la fenêtre arrive à moins du seuil de sa fin verticale — l'accroche du chargement infini. Les deux sont des fonctionnalités interactives, donc il n'y a pas d'exemple fixe ici.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## Accessibilité

- La fenêtre est focalisable par défaut (`keyboardScroll`), et c'est ce qui permet à un utilisateur au clavier d'atteindre du tout la région de défilement ; le désactiver échange la conformité contre une étape de tabulation en moins.
- `scrollRole` et `scrollLabel` sont la surface ARIA de la fenêtre. Une région défilante sans l'un ni l'autre est sans nom : donnez à une région de défilement qui tient un contenu distinct `scrollRole="region"` et un `scrollLabel` pour qu'elle apparaisse dans la liste de repères d'un lecteur d'écran.
- Préférez un rôle non-live pour du contenu qui grandit sans arrêt. `log` et `feed` portent une sémantique live implicite et liraient chaque ligne ajoutée à son arrivée.
- Début et Fin sautent au début et à la fin de la fenêtre sans changer le focus, si bien que la position de défilement peut bouger pendant que le focus clavier reste en place.
- La barre de défilement en surcouche est de l'habillage ; le défilement de la région reste celui du navigateur, donc un utilisateur au clavier ou de lecteur d'écran n'est jamais bloqué par la barre peinte.

## Composants associés

- [HkScrollPin](./scroll-pin.md) — du contenu collant dans la fenêtre de ce conteneur, avec un contrat d'espace blanc.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la pastille qui nomme la bande de lignes visibles d'une liste dans la fenêtre.
- [HkEdgeGlow](./edge-glow.md) — le peintre de bord partagé que ce conteneur monte pour `fade` et `overflowGlow`.
- [HkCard](./card.md) — une surface plus petite qui fait défiler son propre corps.
