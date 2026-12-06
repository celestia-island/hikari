---
title: Scène de carte proportionnelle
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage Scène de carte proportionnelle

`HkTreemapStage` est la carte proportionnelle dans laquelle on peut **cliquer pour zoomer**. Cliquer une cellule de groupe y entre — ses enfants se re-disposent sur tout le canevas, si bien que des cellules qui n'étaient que des lames ont soudain de la place pour libellés, méta et structure imbriquée — et un fil d'Ariane plus un contrôle de retour flottant apparaissent pour en ressortir. Les clics sur une feuille émettent une sélection au lieu d'entrer dans un groupe.

La scène n'est pas un second moteur de rendu : elle réutilise la disposition pure d'`HkTreemap` (squarify, mortier de thème) et son habillage de cellule tels quels, et elle importe toujours `HkTreemap` et jamais l'inverse. Cette direction est délibérée et inhabituelle : les pièces composites de la bibliothèque sont normalement montées *par* leur parent, tandis qu'ici **la scène dépend du diagramme**, parce que la scène est le diagramme plus une caméra et un chemin d'exploration. Aucune des deux pages ne pose `parent` sur l'autre — voir la note à la fin de la première section.

- Le diagramme statique, sans exploration, sans caméra et sans cellules activables au clavier, est [Treemap](./treemap.md). Utilisez-le quand la composition se lit, ne s'opère pas.
- Une hiérarchie qui veut un arbre à lignes dépliables plutôt qu'un encodage par surface est `Tree` / `DragDropTree`.
- La forme Rust, `TreemapStage`, garde la même disposition et le même habillage de cellule ; la caméra et le chemin d'exploration deviennent des props contrôlés, et la mini-carte et la barre de zoom n'ont pas de pendant.

## Importation

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` est l'export par défaut du barillet pour le module (alias `HTreemapStage`) ; il prend la même forme `HkTreemapNode` que le diagramme, ce qui est le signe, au niveau des importations, de la dépendance décrite plus haut. `TreemapStage` est une fonction ordinaire à la racine de la crate, `TreemapStage(TreemapStageProps { … })`, et `TreemapStageProps` est dans le prelude tandis que `TreemapNode` n'y est pas.

## Explorer, l'aperçu et le fil d'Ariane

Chaque cellule est un contrôle activable : les groupes **entrent** au clic, les feuilles **sélectionnent** (`select` avec l'id de la feuille). Les deux chemins existent aussi au clavier — une cellule est un `role="button"` avec `tabindex="0"` et gère Entrée et Espace avec `preventDefault`, si bien que toute l'interaction d'exploration a un équivalent clavier.

Un groupe assez grand pour se subdiviser peint ses enfants **sur place** comme un aperçu non interactif, pour qu'un opérateur voie une partie de la composition avant de choisir d'y entrer. Les seuils sont les mêmes des deux côtés : un groupe peint son aperçu à partir de 120×90 pixels zoomés, récurse sous 90×70, s'arrête à la profondeur 3 et impose un minimum de 2 px — et l'aperçu utilise la même échelle sensible au zoom que les libellés, si bien qu'un groupe qui devient grand à un barreau de zoom supérieur révèle aussi son intérieur.

À la racine il n'y a **ni en-tête ni titre**. Une fois entré, un `header` apparaît avec un fil d'Ariane `nav` : un bouton racine libellé par l'`ariaLabel`, puis un `span` par saut contenant un séparateur et un bouton pour ce saut, avec `data-last` et `aria-current="page"` sur le dernier. Presser une miette tronque le chemin à cette profondeur. Le contrôle de retour flottant dans le groupe bas droit (à côté de la mini-carte) remonte d'un niveau.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemapStage nodes={nodes} />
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
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

Les deux cartes sont au niveau **racine**, et c'est la limite honnête de la capture : la forme Rust est une image fixe, donc elle ne peut pas montrer un niveau exploré sauf si l'hôte en passe un. Ce qu'elle montre, c'est l'aperçu — la cellule du groupe `api` peint déjà ses deux enfants en elle comme blocs `hk-treemap-stage__nested-cell` à `data-depth="0"` — et ces aperçus sont exactement ce qui donne à un groupe l'air explorable avant qu'on le clique. Dans la carte TSX, presser `api` passe à ce niveau et le fil d'Ariane apparaît.

## La caméra : zoom, déplacement et la mini-carte

La caméra met à l'échelle et translate la couche de cellules. La barre de zoom pend de la mini-carte repliable au coin bas droit et passe de 50 % à 200 % par barreaux de 10 % ; glisser la mini-carte la déplace ; la molette zoome autour du point local du pointeur sur le canevas. Les barreaux plus grands agrandissent les cellules, ce qui en pousse plus au-dessus des planchers d'échelle de libellé / méta — « le détail apparaît quand on zoome » est une propriété de la disposition, pas d'un moteur de rendu séparé.

La mini-carte est par défaut **repliée** en son bouton d'icône de carte semi-transparent (le survol le rend opaque), et le bouton de réduction de sa barre de zoom la replie. `zoomPercent` et `minimapCollapsed` sont facultativement contrôlés : passez-les pour piloter la caméra de l'extérieur, omettez-les et le composant possède l'état tout en émettant encore `update:zoomPercent` / `update:minimapCollapsed`.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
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
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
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
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

Cette paire, c'est l'état d'exploration que la première paire ne pouvait pas montrer. La carte Rust reçoit `drill_path: ["api"]`, donc elle rend le niveau exploré : le `header` avec le fil d'Ariane (miette racine « Treemap », puis la miette `api` avec `aria-current="page"`), les deux enfants re-disposés sur tout le canevas, et le bouton de retour flottant. La carte TSX garde les mêmes données avec un **zoom piloté de l'extérieur** pour montrer l'autre protocole — `v-model:zoomPercent` remet la caméra à l'hôte, et `onSelect` rapporte une activation de feuille.

**[D] la caméra et le chemin d'exploration sont des props en Rust et des refs en Vue.** Vue possède `drillPath`, `zoom` et `pan` en interne et n'émet que les protocoles de zoom / repli ; le miroir n'a aucun état de signal nulle part dans la crate, donc c'est l'hôte qui les possède et le composant expose les bords d'activation : `on_drill` (un groupe a été activé — ajoutez cet id à `drill_path`), `on_select` (une feuille a été activée) et `on_pop` (une miette ou le bouton de retour a demandé `drill_path[..len]`). Les aides pures `treemap_stage_resolve_drill`, `treemap_stage_rescale_pan`, `treemap_stage_step_zoom` et `treemap_stage_clamp_zoom` laissent un hôte reproduire exactement le comportement de Vue, y compris la règle « un rafraîchissement qui retire un saut tronque le chemin et remet la caméra à zéro » — qui devient une décision explicite de l'hôte plutôt qu'un observateur.

## Ce que le miroir laisse à l'hôte

Trois pièces de la scène n'ont pas de pendant Rust, et chacune est une absence délibérée plutôt qu'un oubli :

- **Pas de mini-carte et pas de barre de zoom.** `HkMinimap` n'est pas miré dans cette vague, et le geste de molette a besoin d'un `drawnScale` et d'une géométrie de pointeur que la crate ne possède pas. `minimap_collapsed` ne pilote donc que le **retrait logique du bouton de retour** (`12 + (30|160) + 8`), pour qu'un hôte qui monte son propre groupe de contrôles dans ce coin obtienne le placement exact de Vue ; les barreaux sont exportés comme `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`.
- **Aucune API de mesure.** Vue mesure le canevas (`clientWidth` / `clientHeight`) ; le miroir prend la boîte comme props `width` / `height` (320 chacune par défaut). Passez la largeur réellement rendue.
- **Aucune infobulle par cellule.** Vue enveloppe chaque cellule dans `HkTooltip` ; le `Tooltip` miré ne peut pas être le cadre absolu de la cellule, donc la cellule porte un `title` natif à côté de son `aria-label` — même texte, présentation de la plateforme.

Les clés i18n suivent le même schéma que le reste de la couche : Vue lit `hikari::treemap.drillPath` / `hikari::treemap.back`, le miroir lit `components.hk.treemap.*` avec les mêmes replis anglais (« Drill path », « Back »).

**Une note sur cette paire de pages.** `HkTreemapStage` importe `HkTreemap` ; l'inverse n'est jamais vrai. Les deux pages sont donc des **frères plats** dans la navigation — `order` 490 et 500, tous deux sans `parent` — plutôt qu'un composite et son enfant. Un groupe composite impliquerait que la scène fait partie du diagramme, alors que la dépendance va dans l'autre sens : le diagramme est le cœur de disposition réutilisable et la scène est la surface bâtie dessus. Si vous cherchez les règles de disposition qu'obéit une cellule, elles sont documentées sur [Treemap](./treemap.md) ; si vous voulez opérer la composition, vous êtes sur la bonne page.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**Propriétés** — `TreemapStage`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## Accessibilité

- Le canevas est un `role="application"` nommé par `ariaLabel` (« Treemap » par défaut). C'est un rôle fort — il dit aux technologies d'assistance que l'hôte possède le modèle d'interaction — et il est honnête ici, parce que la scène intercepte réellement les flèches, Entrée et Espace au lieu de les laisser à la sémantique de défilement et de bouton du navigateur.
- Chaque cellule est un `role="button"` avec `tabindex="0"`, son nom est le texte entier de la cellule (`label: value · percent`), et Entrée / Espace l'activent avec `preventDefault`. Les groupes entrent, les feuilles sélectionnent, et les deux sont indistinguables de l'extérieur — un utilisateur de lecteur d'écran entend « api: 64 · 64%, button » et seul le résultat révèle de quel genre il s'agissait.
- Les blocs d'aperçu imbriqués dans une cellule de groupe sont en `aria-hidden="true"` des deux côtés, pour que l'aperçu ne double jamais l'annonce des enfants dans lesquels vous allez entrer.
- Le fil d'Ariane est un `nav` avec l'`aria-label` « Drill path » ; les séparateurs sont en `aria-hidden`, et la miette du niveau courant porte `aria-current="page"`. Chaque miette est un vrai bouton, donc remonter est un chemin ordinaire de tabulation et d'Entrée, et le contrôle de retour est un extra, pas la seule issue.
- Le contrôle de retour est un bouton dont le seul nom est l'`aria-label` « Back » ; le glyphe du chevron est décoratif.
- Les états vides sont du texte : `.hk-treemap__empty` quand il n'y a aucune donnée du tout, et `.hk-treemap-stage__empty` au niveau de la scène quand un niveau exploré est devenu vide (un groupe dont tous les enfants ont disparu après un rafraîchissement). Les deux sont annoncés comme du texte ordinaire.
- Le zoom et le déplacement n'ont d'équivalent clavier dans aucune des deux implémentations — la barre de zoom et la mini-carte sont des affordances de pointeur, et la molette n'est qu'au pointeur. Un utilisateur au clavier peut entrer et revenir, mais pas changer la caméra ; si une page dépend d'un barreau précis pour être lisible, posez `zoomPercent` depuis l'hôte plutôt que de demander à l'utilisateur de faire défiler.

## Composants associés

- [Treemap](./treemap.md) — le diagramme statique sur lequel cette scène se bâtit : le même cœur de disposition, le même habillage de cellule, et le résumé aria qu'elle hérite.
