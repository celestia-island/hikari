---
title: Ligne de liste
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow Ligne de liste

`HkListRow` est une entrée de liste de cartes : une puce d'icône teintée facultative, une colonne principale (titre, sous-titre et un slot par défaut libre) et une colonne de queue épinglée à l'extrémité en ligne pour pastilles, commutateurs ou boutons. La ligne est `role="listitem"` par défaut et ne devient un contrôle que si vous le demandez — `clickable` ajoute l'approfondissement sur toute la ligne (curseur, lavis de survol, anneau de focus, étape de tabulation, Entrée et Espace). L'anatomie — surface bordée, lignes à un même retrait séparées d'un filet, jamais un `ul` / `ol` brut — est le standard « lignes de carte » de la famille console, et elle a été copiée-collée dans dix vues avant de devenir un composant.

- La bande qui empile ces lignes et possède la surface de liste, les filets de séparation et l'état vide est [CardList](./card-list.md). Cette page ne couvre que la ligne.
- Recourez à une ligne quand chaque entrée est un enregistrement qui se lit de haut en bas : un serveur, un thème, une requête enregistrée. Quand les données sont tabulaires — plusieurs colonnes comparables par enregistrement — la liste est un tableau à la place.
- Les lignes livrent deux genres de contrôles au niveau de la ligne : le slot `trailing` (toujours visible, partie du contenu propre de l'enregistrement) et la voie `actions` (boutons à icône libellés par nom, qui restent cachés jusqu'à ce qu'on les sollicite). Le slot `trailing` est là où la ligne garde ses contrôles au repos ; `actions` est là où vit son menu d'options.
- Un tableau `actions` d'un seul élément est la même idée de « actions de ligne » que [RowActions](./row-actions.md), qui est le composant autonome déclencheur plus popup que le reste de la bibliothèque utilise. Les deux sont des composants différents avec un balisage différent ; lequel choisir fait l'objet de la dernière section.

## Importation

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

La forme Rust est une fonction ordinaire, `ListRow(ListRowProps { … })` ; dans `rsx!`, la forme élément est `ListRow { … }` et chaque prop peut être omise. Le composant n'a aucune feuille de style propre : ses règles vivent dans la feuille de la liste de cartes, que le registre Rust porte déjà sous `card-list`.

## Anatomie : icône, colonne principale et queue

La ligne est une ligne flex d'au plus trois cellules. `icon` (Vue : n'importe quel composant d'icône) se rend dans l'`HkIconChip` standard, et `iconTone` choisit sa teinte dans la palette de la carte de statistique — `primary` par défaut, plus `success`, `warning`, `error`, `info` et `muted`. La colonne principale suit : `title` et `subtitle` ont chacun leur ligne et s'ellipsent tous deux plutôt que d'élargir la ligne, et le slot par défaut se rend dessous comme corps libre de la ligne. La cellule de queue est le slot `trailing`, poussé à l'extrémité en ligne et rendu seulement quand le slot porte quelque chose.

Omettre `icon` retire entièrement la cellule de puce, pour que la colonne principale commence au retrait propre à la ligne. Vue type `icon` comme un composant et le monte à la taille de glyphe propre à la puce ; le miroir Rust prend un `MdiIcon` typé et rend la même puce, si bien que les deux formes produisent des boîtes identiques avec une plomberie de glyphe différente.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

Le corps libre d'une ligne est le slot par défaut (Vue `slots.default`, Rust `children`), rendu après le sous-titre dans la colonne principale. C'est la place d'une barre de progression, d'une rangée d'étiquettes, d'un paragraphe — de tout ce qui fait encore partie de l'identité de l'enregistrement plutôt que de ses contrôles de queue, et c'est pourquoi le slot est dans la colonne principale et pas à côté.

## Approfondissement et le clic qui s'arrête au bord

`clickable` transforme toute la ligne en cible de pression. Il pose le curseur de pointeur et le lavis de survol, donne à la ligne `tabindex="0"`, et fait émettre à Entrée et Espace `click` avec l'événement d'origine — le même événement qu'une pression de pointeur. Sans `clickable`, la ligne est inerte : aucune étape de tabulation, aucun gestionnaire, aucun changement de curseur.

Deux gardes viennent avec. Les pressions dans la colonne `trailing` et dans la voie `actions` s'arrêtent à leur enveloppe, pour qu'un commutateur basculé dans la cellule de queue ou un bouton de suppression dans la voie d'actions ne sélectionne jamais aussi la ligne — le rapport de terrain du 2026-11-13 était une suppression par ligne qui ouvrait aussi la ligne. Le clavier synthétise un `click` ordinaire qui remonte sur le bouton focalisé, et la garde vit donc sur les conteneurs et couvre les deux chemins.

**[D]** La garde est aussi la raison pour laquelle le parcours clavier diffère entre les deux formes. Vue vérifie `e.target !== e.currentTarget` dans le gestionnaire de keydown de la ligne et laisse tranquilles les touches qui remontent d'enfants focalisables ; le miroir Rust n'a pas de cible d'événement, donc son gestionnaire de keydown lit la touche et agit — la garde de remontée s'écrit par la vérification supplémentaire de Vue plutôt que par le miroir.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Le `ListRow` Rust prend l'émission `click` comme `onclick` ; le miroir le clone deux fois, une dans le gestionnaire de pointeur et une dans le gestionnaire de keydown, pour que les deux sites d'appel partagent une seule valeur de gestionnaire et qu'aucune branche ne puisse lui survivre. La forme Vue ci-dessous est l'interactive : la première ligne met le compteur à jour quand on la presse et le commutateur de la seconde bascule sans y toucher, ce qui est le contrat d'arrêt de propagation vu en direct.

## La voie d'actions : surcouche, persistante et le menu tactile

`actions` est le tableau de contrôles d'options de la ligne : `{ name, icon?, danger?, disabled?, onSelect }`. `name` est obligatoire, parce que c'est la seule identité du bouton — le texte de l'infobulle sur les appareils à pointeur et le libellé de la ligne de menu au tactile, où une infobulle ne se déclenche jamais.

`actionsMode` choisit la disposition. `overlay` (le défaut) gare le tableau hors du flux : il ne coûte aucune largeur à la ligne, reste caché, et couvre temporairement le contenu de queue pendant qu'il est sollicité — survol ou focus clavier sur les appareils à pointeur, une tape au tactile. `persistent` donne au tableau la dernière colonne et le garde visible. `role="toolbar"` et `actionsLabel` nomment la voie pour la première disposition.

La voie a aussi une seconde face, choisie par l'appareil plutôt que par un prop. Sur une fenêtre tactile d'abord, la ligne rend un déclencheur `⋯` au lieu des boutons par action ; ce déclencheur porte `aria-haspopup="menu"` et `aria-expanded`, ouvre un menu popup dont les lignes sont les noms d'action, et seul l'`onSelect` de l'action choisie s'exécute. `actionsMenuLabel` nomme ce déclencheur et le titre du menu, retombant sur `actionsLabel`.

La voie est réservée à Vue. Le `ListRow` Rust n'a ni `actions`, ni `actionsMode`, ni déclencheur tactile — les contrôles d'une ligne Rust sont ceux que l'hôte met dans `trailing`.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

Aucun événement ne porte de pression de voie, donc la ligne n'a toujours qu'une seule émission — `click` — et la voie ne la produit jamais : c'est l'`onSelect` propre à chaque action qui est le rapport, exactement comme les rappels par action des `actions` attachées de [Tabs](./tabs.md).

## Actions de ligne dans une ligne, et RowActions à côté

Deux composants offrent désormais « un `⋯` sur une ligne », et ils ne sont pas interchangeables :

- **La voie** (`actions` de ce composant) est une propriété d'une ligne de liste. C'est une barre d'outils de boutons à icône nommés sur les appareils à pointeur et un seul déclencheur de menu au tactile, elle vit dans la dernière colonne propre à la ligne, et elle est nourrie par le tableau `HkListRowAction`.
- **`HkRowActions`** est un bouton à icône ghost autonome avec un popup `HkMenu` facultatif, des émissions `open` / `select`, un palier `size` et un libellé par défaut localisé. C'est l'affordance générale de contrôle de ligne pour les tableaux et tout autre conteneur qui n'est pas une liste de cartes. Voir [RowActions](./row-actions.md).

Une liste de cartes qui veut l'affordance ordinaire `⋯`-plus-menu peut mettre un `HkRowActions` dans `trailing` au lieu d'utiliser la voie ; une ligne de tableau utilise `HkRowActions` et n'a aucune voie.
<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Propriétés** — `ListRow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Lignes à valeur, chevron et désactivées

`value` ajoute une colonne d'état alignée à droite entre la colonne principale et le slot de fin — « On », « Auto », un compteur — stylée en ellipse pour qu'une valeur longue ne pousse jamais le contrôle de fin hors de la ligne. `chevron` ajoute un `ChevronRight` décoratif après le slot de fin (aria-hidden) : il signale une ligne de navigation sans ajouter de libellé.

`disabled` rend toute la ligne inerte : elle rend `aria-disabled="true"`, retire l'étape de tabulation et le contrat de survol cliquable, et une ligne cliquable cesse d'émettre `click` sur appui pointeur comme sur Enter ou Space. Le contenu de fin garde son garde stopPropagation, donc un interrupteur ou bouton que l'hôte laisse actif conserve ses propres pressions.

Le miroir Rust porte les mêmes trois champs (`value: Option<String>`, `chevron: bool`, `disabled: bool`) et rend le même balisage `hk-list-row-value`, `hk-list-row-chevron` et `hk-list-row-disabled`, la ligne désactivée retirant son tabindex, son clic et ses gestionnaires keydown.

## Accessibilité

- La ligne est `role="listitem"` ; `CardList` fournit le `role="list"` autour, et les deux vont ensemble — un élément de liste hors d'une liste n'est annoncé comme rien de particulier.
- `clickable` est ce qui rend la ligne atteignable : il ajoute `tabindex="0"` et un gestionnaire Entrée / Espace, si bien que la ligne est une étape de tabulation et se comporte comme un bouton sans réclamer le rôle. Une ligne `clickable` dans un conteneur qui navigue déjà (une tuile enveloppée d'un lien) mettrait deux activations sur une seule étape.
- La puce d'icône est en `aria-hidden`, donc une ligne à icône seule n'a aucun texte accessible. Donnez à une telle ligne un titre ou un sous-titre, ou faites porter à son slot par défaut le texte que la puce remplace.
- **[D]** La teinte par défaut de la puce diffère : l'`iconTone` de Vue vaut `primary` par défaut, tandis que le champ `icon_tone` de Rust ne porte aucun `#[default]` propre et retombe donc sur le défaut de `StatTone`, `muted`. Une ligne Rust qui devrait mener avec une puce primaire doit passer explicitement `icon_tone: StatTone::Primary` ; l'omettre rend une puce grise là où la ligne Vue en montre une teintée.
- `name` sur chaque action est le nom accessible du bouton (`aria-label`) et non de la décoration : une action sans `name` rend un bouton sans nom. `actionsLabel` nomme la barre d'outils, pour que la voie arrive comme « Record actions, toolbar » plutôt que comme une suite de boutons détachés.
- Au tactile, la voie se replie en un seul déclencheur portant `aria-haspopup="menu"` et `aria-expanded`, pour que l'état ouvert soit annoncé ; les lignes du menu portent les mêmes noms que la voie de pointeur montre en infobulles.
- La garde de clic est sémantique, pas cosmétique : sans elle, une suppression au niveau de la ligne approfondirait aussi, et un utilisateur au clavier obtiendrait les deux actions d'un seul Entrée.

## Composants associés

- [CardList](./card-list.md) — la surface qui empile les lignes, dessine les filets et rend l'état vide.
- [RowActions](./row-actions.md) — le déclencheur `⋯` autonome et son menu, pour les lignes qui ne sont pas des entrées de liste de cartes.
- [Badge](./badge.md) — le contenu habituel d'une cellule de queue.
- [Switch](./switch.md) — le contrôle de queue qui prouve la garde de clic : il bascule sans ouvrir la ligne.
- [IconChip](./icon-chip.md) — la puce par laquelle se rend l'icône de tête, avec sa palette de teintes.
