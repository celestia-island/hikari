---
title: Arborescence
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree Arborescence

`HkTree` est la vue de lignes imbriquées de la bibliothèque : vous lui donnez un tableau de nœuds (`{ id, label, children }` plus quatre champs de peinture), et elle rend un `div.hk-tree-row` par nœud visible, en récursant seulement dans les nœuds ouverts. Chaque ligne est une bascule à chevron, une icône de tête facultative et un libellé — ou, avec `tag` / `tagLabel`, une puce teintée à côté de ce libellé ou à sa place. La **même feuille de style** est livrée des deux côtés (`HkTree.scss`, vendue dans la crate Rust et surveillée contre la dérive), si bien que les deux formes peignent à l'identique.

- Un nœud dont le contenu est du **JSON** — montrer un objet ou un tableau avec des indications de type et copie au clic — est [JsonTree](./json-tree.md) ; cette page est l'arborescence de lignes générale.
- Les surfaces d'arborescence héritées ([TreeNode](./tree-node.md), [VirtualTree](./virtual-tree.md), [DragDropTree](./drag-drop-tree.md)) sont des composants séparés avec leurs propres types de données, et chacune se livre désormais des **deux moitiés** comme un miroir de parité héritée (`HkTreeNode` / `TreeNode`, `HkVirtualTree` / `VirtualTree`, `HkDragDropTree` / `DragDropTree`) — il existe pour qu'une page Rust et une page Vue puissent dessiner les mêmes lignes, non comme le choix des nouvelles surfaces.
- La grammaire de ligne est celle qu'utilise [NavItem](./nav-item.md) pour les liens de barre latérale — cellule de chevron, cellule d'icône dimensionnée par `data-size` (14/16/18 px), libellé ellipsé — mais une ligne de navigation navigue et une ligne d'arborescence ouvre.

## Importation

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `Tree(TreeProps { … })`, et c'est un composant **contrôlé** : Vue garde son ensemble ouvert dans une `ref<Set>` locale, le miroir le prend comme prop `expanded_keys` et rapporte chaque transition par `on_toggle`. `TreeItem` (les données de ligne) et les aides `tree_*` ne sont publiés que par la racine de la crate — ils ne sont **pas** dans le prelude, donc le bloc d'importation ci-dessus compte. Dans `rsx!`, chaque prop peut être omise, `nodes` compris ; une arborescence vide rend la racine et rien d'autre.

## Déplier et replier

En Vue l'ensemble ouvert est privé : `expanded` est une `ref<Set<string>>` créée à la mise en place, la pression du chevron la bascule et émet `toggle` avec la charge du nœud, et aucun prop ne peut la lire ni l'amorcer sauf `defaultExpandAll`, qui amorce **chaque parent** une fois — le parcours tourne au montage et de nouveau chaque fois que `nodes` change, mais `ensureExpanded` sort dès que l'ensemble est non vide (`if (expanded.value.size > 0) return;`). Repliez tout à la main et la mise à jour suivante de `nodes` re-déplie tout l'arbre ; mutez le tableau en place et le `watch` ne se déclenche jamais du tout.

Le miroir ne peut pas garder cet ensemble non plus (un `use_signal` alloue un signal neuf à chaque rendu), donc `expanded_keys` est l'état et `on_toggle` vous remet l'**id** de la ligne pressée. Le pliage lui-même est **natif** (W289) : un nœud développable se rend en `<details class="hk-tree-node" [open]>` avec toute la ligne sur un `<summary class="hk-tree-row">` et ses enfants dans `div.hk-tree-children`, si bien qu'un `render_to_html()` statique — les pages de docs incluses — se plie sans runtime, clavier compris. L'`onclick` propre au summary accompagne le basculement natif sans jamais l'arrêter : un hôte runtime reçoit toujours `on_select` + `on_active_change` pour la ligne et, sous `expand_on_click`, la demande de bascule (ou `on_load` paresseux), puis re-rend sa trame contrôlée ; un embed statique laisse tomber le gestionnaire et laisse le navigateur plier. Une différence DOM volontaire avec l'arbre Vue à états : les enfants d'un nœud fermé sont **toujours dans le DOM** (le `<details>` fermé les masque nativement) — c'est ce qui rend une page statique pliable. Le `defaultExpandAll` de Vue n'a aucun pendant de prop — un composant contrôlé ne peut pas s'amorcer lui-même — donc appelez `tree_expandable_keys(&nodes)` une fois et passez le résultat comme `expanded_keys` ; c'est le même parcours en ordre de document que Vue exécute, et il inclut un parent paresseux qui n'a encore rien de chargé.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

La capture ci-dessus est une image fixe : la forme Rust dessine l'état ouvert qu'on lui remet et n'exécute aucun *gestionnaire*. Comme le pliage est un `<details>` natif, presser le summary d'un conteneur dans le navigateur l'ouvre bien ; les deux états restent montrés comme deux trames pour qu'un lecteur statique voie les deux.

## Comportement au clic et sélection

Une pression de ligne émet `select` avec la charge du nœud ; avec `expandOnClick`, elle **bascule aussi** un parent, si bien que la même pression sélectionne et ouvre. La pression du chevron est séparée et arrête la propagation (le gestionnaire de ligne ne la voit jamais), donc une pression de chevron bascule sans sélectionner.

Le miroir garde les deux noms mais change la charge en **id** de ligne (`on_select` / `on_toggle`, tous deux `EventHandler<String>`), et ajoute un état de sélection que Vue n'a pas : Vue ne fait qu'émettre, ne peint rien et ne garde aucun ensemble. `selected_keys` est un prop contrôlé, une ligne sélectionnée rapporte `data-selected` et `aria-selected="true"`, et un parent remonte son sous-arbre par `tree_selection_state` sur `data-selection="all|partial"`. Les deux marqueurs sont inertes à la peinture — la feuille canonique n'a aucune règle de ligne sélectionnée ni de case à cocher — donc il n'y a aucun balisage de case sur la ligne ; prenez la sous-classe pour peindre l'état vous-même.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## Statut, puces et tailles

`status` est un jeton de peinture libre qui atterrit sur la ligne comme `data-status` ; la feuille en connaît six — `completed` (libellé atténué et barré), `failed` (texte de danger), `in_progress` / `running` (graisse médiane), `warning` (texte d'avertissement) et `muted` (atténué) — et toute autre chaîne est simplement inerte. `tag` transforme le libellé lui-même en puce, `tagLabel` garde le libellé simple et met une puce devant ; quand les deux sont posés, `tagLabel` l'emporte. `size` vaut `xs` / `sm` / `md` et **`sm`** par défaut des deux côtés (hauteur de ligne 22 / 28 / 34 px, libellé 0,75 / 0,75 / 0,875 rem).

Côté Rust les types diffèrent plutôt que le comportement : `icon` est un `MdiIcon` typé dessiné à la `size: 13` de Vue au lieu d'un composant, un `TreeItem` est un `Vec<TreeItem>` d'enfants au lieu d'un tableau facultatif, et le champ hérité `TreeNodeData::disabled` a disparu — Vue exprime « inactif » par `status`, que la feuille peint réellement.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## Interaction : le chevron, et le curseur que le miroir ajoute

Vue n'a aucun support clavier : la racine de l'arborescence ne prend pas le focus, les lignes sont de simples `div`, et le seul moyen d'ouvrir un nœud est son chevron. Le miroir ajoute le curseur d'arborescence standard sur la racine focalisable (`role="tree"`, `tabindex="0"`, `aria-activedescendant` pointant l'id de ligne préfixé par l'hôte) : FlècheBas / FlècheHaut parcourent la liste aplatie sans boucler, FlècheDroite ouvre un parent fermé et sinon entre dans un parent ouvert, FlècheGauche ferme un parent ouvert et sinon sort vers lui, Début / Fin sautent aux extrémités, et Entrée ou Espace sélectionnent. La résolution vit dans `tree_keydown_action` et se rapporte par `on_active_change` ; `id_prefix` garde les ids de ligne uniques quand plusieurs arborescences partagent une page.

Un clic de ligne rapporte aussi la ligne active, donc le curseur suit le pointeur et un hôte ne câble jamais les deux séparément. Dans la forme Rust, ces deux mêmes rapports (`on_select`, puis `on_active_change`) voyagent sur l'`onclick` du summary pour une ligne conteneur et sur l'`onclick` du `div` de ligne pour une feuille ; sous `expand_on_click`, un clic de conteneur demande en plus le basculement (`on_toggle`), ou le chargement paresseux (`on_load`) pour un parent sans rien de chargé encore.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

La forme Rust n'est que déclarative — la capture n'exécute aucun gestionnaire — donc les mêmes états s'atteignent en passant les props que l'hôte aurait stockés. Le pliage natif `<details>` est la seule interaction qu'une capture statique *résout* dans le navigateur ; tout le reste (sélection, activation, bascule contrôlée) exige un hôte runtime.

## Chargement paresseux et la liste visible

Le chargement paresseux est une extension du miroir : Vue reçoit toujours l'arbre entier. Un nœud bâti avec `.expandable()` est déclaré comme parent avec rien de chargé encore, rend le chevron de parent, et une **demande d'expansion** dessus émet `on_load` une fois tant que `lazy` est actif — le seul déclencheur de récupération. `loading_keys` marque les lignes en cours de récupération comme `data-loading`, ce qui est inerte à la peinture (la feuille n'a aucun indicateur). Rien n'est alloué ni mémorisé dans le composant : l'hôte remplit `children` et lâche la clé. `tree_ancestor_path` donne les ancêtres d'un nœud pour qu'un hôte puisse ouvrir la chaîne jusqu'à lui ; `tree_subtree_keys` donne tout le sous-arbre d'un nœud, ce que consomme la remontée de sélection.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**Propriétés** — `Tree`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## Accessibilité

- La racine est `role="tree"` avec `tabindex="0"` et sans nom accessible propre — il n'y a aucun prop `aria-label`, donc l'arborescence est annoncée comme une arborescence sans nom. Nommez-la depuis le titre environnant ou mettez le libellé dans le balisage propre à l'hôte au-dessus.
- Chaque ligne est `role="treeitem"` avec `aria-level`. Les enfants d'un nœud ouvert vivent dans un `div.hk-tree-children` **enveloppé dans `role="group"`** (la forme ARIA `treeitem > group > treeitem`), donc les technologies d'assistance obtiennent le numéro de niveau et une frontière de groupe déclarée ; la ligne de guide est du CSS décoratif.
- Le `span` du chevron n'a ni `aria-expanded` ni libellé dans l'une ou l'autre forme : l'état ouvert est l'attribut `data-open` et un glyphe tourné, ce qui n'est que visuel. **Côté Rust, la ligne conteneur est un `<summary aria-expanded>` natif** : focalisable, plié avec Entrée / Espace, et annoncé par la sémantique propre de l'élément `<details>` (un embed statique ne resynchronise pas l'attribut `aria-expanded` lors d'un pliage utilisateur — l'annonce native de disclosure fait foi), en plus du curseur d'arborescence (FlècheDroite / FlècheGauche). En Vue, les lignes sont de simples `div` et il n'y a aucun chemin clavier — le miroir Rust est en avance sur la moitié Vue ici.
- En Vue, rien dans l'arborescence n'est focalisable — la racine ne prend aucune étape de tabulation et aucune ligne n'est un contrôle — donc une arborescence Vue n'est qu'au pointeur. La racine focalisable du miroir, son `aria-activedescendant` et son curseur sont le chemin accessible, et `aria-selected` / `data-selected` sont les seuls faits de sélection annoncés.
- La cellule d'icône est un glyphe décoratif sans libellé, et une ligne à statut n'est annoncée que par son texte de libellé : `completed` / `failed` / `muted` ne deviennent jamais des mots, donc un hôte qui a besoin que l'état soit prononcé doit le mettre dans le libellé ou dans un texte frère.

## Composants associés

- [JsonTree](./json-tree.md) — la même grammaire de ligne appliquée à une charge JSON : conteneurs, indications de type et copie au clic.
- [NavItem](./nav-item.md) — la ligne de barre latérale, avec des branches lien et accordéon au lieu de la sémantique d'arborescence.
- [TreeNode](./tree-node.md) — le nœud hérité avec ses propres parties flèche / contenu / libellé, reflété des deux moitiés (`HkTreeNode` / `TreeNode`).
- [DragDropTree](./drag-drop-tree.md) — la surface de réordonnancement héritée, reflétée des deux moitiés (`HkDragDropTree` / `DragDropTree`), quand les lignes doivent aussi être déplacées et pas seulement ouvertes.
