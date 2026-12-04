---
title: SelectPanel Panneau de sélection
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel Panneau de sélection

`HkSelectPanel` est la **surface** déroulante qu'ouvre un sélecteur, détachée du déclencheur du sélecteur : donnez-lui une ancre et un contenu de lignes et il se comporte exactement comme le panneau que `HkSelect` aurait ouvert — panneau de bureau d'un côté du déclencheur, feuille basse sur téléphone, voile, poignée, titre et les lignes.

- Recourez-y quand vous voulez l'*aspect et le comportement* d'un déroulant sans être un `<select>` : popovers de filtre ancrés à des boutons à icône, popovers de liste de cases, sélecteur à balisage de ligne personnalisé. Pour un contrôle en forme de champ qui possède déjà son déclencheur, utilisez [PopupSelect](./popup-select.md) ; pour un menu de verbes, [ContextMenuProvider](./context-menu-provider.md) emprunte ce canevas ; pour un contenu de panneau libre sans modèle d'options, [Popover](./popover.md).
- C'est l'extrémité **structure** de la chaîne : [PopupSelect](./popup-select.md) est le composant qui place un déclencheur devant une liste type sélecteur, et côté Vue c'est lui qui compose `HkPopover`, pas ce panneau. Ce qu'ils partagent est la grammaire DOM interchangeable (`hk-select-popout*`, `hk-select-sheet*`, `.hk-select-option`) et l'aide de géométrie — et c'est pourquoi un menu contextuel, un panneau de sélecteur et un popover de panneau atterrissent tous de la même façon contre leur ancre.
- Deux bandes de contenu, et elles comptent : le slot par défaut **défile**, l'en-tête épinglé non. Mettez un champ de recherche à filtrage en direct dans `pinnedHeader` et il reste en place pendant que le catalogue défile dessous.

## Importation

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

La forme Rust est `SelectPanel(SelectPanelProps { … })`. Deux noms de props diffèrent de ceux de Vue : l'ancre est un **rect** (`SelectAnchorRect`, la même forme que `PopoverAnchorRect`), et le *slot* `pinnedHeader` de Vue est `pinned_header: Option<Element>`. Les lignes sont un modèle typé (`Vec<SelectOption>`) plutôt qu'un balisage arbitraire.

## Placement, parité de largeur et plafond

`placement` vaut `bottom-start` (les deux défauts), `bottom-center`, `bottom-end`, `top-start`, `top-center` ou `top-end`. `offset` est l'écart à l'ancre (4 px des deux côtés) et `matchAnchorWidth` lie la largeur minimale du panneau au déclencheur, ce qui est la parité sélecteur dont tout déroulant a besoin.

`maxHeight` ne plafonne que le **panneau de bureau** et rien d'autre : il est publié comme `--hk-select-panel-max-height` sur `.hk-select-popout`, et la feuille mobile l'ignore délibérément (une feuille épouse son contenu jusqu'au plafond de la famille, 80 % de la fenêtre). Une valeur malformée n'est pas assainie — elle devient invalide au calcul et se résout en `max-height: none`, c'est-à-dire sans plafond.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

Les deux cartes montrent le panneau ouvert sous un déclencheur : `div.hk-select-popout-host[data-side="bottom"][data-align="start"]` enveloppant `div.hk-select-popout[aria-label="Mailbox"]`, le plafond sur le panneau interne. Les lignes de Vue sont ce que rend le slot ; les lignes Rust sont générées depuis `options` avec les quatre marqueurs `data-*`. La carte TSX est un panneau fonctionnel — pressez le déclencheur, cliquez une zone de ligne, pressez Échap ou cliquez dehors ; la carte Rust peint le cadre donné, avec `active_branch` épinglé à `Popout` pour qu'un rendu serveur (qui rapporte une largeur de bureau) ne puisse jamais dériver vers la branche feuille.

> **Ce qu'une capture ne peut pas montrer (Rust).** Le panneau est rendu avec une géométrie en ligne `position: fixed` issue de `SelectAnchorRect`, et le miroir ne le téléporte pas ; il se peint donc dans la boîte que son hôte a écrite. C'est pourquoi chaque exemple de cette page passe une `anchor` explicite et garde le panneau dans une enveloppe bornée. L'attribut de bouclier `data-hk-outside` est **absent** dans un rendu statique — `outside_click::arm` rapporte « aucune page à écouter » hors navigateur — et son absence ici n'est pas un manque de comportement.

## Les deux formes d'affichage, et la bande épinglée

`sheetOnMobile` (`true` par défaut des deux côtés) amarre le panneau en feuille basse sous 768 px : voile (le clic ferme), panneau `role="dialog"` + `aria-modal="true"`, poignée, une rangée de titre avec un ✕, puis la liste. Au-dessus du point de rupture, c'est le panneau ancré. Vue décide une fois, à l'arête d'ouverture, et se souvient de la forme d'affichage de naissance (`activeBranch`) pour qu'un franchissement de fenêtre en vol se ferme dans la forme où il est né ; le miroir Rust prend cela comme prop contrôlé `active_branch`, ou redécide depuis la fenêtre vivante à chaque rendu.

`pinned_header` / le slot `pinnedHeader` est une décision structurelle, pas de style : avec lui, le panneau gagne un modificateur `is-pinned-header`, une tête `.hk-select-popout-pinned` et une région défilante `.hk-select-popout-body-host` → `.hk-select-popout-body` (la feuille gagne `.hk-select-sheet-pinned` entre la rangée de titre et le corps). Sans lui, le panneau garde le DOM d'avant le slot à l'octet près et défile comme une seule boîte.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

Les deux cartes portent la bande : la carte TSX par le slot `pinnedHeader` (c'est la *présence* d'un slot que lit `hasPinnedHeader()` à chaque rendu), la carte Rust par `pinned_header: Some(...)`. La colonne qui en résulte est la même — tête épinglée, hôte de corps, corps, lignes — et les lignes sont les mêmes marqueurs `.hk-select-option`. `max_height` atterrit encore sur le panneau, parce qu'avec un en-tête épinglé le panneau est la colonne flex fermée qui borne le corps.

> **Manque Rust — aucune transition, aucune morphose de taille, aucune barre de défilement en surcouche.** La crate ne livre ni transitions d'entrée/sortie (`hk-select-popout-*` / `hk-select-sheet-*` sont des noms de `<Transition>` Vue), ni machine de surface, ni garde de retour, ni `scrollIntoView`, ni barre de défilement en surcouche. Elle rend les mêmes boîtes et laisse la barre native à la feuille, qui la cache sur le corps exactement comme sur le panneau. La bande épinglée change où une barre de défilement *irait*, pas qu'il y en ait une.

## Touches, le clic extérieur et la répartition de l'état

Vue garde l'écrivain d'`open` dans le parent et `highlightedIndex` / `activeBranch` dans des refs locales ; le panneau transmet `keydown` depuis sa surface pour qu'un propriétaire doté d'un modèle d'options (comme `HkSelect`) puisse exécuter sa propre navigation aux flèches et à Entrée. Le miroir Rust ne stocke rien : `open`, `highlighted_index` et `active_branch` sont tous des props avec des écrivains `on_open_change` / `on_highlight_change` / `on_value_change`, et la grammaire des touches est le pur `select_panel_key_action(key)` : les flèches font avancer le curseur en bouclant, Entrée valide la ligne surlignée sauf si elle est désactivée, Échap ferme **et consomme la touche exactement une fois** pour qu'un dialogue hébergeant le panneau ne se ferme pas sur la même pression.

Le clic extérieur est le bouclier à l'échelle de la page de la crate, sur la branche panneau seulement (la feuille se ferme par son voile). Il demande le sélecteur du déclencheur dans `anchor_selector` — sinon un clic sur le déclencheur ferme le panneau avant que sa propre bascule ne s'exécute. `select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` est le prédicat exporté qu'un hôte peut poser directement.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

Le placement vers le haut est tout l'intérêt : un contrôle proche du bas d'une page ouvre son panneau **au-dessus** du déclencheur, et les deux cartes le disent par `top-start` (la géométrie Rust écrit `bottom` au lieu de `top`, pour qu'aucune hauteur de panneau ne soit nécessaire). La carte Rust ajoute `anchor_selector` parce qu'un rect ne peut pas répondre à « la pression a-t-elle atterri sur le déclencheur ? » — et `sheet_on_mobile: false` épingle le panneau côté Rust, ce que la carte TSX obtient gratuitement en ne quittant jamais le point de rupture de bureau dans un aperçu.

`[D]`**Ni retournement automatique, ni bornage.** Les deux fonctionnalités ont besoin de la boîte *mesurée* du panneau (`offsetWidth` / `offsetHeight`, la fenêtre de popup, le bornage à la gouttière) et la crate n'a pas de couplage ref + mesure. Le miroir Rust utilise le côté et l'alignement placés tels quels — exactement le chemin `autoFlip: false` de Vue — si bien que `data-side` / `data-align` portent l'orientation **placée** là où Vue écrit la **résolue**.

`[D]`**Aucune fermeture automatique au point de rupture.** Vue ferme un panneau ouvert quand la fenêtre franchit 768 px. La branche Rust est redécidée à chaque rendu (ou épinglée par `active_branch`) ; l'hôte réévalue au redimensionnement par le `select_panel_branch(sheet_on_mobile, viewport_width)` exporté.

> **Défaut de la source (Rust).** `SelectPanelProps::open` est documenté « Vue : `open`, obligatoire — CONTRÔLÉ (le parent possède le drapeau) » mais ne porte **aucun `#[default]`** — la table d'API générée ci-dessus montre un `false` dans la colonne Défaut seulement parce que l'outil retombe sur le défaut du type. Un site d'appel Rust *doit* donc bel et bien écrire `open:`, et `..Default::default()` produit discrètement `open: false`. Rien ne casse ; le risque est un hôte qui bâtit des props avec `..Default::default()` et ne rend rien en silence, parce qu'un panneau fermé produit un vnode vide par dessein (« un panneau fermé ne monte aucune surface »). Passez `open: true` (ou le vrai drapeau de l'hôte) explicitement.

> **Défaut de la source (Rust).** Le glyphe ✕ de la branche feuille est dessiné à `IconButtonSize::glyph_px` (20 px à la taille 32) plutôt qu'au 16 littéral de Vue, une divergence au niveau de la ligne que le miroir `IconButton` documente pour chaque appelant. C'est cosmétique, mais cela signifie que le bouton de fermeture de la feuille est visiblement plus grand côté Rust que côté Vue.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**Propriétés** — `SelectPanel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Accessibilité

- Nommez la surface avec `title` : il devient l'`aria-label` du panneau, et sur la feuille il est à la fois le titre et le nom accessible. Un panneau sans titre est une couche sans nom.
- La branche feuille est un vrai dialogue : `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, une poignée et un ✕ libellé par le « Close » localisé. La branche panneau n'a aucun `role` propre — ce sont les lignes qui sont censées porter la sémantique. Vue transmet `keydown` au propriétaire pour que son modèle d'options fournisse `aria-selected` / les rôles de liste ; le miroir Rust rend des marqueurs `div.hk-select-option` et laisse les rôles à l'enveloppe propre à l'hôte.
- Échap ferme une couche et consomme la touche (`select_panel_key_action` → `CloseAndConsume`), si bien qu'un dialogue hébergeant le panneau garde son propre Échap. Les flèches bouclent ; Entrée ne valide qu'une ligne validable ; toute autre touche est transmise.
- Le panneau doit détenir le focus pour que ses touches arrivent, et la feuille de Vue se focalise elle-même à l'ouverture. Le miroir Rust non — l'hôte déplace le focus dedans et le rend à la fermeture.
- Les lignes marquent l'état par des attributs de **présence seule** : `data-highlighted`, `data-checked`, `data-disabled` sont soit présents (`="true"`), soit absents, jamais `="false"`, parce qu'un `"false"` sérialisé correspondrait encore à un sélecteur `[data-*]`. Lisez-les comme des booléens, pas comme des chaînes.
- Mettez le champ de recherche dans `pinnedHeader`, pas dans le contenu défilant : sinon le premier balayage ferait défiler le filtre (et son anneau de focus) hors de la feuille.
- `[D]` Vue exécute un filtre de titre dupliqué sur la feuille mobile (`.hk-sheet-dup-title` cache le contenu qui débute en répétant le titre du panneau). Le miroir Rust ne rend que des lignes et ne scanne jamais ; la classe reste une accroche pour les hôtes qui insèrent leur propre balisage.

## Composants associés

- [PopupSelect](./popup-select.md) — le contrôle déclencheur-plus-liste bâti à côté de ce panneau.
- [Popover](./popover.md) — la surface ancrée générique, quand le contenu n'a pas de modèle d'options.
- [ContextMenuProvider](./context-menu-provider.md) — le menu ancré au pointeur sur ce canevas.
- [Select](./select.md) — le champ canonique dont cette surface a été extraite.
