---
title: SkeletonList Liste squelette
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList Liste squelette

`HkSkeletonList` est le substitut de chargement empilé : un bloc en forme de liste de lignes, toutes de même hauteur et séparées par un seul espace, dessiné pendant que les vraies lignes sont encore en chemin. C'est la facilité côté Vue construite à partir de [HkSkeleton](./skeleton.md), pour qu'une page de liste n'ait besoin que d'un composant au lieu d'une boucle d'atomes.

- Une barre unique, un avatar ou un substitut de taille quelconque est un [HkSkeleton](./skeleton.md) : ce composant ne dessine jamais que des lignes pleine largeur.
- Une attente dont la forme n'est pas une liste — un diagramme, une carte, une page entière — revient à un [HkSpinner](./spinner.md) ou à un jeu de blocs squelette placés à la main.
- Une fois la requête terminée sans aucune ligne, le substitut cède la place à un [HkEmptyState](./empty-state.md).

## Importation

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

Ce composant n'a pas d'équivalent Rust : la crate miroir ne livre que l'atome [HkSkeleton](./skeleton.md), dont le prop `rows` couvre le même cas côté Rust.

## Nombre, hauteur et espacement

`count` est le nombre de lignes à dessiner (`3` par défaut), `itemHeight` la hauteur de chacune (`"40px"` par défaut, la hauteur d'une ligne de liste typique) et `gap` l'espace entre elles (`"8px"` par défaut). Alignez `count` sur les lignes qui tiennent au-dessus de la ligne de flottaison, plutôt que sur la taille de page : une liste substitut plus longue que la fenêtre défile sans jamais finir, ce qui n'est jamais l'impression souhaitée.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## Teinte

`tone` passe directement aux atomes : `primary` (par défaut) ou `muted`, le gris plus calme d'une liste posée sur un panneau teinté. Toutes les lignes d'une même liste partagent la teinte, parce qu'une liste dont certaines lignes sont claires et d'autres foncées se lit comme des données plutôt que comme un substitut.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## Accessibilité

- La liste est `aria-hidden`, et chaque ligne à l'intérieur aussi : rien ici n'est du contenu, et un lecteur d'écran ne doit pas parcourir une colonne de lignes vides.
- L'état de chargement appartient à la région qui possède la liste — posez-y `aria-busy="true"` pendant la récupération des lignes et retirez-le quand elles arrivent.
- Gardez la géométrie du substitut proche des vraies lignes (hauteur et espacement) : le but est de réserver la mise en page, et un écart produit exactement le saut que le squelette existe pour éviter.
- Comme les lignes n'ont pas de nom, la région a aussi besoin de son propre texte d'occupation ou de son titre ; le substitut seul ne dit rien aux technologies d'assistance.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## Composants associés

- [HkSkeleton](./skeleton.md) — l'atome de substitut unique dont cette liste est faite.
- [HkEmptyState](./empty-state.md) — le panneau à afficher quand le chargement ne renvoie rien.
- [HkSpinner](./spinner.md) — l'indicateur d'occupation pour une attente dont la mise en page n'est pas une liste.
- [HkLoadingVeil](./loading-veil.md) — une surcouche bloquante quand toute la surface attend.
