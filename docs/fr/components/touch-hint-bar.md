---
title: TouchHintBar Barre d'indications tactiles
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar Barre d'indications tactiles

`TouchHintBar` est la moitié réservée à Rust de l'histoire des infobulles tactiles de la bibliothèque. A la différence de la barre Vue, c'est un vrai composant : une barre d'indication amarrée en haut au centre de la fenêtre, loin du doigt, qui montre ce que signifie un appui long sur un élément.

**Il n'y a pas de composant Vue de ce côté.** La bibliothèque Vue a la même barre sous forme d'**API d'exécution**, pas de composant : `installHkTouchHintBridge()` installe un reconnaisseur d'appui long tactile et au stylet au niveau du document sur les éléments `[title]`, `showHkTouchHintBar(text)` présente la barre impérativement, et `armTouchHint(el, text, opts)` arme le reconnaisseur pour un élément connu (la passation que fait `HkTooltip`). Les trois créent eux-mêmes le DOM de la barre, et le balisage et la feuille `.hk-touch-hint-bar` livrés se trouvent dans `runtime/touchHint.ts` / `runtime/touchHint.scss`. C'est pourquoi cette page ne documente que le composant Rust — il n'y a aucun `HkTouchHintBar` à importer, et la ligne Vue ci-dessus serait un nom inventé.

- Recourez au composant Rust dans un hôte qui sait déjà quelle pression était un appui long et ce que dit l'indication : c'est un **présentateur contrôlé** (`visible` + `text`), pas un reconnaisseur.
- Le minutage du reconnaisseur est exporté sous forme de valeurs et d'un prédicat pur, pour qu'un hôte qui possède le geste puisse reproduire exactement la sensation de Vue : `TOUCH_HINT_HOLD_MS` (450), `TOUCH_HINT_SLOP_PX` (10.0), `TOUCH_HINT_LINGER_MS` (2200) et `touch_hint_move_cancels(origin, point, slop)`.
- Une bulle de survol ancrée est un autre composant ([Tooltip](./tooltip.md)) ; cette page est le chemin du doigt.

## Importation

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

La forme Rust est `TouchHintBar(TouchHintBarProps { … })` ; dans `rsx!`, chaque prop — `text`, `visible`, `class` — peut être omise, et un `text` omis rend une barre vide.

## Affichée et cachée

La barre est un `div` avec `role="status"` et `aria-live="polite"`, contenant le texte d'indication sous forme de nœuds de texte uniquement (une indication n'est jamais du balisage). `visible` est l'état affiché : il ajoute `is-on`, la classe que la feuille anime et que le présentateur Vue bascule. Une barre cachée est encore dans le document — l'`opacity: 0` de la feuille la cache visuellement, et le texte reste dans une région live d'apparence vide jusqu'à ce que l'hôte la vide.

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## Le geste que l'hôte doit à la barre

Le composant n'a **ni reconnaisseur ni écouteurs au niveau de la page** : les écouteurs de capture de document de Vue pour `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` ne sont pas atteignables depuis l'artefact wasm livré, donc c'est l'hôte qui décide quelle pression est un appui long et qui remet le texte. Trois constantes et un prédicat gardent cet hôte honnête :

- Une pression devient une indication après `TOUCH_HINT_HOLD_MS` ; tout mouvement au-delà de `TOUCH_HINT_SLOP_PX` l'annule — la comparaison est stricte, donc un déplacement exactement sur la tolérance compte encore comme un maintien. `touch_hint_move_cancels` est cette arithmétique, et elle est euclidienne, pas par axe.
- Après que le doigt s'est levé, la barre s'attarde `TOUCH_HINT_LINGER_MS` ; une nouvelle pression, un défilement, Échap ou la perte de focus de la fenêtre la cachent immédiatement. Ce sont des écouteurs à lier côté hôte.
- Vue garde aussi le `user-select` / `-webkit-touch-callout` en ligne de l'ancre pendant la durée du maintien, et avale exactement un `contextmenu` d'appui long Android. Les deux sont ici des devoirs côté hôte ; le composant n'écrit aucun style en ligne sur l'ancre de personne.

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` est ajoutée après la classe de base et `is-on`, si bien que le rendu se lit `hk-touch-hint-bar is-on page-hint` — l'accroche propre à l'hôte, en dernier, exactement comme la fusion d'attributs de fallthrough de Vue.

## Écarts par rapport à l'exécution Vue

> **Écarts, déclarés dans la source.** Vue crée la barre à la première apparition ; le miroir la rend dès la première peinture parce qu'un composant Rust ne peut pas monter un élément depuis un chemin latéral impératif — rien n'est annoncé avant que l'hôte ne fournisse un texte, puisque `text` vaut `""` par défaut et qu'une région live vide n'a rien à lire. Vue enregistre la barre auprès du gestionnaire de popups et écrit le z de la bande en ligne ; la crate n'a pas de gestionnaire de popups, donc le repli `--hk-overlay-z-tooltip` de la feuille est toute l'histoire d'empilement. Et la classe de l'hôte arrive comme prop `class` au lieu d'un attribut de fallthrough Vue.

`touch_hint_bar_classes(visible, host_class)` est exporté pour un hôte qui construit lui-même la chaîne de classes ; il renvoie le même ordre en trois parties que le composant émet.

<!-- api:start -->
## API

### Rust

**Propriétés** — `TouchHintBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## Accessibilité

- La barre est `role="status"` + `aria-live="polite"` : elle s'annonce une fois, sans interrompre, remplaçant une infobulle native illisible pour les utilisateurs tactiles.
- Elle n'est ni ancrée au doigt ni un popup : aucune relation `aria-describedby` avec l'ancre n'est créée, donc l'annonce est une phrase nue que l'utilisateur de lecteur d'écran doit relier à l'élément qu'il a pressé. Gardez l'indication autosuffisante (« Hold to archive » plutôt que « This action… »).
- Une barre cachée garde son texte dans le DOM ; le présentateur propre de Vue fait de même. Videz `text` quand l'indication se retire si une phrase périmée dans une région live devait prêter à confusion.
- La barre n'est pas focalisable et ne prend aucune saisie clavier — Échap est géré par l'écouteur propre à l'hôte, pas par le composant.
- Texte seulement : passez une phrase, jamais du balisage, et évitez de charger l'indication pratique d'informations qui demandent aussi une couleur ou une icône pour être interprétées.

## Composants associés

- [Tooltip](./tooltip.md) — la bulle de survol ancrée pour les pointeurs capables de survol.
- [Toast](./toast.md) — la pile d'angle, pour les messages que l'application lève plutôt que pour les gestes.
- [PortalProvider](./portal-provider.md) — l'hôte de couche de surcouche Rust, si la barre doit se trouver dans une racine de portail plutôt que dans la page.
