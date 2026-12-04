---
title: Divider Séparateur
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider Séparateur

`HkDivider` est la ligne de séparation purement présentative : un simple `div` portant une bordure de 1 px, avec quatre axes de modificateurs orthogonaux — `orientation`, `tone`, `variant`, `spacing` — plus un `length` réservé à la verticale. Il n'a ni enfants, ni texte, ni état, et il se cache de l'arbre d'accessibilité, si bien qu'il ne devient jamais un séparateur qu'annonce un lecteur d'écran.

- Une ligne entre deux blocs de prose est un séparateur ; un panneau entier qui a besoin d'un titre et d'un corps est un [HkSectionCard](./section-card.md).
- Pour séparer des lignes à l'intérieur d'une liste, l'étendue de ligne de la liste elle-même est le bon endroit — un séparateur entre chaque ligne est de l'habillage que la liste possède déjà.
- Un espace sans ligne dedans est de l'espacement, pas un séparateur : `spacing` ici ne dimensionne que l'air qui accompagne la règle elle-même.

## Importation

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Divider(DividerProps { … })`. Chaque prop peut être omise dans `rsx!` ; les omettre toutes les cinq donne la même règle `hk-divider` nue que le composant Vue rend par défaut.

## Orientation et teinte

`orientation` choisit l'axe : `horizontal` (par défaut) est la classe de base sans modification et prend toute la largeur en ligne ; `vertical` ajoute `hk-divider-vertical` et devient une règle qui s'étire le long de l'axe de bloc d'une rangée flex. `tone` est le poids de l'encre — `subtle` est la valeur par défaut, `faint` le filet plus léger utilisé entre zones, et `input` la ligne plus lourde utilisée pour séparer des lignes de saisie. Seules les valeurs non par défaut émettent une classe modificatrice, si bien que la liste de classes reste aussi courte que la configuration.

Une règle verticale s'étire sur toute la hauteur de sa rangée flex — donnez-lui une rangée avec `alignItems: "stretch"` (ou la valeur d'axe transversal par défaut) et elle couvre le voisin le plus haut, ou fixez un `length` et elle se centre à cette taille. Une rangée en `alignItems: "center"` convient aussi à une règle étirée, parce que `align-self: stretch` l'emporte sur l'alignement du conteneur.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## Variante, espacement et longueur verticale

`variant` échange le trait : `solid` est la valeur par défaut et n'émet rien, `dashed` ajoute `hk-divider-dashed`. `spacing` est l'air autour de la règle — `none` (par défaut, aucune marge du tout), puis `xs` / `sm` / `md` / `lg` / `xl`, appliqué en `margin-block` sur une règle horizontale et en `margin-inline` sur une verticale, si bien que le même palier se lit comme de l'air vertical ou horizontal selon l'axe.

`length` est la taille de la règle verticale le long de son propre axe : `stretch` (par défaut) garde `align-self: stretch` avec `height: auto` ; tout autre palier centre la règle (`align-self: center`) et fixe sa hauteur. Les règles horizontales ignorent entièrement `length` — toutes les règles de longueur de la feuille sont portées sous `.hk-divider-vertical`.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**Propriétés** — `Divider`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## Accessibilité

- La règle est `aria-hidden="true"` dans les deux formes, si bien qu'elle est invisible pour les technologies d'assistance : elle ne peut annoncer aucune frontière, et elle ne peut être focalisée ni atteinte au clavier.
- Une séparation visuelle qui porte un sens — « ces deux groupes sont des choses différentes » — a besoin que ce sens soit dans le balisage : un titre, un groupe libellé, ou un élément `role="separator"` que vous écrivez vous-même autour du contenu. Le séparateur n'est que du style.
- Parce que le séparateur est une décoration, une page qui perd sa feuille de style ne perd que la ligne. Rien dans un formulaire ou une liste ne dépend du séparateur pour être compris.

## Composants associés

- [HkSectionCard](./section-card.md) — la section titrée : un titre, une indication et une carte, la structure que le séparateur ne fait qu'ébaucher.
- [HkScrollContainer](./scroll-container.md) — la région de défilement dont les autres pages de la famille couvrent les bords.
- [HkCard](./card.md) — la surface bordée dans laquelle une section séparée se place habituellement.
