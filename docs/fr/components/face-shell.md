---
title: Coquille de face
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell Coquille de face

`HkFaceShell` est le cadre unique sur lequel chaque face d'application accroche son habillage : une bande d'en-tête, une rangée de corps avec une barre latérale facultative (ou un tiroir mobile), une région de contenu qui soit défile dans une fenêtre avec marge intérieure (**mode document**), soit reçoit toute la surface à gérer elle-même (**mode scène**), une bande de pied fixe, et un slot de surcouches rendu en dernier. `HkAdminShell` est cette coquille épinglée en mode document ; une console qui possède sa propre barre d'actions ou un canevas qui possède son propre cycle de vie de contenu consomme ce composant directement.

- Consommez-le directement quand la face est une scène — un plateau 2D, une scène 3D — ou quand la face apporte sa propre barre d'actions et ne doit pas hériter du canal du wrapper d'administration.
- Consommez [AdminShell](./admin-shell.md) quand la page est une console documentaire ordinaire : même cadre, plus le câblage de la barre d'actions et l'absence délibérée de mode scène.
- Le cadre ne livre **aucune feuille de style propre** dans aucun des deux langages : il rend les classes utilitaires d'administration de l'hôte et quelques accroches de mise en page `hk-`, si bien qu'un hôte qui ne livre pas cette feuille de style d'habillage obtient la structure et pas la parure.

## Importation

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` et ses types de charge utile de slot (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, `HkFaceShellSidebarSlot`, `HkFaceShellUserPanelSlot`, `HkFaceShellFooterSlot`) sont dans le barillet Vue, si bien qu'un wrapper d'hôte peut typer son propre objet `slots` contre eux et obtenir une vérification des paramètres slot par slot. Côté Rust, `FaceShell` est un composant **de racine de crate** et ses props sont dans le prelude ; l'énumération de mode est `FaceShellContentMode` et celle du style de rail `FaceShellRailStyle`, toutes deux aussi à la racine de la crate.

## Mode document et mode scène

`content_mode` choisit l'hôte *autour* du contenu, pas le contenu : en mode document, la scène de contenu est enveloppée dans une fenêtre défilante (`overflow: auto`) à l'intérieur d'une enveloppe de marge intérieure, si bien que la face fait défiler la page pour vous ; en mode scène, la scène est rendue nue et la face possède le défilement, les canevas et les couches flottantes. La scène elle-même est la même dans les deux modes — avec un `content_key` elle passe par le fondu enchaîné de la famille pour qu'un échange de page se dissolve, et sans lui le slot se rend directement.

`content_padding` ne vaut qu'en mode document et est appliqué à l'intérieur de la fenêtre pour que les ombres des cartes ne soient jamais rognées au bord. `content_bleed_on_mobile` est l'opt-in canevas par page : sous le point de rupture, la moitié horizontale de la marge intérieure est abandonnée tandis que le dégagement vertical survit ; une valeur de marge que le scanner ne peut pas réécrire en sûreté retombe sur la valeur telle quelle.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

La carte documentaire est une page de console ordinaire : margée, défilante et indexée pour qu'un changement de route se dissolve. Le slot en Vue est une fonction qui reçoit la charge utile de densité ; dans le miroir, un slot est un élément, donc l'hôte lit la densité depuis ses propres props.

## Le slot de surcouches, et pourquoi le mode scène existe

Le mode scène est la différence pour laquelle ce composant existe. Un plateau, un canevas ou une scène 3D doit remplir la région sous l'habillage sans enveloppe de marge intérieure et sans fenêtre défilante propre au cadre — la scène gère les deux, parce qu'une molette au-dessus d'une surface de dessin doit zoomer, pas faire défiler une page. Passer `contentMode: FaceShellContentMode::Stage` (Vue : `contentMode="stage"`) abandonne les deux enveloppes et rend la scène de contenu directement dans l'élément principal.

`overlays` se rend après la bande de pied, dans la racine de la coquille, pour que les couches flottantes qu'une face possède — une palette d'outils, une mini-carte, une pile de notifications — reposent au-dessus des bandes propres au cadre sans être téléportées nulle part.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

Deux noms à surveiller dans cette barrière : `content_mode` est la graphie du miroir pour le `contentMode` de Vue, et la variante d'énumération est `FaceShellContentMode::Stage`. Le slot de surcouches est `Option<Element>`, donc il a besoin de `Some(…)`.

## La barre latérale, le tiroir et le rail

La barre latérale est facultative et a deux vies. Sur le bureau, elle se rend comme `<aside>` à `sidebar_width` (`224px` par défaut) et est entièrement cachée quand `sidebar_collapsed` est posé ; sur mobile (sous `mobile_breakpoint`, `1024` par défaut), elle passe dans un `Drawer` que l'hôte ouvre par `mobile_open` et entend en retour par `on_mobile_open_change`. `nav_title` libelle le tiroir, `drawer_panel_class` ajoute une accroche de portée à son panneau, et `user_panel` est le pied du tiroir.

`sidebar_collapsible` opte pour la capacité de rail d'icônes : un `aside.hk-sidebar-rail-host` qui porte le panneau de rail, les générations de fondu enchaîné et la bascule, avec `sidebar_collapsed_width` (`56px` par défaut) comme largeur de rail. Vue pilote cette géométrie avec `useSidebarRail` (attente au survol, grâce, Échap, épinglage) ; le miroir reflète la géométrie et expose les entrées de la machine comme props et fonctions de rappel — `rail_style`, `peeking`, `pinning`, et les arêtes de pointeur et de clavier.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

La carte Vue lit sa densité depuis les charges utiles de slot (`collapsed`, `peeking`, `inDrawer`) ; la carte Rust a les mêmes valeurs de son côté (`rail_style`, `peeking` et la largeur qu'elle a fournie), parce que les slots du miroir sont des éléments et ne peuvent pas porter de paramètres.

## État, fenêtre et les écarts documentés

`viewport_width` est la réponse du miroir à la mesure vivante de Vue : `0.0` signifie « pas encore mesuré » et se lit comme bureau, pour que la première peinture ne fasse jamais clignoter le tiroir mobile, et l'hôte fournit ensuite la largeur mesurée. Vue mesure la fenêtre vivante à la place, verrouille la première peinture en bureau pour que SSR et client s'accordent, et marque la fenêtre avant montage avec `data-shell-booting` pour que la barre latérale comprimée puisse être tenue hors de l'écran d'un téléphone par le CSS.

**[D]** Le reste des écarts, tels que les énonce l'en-tête du fichier du miroir : la machine de rail appartient à l'hôte (attente, grâce, Échap, épinglage sont des props contrôlés plus des fonctions de rappel) ; l'échange et la bascule de rail sont composés depuis leurs miroirs frères et l'échange prend la génération comme un simple `Element`, donc le paramètre à portée `{ rail }` a disparu ; les slots à portée deviennent de l'état contrôlé (`sidebar` / `user_panel` sont des éléments, la densité vient des props) ; `contentKey` accepte un nombre en Vue mais une `String` ici (l'hôte le formate, la valeur n'est qu'une identité) ; il n'y a pas de téléportation pour le tiroir mobile (le panneau est en `position: fixed` dans sa feuille) ; et le hook `onTransitionend` de `transitions` n'a pas de pendant portable, donc un hôte qui épingle le panneau termine lui-même la fenêtre d'épinglage.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

Une fenêtre de 390 px avec `mobile_open` posé est la forme téléphone : la barre latérale de bureau a disparu et le tiroir (titré « Navigation ») porte la navigation. Le drapeau est contrôlé, donc une pression dans le tiroir qui veut le fermer revient comme `on_mobile_open_change(false)`.

## La gouttière de contenu responsive

Un shell qui ne passe pas `contentPadding` rend sa propre géométrie responsive : `1.5rem` de dégagement vertical et une gouttière de contenu de chaque côté qui suit le viewport — `clamp(16px, 4vw, 128px)`, du plancher 16px d'un téléphone jusqu'aux 128px d'un écran mural. Chaque bord du contenu porte alors un rail de glissement : faire glisser l'un ou l'autre rail fixe UNE seule largeur manuelle pour CET appareil — les deux gouttières bougent ensemble et restent égales —, bornée en direct dans `[16px, min(128px, 10vw)]` (une valeur enregistrée sur un grand écran rétrécit quand le viewport se resserre), persistée comme cette unique valeur dans le stockage du thème, et ramenée à la formule par un double-clic sur l'un ou l'autre rail, ou en focalisant un rail et en appuyant sur Delete ou Backspace. Le rail est un vrai separator : les flèches le déplacent (Shift élargit le pas), et la largeur partagée courante est la valeur du separator. Les rails sont nommés par côté pour les technologies d assistance, la valeur du separator porte son unité en px, et Delete/Backspace sur un rail focalisé réinitialise la gouttière partagée.

Survoler, atteindre au clavier (focus-visible) ou faire glisser L'UN ou L'AUTRE des rails allume la paire en miroir : les poignées des deux rails et les deux peintres [EdgeGlow](./edge-glow.md) partagés s'éclairent ensemble en une lueur intérieure discrète le long des deux bords du contenu (un côté ne s'allume jamais seul), et un glissement déplace les deux bords du contenu de concert. Rails et lueur n'existent que sur la mise en page document de bureau : un téléphone garde le plancher 16px de la formule sans aucun chrome, une face stage possède entièrement sa propre géométrie, et un shell qui passe un `contentPadding` explicite le garde verbatim et ne rend jamais les rails — un padding explicite est le verdict de l'hôte. `contentPaddingAdjustable` (activé par défaut) est l'opt-out pour les hôtes qui veulent le padding responsive sans le chrome de glissement. Delta [D] : le miroir Rust rend la même formule de padding responsive, mais les rails, la largeur manuelle et la lueur sont du chrome d'exécution Vue qu'il ne reproduit pas.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**Propriétés** — `FaceShell`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accessibilité

- Le cadre rend de vrais éléments `header`, `main` et `footer`, si bien que les bandes deviennent des repères `banner` / `main` / `contentinfo` quand le cadre est la mise en page de premier niveau de la page ; le nicher dans un article ou une section les délimite.
- La barre latérale est un `<aside>` — un repère `complementary` seulement quand il est nommé — donc la navigation dedans devrait porter un titre ou le nav devrait être libellé. L'hôte de rail garde le même élément `aside`.
- Le tiroir mobile est le `Drawer` miré : il possède le comportement modal du panneau, tandis que ce cadre ne possède que le moment où il se monte. Parce que `mobile_open` est contrôlé, oublier de réécrire le drapeau laisse le tiroir ouvert par-dessus le contenu.
- Le hamburger n'est pas dessiné par le cadre ; le slot `header` reçoit `showHamburger` / `onHamburger` et le contrôle que l'hôte y rend possède son nom accessible (Vue : la bascule de `Header` a son propre libellé).
- La bande de pied est fixée au z-index de la barre d'outils. Réserver sa hauteur — un slot `footer` rempli, ou un `footer_height` explicite — est ce qui garde les dernières lignes de contenu atteignables au-dessus.
- Le cadre ne porte aucune gestion du focus propre : l'ordre de focus suit le DOM (en-tête, barre latérale/tiroir, contenu, pied), et le piège propre au tiroir est le seul comportement modal présent.

## Composants associés

- [AdminShell](./admin-shell.md) — ce cadre épinglé en mode document, avec le canal de barre d'actions d'administration et sans mode scène.
