---
title: ContextMenuProvider Fournisseur de menu contextuel
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider Fournisseur de menu contextuel

`HkContextMenuProvider` est l'hôte monté une fois du menu contextuel de l'application. Enveloppez l'application dedans et chaque clic droit (ou appui long) que personne n'a revendiqué devient un menu à l'emplacement du pointeur ; le fournisseur rend le sous-arbre de l'application plus exactement **une** surface de menu, et jamais rien d'autre.

- Recourez-y une fois, près de la racine de l'application. Les menus par ligne ne sont pas son travail : un élément qui doit avoir son propre menu le lie localement (le `useContextMenuTrigger()` de Vue), et le fournisseur reste la surface unique sur laquelle toutes ces demandes atterrissent.
- C'est un **hôte, pas un menu** : les lignes, les niveaux, les sous-menus en cascade et la feuille basse mobile appartiennent au menu qu'il héberge. Côté Vue, ce menu est `HkMenu` (variante popup) ; côté Rust, la grammaire de menu est le slot de contenu de l'hôte, parce que `HkMenu` n'a pas de miroir Rust. La contribution propre au fournisseur est triple — l'état, la géométrie du pointeur et les deux chemins de fermeture.
- Comparez avec [Popover](./popover.md) (un panneau qui pend à un déclencheur) et [SelectPanel](./select-panel.md) (le déroulant d'un champ de sélection) : cette surface n'a **aucun déclencheur propre** — elle s'ouvre là où était le pointeur, donc *tout* ce qui est dehors est « dehors ».

## Importation

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

La forme Rust est `ContextMenuProvider(ContextMenuProviderProps { … })` ; le sous-arbre de l'application est `children: Element` (le slot par défaut) et le menu est `menu: Option<Element>`. Dans `rsx!`, le sous-arbre de l'application peut s'écrire directement comme enfants du composant. Fermé — ou ouvert sans `menu` — le fournisseur rend le sous-arbre de l'application et rien d'autre.

## Le quadrant décide de sa croissance

Le menu s'ouvre **à l'opposé des bords les plus proches du pointeur** : `bottom-start` dans la moitié supérieure gauche, `bottom-end` en haut à droite, `top-start` en bas à gauche, `top-end` en bas à droite. Les moitiés partagent la *fenêtre de popup* — la fenêtre moins la bande d'habillage d'application que l'hôte a réservée (`popupViewportRect()` en Vue) — si bien qu'un menu ouvert par-dessus la bande réservée d'une coquille de bureau grandit dans l'espace utilisable au lieu d'en dessous. Sans aucune fenêtre (pas de DOM en Vue ; pas de prop `viewport` en Rust), la réponse est `bottom-start`.

La géométrie du panneau est la géométrie partagée du panneau de sélecteur appliquée à une **ancre de taille nulle à l'emplacement du pointeur** (`pointAnchor` en Vue, un rect `width: 0, height: 0` en Rust), avec le décalage d'ancre par défaut de 6 px du `HkMenu` de Vue. C'est pourquoi un menu contextuel se place exactement là où le ferait tout autre popup de la famille, au lieu d'à une coordonnée sur mesure.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

Les deux cartes ne sont **pas** la même image, et c'est la comparaison honnête. La carte TSX est la vraie chose : un fournisseur côté Vue ne rend aucune surface tant qu'une demande n'arrive, donc son état statique est le sous-arbre nu de l'application — faites un clic droit sur la carte et le menu apparaît à l'emplacement du pointeur. La carte Rust n'a aucun canal de demande (il n'y a ni `provide`/`inject`, ni `useContextMenu`), donc son état *est* les props : `open` + `x`/`y` + `viewport` + `menu` peignent la surface ouverte statiquement, ici un menu `bottom-start` 6 px sous le pointeur en (120, 96) — `left:120px;top:102px` — avec des lignes que l'hôte a écrites lui-même (un glyphe par l'`Icon` de la crate, puis un libellé).

> **Note de capture.** La surface Rust est `div.hk-select-popout-host[data-side][data-align]` (le canevas de HkSelectPanel, compilé par le miroir `Select` — ce composant ne possède aucune feuille de style) enveloppant `div.hk-select-popout[aria-label]`, puis le `menu` de l'hôte. Vue rend la même grammaire par `HkMenu` + `HkSelectPanel`. Rien ici n'est téléporté côté Rust, donc la surface se peint là où elle est écrite.

## La demande contrôlée, et les deux chemins de fermeture

Vue garde `open`, `request` et un `menuEpoch` dans des refs et expose `open(request)` / `close()` par `provide(CONTEXT_MENU_KEY)`. Chaque ouverture incrémente l'époque, ce qui **remonte** l'instance `HkMenu` — un menu de remplacement démarre avec des niveaux de cascade propres, une garde de retour propre et aucun sous-menu survolé, sans courir une bascule fermer-puis-rouvrir à travers l'ordonnanceur.

Le miroir Rust n'a ni état de composant par instance ni canal provide/inject, il est donc entièrement **contrôlé** : l'hôte possède `open`, le déclencheur fournit `x`/`y` (plus le `viewport` facultatif), le `title` et le contenu `menu`, et il entend une demande de fermeture par `on_close`. Rien n'est stocké. Les deux canaux de fermeture sont Échap sur le panneau et un clic hors de la surface ; les deux appellent le même écrivain, exactement une fois par ouverture.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

La moitié basse de la même fenêtre 720×420 est l'autre couple de quadrants. Le pointeur de la carte Rust en (400, 320) tombe sous le milieu vertical, donc le menu grandit **vers le haut** — `data-side="top" data-align="start"` — ce que le premier exemple ne peut pas montrer. La carte TSX prend l'autre chemin : `defaults` installe le régime à l'échelle de l'application (un écouteur `contextmenu` au niveau de la fenêtre qui cède aux liaisons au niveau de l'élément, consulte les contributeurs enregistrés — le menu presse-papiers intégré revendique les cibles éditables — et supprime le menu de la plateforme partout ailleurs).

> **Manque Rust — pas de régime par défaut.** Il n'y a pas de prop `defaults` côté Rust ni d'analogue à `registerContextMenuDefault(...)` : le miroir rend ce que l'hôte lui remet et n'écoute jamais sur la fenêtre. Une application Rust qui veut « le clic droit est toujours à nous » câble son propre écouteur `contextmenu` et passe la demande.

`[D]` **Pas d'époque, pas d'état d'instance.** Le remontage `menuEpoch` de Vue existe pour qu'un menu frais démarre propre ; le miroir Rust ne rend aucun état d'instance de menu du tout (les niveaux et les lignes sont le contenu de l'hôte), donc il n'y a rien à réinitialiser — et rien qui *réinitialiserait* le menu en cascade d'un hôte entre deux ouvertures. Un hôte Rust qui implémente des cascades doit les effacer lui-même à la réouverture.

`[D]` Une demande d'ouverture **sans contenu** ne peint rien en Rust (`context_menu_surface_shown(open, has_menu)` est la barrière, exportée pour les hôtes qui veulent la poser). Le `HkMenu` fermé de Vue ne monte pas non plus de surface, mais une demande *ouverte* de Vue avec un tableau `items` vide peint quand même la boîte d'un niveau vide. Si les deux côtés doivent se ressembler sur une demande dégénérée, c'est l'hôte qui filtre la demande avant de la passer.

> **Défaut de la source (Rust).** Le `title` devient l'`aria-label` du panneau (`aria-label={title}`, écarté quand il est vide), mais le panneau ne porte **aucun `role="menu"`** — ce rôle, et les lignes dedans, sont l'élément `menu` de l'hôte. Un hôte Rust qui oublie le rôle livre un panneau sans libellé avec des boutons focalisables dedans ; le côté Vue obtient le rôle de `HkMenu`. La ligne `role="menu"` de l'exemple ci-dessus n'est pas une décoration facultative.

> **Défaut de la source (Vue).** `close(announce)` est documenté comme déclenchant `onClose` « exactement une fois par ouverture », et le drapeau à usage unique `justSelected` existe pour empêcher le `update:open(false)` de queue d'une sélection de le déclencher une seconde fois. Ce drapeau est un **unique booléen partagé par tout le fournisseur**, et `onSelect` le pose en même temps qu'il remet `request` à nul ; un menu que le gestionnaire de sélection ouvre entre-temps hérite du drapeau périmé, et sa propre fermeture est alors avalée sans aucune accroche. Le miroir Rust n'a qu'un seul écrivain de fermeture (Échap et le clic extérieur appellent tous deux `on_close`), donc il ne peut reproduire ni le double appel ni l'appel manquant — et c'est pourquoi une application Vue qui ouvre un menu depuis `onSelect` ou `onClose` ne doit pas traiter cette accroche comme un signal fiable de « fermé sans sélection ».

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `ContextMenuProvider`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La surface est nommée par `title` (`aria-label`), et le **rôle de menu appartient à l'hôte** : posez `role="menu"` sur le niveau et `role="menuitem"` sur les lignes. Rien ne transmet ce rôle depuis le fournisseur côté Rust ; côté Vue, il vient de `HkMenu`.
- Échap ferme le menu **depuis le panneau**, donc le panneau doit détenir le focus pour que la touche l'atteigne. Le `HkSelectPanel` de Vue focalise à l'ouverture ; le miroir Rust non — l'hôte doit déplacer le focus dans le menu à son ouverture et le rendre à l'élément qui l'a ouvert.
- Les deux côtés se ferment sur un `click` extérieur (le `HkMenu` de Vue installe un écouteur `click` en phase de capture sur `document` ; le bouclier Rust écoute le clic de la page). Une pression commencée dans le menu et relâchée dehors ne le ferme donc **pas** de chaque côté.
- Le clic droit n'est pas disponible à chaque utilisateur. Tout ce qu'un menu contextuel offre doit aussi être atteignable par une affordance visible (le bouton de menu de queue d'une ligne, la barre d'outils). Le menu contextuel est un accélérateur, jamais le seul chemin.
- Les utilisateurs au clavier atteignent un menu contextuel par Maj+F10 / la touche menu contextuel, qui déclenche `contextmenu` sur l'élément focalisé — le régime par défaut de Vue (`defaults`) route déjà cela ; un hôte Rust doit gérer la touche lui-même.
- `[D]` Le `HkMenu` de Vue ouvre une feuille basse pleine largeur avec une garde de retour sous 768 px. Le fournisseur Rust n'a **pas de feuille** : le panneau se rend à toute largeur. Un hôte qui veut la grammaire de feuille en monte une.
- `[D]` Le miroir Rust n'a ni retournement automatique, ni cascade, ni navigation clavier entre lignes — ce sont des contrats d'exécution de `HkSelectPanel` / `HkMenu` (boîtes mesurées, panneaux par niveau, écouteurs de document). Le quadrant est une *préférence* des deux côtés : en Vue, le panneau se retourne encore ensuite si le côté choisi ne peut pas l'accueillir ; en Rust, rien ne le fait.

## Composants associés

- [Popover](./popover.md) — la surface ancrée pour un contenu qui pend à un déclencheur.
- [SelectPanel](./select-panel.md) — le canevas déroulant que cette surface emprunte (`hk-select-popout*`) et la géométrie de panneau qu'il épingle au pointeur.
- [PopupSelect](./popup-select.md) — un sélecteur en forme de champ, quand le « menu » choisit une valeur plutôt que d'exécuter un verbe.
- [FloatingLayer](./floating-layer.md) — de l'habillage qui doit survivre aux fenêtres ; rien sur cette page ne flotte au-dessus d'un dialogue modal.
