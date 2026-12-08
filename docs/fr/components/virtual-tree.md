---
title: Arborescence virtuelle
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree` en Vue et `VirtualTree` en Rust sont le même dispositif de fenêtrage hérité des deux côtés de la frontière de la crate : un viewport de défilement pour une grande arborescence déjà dépliée. Les deux moitiés aplatissent tout l'arbre `data` en une seule liste de couples `(node, depth)`, dimensionnent un espaceur à `rows × item_height`, et ne rendent que les lignes dans la fenêtre de défilement plus `overscan` lignes supplémentaires au-dessus et en dessous — chacune épinglée à `top: index × item_height` avec `padding-left: depth × 24px`. La surface de props est la même de six champs (`data`, `height`, `itemHeight` / `item_height`, `overscan`, `class`, et le rapport de défilement : le prop `onScroll` de Vue face au `on_scroll` de Rust). C'est un miroir de parité héritée : il existe pour qu'une page Rust et une page Vue puissent dessiner la même fenêtre, pas pour que les nouvelles surfaces le choisissent.

- **Il ne replie pas.** Chaque nœud est toujours déplié — le parcours d'aplatissement récurse dans chaque enfant sans condition, et le composant ne possède aucun ensemble ouvert, aucun chevron et aucune bascule. C'est un dispositif de fenêtrage, pas un contrôle d'arborescence.
- Pour une vraie arborescence avec repli, sélection et curseur clavier, utilisez [Tree](./tree.md) ; pour une charge JSON, [JsonTree](./json-tree.md) ; pour le balisage hérité par nœud, [TreeNode](./tree-node.md).

## Importation

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` est une fonction ordinaire, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (le type de données) n'est **pas** dans le prelude — prenez-le à la racine de la crate. Dans `rsx!`, chaque prop peut être omise sauf `data` : `height` vaut `"400px"` par défaut, `item_height` `32`, `overscan` `5`, `on_scroll` `None`. La forme Vue prend les mêmes champs dans l'orthographe de Vue et exige `data`.

## La fenêtre, et comment elle bouge

`height` est une chaîne CSS, pas un nombre : les deux moitiés la gardent telle quelle pour le style en ligne du viewport et l'analysent aussi pour calculer combien de lignes tiennent (`container_height / item_height`, arrondi au supérieur). L'analyse est le `height.parse::<f64>().unwrap_or(400.0)` de la forme Rust, et la moitié Vue reflète **la grammaire `f64` complète** : un décimal **sans unité** avec exposant optionnel s'analyse, et `inf` / `infinity` / `nan` aussi (insensibles à la casse, signables) — `"NaN"` s'analyse en NaN et `"inf"` en ±Infinity ; tout le reste — le défaut `"400px"`, toute chaîne à unités (`"60vh"`, `"24rem"`) et la chaîne vide — échoue à l'analyse et retombe sur `400.0`. La suite reflète la saturation `as usize` de Rust : le compte issu de NaN/±Inf sature, si bien qu'une hauteur `"NaN"` ne laisse visible que le rembourrage `overscan` et qu'une hauteur `"inf"` élargit la fenêtre à tout l'arbre. La moitié Vue applique la même grammaire et la même saturation, donc même sur ces valeurs exotiques les deux fenêtres bougent à l'identique. L'espaceur se dimensionne à partir du compte de lignes aplaties, si bien que la barre de défilement reflète tout l'arbre même si seule une fenêtre de lignes existe dans le DOM.

Le défilement est l'endroit où les moitiés atteignent le même nombre par des câblages différents : la position est un signal/ref et le gestionnaire qui l'écrit est l'événement de défilement du viewport. Le gestionnaire Rust n'est compilé **que pour `wasm32`** (il lit le décalage par l'aide de plateforme `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`), donc sur toute autre cible sa fenêtre n'avance jamais ; la moitié Vue lie l'événement `scroll` natif et lit `scrollTop` directement, donc le même rappel (`onScroll` / `on_scroll`, portant le décalage) fonctionne dans n'importe quel navigateur et ne se déclenche simplement jamais sur le serveur. Les deux arithmétiques de fenêtre sont les mêmes trois lignes : `start = floor(scrollTop / item_height)`, le compte visible `ceil(window / item_height)`, et `overscan` lignes ajoutées aux deux bouts.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

La capture est une image fixe : sans défilement la fenêtre reste au décalage 0, et les lignes sous l'emplacement visible ne sont simplement pas bâties.

## Lignes, profondeur et la feuille qui correspond enfin

Une ligne est un `div` portant la **même** classe que la racine — `hk-virtual-tree` — plus une position absolue en ligne et un attribut `data-key` tenant l'identifiant du nœud ; dedans, un `span.hk-tree-node-content` tient le titre. Racine et lignes partagent donc un seul nom de classe et ne se distinguent que par l'`overflow: hidden; height: …` en ligne de la racine et par l'absence de `data-key` sur la racine. La profondeur n'atteint que le `padding-left` en ligne, donc l'imbrication est visuelle. `disabled` ajoute `hk-tree-node-disabled` et **n'empêche pas** la ligne d'être rendue : il n'y a aucun gestionnaire de clic sur une ligne du tout, donc un nœud désactivé ne se distingue d'un nœud actif que par la peinture.

La recherche de ligne vaut la peine d'être connue avant de mettre ceci devant un grand arbre : pour chaque ligne visible, le composant parcourt toute la liste aplatie à la recherche de l'identifiant du nœud pour retrouver son index — un balayage O(n) par ligne visible à chaque rendu, si bien que le coût croît avec l'arbre, ce que le composant est justement censé éviter. Les identifiants dupliqués se réduisent sur l'emplacement de la première occurrence, dans les deux moitiés.

**Histoire de la feuille :** la feuille propre à la crate (`styles/components/virtual-scroll.scss`) stylait des noms `hk-virtual-scroll-*` que ce composant n'émet jamais — un décalage qui laissait les lignes Rust sans peinture. Cette ancienne feuille est partie avec la vague miroir, et la moitié Rust compile maintenant la feuille miroir vendue (`vue-mirror/components/HkVirtualTree.scss`) directement depuis le registre : la feuille qui correspond au balisage à l'exécution est la seule peinture de la famille, et les deux moitiés rendent depuis elle.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

## Comportements que l'appelant doit prévoir

- **Chaque nœud est visible.** Il n'y a aucun moyen de filtrer, replier ni cacher une branche ; pour montrer un arbre partiel, remettez un `data` élagué.
- **La fenêtre est dimensionnée avant que les données ne soient connues — et sur un changement les moitiés divergent.** Dans la moitié Rust, `container_height` est fixé une fois (le mémo ne relit jamais `height`), donc changer `height` à l'exécution ne redérive pas le nombre visible ; la moitié Vue réanalyse `height` de façon réactive (un `computed`), et le même changement déplace sa fenêtre.
- **Le rapport de défilement est sous guichet de l'environnement.** La moitié Rust ne rapporte que sous wasm ; la moitié Vue rapporte à chaque vrai événement de défilement. Une capture statique rend la fenêtre zéro dans les deux — c'est pourquoi cette page n'a pas d'exemple d'interaction.
- **Les décalages sont par nœud, pas par fenêtre.** Les lignes visibles sont rendues depuis leur index absolu dans la liste aplatie, si bien que la tranche est une fenêtre de **toutes** les lignes commençant près du décalage de défilement — les `overscan` lignes au-dessus du début sont incluses à chaque rendu, et un arbre plus court que la fenêtre se rend en entier.
- **Aucun état de chargement ni vide.** Un `data` vide rend la coquille avec un espaceur de hauteur nulle dans les deux moitiés.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

### Rust

**Propriétés** — `VirtualTree`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- **La racine n'est pas une région nommée.** La racine est un simple `div.hk-virtual-tree` sans `role="tree"`, sans `aria-label` ; les lignes de même ne portent ni `role="treeitem"` ni `aria-level`. Ce qu'un lecteur d'écran obtient est une suite de `div` contenant du texte, l'imbrication n'étant exprimée que par la marge — et les lignes partagent le nom de classe de la racine, donc même un sélecteur côté hôte ne peut pas distinguer les deux sans `data-key`.
- **Le viewport n'est pas une région de défilement dans laquelle un utilisateur au clavier peut entrer.** Le défileur est `div.hk-virtual-tree-viewport` avec `overflow-y: auto` et aucun `tabindex`, donc ce n'est pas une étape de focus ; les lignes que la fenêtre n'a pas rendues ne sont pas du tout dans l'arbre d'accessibilité — le contenu annoncé change à mesure que l'utilisateur au pointeur fait défiler.
- **Aucune ligne n'est focalisable et rien n'est sélectionné ni déplié.** Il n'y a nulle part d'`aria-selected`, d'`aria-expanded` ni d'`aria-disabled`, et `disabled` est porté par un nom de classe inerte, donc un nœud désactivé est annoncé exactement comme un nœud actif.
- L'espaceur (`position:absolute; height: rows × item_height; pointer-events: none`) est un `div` vide ; il est inoffensif pour un lecteur mais c'est le seul élément qui dise à la page combien la liste est longue, et il n'est pas exposé.
- Parce que seule la fenêtre visible existe dans le DOM, **la recherche dans la page et le « lire tout » d'un lecteur d'écran ne voient qu'une fraction de la liste**. Pour une grande liste accessible, l'hôte a besoin de ses propres contrôles (un filtre, un paginateur) plutôt que d'un virtualiseur pur.

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge, avec repli, sélection et curseur clavier.
- [TreeNode](./tree-node.md) — le balisage de nœud hérité que ce composant aplatit.
- [JsonTree](./json-tree.md) — la visionneuse JSON, avec une vraie racine `role="tree"`.
- [DragDropTree](./drag-drop-tree.md) — la surface de réordonnancement héritée sur la même idée de données d'arborescence.
