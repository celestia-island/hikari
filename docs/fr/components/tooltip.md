---
title: Infobulle
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip Infobulle

`HkTooltip` est l'indication légère : une bulle de texte ancrée à un déclencheur, montrée après un court délai au survol ou au focus, et disparue quand le pointeur ou le focus s'en va. Côté Vue, le même composant porte aussi un second mode — `trigger="click"` — qui transforme la bulle en petite surface de confirmation avec ses propres actions.

- Recourez-y pour une annotation qui *décrit* un contrôle : le sens d'un glyphe, une valeur tronquée, un raccourci clavier. C'est du texte plus, en mode clic, une décision — jamais un menu de choix ; pour une liste, utilisez [PopupSelect](./popup-select.md), pour un panneau avec du contenu, utilisez [Popover](./popover.md).
- En mode survol, la bulle ne peut rien contenir que l'utilisateur doive cliquer, et elle ne bloque jamais le pointeur : la feuille pose `pointer-events: none` pour qu'une indication ne puisse jamais manger le clic qui l'a fait venir. Le mode clic ne rétablit les événements de pointeur que tant que la bulle est visible.
- Il se place à côté de [Popover](./popover.md) plutôt qu'au-dessus : les deux sont des surfaces du gestionnaire de popups (la bande des infobulles), et aucune n'est construite à partir de [FloatingLayer](./floating-layer.md). [SelectPanel](./select-panel.md) et [PopupSelect](./popup-select.md) ne le rendent pas ; une infobulle sur une ligne de sélecteur est une décision propre à l'hôte.

## Importation

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

La forme Rust est `Tooltip(TooltipProps { … })` ; le déclencheur est le champ `children: Element` et peut s'écrire directement comme enfants du composant dans `rsx!`. Chaque prop peut être omise — `text` vaut `""` par défaut (Vue le rend aussi facultatif, `String` avec `default: ""`), `placement` va en haut, `delay` à 300 ms.

## Survol, focus, délai et les quatre côtés

Une infobulle s'engage sur `mouseenter` et sur `focusin` (les événements de focus remontent, et c'est pourquoi l'enveloppe utilise le couple `in`/`out` plutôt que `focus`/`blur`). Après `delay`, la bulle apparaît ; sortir la cache et annule une apparition en attente. Dans le runtime Vue, la moitié « focus » suit l'heuristique `:focus-visible` de la plateforme : un caret qu'un script place après un geste de **pointeur** — une fenêtre qui pose le focus sur son premier contrôle à l'ouverture à la souris, un script hôte qui déplace le focus — n'est pas visible-clavier et n'ouvre pas d'infobulle — **sauf sur un contrôle qui accepte la saisie clavier** (`input`, `textarea` : la plateforme les marque toujours focus-visible, donc un champ texte titré dans une fenêtre ouverte à la souris montre quand même son infobulle) ; une fenêtre ouverte au **clavier** garde l'infobulle du contrôle qu'elle focalise, c'est le repère du lecteur clavier ; un moteur sans la pseudo-classe garde l'ancien comportement et s'engage à chaque focus. Une infobulle née d'un focus se retire au prochain `pointerover` hors du déclencheur (c'est l'ENTRÉE sur un élément étranger qui retire l'infobulle, pas le déplacement à l'intérieur) — le miroir Rust n'a aucune des deux règles, voir la note `[D]` sous Accessibilité. Un `text` vide n'affiche rien du tout — une bulle vide est pire que pas de bulle, et les deux moteurs d'exécution s'en gardent.

Le placement est l'un de quatre côtés — `top` (par défaut), `bottom`, `left`, `right` — avec un écart de 8 px (`TOOLTIP_GAP_PX` côté Rust, le même `TOOLTIP_GAP_PX` dans le `runtime/tooltipPosition.ts` de Vue). La géométrie est une **fonction pure** des deux côtés : `tooltip_position_declarations(rect, placement, max_width)` renvoie les cinq déclarations dans l'ordre de Vue — `width: max-content`, `max-width` facultatif, `top`, `left`, `transform` — et `tooltip_position_style` les joint en une seule chaîne en ligne.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

Les deux cartes rendent le même contrat DOM : `span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger` (le bouton) et `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`. La différence est *comment* la bulle devient visible — et dans les cartes de cette page, que ni l'une ni l'autre ne l'est : une prévisualisation statique ne peut pas survoler un déclencheur (voir la note ci-dessous).

> **La capture montre l'état caché (Rust, délibérément).** Vue monte le panneau paresseusement au premier engagement et bascule `.hk-tooltip-visible` ; le miroir Rust rend le panneau dès la première peinture et l'`opacity: 0` de la feuille le garde invisible — le commentaire de doc de la règle `HkTooltip.scss` le dit. Rien dans l'un ou l'autre exemple n'ouvre de bulle, et une prévisualisation statique ne peut pas survoler un déclencheur. La bulle visible ne fait donc **pas** partie des exemples de cette page ; sur la carte TSX, les mêmes deux boutons la montrent pour de vrai au survol ou au focus, après le délai.

`[D]` **Le porteur de visibilité diffère par dessein.** Vue bascule une classe ; le miroir Rust écrit l'`opacity` en ligne du panneau (0 ↔ 1) — exactement la déclaration que porte la règle `.hk-tooltip-visible` — parce que les hooks de corps de composant sont limités au rendu dans tairitsu 0.5.22 et qu'un drapeau `visible` ne vivant qu'un rendu serait réinitialisé par n'importe quel re-rendu parent. La classe reste dans la feuille pour la forme Vue et pour les hôtes qui la posent eux-mêmes.

`[D]` **L'anneau visible ne s'allume qu'après le placement (2026-12-16).** La classe `hk-tooltip-visible` de Vue dépend de `visible && placed` : une bulle nouvellement montée porte `hk-tooltip-unplaced` (le `visibility: hidden` de la feuille) jusqu'à ce que la passe de placement ait écrit ses coordonnées — une bulle en position fixe ne peut donc jamais se peindre à sa position statique, la fin de `body`, avant d'atteindre son déclencheur. Le miroir Rust n'est pas concerné : il n'a pas de téléportation (le popup se dessine sur place, à l'ancre), sa première image est déjà sur l'ancre et `reveal()` écrit toujours `opacity` directement.

`[D]` **Le montage paresseux n'est pas reproduit.** Le panneau de Vue n'existe qu'après le premier engagement (une liste dense d'étiquettes dont les infobulles n'ont jamais été survolées ne coûte ni nœud téléporté, ni enregistrement de bande, ni câblage de pointeur). Le miroir Rust rend le panneau dès la première peinture et ne s'enregistre jamais auprès d'un gestionnaire de popups.

## Ce que le miroir Rust ne fait pas

La géométrie Rust est la variante **minimale** de la passe de placement de Vue. Le calcul d'ancrage est celui de Vue, mais trois choses manquent, et elles manquent à dessein plutôt que par accident :

- la division `ancestorZoom(document.body)` (`runtime/cssZoom.ts`) — le facteur vaut 1,0 dans toute racine qui ne porte aucun zoom CSS ;
- la passe mesurer-et-borner d'`applyTooltipPosition` (retournement, plafond, rétrécissement, bornage à la gouttière de fenêtre) — une bulle qui déborderait au-delà de la gouttière n'est **pas** retournée ni rétrécie, elle garde son placement d'ancre ;
- l'arête `afterLeave` et tout pilote de transition de sortie, si bien qu'il n'y a aucun événement « sortie terminée » à rapporter.

`max_width` supplante encore le plafond de 280 px de la feuille, et il est écrit dans la même position que celle où Vue l'écrit (`width` d'abord, puis `max-width`).

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

Le plafond est tout l'intérêt de ces deux cartes : le même long texte s'enroule à `max-width: 120px` au lieu des 280 px de la feuille. Côté Rust, le style en ligne du panneau est `width:max-content;max-width:120px` dès la première peinture ; côté TSX, il est écrit quand la bulle s'engage. Ni l'une ni l'autre carte ne peut montrer la boîte enroulée de façon statique — survolez le déclencheur TSX, ou exécutez l'exemple Rust en compilation wasm.

Le modèle clavier, pour l'hôte qui doit le mirer : `ArrowDown` / `ArrowUp` et `Enter` appartiennent au déclencheur en usage normal ; l'infobulle elle-même ne possède aucune touche, et Échap ne fait rien en mode survol. En mode clic, la forme Vue se ferme sur Échap et sur une pression de pointeur hors du déclencheur et de la bulle, et rend le focus au déclencheur.

> **Ce que le miroir Rust ne peut pas exécuter : le tactile.** Vue remet une pression tactile ou au stylet à `runtime/touchHint.ts` (`armTouchHint(wrapper, text, { pointerId, origin })`) : un appui long montre une barre d'indications ancrée en haut, un appui bref ne montre rien, et les événements de souris synthétiques de la pression sont supprimés pendant 600 ms (`TOOLTIP_TOUCH_SUPPRESS_MS`). Le miroir ne peut pas exécuter ce reconnaisseur — il lui faut des écouteurs de capture au niveau du document, et `tairitsu_vdom::DomOps` est limité à l'élément. La pression sort donc par `on_touch_hint` comme une `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }`, et c'est l'**hôte** qui arme son propre appui long et monte `TouchHintBar`. Un hôte qui ne câble rien n'obtient aucune indication tactile : l'appui ne retombe pas sur la bulle ancrée, ce qui est exactement le « un appui bref ne montre rien » de Vue.

> **Défaut de la source (Rust).** L'identifiant du panneau est alloué par **rendu** (`next_tooltip_id()` dans le corps du composant), pas une fois par instance comme le fait Vue (`popupSeq` dans setup). Le commentaire de doc le reconnaît (« re-allocated per render instead of once per instance ») et garde l'accroche de mesure (`data-hk-tooltip-anchor`) synchronisée pour qu'un gestionnaire ne pointe jamais vers un élément périmé — mais chaque re-rendu d'une infobulle Rust réécrit l'identifiant sur l'enveloppe, sur `aria-describedby` et sur le panneau. Tout ce qui, hors du composant, a capturé l'identifiant (un test, le câblage `describedby` d'un hôte) devient périmé au re-rendu parent suivant.

> **Défaut de la source (Rust).** `aria-describedby` est rendu **statiquement** sur l'enveloppe, si bien que chaque infobulle de la page — y compris les milliers d'une liste dense qui ne s'affichent jamais — est un lien de description permanent. Vue le lie seulement tant que son panneau monté paresseusement existe (`visible`), et c'est pourquoi un lecteur d'écran en Vue n'annonce l'indication que lorsqu'elle est réellement levée. Côté Rust, la description est toujours attachée ; c'est un compromis assumé (le nœud du panneau existe toujours, donc le lien est toujours valide), mais il change ce que les technologies d'assistance lisent au focus.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `Tooltip`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## Accessibilité

- La bulle est `role="tooltip"` ; l'enveloppe est l'ancre qui la décrit. En Vue, l'enveloppe porte `aria-describedby` **tant que la bulle est visible** ; le miroir Rust le porte en permanence — voir le défaut de la source ci-dessus avant de compter sur le moment où une description est annoncée.
- Une indication est un supplément, jamais le seul nom. Mettez le vrai sens dans le texte du déclencheur ou dans son `aria-label` ; si l'infobulle disparaît à la perte de focus, un utilisateur au clavier qui ne survole jamais n'obtient rien.
- Le mode survol ne prend aucun événement de pointeur, donc la bulle ne peut jamais couvrir son déclencheur et ne peut pas elle-même être survolée. Ne mettez pas de liens dans des infobulles de survol — ils sont inatteignables par dessein.
- `trigger="click"` (Vue) est un contrat différent : la bulle devient `role="dialog"` avec `aria-haspopup="dialog"` et un `aria-expanded` vivant sur l'enveloppe, prend le focus à l'ouverture (`tabindex="-1"`), se ferme sur Échap (en rendant le focus au déclencheur) et sur une pression de pointeur extérieure, et marque le panneau fermé `inert` pour que ses actions ne soient ni étapes de tabulation ni annoncées. Utilisez-le pour les formes « êtes-vous sûr ? », et passez la question dans `text` — elle devient le titre `aria-labelledby` du dialogue.
- Tactile : une bulle ancrée sous le doigt cache précisément l'élément inspecté, et c'est pourquoi la balle est passée à la barre d'indications ancrée en haut des deux côtés. Rien ne s'affiche sur un appui bref.
- `[D]` Le miroir Rust n'a ni mode clic, ni `inert`, ni câblage de fermeture, ni restitution du focus. Une surface de confirmation côté Rust est un [Popover](./popover.md) avec son propre `on_open_change`, pas un `Tooltip`.
- `[D]` Le miroir Rust n'a ni garde de modalité de focus ni retrait au pointeur : il s'affiche sur chaque `focusin`, programmatique ou non, et ne se retire que sur focusout ou mouseleave. Une fenêtre qui place le caret par script fait donc toujours apparaître une infobulle Rust.

## Composants associés

- [Popover](./popover.md) — le frère interactif : le même ancrage, un vrai panneau, la fermeture et le focus.
- [IconButton](./icon-button.md) — le déclencheur habituel d'une indication de glyphe.
- [PopupSelect](./popup-select.md) — quand ce qui est à côté d'un contrôle est un choix, pas une description.
- [FloatingLayer](./floating-layer.md) — l'autre côté de la même bande : de l'habillage qui doit survivre aux fenêtres.
