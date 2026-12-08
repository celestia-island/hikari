---
title: Nœud d'arborescence
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode` en Vue et `TreeNode` en Rust sont la même ligne d'arborescence héritée des deux côtés de la frontière de la crate : un `<li class="hk-tree-node">` assemblé à la main — une cellule de flèche, une bande de contenu en retrait, un libellé — plus, tant qu'il est ouvert, un `<ul class="hk-tree-node-children">` imbriqué de lignes enfants bâties depuis son propre type de données. La surface de props est constituée des mêmes dix champs des deux moitiés (`nodeKey` / `node_key`, `label`, `nodeChildren` / `node_children`, `icon`, `disabled`, `expanded`, `selected`, `level`, `class`, et le rapport de pression : l'emit `click` de Vue face au `onclick` de Rust), et le drapeau d'ouverture est interne dans les deux — `expanded` l'amorce une fois et aucun changement ultérieur de prop n'est relu. C'est un miroir de parité héritée : il existe pour qu'une page Rust et une page Vue puissent dessiner les mêmes lignes, pas pour que les nouvelles surfaces le choisissent.

- L'arborescence vers laquelle une nouvelle surface doit tendre est [Tree](./tree.md) : un composant contrôlé et piloté par les données, avec `role="tree"`, le pliage, la sélection et un curseur clavier. `TreeNode` ne porte aucun de ces mécanismes.
- Une charge JSON rendue comme arborescence est [JsonTree](./json-tree.md) ; une très grande liste plate puis imbriquée est [VirtualTree](./virtual-tree.md) ; le réordonnancement de lignes au pointeur est [DragDropTree](./drag-drop-tree.md).

## Importation

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

La forme Rust est quatre fonctions ordinaires — `TreeNode(TreeNodeProps { … })` plus les trois pièces intérieures, chacune prenant sa structure de props ; les quatre structures sont dans le prelude, tandis que le type de données `TreeNodeData` ne l'est pas, donc un hôte qui en bâtit un l'importe de la racine de la crate. Chaque champ de `TreeNodeProps` a un défaut sauf `node_key` et `label`, si bien que dans `rsx!` ces deux sont les seuls props obligatoires. La forme Vue est un composant avec les mêmes champs à la graphie de Vue, et `nodeChildren` prend `TreeNodeData[] | null` — `null` est le `None` de Rust, et un *tableau vide* fait quand même une ligne parente.

## La ligne, et l'état qu'elle garde elle-même

Les deux moitiés rendent le même squelette : la ligne est un `li` (Vue) / `li` (Rust) avec `role="treeitem"`, `data-node-key`, `data-level`, et `hk-tree-node-parent` ajouté quand on lui a remis un `node_children`, plus `hk-tree-node-selected` / `hk-tree-node-disabled` selon les drapeaux. La bande de contenu à l'intérieur (`div.hk-tree-node-content`) possède la pression : sur un parent elle bascule le signal d'ouverture et rapporte le clic (`click` / `onclick`) ; la cellule de flèche à l'intérieur bascule le même signal avec `stop_propagation`, si bien qu'une pression de chevron n'est jamais une pression de ligne. Une ligne désactivée avale les deux, et sa flèche se rend comme un `span.hk-tree-node-arrow-placeholder` vide.

Les attributs d'état sont le seul endroit où les moitiés diffèrent encore visiblement — un défaut que la moitié Rust porte et que la moitié Vue ne reproduit pas : Rust écrit les trois attributs par des clés `rsx!` qui restent en **snake_case**, si bien que le balisage porte `aria_expanded` / `aria_selected` / `aria_disabled`, que les technologies d'assistance ne lisent pas. Le `aria_hidden` du chevron avait le même problème et **a été corrigé** dans [#1833](https://github.com/celestia-island/hikari/pull/1833) — le chevron se cache maintenant des technologies d'assistance exactement comme son homologue Vue. `data-level` n'a jamais fait partie du défaut : l'écrivain d'attributs fait passer le `usize` par son chemin entier et émet la **vraie** profondeur telle quelle — une ligne imbriquée porte `data-level="1"` — précisément ce que la moitié Vue écrit dans `data-level` (vérifié sur l'instantané rendu). Le canal de profondeur et l'indentation sont donc partagés : `data-level` plus le `padding-left: level * 24px` en ligne de la bande de contenu. Traitez les trois graphies en underscore comme des bugs à corriger dans ce composant, pas comme un contrat.

Le drapeau d'ouverture est **interne** : `expanded` l'amorce (`use_signal(|| props.expanded)` en Rust, `ref(props.expanded)` en Vue) et la flèche et la bande de contenu basculent chacune cette même cellule — si bien qu'un hôte peut poser l'état initial mais ne peut pas le relire, et aucun événement ne rapporte un pliage. Les enfants sont bâtis depuis `node_children` à `level + 1`, et la récursion ne transmet que les champs de données : l'`icon`, l'`expanded`, le `selected` et le rapport de pression du parent sont perdus, si bien qu'une ligne imbriquée est toujours fermée jusqu'à ce que quelqu'un clique dessus.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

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

La capture est une image fixe : `expanded: true` dessine l'état ouvert et aucune pression ne s'exécute.

## L'icône, le libellé et les trois pièces intérieures

`icon` prend un élément rendu en Rust (`Option<Element>`) et un composant en Vue (`PropType<Component>`) ; dans les deux cas il atterrit dans `span.hk-tree-node-icon` avant le libellé. `TreeNodeLabel` — la moitié du libellé — est un **fragment** de deux spans : la cellule d'icône (seulement quand une icône a été passée) et `span.hk-tree-node-label` avec le texte. Il n'apporte aucune enveloppe propre, et aucune des moitiés n'en invente une.

`TreeNodeArrow` est la cellule du chevron : actif, il rend `span.hk-tree-node-arrow` (plus `hk-tree-node-arrow-expanded` tant qu'il est ouvert) tenant un chevron de 14 px — pointant **vers le bas** quand c'est ouvert et **vers la droite** quand c'est fermé, ce que la feuille de Vue peint comme une rotation du même glyphe — pose `"aria-hidden": "true"` sur le span (cette graphie en underscore **a été corrigée** dans [#1833](https://github.com/celestia-island/hikari/pull/1833)) et arrête la propagation avant de basculer. Désactivé, les deux moitiés rendent le span substitut et ne câblent aucun gestionnaire du tout, et c'est pourquoi une ligne désactivée n'a aucun chevron à cliquer. `TreeNodeContent` est la bande de ligne : `div.hk-tree-node-content`, `padding-left: {level * 24}px`, et `hi-tree-node-disabled` quand c'est désactivé (le préfixe `hi-` est l'orthographe de la source, pas une faute de frappe ici — le miroir Vue porte la même classe littérale sur la bande).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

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

## Utiliser les pièces seules (la moitié Rust)

Les trois composants intérieurs sont publics et constructibles seuls en Rust — un hôte qui veut une autre grammaire de ligne (un retrait plus fort, un libellé sans chevron) peut assembler lui-même `TreeNodeContent` + `TreeNodeLabel`. Le miroir Vue les rend en ligne et n'exporte aucune pièce séparée, donc c'est une voie réservée à Rust. Deux choses à savoir avant de le faire :

- `TreeNodeContent.onclick` et `TreeNodeArrow.onclick` ne sont **pas facultatifs** : `EventHandler<MouseEvent>` sans `Option`, donc un appel `rsx!` doit passer un gestionnaire **nu** — `onclick: noop.clone()`, pas `Some(…)`. Chaque type a aussi un `Default` manuscrit qui installe un gestionnaire vide, donc `..Default::default()` les remplit.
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

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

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

- Le `li` est `role="treeitem"` mais son conteneur est le balisage de l'hôte : aucune moitié n'émet de `role="tree"` propre, et le `ul` des enfants n'est `role="group"` que tant qu'il est ouvert. Enveloppez vous-même le niveau supérieur et posez `aria-label` sur cette enveloppe, puisque rien dans le composant ne nomme l'arborescence.
- **Les moitiés diffèrent en ce qu'un lecteur d'écran voit.** La moitié Vue écrit des `aria-expanded` / `aria-selected` / `aria-disabled` corrects ; les clés d'attribut de la moitié Rust se dégradent en `aria_expanded` / `aria_selected` / `aria_disabled`, si bien qu'aucune technologie d'assistance ne lit son état. Le `aria_hidden` du chevron **a été corrigé** dans [#1833](https://github.com/celestia-island/hikari/pull/1833), et le glyphe ne fuit plus comme un élément sans étiquette. `data-level` porte la vraie profondeur dans les **deux** moitiés (Rust rend le `usize` tel quel — une ligne imbriquée se lit `data-level="1"`) ; `aria-level` n'est écrit par aucune.
- `data-node-key` est la seule prise stable qu'un hôte a sur une ligne, parce qu'aucune moitié n'écrit d'`id` ; un câblage du genre `aria-activedescendant` est impossible pour la même raison.
- **Aucun chemin clavier n'existe dans aucune moitié.** Le `li` n'est pas focalisable et la bande de contenu est un `div` ordinaire avec un gestionnaire de clic : pas de `tabindex`, pas de raccourcis, pas de curseur mobile. `Tree` ajoute exactement cela (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, les flèches) ; migrer est la façon d'obtenir l'accès clavier.
- Désactivé n'est annoncé nulle part : la ligne reste cliquable au sens du DOM — le gestionnaire vérifie le drapeau plutôt que le navigateur — et le `pointer-events: none` de la feuille de Vue sur la bande est de la peinture, pas de la sémantique.

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge dans les deux langages ; la cible de migration de ce composant.
- [JsonTree](./json-tree.md) — une charge JSON comme arborescence dépliable.
- [VirtualTree](./virtual-tree.md) — l'arborescence héritée d'aplatissement pour les grands jeux de données.
- [DragDropTree](./drag-drop-tree.md) — la surface héritée de réordonnancement au pointeur pour les lignes d'arborescence.
