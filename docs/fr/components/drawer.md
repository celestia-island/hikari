---
title: Drawer Tiroir
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer Tiroir

`HkDrawer` est la fenêtre amarrée : un panneau qui glisse depuis l'un des quatre bords par-dessus un arrière-plan assombri et flouté. Il porte la même grammaire de fenêtre que [HkModal](./modal.md) — une barre de titre avec un ✕, un corps défilant, une bande de pied facultative, un piège de focus, la fermeture par Échap et par la surcouche, une entrée d'historique pour le geste retour — mais sa géométrie vient du bord auquel il s'amarre plutôt que d'un cadre centré.

- Recourez-y quand la surface est un **rail latéral** (navigation, filtres, volet de détail à côté de la liste) ou une **feuille** assumée qui ne doit pas ressembler à un dialogue modal — un volet de réglages, un fil de commentaires, un jeu de filtres.
- Recourez à [Modal](./modal.md) quand la tâche doit ressembler à une interruption, et à [AdaptiveDialog](./adaptive-dialog.md) quand la feuille basse est la réponse *téléphone* à un dialogue centré plutôt que la forme voulue à toutes les largeurs.
- `side="bottom"` est la forme feuille téléphone de la famille : il s'amarre sur l'écart de feuille partagé, se plafonne à la formule de fenêtre de la famille et empile la zone de sécurité de la barre d'accueil dans son pied. Les amarrages latéraux (`left` / `right`) gardent leur géométrie de bureau sur téléphone.

## Importation

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

La forme Rust est une fonction ordinaire, `Drawer(DrawerProps { … })`. Dans `rsx!`, chaque prop peut être omise, et un tiroir fermé ne rend rien. `HkPad` est le seul type de prop hors du glob de la crate — il vit dans `hikari_components::utils`, pas dans le prelude.

## Côtés, tailles et surcouche

`side` vaut `left` / `right` (par défaut) / `top` / `bottom`. `size` est la longueur du panneau **sur l'axe d'amarrage** : sur les côtés verticaux, elle devient `width` avec `max-width: 85vw`, sur les côtés horizontaux `height` avec `max-height: 70vh`. Ainsi `size="480px"` désigne un rail de 480 px de large en `right` et une bande de 480 px de haut en `top`, bornée au plafond de 70 vh. Les chaînes de longueur CSS sont le contrat — les préréglages nommés `small` / `medium` / `large` du tiroir hérité retiré ont disparu.

`overlay` dessine l'arrière-plan assombri et nourrit aussi `aria-modal` ; le désactiver laisse le panneau seul sur la page, ce qui est la bonne forme pour un rail permanent mais la mauvaise pour tout ce qui est modal. Une pression sur la surcouche ferme quand `closable` **et** `overlay` sont actifs. Vue n'a pas de drapeau séparé pour cette condition ; la forme Rust ajoute `mask_closable` par-dessus (`true` par défaut, pour que le comportement par défaut corresponde à Vue) et une pression exige `closable && overlay && mask_closable`.

`padding` retune le corps par le jeton partagé `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`) ; absent, il garde la marge intérieure de 1 rem du corps de la feuille. Un hôte Rust écrit `Some(HkPad::Sm)` et importe le type depuis `hikari_components::utils` ; la barrière ci-dessous omet le prop pour rester dans le prelude. `panelClass` est la soupape d'échappement pour le panneau téléporté — les attributs passent à une racine de composant, pas à un panneau dans la racine de surcouche — et elle est ajoutée après le modificateur de côté, ce qui est la façon dont les hôtes délimitent les surcharges de marge du corps et du pied.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

Les deux cartes sont le même panneau ouvert peint statiquement : `hk-drawer-panel hk-drawer-left`, 288 px de large, plafonné à 85 vw. `drawer_panel_style(side, size)` et `drawer_panel_classes(side, panel_class)` côté Rust sont les jumeaux purs du `panelStyle` et de la liste de classes de Vue, si un hôte veut raisonner sur la géométrie sans rendre.

## L'en-tête, le corps et la bande de pied

L'en-tête se rend quand `title` **ou** le slot `header` est présent. Le slot **remplace** le span de titre plutôt que de le rejoindre — c'est pourquoi [AdaptiveDialog](./adaptive-dialog.md) compose son propre bloc `title + slot` pour la coquille téléphone. Le ✕ se place à la fin en ligne de cette bande chaque fois que `closable` est vrai ; avec `closable: false`, la bande n'a aucune fermeture, et Échap et la surcouche ne ferment plus le tiroir non plus.

Le corps est le défileur (`.hk-drawer-body-wrap` le positionne, `.hk-drawer-body` est la région de défilement), et la bande de pied n'existe que si le slot `footer` est passé — il n'y a pas de prop `footerActions` ici, donc un appelant qui veut une rangée d'actions l'écrit dans le slot.

**[D]** Différences visibles dans la forme Rust :

- **Aucun mouvement ; la classe de transition reste.** La machine de surface de Vue applique un couple `-from` puis `-to` pour une transition et laisse le panneau ouvert sans classe supplémentaire. Le miroir n'a aucun pilote de transition, donc le panneau ouvert porte sa classe `-enter-active` toute sa vie et la surcouche porte la sienne. Rien n'anime à l'entrée (sans l'image `-from`, il n'y a **aucun** état de départ à interpoler) et rien n'anime à la sortie (fermer retire immédiatement le panneau — aucune classe de sortie n'est émise du tout). Un effet secondaire visible : la règle `-enter-active` (transform seulement) **remplace** la transition `width` / `height` déclarée sur `.hk-drawer-panel`, si bien qu'un hôte qui anime un changement de `size` perd cette morphose tant que le panneau est ouvert. C'est une perte de fidélité, pas une fonctionnalité — le miroir ne morphe jamais les tailles lui-même.
- **Aucun bandeau z.** Vue écrit le `z-index` de la surcouche et du panneau depuis le gestionnaire de popups (panneau = surcouche + 1). Le miroir n'en écrit aucun : l'ordre du DOM — surcouche, puis panneau — plus le contexte d'empilement de l'hôte décident. Un hôte qui a besoin d'une bande la délimite par `panel_class` ou ses propres jetons.
- **Aucun `<Teleport>`.** Comme le miroir de `Modal`, le tiroir rend sur place ; la feuille met déjà les deux couches en `position: fixed`.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## Les quatre amarrages, et à quoi sert chacun

`bottom` est le seul amarrage dont la géométrie **téléphone** diffère de sa géométrie de bureau : à 767 px ou moins, il cesse d'être une simple bande fixe et rejoint la famille des feuilles — il s'amarre sur l'accroche partagée `--hk-sheet-bottom-gap`, se plafonne à la formule de la famille (`100vh`/`100dvh` moins le retrait haut) avec `!important` pour que le `max-height` en ligne de `size` perde, prend le coin de 12 px de la famille, et empile la zone de sécurité de la barre d'accueil dans la marge de son pied. Les amarrages latéraux gardent leur propre géométrie à toute largeur, y compris leur contrat de pied.

`top` est la bande déroulante (une barre d'outils, une bande d'avis) et partage les règles de géométrie horizontale avec `bottom`, sans le traitement téléphone de la famille feuille. `left` / `right` sont les rails : le panneau arrondi sur son bord intérieur seulement, une bordure sur le bord intérieur, et le même plafond de 85 vw.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## Interaction

La carte interactive garde `modelValue` dans une `ref` : le ✕, la pression sur la surcouche et Échap émettent tous `false`, et l'hôte le réécrit. Vue pousse aussi une entrée d'historique `backGuard` à l'ouverture (active par défaut, conditionnée par `closable`) pour que le geste retour du système ferme le tiroir au lieu de naviguer dans la page, et restaure le focus sur l'ouvreur après la sortie. La forme Rust n'a ni l'un ni l'autre — son `on_close` est le canal unique de fermeture et la capture ne l'exécute jamais. Sur écran tactile, un tiroir gauche ou droit suit aussi le glissement horizontal : dépasser 35 % de la largeur du panneau — ou un flick rapide — le ferme ; un glissement plus court revient en arrière.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propriétés** — `Drawer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## Accessibilité

- Le panneau est le dialogue : `role="dialog"`, `aria-modal` lié à `overlay` (si bien qu'un panneau sans arrière-plan est annoncé comme non modal), `aria-label` tiré de `title`, et `tabindex="-1"` pour qu'il puisse prendre le focus. Vue retire entièrement l'attribut `aria-label` quand il n'y a pas de titre, si bien qu'un tiroir sans titre est sans nom — et un tiroir dont le titre vient du slot `header` doit se nommer autrement (un `aria-labelledby` sur votre propre contenu, ou un titre).
- Vue piège la tabulation dans le panneau, focalise le premier élément focalisable quand la phase d'ouverture arrive et rend le focus à l'ouvreur après la sortie ; le ✕ est un vrai bouton nommé par la clé i18n `hikari::drawer.close` (« Close »). Échap ne ferme que tant que `closable`, et il cède à un contrôle imbriqué qui a déjà consommé la touche.
- La surcouche est une surface de fermeture au pointeur, sans rôle et sans étape de tabulation ; le chemin clavier vers le même résultat est Échap. La pression sur la surcouche est conditionnée par `closable` (et par `overlay`), si bien qu'un rail non fermable ne peut pas être écarté par un appui égaré.
- Sur téléphone, l'amarrage bas est une feuille, pas une page plein écran : il reste plafonné sous le retrait haut pour que l'habillage de pile de fenêtres au-dessus reste visible, et son pied garde la zone de sécurité de la barre d'accueil dégagée.
- **[D]** Le panneau Rust écrit `aria-label` *sans condition* — `aria-label=""` quand le tiroir n'a pas de titre — parce qu'rsx ne peut pas omettre conditionnellement un attribut. Vous ne pouvez pas atteindre l'attribut depuis l'hôte pour en ajouter un ; nommez un tiroir à slot d'en-tête seul depuis l'intérieur de son contenu. Les technologies d'assistance ignorent un libellé vide, si bien que le résultat pratique est un dialogue sans nom plutôt qu'un dialogue mal nommé.
- Le panneau Rust ne livre ni piège de tabulation ni restauration du focus, et Échap ne l'atteint que tant que le focus est dans le panneau — une page purement Rust doit déplacer le focus dans le tiroir après l'avoir ouvert (le panneau est focalisable par `tabindex="-1"`).
- Sur écran tactile, un panneau gauche ou droit est aussi une surface de fermeture par glissement (35 % de la largeur, ou un flick rapide). Comme l'overlay, elle ne répond qu'au pointeur : le chemin clavier pour fermer reste Escape, et le geste est soumis à `closable`.

## Composants associés

- [Modal](./modal.md) — le cadre centré avec la même grammaire de fenêtre.
- [AdaptiveDialog](./adaptive-dialog.md) — un dialogue qui utilise l'amarrage bas de ce tiroir comme coquille téléphone.
- [ConfirmDialog](./confirm-dialog.md) — une confirmation compacte quand la décision est un choix à deux boutons.
- [ProgressDialog](./progress-dialog.md) — une fenêtre de progression non fermable.
- [MenuPanel](./menu-panel.md) — le conteneur de lignes qui remplit habituellement le corps d'un rail.
