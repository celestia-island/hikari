---
title: Canevas
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas` en Vue et `Canvas` en Rust sont le même composant de part et d'autre de la frontière du crate : la surface la plus fine du crate — un unique élément canvas avec les attributs `width` et `height` et une classe et un style optionnels. Il ne dessine rien, ne possède aucun contexte et n'exécute aucune boucle — c'est une boîte sur laquelle un hôte peut appeler `getContext("2d")`. C'est un miroir d'héritage à parité : il existe pour qu'une page Rust et une page Vue dessinent la même boîte vide, non pour que de nouvelles surfaces le choisissent.

- Une surface qui a besoin d'une caméra au-dessus du contenu doit se tourner vers [NodeCanvas](./node-canvas.md), dont le calque `canvas.hk-node-canvas-canvas` est la même idée avec la caméra, la couche d'arêtes et l'overlay déjà câblés.
- Le nom du fichier promet plus qu'il ne livre : l'en-tête de `basic/canvas.rs` annonce « Canvas component with requestAnimationFrame integration », et ni les props ni le rendu ne mentionnent `requestAnimationFrame` — dans les deux moitiés. Pas de rappel d'image, pas de commutateur de mode, pas d'observateur de redimensionnement — juste l'élément.
- Ce que le fichier Rust *définit* bel et bien sans jamais l'utiliser est l'énumération `CanvasMode` (`Once` / `Loop`, `Once` par défaut). Aucun prop ne la porte et aucun chemin de code ne la lit : c'est un type exporté sans aucun effet sur l'arbre rendu. La moitié Vue ne porte pas du tout cette énumération morte.
- Si le but est un point de montage plein format qu'un moteur peut mesurer et qu'un hôte peut libérer proprement, c'est [BlankCanvas](./blank-canvas.md) ; s'il s'agit d'une caméra au-dessus du contenu, [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

Les deux moitiés prennent les mêmes quatre champs. La forme Rust est singulière parmi les composants du crate : elle déclare ses paramètres **en ligne** plutôt que via une structure de props, donc il n'y a pas de `CanvasProps` à importer et le marqueur `#[props(default)]` donne à `class` et `style` leurs chaînes vides par défaut. La forme Vue écrit les mêmes champs `width`, `height`, `class` et `style`, avec `width` et `height` requis là aussi.

## L'élément et ses deux tailles requises

`width` et `height` sont écrits comme **attributs** `width` / `height` du canvas — la taille du tampon de dessin en pixels appareil, pas la boîte CSS. Il n'y a pas de prop pour la taille CSS : un canvas rendu avec des attributs 320×180 dans un conteneur de 640px de large s'affiche à la taille de ses attributs (la feuille ne pose que `display: block`, un petit rayon et un fond transparent). Un hôte qui veut les deux tailles différentes les écrit dans `style` et règle les attributs sur la résolution du tampon dans laquelle il dessinera réellement.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`, `style` et la règle de fusion des classes

`class` n'est pas simplement ajouté : s'il est vide, l'élément reçoit le littéral `hk-canvas`, sinon les deux sont joints par une espace (`hk-canvas host-canvas`). Cela compte pour l'ordre CSS — votre classe vient toujours **après** celle de la bibliothèque, donc vos règles gagnent à spécificité égale sans aucun `!important`. Les deux moitiés appliquent la même règle (`props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"` en Vue, le même `format!` en Rust).

`style` est écrit sur l'élément verbatim quand il est non vide et omis quand il est vide — c'est ainsi qu'un hôte ajoute un fond, une bordure ou une taille CSS explicite. La règle propre de la feuille — les deux moitiés la compilent du même miroir vendu `HkCanvas.scss` — n'apporte que `display: block`, `border-radius: var(--radius-sm, 4px)` et `background-color: transparent`.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## Dans un conteneur dimensionné, et à l'impression

L'élément prend sa boîte de `style` seul, donc les deux choses qu'un hôte veut le plus souvent — un canvas qui remplit une carte, et un canvas comme surface de dessin fixe — sont deux styles différents. Le premier pose `width:100%` et une `height` (le tampon de dessin ne suit pas la boîte CSS, donc le tampon reste à la taille des attributs et le navigateur met à l'échelle) ; le second pose les deux, laissant les attributs comme résolution du tampon.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

Le premier canvas s'étire au conteneur et son tampon reste 320×160 : un hôte qui dessine en 320×160 reçoit un agrandissement légèrement flou plutôt qu'un redessin net. Le second est un simple échantillon de 64×64. Ni l'un ni l'autre ne déclenche de code dans le composant — dans les deux moitiés : il n'y a pas d'écouteur de redimensionnement, le redessin lors d'un changement de taille appartient à l'hôte.

## Pourquoi il est encore là, et quoi utiliser à la place

- **Pas de contexte, pas de cycle de vie.** Aucune moitié n'appelle `getContext`, ne gère `devicePixelRatio` ni ne réagit à un redimensionnement. Un hôte qui dessine dedans possède tout cela — y compris le vidage du tampon quand la taille CSS de l'élément change, puisque le tampon de dessin ne suit pas la boîte CSS.
- **Aucun dispositif d'accessibilité.** Un canvas nu est annoncé comme une image sans nom ni contenu de repli ; pas de prop `aria-label`, pas d'enfants où déposer un texte de repli.
- **`CanvasMode` est mort.** La distinction `Once` / `Loop` suggère une boucle d'images que ce composant n'a pas ; ne bâtissez pas dessus.

Pour tout ce qui dépasse « un élément canvas vide », préférez [NodeCanvas](./node-canvas.md) (caméra, arêtes, overlay, minimap et modèle LOD documenté, avec le calque canvas déjà positionné) ou [BlankCanvas](./blank-canvas.md) (un montage mesuré avec un portail de disponibilité, pour qu'un moteur ne s'initialise jamais contre une boîte de 0 × 0).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Propriétés** — `Canvas`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- L'élément est un canvas nu : aucun rôle, aucun nom accessible, aucun contenu de repli — l'utilisateur de lecteur d'écran apprend seulement qu'il y a un canvas, rien de plus. Le composant n'offre aucun moyen d'ajouter un nom : l'hôte doit l'envelopper et étiqueter l'enveloppe.
- Rien dedans n'est focalisable et il n'y a pas de chemin clavier, car il n'y a pas de modèle d'interaction du tout.
- Tout graphique informatif dessiné dans le tampon est invisible pour les technologies d'assistance : l'alternative textuelle relève de l'hôte, à l'intérieur ou à côté de l'enveloppe.
- Un canvas bitmap dépend de la résolution : les attributs définissent la taille intrinsèque, donc un conteneur qui l'étire produit une image floue sur un écran à DPI élevé, à moins que l'hôte ne rende lui-même le tampon à la taille en pixels de l'appareil.

## Composants liés

- [NodeCanvas](./node-canvas.md) — la surface caméra-au-dessus-du-contenu avec un calque canvas, pour tout ce qui dépasse un élément vide.
- [BlankCanvas](./blank-canvas.md) — un montage plein format mesuré avec un portail de disponibilité.
