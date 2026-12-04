---
title: PortalProvider Fournisseur de portail
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider Fournisseur de portail

`PortalProvider` est la couche de portail de la crate Rust : il possède le processus d'empilement d'entrées flottantes (menus déroulants, notifications, infobulles) au-dessus de la page et les rend par `PortalRender`, le membre qui dessine une couche par entrée. C'est la moitié fournisseur d'une surface d'API antérieure aux composants popover mirés, et c'est la pièce que lit `use_portal()` — une poignée de widgets plus anciens (dont le menu déroulant de suggestions de recherche) atteint la racine de surcouche par elle.

`PortalRender` n'a pas de page propre : c'est le moteur de rendu que `PortalProvider` monte à la fin de sa propre sortie, et la seule façon dont un hôte peut le bâtir directement est de fournir un `Signal<Vec<PortalEntry>>` explicite (voir « Rendre les entrées » ci-dessous).

- Recourez-y uniquement depuis une surface Rust **héritée** dont le code de popup appelle déjà `use_portal()`. Le nouveau code popover devrait utiliser les composants mirés ([Popover](./popover.md), [Menu](./menu.md), [Tooltip](./tooltip.md)), qui portent leurs propres couches.
- Le fournisseur est l'**hôte** de la couche : il publie le contexte, ouvre la racine fixe et rend ce qui y a été poussé. Il ne positionne pas les menus déroulants, ne place pas les infobulles et ne style pas les cartes de lui-même — ce sont les moteurs de rendu d'entrée de `PortalRender` qui le font.
- Les surfaces en forme de dialogue modal ne sont **plus** des entrées de portail : les variantes héritées `PortalEntry::Modal` / `Popover` ont été retirées avec les familles mirées `Modal` / `Popover`. Trois genres d'entrée subsistent : `Dropdown`, `Toast`, `Tooltip`.

## Importation

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

Il n'y a **aucun composant Vue de ce côté** : `packages/vue/src` ne fournit aucun `HkPortalProvider`. En Vue, un portail est le travail du moteur d'exécution lui-même (chaque popover, notification ou infobulle se téléporte dans la racine de surcouche — `ensureOverlayRoot()` — et enregistre sa bande auprès de `usePopupManager()`) ; il n'y a aucun composant fournisseur à monter, donc c'est une page réservée à Rust.

`PortalRender` est atteignable comme `hikari_components::portal::render::PortalRender` et par le `use hikari_components::*` du barillet racine (il vit dans un `pub mod render`), tandis que le prelude ne le porte **pas** ; `PortalContext` est réexporté explicitement depuis `hikari_components::portal`.

## Ce que fait le fournisseur

Il crée une liste d'entrées (`Signal<Vec<PortalEntry>>`), la publie comme `PortalContext` — `entries`, `add_entry`, `remove_entry`, `clear_all` — et rend ses enfants suivis d'un `PortalRender` lié à la même liste. `use_portal()` lit ce contexte et clone le descripteur, si bien qu'un widget peut pousser une entrée (`portal.add_entry.call(entry)` — appeler le champ `Callback`, pas la structure), en retirer une (`portal.remove_entry.call(id)`), ou vider la couche (`portal.clear_all.call(())`).

L'ordre des entrées est l'ordre de rendu, et c'est aussi l'ordre d'empilement : `PortalRender` numérote les entrées `10000 + index` dans une racine fixe à `z-index: 9999`. `remove_entry` conserve tout ce dont l'identifiant diffère de celui qui est donné ; `clear_all` vide la liste.

> **Défaut de la source — aucun des deux symboles du fournisseur n'est atteignable depuis `rsx!`.** `PortalProvider` est déclaré comme `pub fn PortalProvider(children: Element) -> Element` — un composant **sans** structure de props `#[define_props]` — et `PortalRender` prend des paramètres en ligne `#[props(default)]` plutôt qu'un type de props nommé. Dans un bloc `rsx!`, les deux échouent, chacun avec la même erreur de macro :

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

Les deux ont été essayés dans un exemple vivant de cet espace de travail de documentation et les deux ont échoué à la compilation (aucun binaire produit) : `rsx!` cherche une structure `<Name>Props` que la macro aurait générée, et aucune des deux fonctions n'en déclare. `PortalProvider` ne peut pas non plus être appelé directement — son paramètre est un `Element` nu, tandis que la macro a réécrit la forme appelable en une structure de props qui n'existe pas, si bien que `PortalProvider(children_element)` échoue sur une incompatibilité de type et `PortalProvider(PortalProviderProps { … })` sur une structure manquante. `PortalRender` est le seul qui a une forme directe : `PortalRender(Some(signal))` compile hors d'un bloc `rsx!`. Ni l'un ni l'autre ne peut tenir lieu de corps de barrière, donc cette page ne porte aucun exemple Rust vivant ; traitez les extraits ci-dessous comme du code illustratif, et non comme quelque chose que la barrière accepterait.

## Rendre les entrées

`PortalRender` prend `entries: Option<Signal<Vec<PortalEntry>>>` (par défaut `None`, qui ne rend rien du tout — ni racine, ni `div`) et fait correspondre chaque entrée à l'un de trois moteurs de rendu :

- **`Dropdown`** — une surcouche `position: fixed` couvrant la fenêtre, `pointer-events: auto`, avec la face de surcouche assombrie ou transparente de la feuille (`mask_mode`), puis la surface déroulante placée par la `strategy` de l'entrée : `Fixed(x, y)` la dépose à ces coordonnées, `TriggerBased { placement }` la calcule depuis `trigger_rect`, `MouseBased` atterrit aussi sur le chemin `TriggerBased`. Un clic sur la surcouche ferme l'entrée ; avec `close_on_select`, un clic sur un `.hk-menu-item` dedans la ferme aussi.
- **Entrée `Toast`** — une boîte `position: fixed` (`hk-toast`) épinglée à l'une de six positions par `position` (`TopLeft` … `BottomRight`, `BottomRight` par défaut), à 16 px du bord de la fenêtre.
- **Entrée `Tooltip`** — une bulle placée depuis `trigger_rect` et `placement` (les 12 directions), bornée à 8 px à l'intérieur de la fenêtre, avec un élément flèche facultatif.

Les entrées s'animent en deux phases — `Appearing` → `Visible` par une image d'animation demandée, et `Disappearing` → retrait 200 ms plus tard — pour qu'une surface qui s'ouvre et se ferme en mouvement ne soit pas retirée d'un coup. Sur l'hôte non wasm, la branche d'animation est compilée hors du binaire et une entrée se rend dans son état cible ; `use_animated_portal_entry` journalise aussi chaque phase, et c'est pourquoi les miroirs ailleurs n'utilisent pas cette couche.

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## Les types d'entrée

`PortalEntry` est le contrat d'entrée ; les trois variantes portent ce dont chaque moteur de rendu a besoin.

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` — `trigger_rect` est `(x, y, width, height)` en coordonnées de fenêtre, `children: Element`.
- `Toast { id, position, children }` — `position: ToastPosition`, `children: Element`.
- `Tooltip { id, trigger_rect, placement, content, arrow }` — `content` est un **`String`**, donc une infobulle par cette couche est du texte ordinaire par construction.

`PortalContext` ne tient que `entries`, `add_entry`, `remove_entry` et `clear_all` — il n'y a **aucun** helper `add_toast` / `add_dropdown` / `add_tooltip`. Chaque poussée est bâtie par l'appelant comme l'une des trois variantes de `PortalEntry`.

`generate_portal_id()` distribue des identifiants uniques au processus (`portal-0`, `portal-1`, …) depuis `PORTAL_ID_COUNTER`, si bien qu'un hôte qui pousse des entrées n'a pas à inventer de clés.

<!-- api:start -->
## API

### Rust

**Propriétés** — `PortalProvider`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**Propriétés** — `PortalRender`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- La racine du portail est un `div` fixe en `pointer-events: none` et `z-index: 9999` ; elle n'ajoute ni rôle, ni repère, ni nom, donc rien dedans n'est annoncé différemment du fait d'être un portail.
- Le focus n'est pas géré. Pousser une entrée déroulante ou de notification ne déplace pas le focus, ne le piège pas et ne le rend pas au retrait — un hôte qui a besoin d'un cycle de focus (un contrat « ouvert d'ici, la fermeture ramène là ») doit l'implémenter autour de l'entrée elle-même.
- La surcouche de `Dropdown` se ferme au clic mais n'est pas un dialogue : ni `role="dialog"`, ni `aria-modal`, ni gestion d'Échap. Un menu déroulant de portail ne s'annonce donc pas comme modal aux technologies d'assistance.
- Une entrée d'infobulle place une bulle mais n'attache aucun `aria-describedby` au déclencheur et ne donne au contenu aucun `role="tooltip"` ; un utilisateur de lecteur d'écran n'en entend rien. Passez la même phrase par un vrai [Tooltip](./tooltip.md) quand le texte porte du sens.
- Le moteur de rendu de l'entrée de notification est le `ToastPortalEntry` privé (sa boîte est `div.hk-toast`) ; ce n'est pas un composant public, donc aucun hôte ne le compose directement, et la région live doit venir du contenu de notification dedans.
- Échap, le verrouillage du défilement et le retour du focus appartiennent tous à l'hôte : la couche ne lit jamais d'entrée clavier.

## Composants associés

- [Popover](./popover.md) — la couche ancrée mirée que le nouveau code devrait utiliser.
- [Tooltip](./tooltip.md) — la bulle de survol ancrée avec sa propre mise en couche.
- [Menu](./menu.md) — la famille déroulante que l'entrée `Dropdown` précède.
- [Toast](./toast.md) — la pile d'angle du côté composant de l'histoire des notifications.
