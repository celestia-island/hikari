---
title: Coquille d'administration
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell Coquille d'administration

`HkAdminShell` est la face d'administration de la coquille généralisée de la bibliothèque : un cadre pleine hauteur avec une bande d'en-tête, une barre latérale de bureau facultative (ou un tiroir mobile), une région de contenu défilante avec sa propre marge intérieure, et une bande de pied fixe pour la barre d'état. C'est une enveloppe fine sur `HkFaceShell` en mode **document** — tout le structurel vit dans la coquille intérieure, et ce composant ajoute exactement une chose, le canal de barre d'actions que lit son slot d'en-tête.

- Recourez-y quand une page de console a besoin du cadre documenté complet : habillage en haut, navigation sur le côté, une région de contenu défilante, une bande d'état en bas.
- Une face qui possède sa propre barre d'actions, ou un canevas / une scène 3D qui gère son propre cycle de vie de contenu, consomme `FaceShell` directement à la place — c'est pourquoi le mode scène n'est pas un prop ici.
- Les bandes du cadre sont des composants ordinaires : un slot `header` tient en général `AdminHeader`, un slot `footer` tient en général `StatusBar`, et la barre latérale tient la navigation que la console utilise.

## Importation

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` et `HkFaceShell` sont tous deux dans le barillet Vue, avec les types de charge utile de slot (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, …) contre lesquels une enveloppe d'hôte peut se typer. Côté Rust, `AdminShell` est un composant de **racine de crate** et ses props sont dans le prelude, donc la graphie en bloc `rsx!` fonctionne. Son module réexporte aussi la coquille intérieure (`FaceShell`, `FaceShellProps`, `FaceShellContentMode`, `FaceShellRailStyle`) et les aides de balayage de marge, ce qui mire ce que le module Vue exporte depuis le même endroit.

## Cadres, slots et la seule chose que l'enveloppe ajoute

Le cadre est celui de la coquille intérieure : une bande d'en-tête, une rangée de corps tenant la barre latérale et la région principale défilante, et une bande de pied fixe que l'hôte remplit. Ses slots sont `header`, `sidebar`, `user_panel` (le pied du tiroir), `content`, `footer` et `overlays`. En Vue, chaque slot est une fonction à portée — `header` reçoit `isDesktop`, `showHamburger`, `compact`, `onHamburger`, `onOpenDrawer` et (par cette enveloppe) `actions` ; `sidebar` reçoit `collapsed` / `onNavigate` et, sur la copie du tiroir, `inDrawer`. Dans le miroir, un slot est un `Element`, donc l'hôte lit la densité depuis ses propres props et ferme le tiroir par `on_mobile_open_change(false)` au lieu d'un `onNavigate` injecté.

Ce que l'enveloppe Vue ajoute, c'est la barre d'actions : elle appelle `provideActionBar()` et remet les actions enregistrées au slot d'en-tête comme une liste de vnodes plate, dans l'ordre des slots. **[D]** Ce canal ne peut pas être miré — un magasin provide/inject est un hook limité au rendu dans cette version de tairitsu — si bien que le slot `header` miré ne reçoit aucun paramètre `actions`, et un hôte Rust passe son groupe d'actions directement dans son propre élément d'en-tête. La zone centrale, c'est la même histoire par l'autre bout : la coquille de Vue lit la barre fournie au-dessus d'elle et relaie `center`, tandis que le miroir prend simplement `center` sur `AdminHeader`.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

Les deux cartes décrivent le même cadre. La carte Vue remet l'en-tête à `HkAdminHeader` et le pied à `HkStatusBar` parce que ce sont les composants auxquels ces deux bandes sont destinées ; la carte Rust garde les mêmes frontières de slots avec du balisage ordinaire, puisque chaque slot du miroir n'est qu'un élément.

## Le contrat d'état contrôlé

La coquille Vue garde son drapeau de tiroir mobile et sa machinerie de rail (temps de survol, grâce, épinglage) dans le composant. Le miroir ne peut pas — les signaux par instance sont réalloués à chaque rendu dans cette version de tairitsu — donc tout ce que la coquille intérieure stockait devient ici un **prop contrôlé** : `mobile_open` avec `on_mobile_open_change`, `sidebar_rail_style` avec `on_sidebar_rail_style_change`, `peeking`, `pinning`, et `viewport_width` alimenté par l'hôte. Les bords pointeur et clavier du rail remontent comme `on_rail_pointer_enter` / `_leave` / `_move` et `on_rail_keydown`, pour qu'un hôte qui veut le comportement de survol implémente la machine au lieu de forker le cadre.

Deux props de dimensionnement comptent pour tout hôte : `viewport_width` (`0.0` par défaut, ce qui signifie « pas encore mesuré », lu comme du bureau pour que la première peinture ne fasse jamais clignoter un tiroir) et `mobile_breakpoint` (`1024` par défaut). La coquille intérieure décide du bureau ou du tiroir à partir de ce couple, et le côté Vue mesure plutôt la fenêtre vivante et bloque la première peinture sur le bureau pour que le SSR et l'hydratation s'accordent.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

Le style de rail et le drapeau de tiroir sont ce que l'hôte réécrit ; rien dans le cadre ne les persiste, donc une console qui se souvient du repliement entre deux rechargements stocke la valeur elle-même. La carte Vue lie `sidebarRailStyle` comme un prop à sens unique. Le canal est déclaré et émis par la coquille intérieure, pas par cette enveloppe, donc un écouteur écrit sur `HkAdminShell` ne passe pas le contrôle de type (`vue-tsc` rejette `onUpdate:sidebarRailStyle` à cet endroit avec « does not exist on type … »). Un hôte qui a besoin d'entendre la bascule se tourne vers la coquille intérieure et son canal, ou garde l'enveloppe et traite le prop comme un état qu'il pose lui-même ; le miroir orthographie la même séparation comme un prop plus `on_sidebar_rail_style_change`.

## Mode de contenu, marge et écarts de la face

L'enveloppe déclare un prop `contentMode` même si la face d'administration est en mode document par définition : la déclaration existe pour qu'un attribut `content-mode="stage"` égaré ne puisse pas passer à travers jusqu'à la coquille intérieure (où il *est* un prop) et basculer le cadre en silence. Dans le miroir, ce prop n'existe pas du tout — la projection fixe `content_mode` sur document — ce qui est la même garantie par une route plus forte.

`contentPadding` est appliquée à une enveloppe intérieure, pas au conteneur de défilement, pour que les ombres de cartes ne soient jamais rognées aux bords de la fenêtre. `contentBleedOnMobile` est l'opt-in par page pour les pages de canevas : sous le point de rupture, la moitié horizontale de la marge est abandonnée tandis que le dégagement vertical survit, et une chaîne de marge que le balayeur ne peut pas réécrire en sûreté (un mot-clé CSS global seul, un commentaire, une échappée par barre inversée, un `!important`, des fonctions ou des guillemets non équilibrés) retombe sur la valeur verbatim plutôt que de risquer une déclaration qu'un navigateur rejetterait entièrement. `contentKey` passe le contenu dans la dissolution croisée de la famille pour qu'un échange de page se dissolve au lieu de couper net.

**[D]** Les écarts documentés, bref : `sidebarPeekDelay` et `sidebarPeekGrace` sont retirés avec la machine de survol (une valeur en millisecondes transmise ne configurerait rien, parce que les minuteurs de séjour vivent dans `useSidebarRail`, qui n'est pas miré) ; le canal de barre d'actions a disparu comme décrit plus haut ; `onSidebarRailStyleChange` garde son sens par l'enveloppe ; et `contentMode` n'est pas un prop parce que cette face *est* le mode document. Le cadre porte aussi les accroches `data-*` propres à la coquille — `data-shell-booting` existe en Vue pour la barrière de point de rupture avant montage et n'a aucun sens dans le miroir, où la largeur est un prop dès la première peinture.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

La carte fait adhérer une page du genre canevas au débordement téléphone et réserve explicitement la hauteur de la bande de pied, ce qui est le cas « l'hôte épingle sa propre barre fixe hors du cadre » pour lequel le prop existe. Sans slot de pied et sans le prop, rien n'est réservé.

Un `contentPadding` NON fourni confie la géométrie à la gouttière de contenu responsive du shell intérieur — des marges latérales qui suivent le viewport et un rail de glissement sur chaque bord ; voir [FaceShell](./face-shell.md). Un `contentPadding` explicite reste le verdict verbatim de l'hôte et ne monte aucun chrome ; les paragraphes ci-dessus décrivent la forme explicite.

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**Propriétés** — `AdminShell`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accessibilité

- Le cadre rend de vrais éléments `header`, `main` et `footer` autour des régions qu'il compose, si bien que les bandes deviennent des repères `banner` / `main` / `contentinfo` quand la coquille est la mise en page de premier niveau de la page ; le nicher dans un article les délimite.
- La barre latérale est un `<aside>` (ou l'enveloppe hôte de rail autour d'un tel élément) — un repère `complementary` seulement quand il est nommé, donc la navigation dedans devrait s'ouvrir sur un titre, ou le nav lui-même devrait porter un libellé.
- Le tiroir mobile est un vrai `Drawer` avec son propre comportement de focus et de fermeture ; le cadre ne décide que du moment où il se monte. `mobile_open` est contrôlé par l'hôte, donc un hôte qui oublie de réécrire le drapeau laisse le tiroir ouvert derrière le voile.
- Le hamburger que rend le slot d'en-tête vient du contrôle propre au slot (`showHamburger`) — le cadre n'en dessine pas, donc le nom accessible de la bascule est la responsabilité de l'en-tête (`AdminHeader` en fournit un pour son propre bouton).
- La bande de pied est en `position: fixed` avec le z-index de barre d'outils, donc le contenu défilé dessous est visuellement couvert ; réserver la hauteur de la bande (un slot `footer` rempli, ou un `footer_height` explicite) est ce qui garde les dernières lignes atteignables.

## Composants associés

- [AdminHeader](./admin-header.md) — la barre de tête à trois zones qui va dans le slot `header` de cette coquille, avec le hamburger mobile et le menu déroulant d'utilisateur.
