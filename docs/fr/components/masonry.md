---
title: Masonry Mosaïque
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry Mosaïque

`HkMasonry` est une mosaïque légère et mesurée : le flux d'éléments se répartit en colonnes flex indépendantes, chaque carte tombant dans la colonne actuellement la plus **courte** selon sa hauteur **mesurée**, si bien que chaque colonne se lit comme une pile contiguë — une carte après une carte, jamais une bande de rangée qui attend son voisin le plus haut. Il ne possède ni défilement ni virtualisation ; c'est un bloc ordinaire qui se dimensionne sur son contenu.

- Son frère virtualisé, propriétaire du défilement et groupé par seaux est [HkWaterfall](./waterfall.md). Recourez à ce composant quand le jeu de cartes est borné et vit dans une surface que l'hôte fait déjà défiler — un corps de dialogue, un tiroir de réglages, une section de page.
- Une liste de cartes sur une seule colonne est un `HkCardList` ; si chaque carte a la même hauteur, une grille ordinaire est plus simple qu'un empilement.
- Le composant livre une forme Vue et aucun miroir Rust, donc un hôte Rust sur la même surface garde sa propre mise en page.

## Importation

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

Il n'y a pas de pendant Rust : `packages/components/src` ne porte aucune `Masonry` ni primitive de mosaïque, donc l'empilement n'existe que côté Vue.

## Empilement mesuré

Chaque carte repose dans une enveloppe que le composant observe avec un `ResizeObserver` : quand le contenu d'une carte change de hauteur — des lignes échangées sur place — la nouvelle hauteur est rapportée et tout ce qui se trouve en dessous se rempile. L'enveloppe est transparente à la mise en page (`min-width: 0`) et existe pour que l'observateur ait une boîte stable par clé, quel que soit ce que rend la carte. Un rapport de hauteur nulle (un sous-arbre `display: none`) est ignoré, si bien qu'une carte cachée garde sa dernière hauteur connue plutôt que d'empoisonner le tableau.

C'est la raison pour laquelle la mise en page est faite de colonnes flex plutôt que de multicol CSS : un équilibreur multicol fragmente le contenu et peut se périmer, en gardant la hauteur de colonne d'avant le changement et en rognant les cartes à l'ancien bord bas ; les colonnes flex n'ont rien à fragmenter — une carte est placée entière ou la mise en page est fausse.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## Colonnes

`columns` est un compte ou `"auto"` (par défaut) ; `"auto"` déduit le compte de la largeur mesurée de la racine et de `columnMinWidth` (220 px par défaut), jamais en dessous de un. Parce que chaque colonne partage `flex: 1 1 0`, une hauteur mesurée dans une colonne reste valide dans toutes les autres — ce point fixe est pourquoi la boucle mesure/empilement converge après une redistribution au lieu d'osciller.

Les éléments vont **du premier au dernier** dans la colonne actuellement la plus courte, si bien que l'empilement garde l'ordre de lecture autant que les hauteurs le permettent. Une hauteur que les observateurs n'ont pas encore rapportée compte pour **une unité** plutôt que zéro : avec de simples zéros, tous les totaux resteraient égaux et le balayage abandonnerait tout le flux dans la première colonne, donc un flux non mesuré s'empile de façon avide en compte et se corrige à la première passe d'observation.

Les colonnes sont espacées par des marges entre voisines, jamais par un `gap` de conteneur, pour qu'une colonne vide repliée ne coûte aucun écart d'aucun côté — une colonne sans cartes (moins d'éléments que de colonnes) se replie à largeur nulle au lieu de laisser la survivante à demi-largeur à côté d'un fantôme. Les hôtes règlent la densité avec la propriété personnalisée `--hk-masonry-gap`, qui pilote à la fois l'écart vertical entre cartes et la marge horizontale entre voisines.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## Vide et clés

`itemKeyOf` fournit l'identité stable sur laquelle le tableau des hauteurs et les déplacements entre colonnes sont indexés ; sans lui, c'est l'index de position qui indexe le flux, ce qui se rend encore mais remesure chaque enveloppe dès qu'un élément est retiré du milieu. Un tableau `items` vide rend le slot `empty` à la place des colonnes, dans la même racine.

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibilité

- La racine tient son nom d'`ariaLabel` ; sans lui, la mosaïque est un `div` sans nom et un utilisateur de lecteur d'écran rencontre ses cartes sans région à sauter.
- L'ordre de lecture est l'ordre DOM des colonnes, et l'empilement parcourt le flux du premier au dernier par colonne la plus courte, si bien que la position DOM d'une carte n'est pas sa position dans `items`. Quand l'ordre du flux compte, donnez à chaque carte son propre titre et faites du titre l'unité navigable.
- L'enveloppe mesurée est transparente à la mise en page et ne porte aucune sémantique propre, donc le nom accessible de la carte reste celui de la carte.
- Le composant n'ajoute aucune gestion clavier : toute étape de focus est celle du contenu, dans l'ordre normal du document.

## Composants associés

- [Waterfall](./waterfall.md) — le frère virtualisé, propriétaire du défilement et groupé par seaux, pour les flux de discussion.
- `CardList` — la liste de cartes sur une colonne, avec pagination et état vide.
- [Card](./card.md) — la carte que rend habituellement le slot `card`.
- [EmptyState](./empty-state.md) — le panneau que rend habituellement le slot `empty`.
