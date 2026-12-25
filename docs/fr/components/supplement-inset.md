---
title: Encart complémentaire
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset Encart complémentaire

`HkSupplementInset` est le slot supplémentaire d'une surface de bouton : un second contrôle — un bouton de menu « … », un glyphe de réglages — qui ne prend aucune place tant que la surface est au repos et coulisse ouvert à côté du contrôle principal quand l'utilisateur le survole ou le focalise, ou quand l'hôte le révèle.

- Il n'est pas lui-même un bouton. Il dispose deux contrôles frères que l'hôte fournit ; pour un bouton à icône autonome, utilisez [HkIconButton](./icon-button.md).
- Pour cacher tout un groupe d'actions jusqu'au survol d'une ligne, utilisez [HkHoverRevealAction](./hover-reveal-action.md), qui superpose son extension au lieu de repousser le contenu.

## Importation

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

Ce composant est livré uniquement dans la bibliothèque Vue ; il n'a pas de miroir Rust.

## Structure

Le composant a deux slots. `default` est le contrôle principal ; `supplement` est le contrôle supplémentaire. Ils finissent en contrôles frères dans une même surface — le supplément ne doit jamais être imbriqué dans le bouton principal, puisqu'un bouton ne peut pas en contenir un autre. La largeur sur laquelle le supplément s'ouvre est mesurée sur son contenu, si bien que l'hôte ne déclare jamais de pixels.

## Révélation au survol et au focus

`revealOnHover` est actif par défaut : déplacer le pointeur sur l'encart, ou y placer le focus, ouvre la colonne du supplément — le contenu principal est repoussé à gauche et le supplément apparaît en fondu. La transition suit le contexte d'animation, si bien que les utilisateurs en mouvement réduit obtiennent des états instantanés.

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## Basculer au clic

`revealed` est la source contrôlée : c'est l'hôte qui le bascule — à la pression de l'option déjà active, qui est aussi le chemin tactile là où le survol n'existe pas. `closed` est l'état éteint de l'hôte : il garde le supplément fermé même sous un survol persistant, pour qu'une désactivation sur écran tactile soit observable au lieu d'être défaite par le survol collant qu'un appui laisse derrière lui.

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## Accessibilité

- Au repos, le supplément est en `visibility: hidden` : il est hors de l'arbre d'accessibilité et ne peut pas être tabulé. Le révéler bascule la visibilité immédiatement — seules la largeur et l'opacité s'animent.
- Les utilisateurs au clavier atteignent le supplément par le focus interne : tabuler depuis le contrôle principal révèle la colonne avant que le focus n'y entre.
- Donnez à un supplément à icône seule son propre `aria-label`.

## Composants associés

- [Button](./button.md) — l'occupant habituel du slot principal.
- [HkIconButton](./icon-button.md) — l'occupant habituel du slot supplémentaire.
- [HkHoverRevealAction](./hover-reveal-action.md) — une alternative par superposition pour les actions de ligne.
