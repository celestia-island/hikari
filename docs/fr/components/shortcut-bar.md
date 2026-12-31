---
title: Barre de raccourcis
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` est la bande de boutons de raccourcis placée au-dessus d'un clavier à l'écran dans une session distante : une rangée horizontale défilante de boutons d'action, chacun affichant un libellé et un accord `HkKbd` facultatif. Elle ne possède ni état clavier ni transport — un appui émet `action(item)` et l'hôte associe cet élément à une séquence de touches ou à l'action qu'il désigne.

- Utilisez-la pour la bande des accords courants au-dessus du clavier distant (la rangée « Space / Ctrl+f / flèches ») : un appui, une action de l'hôte.
- Les boutons sont des boutons d'**action**, pas des puces de filtre ou de bascule : rien ne reste sélectionné. Quand la bande choisit une valeur ou bascule des filtres, utilisez [Tabs](./tabs.md) ou [PillToggleGroup](./pill-toggle-group.md).
- Ce composant est **Vue uniquement** — il n'a pas de miroir Rust.

## Importation

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` prend `items` (obligatoire), `ariaLabel` (obligatoire) et `disabled` (par défaut `false`), et émet `action(item)`.

## Exemple vivant

La bande signale l'élément pressé et laisse à l'hôte le sens du raccourci. Ici le gestionnaire se contente d'enregistrer le libellé et l'accord reçus.

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

Un élément désactivé ou une bande désactivée n'émet jamais ; l'exemple garde **Undo** désactivé tandis que les trois autres boutons restent actifs.

## Disposition et comportement

La bande dispose ses boutons sur une seule rangée sans retour à la ligne qui défile horizontalement quand elle dépasse son rail ; la barre de défilement est masquée et le dépassement horizontal est contenu. Chaque bouton est `flex: none`, donc une longue bande défile au lieu d'écraser les libellés. Chaque élément rend une icône décorative facultative, le libellé et, quand `chord` est défini, une suite de touches `HkKbd`.

`disabled` sur la bande désactive tous les boutons, tandis que `disabled` sur un élément ne retire que celui-ci. Les deux états se transmettent à l'attribut natif `disabled` et aucun n'émet `action`. Le champ `icon` accepte un composant ou un VNode Vue et se rend toujours avec `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## Accessibilité

- La racine est un `role="group"` nommé par le `ariaLabel` obligatoire ; l'hôte localise cette chaîne.
- Chaque élément est un `<button type="button">` natif dont le libellé est le nom accessible, donc l'ordre de tabulation, le focus et l'activation Entrée/Espace viennent de la plateforme.
- L'accord se rend via `HkKbd`, qui est `aria-hidden` par contrat ; un raccourci qui doit être annoncé appartient au libellé de l'élément ou à la description de l'hôte.
- La bande n'expose jamais `aria-pressed` ni d'état sélectionné : ses éléments sont des actions, pas des bascules. Les éléments désactivés utilisent l'attribut natif `disabled`.

## Composants associés

- [VirtualKeyboard](./virtual-keyboard.md) — le clavier à l'écran au-dessus duquel cette bande se place généralement.
- [RemoteInputDock](./remote-input-dock.md) — la barre d'ancrage qui héberge le panneau clavier.
- [ActionTileGrid](./action-tile-grid.md) — la grille de tuiles d'action pour les commandes distantes ponctuelles.
