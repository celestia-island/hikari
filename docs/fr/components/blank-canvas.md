---
title: Canevas vierge
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas Canevas vierge

`HkBlankCanvas` est la vue de base pour un montage pleine surface : une boîte hôte à 100 % × 100 %, une barrière de taille prête, des signaux de redimensionnement et de démontage, et une couche de surcouche dessinée au-dessus du montage. Le composant ne dessine **rien** de lui-même — ni arrière-plan, ni grille, ni état vide, ni appel à l'action — ce qui en fait précisément une base de canevas plutôt qu'un panneau.

- Recourez-y quand une vue *est* un canevas et rien d'autre : un jumeau 3D remet toute la surface à un moteur three.js, un éditeur intégré la remet à ce que l'hôte intègre. La forme de ces vues n'est pas une mise en page que cette bibliothèque devrait modéliser.
- La barrière de taille existe pour un défaut concret : initialiser un contexte WebGL (ou un éditeur) contre un élément 0 × 0 est la cause du scintillement « la première image est fausse, puis ça se stabilise ». Attendre une image pour la mise en page coûte moins cher que de reconstruire la surface.
- Une caméra au-dessus d'un contenu de nœuds est [NodeCanvas](./node-canvas.md) ; un graphe de boîtes câblées est [Board](./board.md). Les deux sont des surfaces riches — celui-ci est la boîte vide en dessous.

## Importation

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` est `{ width, height }` en pixels CSS entiers et est exporté des deux côtés. En Rust, le miroir est une fonction ordinaire, `BlankCanvas(BlankCanvasProps { … })`.

## Les trois couches

Le rendu se compose exactement de trois éléments :

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

Le montage est en `position: absolute; inset: 0` dans une racine en `position: relative`, si bien que le moteur de rendu de l'hôte peut se dimensionner sur la boîte de l'élément sans que le composant n'apporte aucune mise en page propre. La surcouche est en `inset: 0` avec `pointer-events: none` sur la couche et `pointer-events: auto` réactivé sur chaque enfant direct — cartes d'appareil, lignes de rappel et panneaux HUD reposent sur le canevas pendant que le canevas continue de recevoir les gestes entre eux.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

La forme de `children` est la règle de slot rsx de ce composant : `BlankCanvasProps::children` est le seul champ sans défaut, donc c'est un `Option<Element>` sur le fil qui prend un bloc `rsx!` nu. L'`overlay` prend `Some(…)`, parce qu'il est déclaré `Option<Element>`. Les deux cartes ne sont *pas* le même diagramme : celle de Vue montre un substitut rendu par slot dans le montage plus une pastille de surcouche, et le miroir Rust ne réapparaît qu'à la section suivante, parce qu'un contenu de slot y est du balisage d'hôte plutôt qu'une fonctionnalité du composant.

## La barrière de disponibilité et la comptabilité de taille

Vue garde une ref `ready` et la bascule à la première mesure non nulle. Sa table de décision de `publish()` est courte et le miroir l'exporte comme fonctions pures pour qu'un hôte qui fait tourner son propre observateur parvienne à des décisions identiques octet pour octet :

| Situation | Ce qui se passe |
| --- | --- |
| pas prêt, mesure 0 sur un axe | rien ; réessayer à la lecture suivante |
| pas prêt, mesure non nulle | poser `ready`, appeler `onMount(el, size)` **une fois** |
| prêt, taille inchangée | rien |
| prêt, taille changée | la stocker, appeler `onResize(size)` |

`blank_canvas_measure(width, height)` arrondit avec la sémantique de `Math.round` (demi vers +∞), si bien qu'une boîte de 10,5 px se lit 11 des deux côtés au lieu du 10 par défaut de Rust (demi loin de zéro). `blank_canvas_publish(ready, previous, next)` est la table ci-dessus sans les effets de bord, `blank_canvas_size_after` est la moitié « ne stocker qu'une boîte changée », et `blank_canvas_has_size` est le test de non-zéro.

La barrière est publiée comme `data-ready` : Vue écrit `data-ready=""` une fois prête et omet l'attribut avant, et le miroir fait de même par `blank_canvas_data_ready`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

Les deux boîtes sont identiques sauf par `data-ready`, sur quoi le CSS de l'hôte se branche pour cacher une surface jusqu'à ce qu'elle ait une vraie taille. Vue ne vous laisse jamais poser `ready` — il est dérivé ; le miroir l'expose comme prop précisément parce qu'il n'a aucun observateur propre.

## Ce qui est miré et ce qui appartient à l'hôte

Le composant Vue possède le cycle de vie : `onMounted` programme un `requestAnimationFrame` et un `ResizeObserver`, `publish()` déclenche les rappels `onMount` / `onResize`, et `onBeforeUnmount` déconnecte l'observateur et déclenche `onUnmount` **seulement si** la barrière s'était ouverte (une surface jamais initialisée n'a rien à libérer).

Le miroir ne peut ni garder cet état ni atteindre un observateur, donc la séparation est celle-ci :

- **Pas de props `onMount` / `onResize` / `onUnmount`.** C'est l'hôte qui possède l'observateur qui les déclencherait ; un prop qui ne peut jamais se déclencher serait un canal mort. Ce que le miroir *livre*, c'est la table de décision ci-dessus, pour que l'observateur de l'hôte et celui de Vue s'accordent.
- **`expose({ size, ready, measure })` n'a pas d'équivalent Rust.** En Vue, vous lisez la boîte par une ref de gabarit ; en Rust, vous détenez la `BlankCanvasSize` que votre propre mesure a produite et vous en passez `ready` vers le bas.
- **Les props sont `aria_label` / `children` / `overlay` / `ready`** — l'`ariaLabel` de Vue, son slot par défaut, son slot `overlay` et sa ref interne `ready`.

Les valeurs `BlankCanvasSize` de Vue sont arrondies avant d'atteindre un rappel, si bien qu'un hôte qui stocke la largeur brute de `getBoundingClientRect()` reçoit un nombre fractionnaire d'un côté et un entier de l'autre. Arrondissez d'abord ; `blank_canvas_measure` est la fonction qui le fait.

Deux hôtes parviennent au même verdict par la table exportée : mesurer une boîte 640×360 sur une surface pas encore prête donne `blank_canvas_publish(false, size(0,0), size(640,360))` → l'événement de montage, et une lecture ultérieure de 640×361 donne l'événement de redimensionnement ; un 0 sur l'un ou l'autre axe ne donne rien du tout. Un hôte qui fait tourner son propre observateur reproduit donc le comportement de Vue sans copier ses fermetures.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**Propriétés** — `BlankCanvas`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## Accessibilité

- La racine est un div ordinaire. `ariaLabel` devient son `aria-label`, mais un div sans rôle n'est **pas** une région nommée — les technologies d'assistance ignoreront le plus souvent le libellé. Si la surface doit être un repère, enveloppez-la dans un repère `<main>` / `<section>` ou donnez un rôle à l'enveloppe ; le libellé seul ne suffit pas.
- Le composant n'apporte aucun élément focalisable et aucune étape de tabulation. Toute affordance clavier appartient à l'hôte.
- La couche de surcouche est en `pointer-events: none` avec réactivation par enfant, ce qui est une règle de test de cible et non une règle d'accessibilité : les enfants de la surcouche restent dans l'ordre de tabulation, donc un HUD bâti ici doit gérer son propre focus et ne doit pas avaler les gestes clavier du canevas.
- Le montage n'a pas de `role="application"`, donc les lecteurs d'écran restent en mode navigation par-dessus. Un moteur de rendu qui implémente son propre modèle clavier devrait être annoncé comme tel par l'hôte, pas par cette boîte.
- Rien n'annonce le passage à l'état prêt. Un hôte qui réagit à `onMount` en démarrant un chargement devrait annoncer lui-même le résultat ; `data-ready` est une accroche de style, pas une région live.

## Composants associés

- [NodeCanvas](./node-canvas.md) — la surface caméra-au-dessus-du-contenu ; l'étape suivante après un montage vierge.
