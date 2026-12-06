---
title: Carte proportionnelle
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap Carte proportionnelle

`HkTreemap` est la carte proportionnelle squarifiée native de la famille : des cellules peintes en DOM, aucune bibliothèque de diagrammes, aucun `<svg>`. Les cellules sont disposées par l'algorithme squarify (Bruls / Huizing / van Wijk) pour qu'une composition se lise comme une surface — la plus grande feuille est la plus grande boîte, et chaque boîte porte son libellé et sa part dans la mesure de la place disponible.

L'ordre de lecture est une échelle, pas une coupe : une cellule haute montre libellé, valeur et part ; une plus courte montre le libellé seul ; une cellule trop petite pour du texte reste un bloc de couleur silencieux dont l'infobulle porte la description entière. Le résumé visuellement caché et l'indice de survol décrivent toujours chaque feuille, quel que soit ce qui tient à l'écran.

- La version **interactive** — cliquer un groupe pour y entrer, déplacer et zoomer, fil d'Ariane — est [TreemapStage](./treemap-stage.md). Cette page est le diagramme statique ; cette page-là est la surface que l'on manipule.
- Une composition qui est une proportion plutôt qu'une hiérarchie est un `DonutChart` ou un `BarChart` ; une carte proportionnelle impute une surface à une arborescence.
- La forme Rust, `Treemap`, partage le cœur de disposition avec `TreemapStage` — littéralement les mêmes fonctions pures dans `data::treemap` — et diffère de Vue sur trois points documentés (mesure, infobulles, formateur).

## Importation

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` est l'export par défaut du barillet pour ce module (`HkTreemap`, avec `HTreemap` comme alias), et il exporte aussi les deux types dont un hôte a besoin : `HkTreemapNode` et `HkTreemapValueFormatter`. `Treemap` est une fonction ordinaire à la racine de la crate, `Treemap(TreemapProps { … })`, et `TreemapNode` est un nom de racine de crate **pas** dans le prelude (`TreemapProps` y est).

## Le modèle de nœud

Un nœud est `{ id, label, value, color?, children?, labelItalic? }`. Un nœud avec une **liste `children` non vide est un groupe** : sa propre `value` n'est jamais crue, elle se dérive de ses descendants, donc passez `0` et laissez la disposition additionner les feuilles. Un nœud sans enfants est une feuille et sa `value` est sa surface.

`color` est une couleur sRGB opaque facultative — `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` / `rgba()` ou `hsl()` / `hsla()`. Les cellules sont peintes en DOM, donc n'importe quelle couleur CSS marcherait techniquement au rendu, mais l'encre de contraste du libellé et la légende ont encore besoin d'une valeur concrète analysable, donc les couleurs non analysables ou translucides retombent sur la couleur de palette héritée. L'analyseur est strict côté Rust (une chaîne à déchet de queue comme `"10x"` ne s'analyse pas et retombe, là où le `parseFloat` de JavaScript l'aurait tronquée).

`labelItalic` marque un seau explicitement **inconnu** ou non attribué — il rend le libellé en italique pour que la boîte ne se lise pas comme une catégorie ordinaire — et il est hérité par les descendants.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

Le groupe `api` ci-dessus déclare `value: 0` **à dessein** : son poids réel (64) vient de ses deux enfants, et la légende imprime quand même `api 64 (64%)` parce que la disposition dérive le total. Les deux cartes font 480 px de large par construction — la carte Vue passe `height={240}` et laisse le diagramme mesurer sa propre largeur, la carte Rust reçoit `width: 480.0` explicitement, ce qui est l'écart de mesure ci-dessous.

## Disposition, légende et échelle

Le diagramme dessine une seule liste plate de cellules dans un seul espace de coordonnées : un groupe contribue une **plaque** de couleur (le remplissage du groupe, `aria-hidden`), une **bande de tête** (plafonnée à 22 px, portant le libellé du groupe plus sa valeur / part) puis ses enfants, qui chevauchent la plaque dans l'ordre de peinture. L'ordre de profondeur est l'ordre de peinture, si bien que les cellules imbriquées n'ont aucune comptabilité de z-index.

`showLegend` (`true` par défaut) peint une bande de légende catégorielle au-dessus du diagramme : un élément par **feuille visible**, avec la pastille, le libellé, la valeur et le pourcentage. `emptyText` (« No data » par défaut) est l'état vide. `valueFormatter` est un `(value: number) => string` ; sans lui, le défaut est `String(value)` — le miroir l'épelle `Option<Callback<f64, String>>` et `None` est exactement le même défaut.

L'échelle se calcule par cellule à partir de sa largeur et de sa hauteur peintes contre des planchers fixes (24 px de largeur minimale pour un libellé, 56×40 pour la valeur et la part). Une boîte plus grande révèle donc plus, et la ligne de méta se lit toujours `value · percent`.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

Le seau en italique est tout l'intérêt de cette paire : `unattributed` se rend avec `hk-treemap__label--unknown` à la fois dans la cellule et dans la légende, pour qu'un seau explicitement « nous ne savons pas qui c'est » ne se lise jamais comme une catégorie normale nommée « unattributed ». Le formateur est le point où les deux côtés se séparent en code : un prop fonction en Vue, un `Callback<f64, String>` en Rust — même sortie, plomberie différente.

## Mesure, infobulles et texte des nombres

Trois écarts comptent quand on compare les deux formes, et les trois sont structurels plutôt que cosmétiques.

- **Aucune API de mesure en Rust.** Vue mesure l'élément du diagramme (`ResizeObserver` → `clientWidth` / `clientHeight`) et dispose dans la boîte mesurée, si bien que le diagramme est responsive et remplit son parent. Le miroir n'a aucune telle API : il prend la boîte du canevas comme props `width` / `height` (320 chacune par défaut) et écrit `height` sur `.hk-treemap__body`. Un hôte doit passer la largeur à laquelle il rend réellement, sinon les cellules sont disposées dans le mauvais rectangle.
- **Aucune infobulle par cellule en Rust.** Vue enveloppe chaque cellule dans `HkTooltip` dont l'enveloppe *est* le cadre absolu de la cellule, si bien que survoler une boîte montre une description flottante. Le `Tooltip` miré n'a pas de prop `style` et une enveloppe en `position:relative`, donc il ne peut pas servir de cadre ; le miroir met le même texte d'indice dans le `title` natif de chaque cellule à la place. L'information est la même, la présentation est celle de la plateforme.
- **`summary_id` devient une affaire d'hôte.** Vue alloue l'id du paragraphe de résumé visuellement caché avec `useId()`, unique par instance et sûr en SSR. Le miroir vaut par défaut le littéral `hk-treemap-summary`, donc **deux cartes proportionnelles d'une même page partagent un id** sauf si l'hôte passe des `summary_id` distincts — et des ids en double signifient que l'`aria-describedby` des deux diagrammes pointe sur le premier paragraphe. Passez-en un par diagramme.

Le texte des nombres diffère aussi aux bords : `toFixed(1)` arrondit la moitié en s'éloignant de zéro, le `{:.1}` de Rust arrondit la moitié au pair, et `1e21` s'imprime différemment. Pour les valeurs ordinaires que porte un diagramme, les deux s'accordent ; un pourcentage exactement à mi-chemin peut-être pas.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**Propriétés** — `Treemap`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## Accessibilité

- La région du diagramme est un seul `role="img"` nommé par `ariaLabel` (« Treemap » par défaut), et elle est en `aria-describedby` du paragraphe de résumé caché dès qu'il y a des données. Un utilisateur de lecteur d'écran obtient donc le nom du diagramme et une description textuelle complète de chaque feuille visible — `api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)` — au lieu de devoir parcourir des dizaines de boîtes sans libellé.
- Chaque cellule peinte porte aussi son propre `role="img"` et `aria-label` (`label: value · percent`) plus un `title` correspondant. Parce que la région parente est déjà une image avec description, ces noms imbriqués sont surtout redondants pour un lecteur d'écran et utiles au survol pointeur ; ils sont inoffensifs, pas porteurs.
- La plaque de couleur du groupe est `aria-hidden="true"` — c'est le remplissage derrière les enfants, pas du contenu.
- Le marqueur `labelItalic` n'est que **visuel** : ni le balisage ni le nom accessible ne disent « unknown ». Si la distinction compte, mettez-la dans le texte du libellé (« unattributed ») comme le fait l'exemple ci-dessus.
- La légende visible est un `<ul>` ordinaire d'éléments `<li>` avec le libellé comme texte ; elle est lisible et sa pastille est `aria-hidden`. Elle duplique l'information du résumé, donc un lecteur d'écran rencontre les mêmes chiffres deux fois — acceptez-le, ou posez `showLegend={false}` quand le résumé est la seule description que vous voulez.
- Les couleurs sont l'entrée de l'hôte, et l'encre se dérive de la luminance propre de chaque plaque pleine (contraste WCAG), en retombant sur du noir pur quand ni le blanc ni le quasi-noir de la famille n'atteint AA. Une couleur **translucide** n'est pas mesurée — elle retombe sur le jeton de texte du thème — donc un remplissage de faible alpha peut encore produire des libellés à faible contraste ; passez des couleurs opaques.
- Rien dans le diagramme statique n'est focalisable : aucune cellule n'est un bouton, aucune étape n'est ajoutée à l'ordre de tabulation, et il n'y a aucun moyen clavier d'atteindre l'infobulle d'une cellule précise. C'est pour cela que [TreemapStage](./treemap-stage.md) existe — ses cellules sont de vrais boutons.

## Composants associés

- [TreemapStage](./treemap-stage.md) — le frère interactif : le même cœur de disposition, avec approfondissement, déplacement / zoom et cellules activables au clavier.
