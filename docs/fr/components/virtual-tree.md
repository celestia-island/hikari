---
title: VirtualTree (legacy) Arborescence virtuelle
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree (legacy) Arborescence virtuelle

`VirtualTree` est une surface de migration héritée : une fenêtre de défilement réservée à Rust pour une grande arborescence déjà dépliée. Il aplatit tout l'arbre `data` en une seule liste de couples `(node, depth)`, dimensionne un espaceur à `rows × item_height`, et ne rend que les lignes dans la fenêtre de défilement plus `overscan` lignes supplémentaires au-dessus et en dessous — chacune épinglée à `top: index × item_height` avec `padding-left: depth × 24px`. `packages/vue/src` ne livre rien de comparable ; le virtualiseur de liste Vue le plus proche appartient à une autre famille de composants.

- **Il ne replie pas.** Chaque nœud est toujours déplié — `flatten` récurse dans chaque enfant sans condition, et le composant ne possède aucun ensemble ouvert, aucun chevron et aucun `on_toggle`. C'est un dispositif de fenêtrage, pas un contrôle d'arborescence.
- Pour une vraie arborescence avec repli, sélection et curseur clavier, utilisez [Tree](./tree.md) ; pour une charge JSON, [JsonTree](./json-tree.md) ; pour le balisage hérité par nœud, [TreeNode](./tree-node.md).

## Importation

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` est une fonction ordinaire, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (le type de données) n'est **pas** dans le prelude — prenez-le à la racine de la crate. Dans `rsx!`, chaque prop peut être omise sauf `data` : `height` vaut `"400px"` par défaut, `item_height` `32`, `overscan` `5`, `on_scroll` `None`.

## La fenêtre, et comment elle bouge

`height` est une chaîne CSS, pas un nombre : le composant la garde telle quelle pour la fenêtre et l'analyse aussi avec `parse::<f64>()` pour calculer combien de lignes tiennent (`container_height / item_height`, arrondi au supérieur). Seule une chaîne **sans unité** s'analyse, donc `"400px"` — le défaut — retombe sur `400.0` et un hôte qui écrit `"60vh"` ou `"24rem"` obtient en silence la même hauteur de fenêtre de 400 px, et une fenêtre de `"240px"` croit encore mesurer 400 px de haut. L'espaceur se dimensionne à partir du compte de lignes aplaties, si bien que la barre de défilement reflète tout l'arbre même si seule une fenêtre de lignes existe dans le DOM.

Le défilement est la partie intéressante : la position est un `use_signal(0.0)` et le gestionnaire `onscroll` qui l'écrit n'est compilé **que pour `wasm32`** (`#[cfg(target_arch = "wasm32")]`), parce qu'il lit le décalage de défilement par l'aide de plateforme `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`. Sur toute autre cible, le corps du gestionnaire est vide — le signal ne bouge jamais, la fenêtre n'avance jamais, et la capture montre toujours la première fenêtre complétée par `overscan`. `on_scroll` porte un `f64` et ne se déclenche que sur le chemin wasm.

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

La capture est une image fixe : sans événement de défilement wasm, la fenêtre reste au décalage 0, et les deux lignes sous l'emplacement visible ne sont simplement pas bâties.

## Lignes, profondeur et la feuille de style qui ne correspond pas

Une ligne est un `div` portant la **même** classe que la racine — `hk-virtual-tree` (le jeton `VirtualScrollClass::VirtualTree`) — plus une position absolue en ligne et un attribut `data-key` tenant l'identifiant du nœud ; dedans, un `span.hk-tree-node-content` tient le titre. Racine et lignes partagent donc un seul nom de classe et ne se distinguent que par l'`overflow: hidden; height: …` en ligne de la racine et par l'absence de `data-key` sur la racine. La profondeur n'atteint que le `padding-left` en ligne, donc l'imbrication est visuelle. `disabled` ajoute `hk-tree-node-disabled` — un nom de classe que la feuille de style ne connaît pas (voir ci-dessous) — et **n'empêche pas** la ligne d'être rendue : il n'y a aucun gestionnaire de clic sur une ligne du tout, donc un nœud désactivé est indistinguable d'un nœud actif, hormis cette classe inerte.

La recherche de ligne vaut la peine d'être connue avant de mettre ceci devant un grand arbre : pour chaque ligne visible, le composant parcourt toute la liste aplatie à la recherche de l'identifiant du nœud (`position(|(n, _)| n.id == item.id)`) pour retrouver son index — un balayage O(n) par ligne visible à chaque rendu, si bien que le coût croît avec l'arbre, ce que le composant est justement censé éviter.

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

**Incompatibilité de feuille (défaut de source, visible dans la capture) :** la feuille de style que ce composant livre (`styles/components/virtual-scroll.scss`, importée par `styles/index.scss`) style `.hk-virtual-scroll`, `.hk-virtual-scroll-item` et `.hk-virtual-scroll-content` — les noms qu'utilisait un *autre* composant — tandis que ce composant rend `hk-virtual-tree` / `hk-virtual-tree-viewport`. Aucune règle de la feuille ne correspond, et le nom de classe `hk-virtual-tree` de la racine atterrit aussi sur chaque ligne ; les espaceurs, le positionnement absolu et toute la géométrie des lignes ne viennent que des styles en ligne. Traitez le rendu comme du balisage d'état final plutôt que comme celui de la feuille ci-dessus.

## Comportements que l'appelant doit prévoir

- **Chaque nœud est visible.** Il n'y a aucun moyen de filtrer, replier ni cacher une branche ; pour montrer un arbre partiel, remettez un `data` élagué.
- **La fenêtre est dimensionnée avant que les données ne soient connues.** `container_height` est calculé une fois depuis `height`, hors des mémos, donc changer `height` à l'exécution ne redérive pas le nombre visible.
- **Le signal de défilement est conditionné par la cible.** Un hôte non wasm (la capture de documentation rendue côté serveur comprise) rend la fenêtre zéro pour toujours — et c'est pourquoi cette page n'a pas d'exemple d'interaction : il n'y a rien avec quoi interagir hors navigateur.
- **Les décalages sont par nœud, pas par fenêtre.** Les lignes visibles sont rendues depuis leur index absolu dans la liste aplatie, si bien que la tranche est une fenêtre de **toutes** les lignes commençant près du décalage de défilement — les `overscan` lignes au-dessus du début sont incluses à chaque rendu, ce qui est l'idée, mais cela signifie aussi qu'un arbre plus court que la fenêtre se rend en entier (ce que montrent toutes les captures ici).
- **Aucun état de chargement ni vide.** Un `data` vide rend la coquille avec un espaceur de hauteur nulle ; les règles `.hk-virtual-scroll-empty` / `-loading` de la feuille concernent les autres noms de classes et n'apparaissent jamais.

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

- **La racine n'est pas une région nommée.** La racine est un simple `div.hk-virtual-tree` sans `role="tree"`, sans `aria-label`, sans `aria-multiselectable` ; les lignes de même ne portent ni `role="treeitem"` ni `aria-level`. Ce qu'un lecteur d'écran obtient est une suite de `div` contenant du texte, l'imbrication n'étant exprimée que par la marge — et les lignes partagent le nom de classe de la racine, donc même un sélecteur côté hôte ne peut pas distinguer les deux sans `data-key`.
- **La fenêtre n'est pas une région de défilement dans laquelle il peut entrer.** Le défileur est `div.hk-virtual-tree-viewport` avec `overflow-y: auto` et aucun `tabindex`, donc ce n'est pas une étape de focus ; un utilisateur au clavier ne peut pas le faire défiler aux flèches sauf si le navigateur en décide autrement, et les lignes que la fenêtre n'a pas rendues ne sont pas du tout dans l'arbre d'accessibilité — le contenu annoncé change à mesure que l'utilisateur au pointeur fait défiler.
- **Aucune ligne n'est focalisable et rien n'est sélectionné ni déplié.** Il n'y a nulle part d'`aria-selected`, d'`aria-expanded` ni d'`aria-disabled`, et `disabled` est porté par un nom de classe inerte, donc un nœud désactivé est annoncé exactement comme un nœud actif.
- L'espaceur (`position:absolute; height: rows × item_height; pointer-events: none`) est un `div` vide ; il est inoffensif pour un lecteur mais c'est le seul élément qui dise à la page combien la liste est longue, et il n'est pas exposé.
- Parce que seule la fenêtre visible existe dans le DOM, **la recherche dans la page et le « lire tout » d'un lecteur d'écran ne voient qu'une fraction de la liste**. Pour une grande liste accessible, l'hôte a besoin de ses propres contrôles (un filtre, un paginateur) plutôt que d'un virtualiseur pur.

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge, avec repli, sélection et curseur clavier.
- [TreeNode](./tree-node.md) — le balisage de nœud hérité que ce composant aplatit.
- [JsonTree](./json-tree.md) — la visionneuse JSON, avec une vraie racine `role="tree"`.
- [DragDropTree](./drag-drop-tree.md) — la surface de réordonnancement héritée sur la même idée de données d'arborescence.
