---
title: Waterfall Cascade
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall Cascade

`HkWaterfall` est la vue de base des cascades de cartes groupées par seaux : un flux d'éléments groupé en sections ordonnées (les seaux journaliers d'une vue de rapports ou d'historique), chaque section disposée en colonnes indépendantes, le tout dans une seule région de défilement que possède le composant. C'est le parent que partagent les cascades de discussion — il possède le mécanisme (seaux, colonnes, fenêtrage, suivi du seau actif) et aucun contenu, qui arrive par les slots.

- Un jeu de cartes borné qui vit dans la surface de défilement propre à l'hôte — un corps de dialogue modal, une section de page — et n'a besoin que d'un remplissage dense est [HkMasonry](./masonry.md) : même idée de colonnes, aucune possession du défilement, aucune virtualisation.
- Une simple liste verticale sans colonnes est un `HkCardList` ; la cascade est pour du contenu dont les cartes diffèrent en hauteur et devraient se remplir plutôt que se bander.
- Les slots d'ancrage que la cascade transmet (`dockTop` / `dockBottom`) appartiennent à [HkScrollContainer](./scroll-container.md) ; un ancrage qui flotte au-dessus d'une page est [HkDockBar](./dock-bar.md).

## Importation

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Waterfall(WaterfallProps { … })`. Les deux formes diffèrent d'une façon structurelle : Vue prend un flux plat `items` plus une fonction de rappel `bucketOf(item, index)` et le groupe elle-même, tandis que le miroir Rust prend les sections comme données (`buckets: Vec<WaterfallBucket>`) — un hôte qui tient encore un flux plat unique le met en seaux avec `waterfall_group_buckets`, qui lit le champ `bucket` propre à chaque élément et garde l'ordre de première apparition comme le fait la carte de Vue.

## Seaux et colonnes

Les sections viennent de `bucketOf` : elle est appelée avec l'élément et son index dans le flux **entier** (contrairement à `itemKeyOf`), et les clés gardent leur ordre de première apparition. Une clé `null`, `undefined` ou `""` atterrit dans la même section sans nom, et sans `bucketOf` du tout la liste est une seule section plate. Chaque section porte sa clé sur un attribut `data-*` (par défaut `data-waterfall-bucket`) pour qu'un saut puisse l'adresser.

`columns` est un compte ou `"auto"` ; `"auto"` dérive le compte de la largeur mesurée et de `columnMinWidth`. Dans une section, les éléments sont parcourus **du plus ancien au plus récent** et chacun tombe dans la colonne actuellement la plus courte, si bien qu'un élément nouvellement préfixé (le plus récent) est le dernier pas du parcours et qu'aucun élément plus ancien ne change de colonne. Une section à moins de cartes que de colonnes laisse des colonnes « vides » qui se replient à largeur nulle au lieu de manger une part de la rangée.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

Dans les deux formes, la seconde section tient une seule carte sur deux colonnes, donc sa seconde colonne se replie au lieu de laisser une demi-largeur fantôme à côté. Dans l'échantillon Rust, la colonne `data-empty` de queue est visible dans le balisage exactement pour cette raison.

## Colonnes automatiques et le rail

Avec `columns="auto"`, le compte est `floor(width / columnMinWidth)`, jamais sous un ; Vue lit cette largeur par un `ResizeObserver` sur sa propre racine, tandis que le miroir Rust la prend comme prop `width` (0 signifie « inconnue » et donne une colonne). Le slot `rail` est dessiné au-dessus du défileur comme frère — il reçoit les seaux, la clé active et une fonction `jumpToBucket` côté Vue, et dans le miroir Rust c'est un simple `Option<Element>` que l'hôte bâtit avec les mêmes données ; le miroir ne livre aucun `jumpToBucket` propre — il laisse le mécanisme de défilement à l'hôte et exporte les fonctions de décision pures (`waterfall_active_bucket`, `waterfall_back_top_visible`) à la place.

La forme Vue expose aussi `jumpToBucket`, `backToTop`, `getScrollTop`, `refresh` et les refs vivantes `activeBucket` / `backTopVisible`, et émet `update:activeBucket` / `update:backTopVisible` pour que le bouton de retour en haut d'un consommateur monte la même passe de défilement au lieu d'ajouter son propre écouteur.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## État vide

Le slot `empty` se rend au lieu des sections quand il n'y a aucun seau — un tableau `items` vide côté Vue, un vecteur `buckets` vide côté Rust. La région de défilement, le rail et la surcouche restent montés autour, pour qu'un bouton de retour en haut ou un ancrage de saisie ne clignote pas avec le contenu.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**Propriétés** — `Waterfall`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## Accessibilité

- La région prend son nom d'`ariaLabel` (`aria-label` sur la racine de la cascade) ; sans lui, la racine est un `div` sans nom, donc passez-en un chaque fois que la cascade est une région identifiable de la page.
- Chaque carte est le contenu du slot de l'hôte, donc l'ordre de lecture est l'ordre de rendu des colonnes — le placement du plus ancien au plus récent signifie que l'ordre du DOM suit les colonnes, pas le flux d'éléments ; une carte qui doit être atteinte dans l'ordre du flux devrait porter son propre titre.
- Le fenêtrage de Vue ne garde montés que les écrans proches de la fenêtre (`overscanScreens`) ; le miroir Rust n'a aucun fenêtrage et monte chaque carte, donc une très longue section coûte un DOM complet de ce côté.
- Les sauts programmatiques lisent `prefers-reduced-motion` côté Vue et retombent sur un défilement instantané ; le miroir Rust exporte les fonctions de décision pures pour un hôte qui possède son propre élément de défilement.

## Composants associés

- [Masonry](./masonry.md) — un remplissage mesuré et non virtualisé pour des jeux de cartes bornés dans la surface de défilement propre à un hôte.
- [Card](./card.md) — la carte habituelle dans le slot `card`.
- `CardList` — la liste simple à une colonne de cartes.
- [ScrollContainer](./scroll-container.md) — l'hôte de défilement dont la cascade transmet les slots d'ancrage.
