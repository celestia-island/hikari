---
title: Grille de tuiles d'action
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` est une grille de tuiles d'action : des boutons pressables avec une icône au-dessus d'un libellé et une description facultative, pour les actions distantes ponctuelles telles que « basculer l'orientation », « afficher toutes les fenêtres » et « afficher le bureau ». Elle ne conserve aucun état de sélection — chaque appui émet `action(item)` et l'hôte effectue le travail.

- Utilisez-la pour un groupe de commandes ponctuelles sur une surface distante, disposées en grille CSS fixe ou adaptative.
- Ce n'est pas une grille de sélection : aucune tuile ne reste sélectionnée et aucune case à cocher n'est dessinée. Pour choisir une valeur dans un ensemble, utilisez `HkSelectionGrid` ; pour ajouter ou déposer des éléments, utilisez [AddTile](./add-tile.md).
- Ce composant est **Vue uniquement** — il n'a pas de miroir Rust.

## Importation

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` prend `items` (obligatoire), `label` (obligatoire), `columns` (`2`, `3` ou `4`, par défaut `2`), `minItemWidth` et `dense` (par défaut `false`), et émet `action(item)`.

## Exemple vivant

Chaque tuile rapporte son propre élément quand elle est pressée ; l'hôte décide si cela signifie un verrouillage d'orientation, une action de nœud ou autre chose.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

La tuile **Lock screen** désactivée reste visible mais ne peut pas être pressée, tandis que la tuile **Show desktop** en teinte danger émet comme les autres.

## Disposition et comportement

Chaque tuile est un `button.hk-action-tile` pleine largeur avec l'icône au-dessus du libellé et la description facultative en dessous. `columns` règle une grille CSS fixe de `2`, `3` ou `4` pistes égales ; définir `minItemWidth` passe à des pistes adaptatives dont chacune fait au moins cette largeur (plafonnée à la largeur du conteneur) et prend le pas sur `columns`. `dense` resserre le rembourrage et l'espacement. En dessous de 640 px, les grilles fixes à 3 et 4 colonnes se replient à deux colonnes, et en dessous de 420 px, toute grille fixe se replie sur une seule colonne.

Le `disabled` d'un élément se transmet à l'attribut natif du bouton et supprime `action`. `tone: "danger"` peint la tuile avec les jetons danger existants sans ajouter de couleur ; le champ `icon` accepte un composant ou un VNode Vue et se rend avec `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## Accessibilité

- La racine est un `role="group"` nommé par le `label` obligatoire ; l'hôte localise cette chaîne.
- Chaque tuile est un `<button type="button">` natif dont le libellé est le nom accessible, donc le focus, l'ordre de tabulation et l'activation Entrée/Espace viennent de la plateforme.
- L'enveloppe de l'icône est `aria-hidden`, donc les technologies d'assistance lisent le libellé une fois, jamais un nom d'icône en double.
- La grille n'expose ni `aria-pressed` ni état de sélection : ce sont des actions, pas des bascules. Une tuile désactivée utilise l'attribut natif `disabled` et n'émet aucun `action`.

## Composants associés

- [ShortcutBar](./shortcut-bar.md) — la bande de puces de raccourcis au-dessus du clavier distant.
- [AddTile](./add-tile.md) — la tuile pointillée d'ajout / dépôt pour faire grandir une liste.
- [SectionCard](./section-card.md) — l'enveloppe de section qui regroupe généralement une rangée de tuiles d'action.
