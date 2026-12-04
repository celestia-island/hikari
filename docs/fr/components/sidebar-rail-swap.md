---
title: SidebarRailSwap Bascule rail/barre latérale
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap Bascule rail/barre latérale

`HkSidebarRailSwap` est la passation de contenu d'une barre latérale repliable : vous lui donnez les deux densités d'un corps de barre latérale — le rail d'icônes et la colonne pleine largeur — et il les échange par une dissolution d'opacité, chaque génération épinglée à sa propre largeur. Il referme le défaut que portait tout rail fabriqué à la main : la `width` du panneau s'anime pendant que la densité change instantanément, si bien qu'un seul corps monté est re-disposé à une largeur en cours d'animation — les lignes pleine largeur se compriment dans un panneau encore à 56 px à l'ouverture et glissent hors d'un panneau encore large à la fermeture.

- L'échange est la moitié CONTENU de la capacité de rail ; la bascule de survol qui le pilote est [SidebarRailToggle](./sidebar-rail-toggle.md), et le conteneur rognant dans lequel l'échange doit reposer est le `.hk-sidebar-rail-clip` de l'hôte de rail (voir le contrat d'hôte ci-dessous). [Sidebar](./sidebar.md) monte les deux quand `collapsible` est posé, donc vous n'assemblez ceci à la main que dans un hôte sur mesure.
- Pour deux vues qui s'échangent simplement sur place sans largeur en jeu, la dissolution sous-jacente est `HkCrossfade` — ce composant la compose plutôt que d'inventer un second fondu.
- Pour une barre latérale dont les sections se replient en en-têtes dans une seule colonne, c'est un accordéon, pas une bascule de densité ; ce composant ne fait qu'échanger un corps contre un autre.

## Importation

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `SidebarRailSwap(SidebarRailSwapProps { … })`. Chaque prop peut être omise dans `rsx!` ; une `rail` omise vaut `false` et les largeurs valent `56px` / `280px` par défaut, exactement les défauts de Vue. La forme Rust de l'échange est **contrôlée**, pas auto-pilotée : un hôte qui veut la dissolution transmet `phase` / `previous` / `previous_key` à sa propre machine à états (voir la dernière section).

## Deux générations, une dissolution

`rail` choisit la génération sur scène : `true` est le rail d'icônes (la densité repliée), `false` la barre latérale pleine, aperçu compris. La génération se rend dans un élément indexé dont le `data-crossfade-key` vaut `"rail"` ou `"full"`, et la génération de rail — et elle seule — porte `data-rail="true"`. Portez votre habit de densité sur cette enveloppe, jamais sur la racine de l'échange : un attribut au niveau de l'hôte bascule avec l'état et restylerait la copie sortante gelée en pleine dissolution.

Les largeurs sont des chaînes CSS opaques épinglées en ligne sur la génération. Les laisser absentes utilise `56px` / `280px` ; une référence `var()` passe telle quelle, si bien qu'un hôte qui retune la largeur de son panneau par un jeton n'a qu'à remettre le même jeton. Donnez à l'échange la largeur à laquelle son panneau repose réellement — la feuille rétrécit l'échange pour tenir à la génération la plus large, ce qui est ce qui rend la garantie « largeur du contenu d'origine » structurelle plutôt que par image.

L'échantillon TSX ci-dessous pilote `rail` depuis une case à cocher pour qu'on puisse observer l'échange ; l'échantillon Rust, ce sont les deux états réglés côte à côte, parce qu'une capture n'exécute jamais de gestionnaire d'événement.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## Le contrat d'hôte

L'échange émet deux classes qui appartiennent à la feuille partagée de la famille de rail, pas à la sienne : `hk-sidebar-rail-swap` monte sur la racine de dissolution et `hk-sidebar-rail-generation` enveloppe le corps. Ni l'une ni l'autre n'est déclarée ici — le composant Vue importe `HkSidebarRail.scss` pour la géométrie et ne livre aucune feuille propre, et le `styles()` du miroir Rust est vide pour la même raison. Deux règles en découlent, et un hôte doit tenir les deux :

- L'échange doit être un **enfant direct** de `.hk-sidebar-rail-clip`. La règle de dimensionnement de la feuille est un combinateur d'enfants ; un échange niché un niveau plus profond n'obtient aucune piste flex et s'effondre à la largeur de son contenu dans la colonne rognante.
- Le clip a besoin d'un ancêtre `.hk-sidebar-rail-host`, qui est ce qui porte la largeur du panneau et les jetons du rail.

Ci-dessous, cette structure en miniature : le clip reçoit une fenêtre de 120 px, et chaque génération dedans est épinglée à sa propre largeur (`56px` pour le rail, `200px` pour la pleine), pour que le clip ait quelque chose à couper. L'échantillon Rust rend les deux générations dans ce seul clip, côte à côte — `rsx!` ne peut pas brancher sur une variable d'hôte dans l'élément, et une `let` ne peut pas y vivre non plus, donc les deux corps sont bâtis avant le `rsx!`.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## Ce que coûte une bascule, et sur quoi les deux formes diffèrent

Chaque bascule **monte la génération entrante à neuf**, comme le fait un échange de panneau d'onglets : un corps défilé recommence la copie entrante en haut, et l'état non contrôlé dans le slot ne se transmet pas. Les hôtes qui ont besoin que l'état survive à une bascule le remontent au-dessus de l'échange (un magasin provide/inject) au lieu de le garder dans une ref d'instance dans le slot. L'état de repli propre à un menu est l'exception documentée et n'est pas le fait de ce composant — la coquille de rail le garde au-dessus de l'échange.

Le focus est l'autre coût. Quand la dissolution finit, la génération sortante se démonte avec `inert` et `aria-hidden` dessus, donc un descendant focalisé perd le focus ; les chemins de fermeture propres au kit de rail remettent le focus à la bascule, mais un hôte sur mesure qui pilote ses propres chemins de fermeture possède cette passation. Pendant que la dissolution tourne, les deux générations sont à l'écran et la sortante abandonne les événements de pointeur.

La couche de vol d'icônes — des icônes glissant de leur position dépliée dans la colonne du rail — n'existe que côté Vue, par `useRailIconFlight` ; elle ne fait pas partie des props de l'échange, et une icône opt-in doit porter `data-flip-icon="<row key>"` (apposé par les menus) pour y participer. **[D]** Le miroir Rust déclare le vocabulaire de vol et ses mathématiques de minutage (`RAIL_FLIP_ICON_ATTR`, `rail_flight_window_ms`, `rail_flight_sweep_ms` et compagnie) mais ne livre aucun vol : l'artefact livré n'a aucun DOM à mesurer ou à cloner, donc la dissolution est la passation là-bas.

**[D]** La dissolution elle-même est **contrôlée** en Rust plutôt que possédée : le `Crossfade` miré n'a pas de hooks de transition, donc l'échange transmet `phase` / `previous` / `previous_key` et, au défaut `Idle`, exactement une génération est montée. **[D]** Le paramètre `{ rail }` du slot par défaut n'a pas d'équivalent en tairitsu — `children` est rendu tel quel, donc c'est l'hôte qui branche lui-même sur la même valeur `rail`. **[D]** Une largeur vide ne rend aucune largeur en ligne du tout en Rust (Vue émettrait un `style=""` vide).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**Propriétés** — `SidebarRailSwap`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## Accessibilité

- L'échange n'ajoute ni rôle, ni nom, ni repère propre ; l'enveloppe de génération est un `<div>` ordinaire, si bien que la sémantique propre à la barre latérale (`<nav>`, `aria-label`, la liste de liens) voyage avec le corps que vous rendez dedans.
- La génération sortante porte `inert` et `aria-hidden` pendant toute la durée de la dissolution, si bien qu'un utilisateur de lecteur d'écran entend une seule barre latérale, jamais un duplicata périmé, et qu'une pression de tabulation ne peut pas atteindre la copie gelée.
- Parce que ce gel défloue tout ce qui est focalisé dans la copie sortante, déplacez délibérément le focus lors d'un repli : le kit de rail le remet à sa bascule quand le nœud focalisé vivait dans la fenêtre échangée — la bascule est le contrôle dont l'utilisateur a besoin ensuite.
- Le mouvement réduit garde un court échange d'opacité et supprime les glissements de largeur, si bien que la passation dégénère en une plongée rapide ; il ne comprime jamais le contenu, ce qui est tout l'intérêt d'épingler chaque génération à sa propre largeur.

## Composants associés

- [SidebarRailToggle](./sidebar-rail-toggle.md) — la bascule de survol circulaire qui bascule `rail` sur l'hôte de rail.
- [Sidebar](./sidebar.md) — le panneau qui monte la bascule et cet échange quand il est repliable.
- [DockBar](./dock-bar.md) — de l'habillage flottant pour un bord ; l'échange est au contraire du contenu de panneau dans le flux.
- [ScrollContainer](./scroll-container.md) — la région de défilement dans laquelle un long corps de barre latérale est habituellement mis.
- `HkCrossfade` — la primitive de dissolution à même position sur laquelle ce composant est bâti.
