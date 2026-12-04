---
title: SidebarRailToggle Bascule du rail latéral
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle Bascule du rail latéral

`HkSidebarRailToggle` est le petit bouton circulaire qui replie une barre latérale en son rail d'icônes et la laisse revenir. Il chevauche la bordure du panneau tournée vers le contenu — le centre du cercle repose sur la ligne de bordure, si bien que la moitié dépasse sur le contenu — et il est invisible et non cliquable jusqu'à ce que la région de la barre latérale soit survolée ou focalisée. La géométrie, la révélation et le fondu vivent dans la feuille de style du rail, pas dans le balisage de ce composant.

- Le contrôle appartient à un panneau capable de rail. En Vue, le prop `collapsible` de [Sidebar](./sidebar.md) le monte pour vous et câble le clic à la machine à états du rail ; cette page documente le bouton que vous obtenez quand un hôte le place lui-même.
- La passation de contenu entre les densités rail et pleine largeur est `SidebarRailSwap` ; ce composant ne fait que demander la bascule. Le panneau et la machine à états sont [Sidebar](./sidebar.md).
- C'est un contrôle d'habillage, pas une ligne de navigation : pour les lignes dans le panneau, utilisez [NavItem](./nav-item.md) ou [NavSidebar](./nav-sidebar.md).

## Importation

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `SidebarRailToggle(SidebarRailToggleProps { … })`. Dans `rsx!`, chaque prop peut être omise, et un `expanded` omis vaut `true` — le même défaut que Vue.

## L'état, et la direction du glyphe

`expanded` décrit la *barre latérale*, pas le bouton : `true` (défaut) signifie que le panneau est en pleine largeur et qu'une pression le repliera, `false` qu'il est un rail d'icônes et qu'une pression le déploiera. Une pression émet `toggle` sans charge utile ; le composant ne bascule rien lui-même, donc c'est l'hôte qui possède l'état et renvoie la nouvelle valeur.

Le glyphe suit cette direction — et c'est celle de l'*action*, pas du panneau. En pleine largeur, le bouton montre les deux chevrons qui convergent (›‹, « resserrer la barre latérale ») ; sur le rail, ils divergent (‹›, « la laisser ressortir »). Le couple est symétrique en miroir, si bien qu'une disposition de droite à gauche n'a besoin d'aucun retournement de glyphe, et les chevrons sont dessinés sans hampe pour qu'ils se lisent comme une compression plutôt que comme des flèches vers une destination.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

L'exemple Vue est actif : une pression émet `toggle` et l'hôte bascule son propre drapeau, ce qui inverse le glyphe et le libellé. La capture Rust est une image fixe — elle n'exécute aucun gestionnaire — donc elle montre les deux états côte à côte ; un hôte vivant stocke `expanded` de la même façon et reçoit la bascule par `on_toggle`.

Chaque exemple est dessiné contre une simple boîte claire plutôt que contre une vraie barre latérale, si bien que rien n'est survolé et que la région ne porte pas la classe `hk-sidebar-rail-host` : les deux cercles reposent à `opacity: 0`. Ce sont les contrôles vivants, estompés — déplacez le pointeur sur la boîte (ou tabulez dedans) et ils apparaissent.

## Où il doit se placer : la révélation et le test de cible

Le bouton est en `opacity: 0; pointer-events: none` jusqu'à ce que sa région ancêtre soit engagée. Les sélecteurs de révélation s'ancrent sur un ancêtre portant `hk-sidebar-rail-host` :

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

Donc sur un hôte qui ne porte pas cette classe, le contrôle se rend invisible et inatteignable — présent dans le balisage, mais ni vu ni cliquable. [Sidebar](./sidebar.md) appose lui-même la classe quand `collapsible` est posé ; un hôte sur mesure doit l'ajouter. La même classe déclare les jetons de géométrie que lit la position du cercle (`--hk-sidebar-rail-toggle-size: 24px`, `--hk-sidebar-rail-border-width: 1px`), donc un réajustement doit atterrir sur l'hôte ou entre l'hôte et la bascule, jamais sur un ancêtre au-dessus.

Parce que le cercle repose sur la surface de survol du rail lui-même, un pointeur posé sur le bouton armerait sinon le survol-entrouverture du panneau et ouvrirait le tiroir sous le curseur. Les hôtes l'empêchent en nourrissant la machine à états d'un test de contenance géométrique : `isPointerOverRailToggle(host, x, y)` cherche `.hk-sidebar-rail-toggle` dans l'hôte et rapporte si le point est à moins de deux pixels de sa boîte. La géométrie plutôt que `event.target` est délibérée — avant la révélation, le bouton est en `pointer-events: none`, donc la cible du pointeur est l'élément en dessous et un test de contenance sur la cible dirait « pas sur la bascule ».

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

L'hôte ci-dessus porte ses propres noms de classes pour la seule démonstration (il ne pose pas `hk-sidebar-rail-host`), donc le bouton y est montré par les styles du document lui-même ; le test de cible est la partie qui vaut la lecture — c'est le même appel que [Sidebar](./sidebar.md) fait à chaque déplacement et entrée de pointeur.

## Nom accessible et état

Le cercle est un bouton à icône standard à son palier de 24 px avec la variante ghost, et le couple de chevrons fait 14 px. La forme ronde n'est pas intégrée : `.hk-icon-button` dessine ses coins depuis `--hi-icon-button-radius`, qui vaut par défaut le coin de 8 px. La feuille de style du rail repointe cette variable sur `.hk-sidebar-rail-toggle .hk-icon-button`, si bien que le bouton n'est circulaire qu'à l'intérieur d'une enveloppe `.hk-sidebar-rail-toggle` — que ce composant rend toujours.

Le nom accessible vient de la table de traduction et suit l'état — `hikari::sidebar.collapse` (« Collapse sidebar ») en pleine largeur, `hikari::sidebar.expand` (« Expand sidebar ») sur le rail — pour que le bouton décrive toujours l'action qu'il va accomplir. `aria-expanded` est toujours rendu comme le littéral `"true"` / `"false"`, tandis que l'attribut `data-expanded` de l'enveloppe n'existe qu'en pleine largeur ; le balisage d'état est pour la feuille de style, et l'état ARIA pour les technologies d'assistance.

Le nom se résout par recherche, donc les chaînes sont les mêmes dans les deux formes ; le miroir Rust lit ses propres clés de paquet (`components.hk.sidebarRailToggle.*`) avec le même anglais en repli, et les deux familles de clés doivent être tenues en phase par qui livre les entrées de locale.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `toggle` | — |

### Rust

**Propriétés** — `SidebarRailToggle`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## Accessibilité

- Le contrôle est un vrai `<button type="button">`, donc il s'atteint à la tabulation, se presse avec Entrée ou Espace, et ne soumet jamais de formulaire.
- Son nom énonce toujours l'action pour l'état courant (« Collapse sidebar » / « Expand sidebar »), ce dont un utilisateur de lecteur d'écran a besoin avant de presser ; les chevrons eux-mêmes sont `aria-hidden`.
- `aria-expanded` reflète l'état des deux côtés. Notez la direction : il rapporte si la *barre latérale* est dépliée, donc en pleine largeur le bouton qui annonce « Collapse sidebar » est aussi `aria-expanded="true"` — cohérent avec un contrôle de révélation, mais le nom et l'état pointent en sens opposés — cette opposition découle par construction du fait de nommer l'action tout en publiant l'état du panneau, et ce n'est pas un défaut.
- Le chemin clavier vers le bouton passe par la révélation `:focus-within` de la région : tabuler dans la barre latérale rend le cercle visible, et la tabulation l'atteint dans l'ordre du document (c'est le dernier enfant du panneau, après le rognage). Un hôte sur mesure qui rend la bascule hors d'une région focalisable perd cette affordance.
- Presser Échap tant que le tiroir d'entrouverture au survol est ouvert ferme l'entrouverture ; cette liaison appartient à la machine à états de [Sidebar](./sidebar.md), pas au bouton.
- La boîte du cercle fait 24 px, ce qui est en dessous de la recommandation de cible tactile de 44 px. Son anneau est dessiné par la feuille de style avec une ombre en filet, et ses changements d'encre au survol et au focus viennent de la famille des boutons à icône, donc il reste lisible à cette taille — mais sur une disposition purement tactile, l'hôte devrait le placer dans une zone de cible plus grande.

## Composants associés

- [Sidebar](./sidebar.md) — le panneau capable de rail qui monte ce bouton, le révèle et possède l'état de repli.
- [SidebarRailSwap](./sidebar-rail-swap.md) — la passation de contenu rail/pleine largeur qu'une bascule entraîne.
- [NavItem](./nav-item.md) — les lignes dans le panneau, dans leurs densités icône et complète.
- [NavSidebar](./nav-sidebar.md) — une bande prête à l'emploi de ces lignes.
