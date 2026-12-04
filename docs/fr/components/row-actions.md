---
title: RowActions Actions de ligne
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions Actions de ligne

`HkRowActions` est le `⋯` standard de la bibliothèque au bord de queue d'une ligne de données. C'est un bouton à icône ghost au palier de taille du registre avec un nom accessible localisé, et il existe en deux modes : un **déclencheur** qui ne fait que rapporter la pression (`open`, portant le bouton lui-même pour qu'une fenêtre puisse lui rendre le focus à la fermeture), et un **menu** qui héberge un popup `HkMenu` par-dessus les éléments que vous lui donnez et rapporte le choix. Le composant existe parce que le même `HkIconButton` plus `MoreHorizontal` était refait à la main vue après vue ; ce qu'il normalise, c'est le glyphe, le palier de taille, le libellé et l'isolation du clic.

- Recourez-y quand le menu d'options d'une ligne doit s'ouvrir à côté de la ligne à laquelle il appartient : lignes de tableau, lignes de panneau, toute liste qui n'est pas une liste de cartes.
- Il possède l'affordance, jamais la destination. En mode déclencheur, c'est le consommateur qui décide ce qui s'ouvre ; en mode menu, le popup est celui de la bibliothèque, donc une ligne qui a besoin d'une fenêtre plutôt que d'un menu veut le mode déclencheur.
- La pression est empêchée d'atteindre les ancêtres, si bien qu'un déclencheur placé dans une cellule ou une ligne cliquable n'ouvre que lui-même. C'est le même contrat que suit [CopyBadge](./copy-badge.md), et la raison pour laquelle un perçage au niveau de la ligne ne se déclenche jamais deux fois.
- **Vue uniquement.** Il n'y a pas de forme Rust : `packages/components/src` ne livre aucun `RowActions`, et les lignes de liste de cartes du miroir expriment leurs contrôles par ligne par le tableau `actions` propre à [ListRow](./list-row.md). Une page Rust rend son propre bouton `⋯` et son propre menu.

## Importation

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

Le composant est un unique export par défaut du barillet, si bien qu'un seul chemin d'importation couvre à la fois le composant et le type d'élément que prend son prop `items`.

## Les deux modes

`label` est le nom accessible du déclencheur et, en mode menu, le titre du popup. Omis, il retombe sur le « Row actions » localisé de la bibliothèque (`hikari::table.rowActions`), si bien qu'un kebab sans nom n'atteint jamais la page.

`size` choisit un palier dans l'échelle de `HkIconButton` — `16 | 24 | 28 | 32 | 36 | 40`, `28` par défaut, le palier du registre sur lequel le patron de gestion de ligne a été normalisé. Le glyphe suit la boîte : 14 unités jusqu'à `28`, 16 à partir de `32`, pour qu'un grand déclencheur ne soit pas un petit kebab dans un grand anneau. `disabled` atténue le déclencheur, avale la pression et l'empêche de basculer le menu en ouverture.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

`opened` dans cet exemple est tout l'intérêt du mode déclencheur : la charge utile `open` est l'élément `<button>` du déclencheur lui-même, si bien que l'appelant peut la remettre à une fenêtre de gestion comme élément auquel rendre le focus à la fermeture. Elle n'est jamais `null` — le composant retombe sur l'élément cliqué si sa propre ref n'a pas atterri.

## Mode menu

Passez `items` et le même bouton devient l'ancre du menu : `aria-haspopup="menu"` et `aria-expanded` apparaissent sur le déclencheur, une pression bascule le popup, et une ligne choisie émet `select` avec le `HkMenuItem` entier (une fois que le popup s'est fermé). Chaque champ de `HkMenuItem` est disponible — `key`, `label`, `icon`, `danger`, `disabled`, `checked`, `badge`, `children` imbriqués — parce que le popup est le vrai `HkMenu` et non une copie réduite.

`placement` positionne le panneau de bureau : `bottom-end` par défaut, parce que les lignes reposent au bord de queue du tableau et qu'un panneau `bottom-start` pendrait hors de l'écran. Sous le point de rupture de 768 px à l'échelle de la bibliothèque, le même popup s'amarre en feuille basse mobile sur la surface de panneau partagée, et le placement ne s'applique plus.

Une seconde pression sur le même `⋯` ferme le menu. C'est délibéré : les couples kebab-plus-menu faits à la main que ce composant remplace basculaient à la nouvelle pression, et la contenance de cible de l'ancre dans le popup avalerait sinon la pression.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai `<button type="button">` de `HkIconButton` avec un `aria-label` pris de `label` (ou du « Row actions » localisé), si bien qu'un `⋯` sans texte visible a quand même un nom. Donnez-lui un libellé par ligne (« Actions for api-prod-01 ») quand plusieurs lignes sont à l'écran : « Row actions » répété vingt fois ne nomme rien.
- En mode menu, le déclencheur porte `aria-haspopup="menu"` et un `aria-expanded` vivant, si bien que l'état ouvert est annoncé et que le popup est identifié avant d'être ouvert. Le popup lui-même est nommé par `label` (l'en-tête de la feuille sur mobile, le libellé du panneau sur le bureau), et ses lignes sont de simples boutons atteints à la tabulation plutôt qu'une structure `role="menu"` — le contrat complet est sur [Menu](./menu.md).
- `disabled` pose l'attribut natif `disabled` sur le `<button>` du déclencheur (par `HkIconButton`), si bien qu'il est annoncé comme indisponible et saute l'activation au lieu d'avaler silencieusement une pression. Utilisez le `disabled` par élément propre au menu quand le déclencheur doit rester atteignable et que seules quelques entrées sont indisponibles.
- Le déclencheur empêche son clic de se propager, ce qui évite qu'une action de ligne déclenche aussi une navigation de ligne. Il n'arrête pas les événements clavier : une ligne qui écoute Entrée sur son propre gestionnaire de `keydown` verra encore la touche — donnez à une telle ligne le test de cible que documente [ListRow](./list-row.md).
- Le glyphe est une décoration dans un bouton nommé ; rien n'est annoncé pour lui, et aucun état ne repose sur la forme du glyphe.

## Composants associés

- [ListRow](./list-row.md) — la ligne de liste de cartes, dont le tableau `actions` propre est la version en forme de liste de cette affordance.
- [Table](./table.md) — le conteneur où un déclencheur `RowActions` est la cellule de queue habituelle.
- [Menu](./menu.md) — le popup que monte le mode menu, avec ses éléments, son placement et son contrat clavier.
- [IconButton](./icon-button.md) — le bouton que ce composant compose ; utilisez-le directement quand le contrôle de ligne n'est pas un `⋯`.
- [CopyBadge](./copy-badge.md) — l'autre élément interactif qui suit la même règle « arrêter la pression » dans une cellule.
