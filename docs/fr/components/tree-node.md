---
title: Nœud d'arborescence (ancien)
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode (legacy) Nœud d'arborescence

`TreeNode` est une surface de migration héritée : la **ligne d'arborescence assemblée à la main** de la crate Rust. Un appel rend un `<li class="hk-tree-node">` — une cellule de flèche, une ligne de contenu en retrait, un libellé — plus, tant qu'il est ouvert, un `<ul class="hk-tree-node-children">` imbriqué de `TreeNode` enfants bâtis depuis son propre type de données. Ses trois pièces intérieures sont aussi des composants séparés : `TreeNodeArrow` est le chevron d'ouverture / fermeture, `TreeNodeContent` la bande cliquable en retrait, `TreeNodeLabel` le couple icône plus texte.

`packages/vue/src` ne livre aucun pendant — la graphie Vue la plus proche est [HkTree](./tree.md), qui possède la même idée de lignes imbriquées avec un tableau de données plutôt qu'avec des appels de composants imbriqués. Le nouveau code Rust devrait utiliser [Tree](./tree.md) ; cette page garde les pages existantes compilables et documente ce que font réellement les quatre pièces.

- **Pas un miroir de `Tree`.** `TreeNode` porte son propre type de données (`TreeNodeData` : `key` / `label` / `children` / `disabled`), possède son état d'ouverture, n'a aucun état de sélection, aucune peinture de statut, aucun type d'icône et aucun support clavier. `Tree` est le remplacement contrôlé et miré en Vue — voir [Tree](./tree.md) pour les écarts.
- Les trois pièces intérieures n'ont pas de page propre ; elles sont documentées ici avec le composant qui les dispose.
- Une charge JSON rendue comme arborescence est [JsonTree](./json-tree.md) ; une très grande liste plate puis imbriquée est [VirtualTree](./virtual-tree.md) ; le réordonnancement de lignes au pointeur est [DragDropTree](./drag-drop-tree.md).

## Importation

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Chacun est une fonction ordinaire prenant sa structure de props : `TreeNode(TreeNodeProps { … })`, `TreeNodeArrow(TreeNodeArrowProps { … })`, `TreeNodeContent(TreeNodeContentProps { … })`, `TreeNodeLabel(TreeNodeLabelProps { … })`. Les quatre structures de props sont dans le prelude ; le type de données `TreeNodeData` ne l'est **pas**, donc un hôte qui en bâtit un l'importe de la racine de la crate. Chaque champ de `TreeNodeProps` a un défaut sauf `node_key` et `label`, si bien que dans `rsx!` ces deux sont les seuls props obligatoires.

## La ligne, et l'état qu'elle garde elle-même

`TreeNode` rend `li` avec `role="treeitem"`, `data-node-key`, `data-level` (toujours `"0"` — voir la note sur le défaut ci-dessous), et trois chaînes ARIA écrites comme attributs que le moteur de rendu émet avec des **tirets bas**, pas des tirets : `aria_expanded` (le drapeau d'ouverture, ou `"false"` pour une feuille), `aria_selected` et `aria_disabled` — donc aucune technologie d'assistance ne les voit comme de l'ARIA (voir la note sur le défaut ci-dessous). Il ajoute aussi `hk-tree-node-parent` quand on lui a donné un `node_children`, plus `hk-tree-node-selected` / `hk-tree-node-disabled` selon les drapeaux.

**Deux défauts de la source, reproduits dans la capture :** les trois attributs sont écrits avec des **tirets bas**. La position d'attribut de `rsx!` ne convertit pas une clé snake_case en clé à tirets, si bien que le balisage porte `aria_expanded` / `aria_selected` / `aria_disabled`, que les technologies d'assistance ne lisent pas — le composant n'annonce aucun état du tout. `TreeNodeArrow` avait le même problème avec `aria_hidden`, qui **a été corrigé** dans [#1833](https://github.com/celestia-island/hikari/pull/1833). Séparément, `data-level` est écrit depuis un `usize` par `"data-level": level`, que l'écrivain d'attributs émet comme l'**index de chaîne** `"0"` pour toute valeur ; la vraie profondeur atteint quand même l'indentation parce que `level` est aussi passé à `TreeNodeContent` comme entier. Ni l'un ni l'autre n'est un comportement que cette page peut promettre — traitez-les comme des bugs à corriger dans le composant, pas comme un contrat.

Le drapeau d'ouverture est **interne** : `expanded` amorce un signal (`use_signal(() => props.expanded)`) et la flèche comme la ligne de contenu basculent ce même signal — si bien qu'un hôte peut poser l'état initial mais ne peut pas le relire, et aucun événement ne rapporte une bascule. `level` n'est écrit que dans `data-level` ; l'indentation est le travail du `TreeNodeContent` intérieur, qui multiplie `level` par 24 px.

Les enfants sont bâtis depuis `node_children`, un `Vec<TreeNodeData>`, à `level + 1` — un appel récursif avec la `key`, le `label`, les `children` et le `disabled` de l'enfant. Notez ce que la récursion ne **transmet pas** : l'`icon`, l'`expanded`, le `selected` et l'`onclick` du parent sont perdus, si bien qu'une ligne imbriquée est toujours fermée jusqu'à ce que quelqu'un clique dessus et n'hérite jamais du gestionnaire de pression du parent.

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

La capture est une image fixe : `expanded: true` dessine l'état ouvert et les gestionnaires de pression ne s'exécutent jamais.

## Les trois pièces intérieures

`TreeNodeArrow` est la cellule du chevron. Actif, il rend `span.hk-tree-node-arrow` (plus `hk-tree-node-arrow-expanded` tant qu'il est ouvert) tenant une `Arrow` de 14 px — le glyphe de flèche de la crate, pointant **vers le bas** quand c'est ouvert et **vers la droite** quand c'est fermé —, pose `"aria-hidden": "true"` sur le span (corrigé dans [#1833](https://github.com/celestia-island/hikari/pull/1833)), et arrête la propagation avant d'appeler son `onclick`, pour que le gestionnaire de ligne ne voie jamais une pression de chevron. Désactivé, il rend à la place un `span.hk-tree-node-arrow-placeholder` vide et ne câble aucun gestionnaire, et c'est pourquoi une ligne désactivée n'a aucun chevron à cliquer.

`TreeNodeContent` est la bande de ligne : `div.hk-tree-node-content`, `padding-left: {level * 24}px`, `hi-tree-node-disabled` quand c'est désactivé (le préfixe `hi-` est l'orthographe de la source, pas une faute de frappe ici), et son `onclick` conditionné par le même drapeau. `TreeNodeLabel` est un **fragment** de deux spans — `span.hk-tree-node-icon` (seulement quand un élément `icon` a été passé) et `span.hk-tree-node-label` avec le texte — si bien qu'il n'apporte aucune enveloppe propre.

Lire les trois ensemble explique le câblage des props sur `TreeNode` : le nœud extérieur remet à `TreeNodeContent` un `onclick` qui bascule le signal d'ouverture (seulement pour un parent) puis appelle l'`onclick` de l'hôte ; et il remet à `TreeNodeArrow` son propre gestionnaire qui bascule et arrête la propagation. Un nœud désactivé avale donc les deux — la ligne de contenu vérifie `!disabled` avant d'appeler quoi que ce soit, et la flèche se rend comme le substitut.

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## Utiliser les pièces seules

Les trois composants intérieurs sont publics et constructibles seuls — la crate ne l'interdit pas, et un hôte qui veut une autre grammaire de ligne (un retrait plus fort, un libellé sans chevron) peut assembler lui-même `TreeNodeContent` + `TreeNodeLabel`. Deux choses à savoir avant de le faire :

- `TreeNodeContent.onclick` et `TreeNodeArrow.onclick` ne sont **pas facultatifs** : `EventHandler<MouseEvent>` sans `Option`, donc un appel `rsx!` doit passer un gestionnaire **nu** — `onclick: noop.clone()`, pas `Some(…)`, qui est la forme que `TreeNode` lui-même leur remet. Chaque type a aussi un `Default` manuscrit qui installe un gestionnaire vide, donc `..Default::default()` les remplit, et une valeur de gestionnaire est clonable, donc une seule fermeture peut servir plusieurs appels (l'exemple ci-dessous fait exactement cela).
- `TreeNodeContent.children` est facultatif, et `TreeNodeLabel.label` est **obligatoire** — une ligne de libellé bâtie sans lui ne compile pas.

Le résultat n'est plus un `TreeNode` : la classe de parent, `data-node-key`, `data-level` et les trois attributs ARIA viennent du `<li>` extérieur, donc une ligne bâtie à la main les perd tous, et avec eux la petite sémantique que le composant avait.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `TreeNode`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Propriétés** — `TreeNodeArrow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**Propriétés** — `TreeNodeContent`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propriétés** — `TreeNodeLabel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Le `li` est `role="treeitem"` mais son conteneur est le balisage de l'hôte : le composant n'émet aucun `role="tree"` propre, et le `ul` des enfants n'est `role="group"` que tant qu'il est ouvert. Un hôte qui imbrique des nœuds sans ancêtre `role="tree"` produit un rôle d'élément orphelin — enveloppez le niveau supérieur (et posez `aria-label` sur cette enveloppe, puisque rien dans `TreeNode` ne nomme l'arborescence).
- **Les attributs d'état ne sont pas lus par les technologies d'assistance.** `aria-expanded` / `aria-selected` / `aria-disabled` atteignent le DOM comme `aria_expanded` / `aria_selected` / `aria_disabled` (vérifié dans la capture rendue) ; l'`aria-hidden` du chevron **a été corrigé** dans [#1833](https://github.com/celestia-island/hikari/pull/1833). Donc un lecteur d'écran voit un `treeitem` sans état ouvert, sélectionné ni désactivé, et le glyphe du chevron est exposé comme un élément en ligne sans libellé. Corriger les clés d'attribut est un changement de composant, pas un réglage d'hôte.
- `aria-level` n'est pas écrit du tout, et `data-level` — son substitut — se rend comme `"0"` sur chaque ligne (voir la note sur le défaut ci-dessus), si bien que ni la structure annoncée ni l'attribut de données ne portent la profondeur. Seules l'imbrication et la marge de 24 px par niveau disent où repose une ligne.
- `data-node-key` est la seule prise stable qu'un hôte a sur une ligne, parce que le composant n'écrit aucun `id` ; un câblage du genre `aria-activedescendant` est impossible pour la même raison.
- **Aucun chemin clavier n'existe.** Le `li` n'est pas focalisable et la ligne de contenu est un `div` ordinaire avec un gestionnaire de clic : pas de `tabindex`, pas de raccourcis, pas de curseur mobile. Une arborescence de `TreeNode` ne peut s'ouvrir qu'au pointeur. `Tree` ajoute exactement cela (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, les flèches) ; migrer est la façon d'obtenir l'accès clavier.
- Désactivé n'est annoncé nulle part (l'attribut `aria-disabled` ne survit pas au tiret bas) et la ligne reste cliquable au sens du DOM — le gestionnaire vérifie le drapeau plutôt que le navigateur : il n'y a ni attribut `disabled` ni retrait de l'ordre de tabulation (où il n'y a de toute façon rien).

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge dans les deux langages ; la cible de migration de ce composant.
- [JsonTree](./json-tree.md) — une charge JSON comme arborescence dépliable.
- [VirtualTree](./virtual-tree.md) — l'arborescence héritée d'aplatissement pour les grands jeux de données.
- [DragDropTree](./drag-drop-tree.md) — la surface héritée de réordonnancement au pointeur pour les lignes d'arborescence.
