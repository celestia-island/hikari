---
title: Arborescence JSON
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree Arborescence JSON

`HkJsonTree` est la **visionneuse JSON** interactive : donnez-lui une chaîne JSON brute (`text`) ou un objet déjà analysé (`value`), et elle rend une arborescence dépliable de la charge utile — une ligne par clé, les valeurs teintées par type (`null` / `boolean` / `number` / `string`) avec une indication de type à côté, les conteneurs résumés en une ligne rognée tant qu'ils sont fermés et se repliant en une pastille `{n}` / `Array(n)` quand ils sont ouverts. Une entrée qui n'est pas un conteneur ne rend **rien du tout**, si bien que le composant peut être nourri de n'importe quelle sortie d'outil sans garde.

- La vue de lignes imbriquées générale — libellés, icônes et statuts arbitraires plutôt qu'une charge JSON — est [Tree](./tree.md) ; les deux partagent la grammaire chevron de bascule / enfants en retrait mais rien d'autre.
- Une arborescence JSON est en **lecture seule** par défaut et *refuse la sélection de texte* à dessein (voir « Copie, sélection et mouvement ») ; la charge utile s'extrait par son affordance de copie.
- Le mode `editable` de Vue (édition par menu de clé / valeur) n'existe qu'en Vue ; le miroir n'a aucun chemin d'édition — voir « Ce que le miroir n'a pas ».

## Importation

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `JsonTree(JsonTreeProps { … })`. Seule `JsonTreeProps` est dans le prelude ; `JsonValue` et `JsonNode` (et les aides d'analyse `json_*`) viennent de la racine de la crate. Le barillet Vue exporte le composant sous **les deux graphies** — `HkJsonTree` et l'alias `HJsonTree` — plus `buildJsonTree` et le type `HJsonNode` ; l'un ou l'autre nom compile.

## Lui donner une charge utile

Vue lit `value` d'abord et retombe sur `text` ; le chemin `text` exécute `JSON.parse` et ne garde que les objets et les tableaux, si bien qu'un scalaire nu ou une erreur de syntaxe ne rend rien. `maxDepth` (8 par défaut) plafonne la profondeur à laquelle l'arborescence est **bâtie** — les conteneurs plus profonds se rendent encore, mais sans enfants dessous.

Le miroir prend `text` (analysé en interne, conteneurs seulement) ou une `value` déjà analysée qui l'emporte, et implémente son propre lecteur RFC 8259 parce que la crate ne dépend pas de `serde_json`. Ce lecteur accepte des graphies non strictes que `JSON.parse` rejette (`1.` et `+1`), garde les clés d'objet en double dans l'ordre de la source là où `JSON.parse` garde la dernière valeur et remet les clés de forme entière en tête, lève sur un débordement comme `1e999` là où `JSON.parse` donne `Infinity`, et plafonne l'imbrication à 128 niveaux.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## Repli : l'ensemble ouvert, et le jumeau contrôlé du miroir

Vue amorce l'ensemble déplié avec la **racine plus ses conteneurs directs** et le réinitialise chaque fois que l'arborescence est rebâtie (ids de nœuds neufs) ; chaque repli ultérieur est un état interne, et le composant n'en émet rien — sa seule émission est `update:value`, que seul le chemin éditable utilise.

Le miroir prend l'ensemble comme prop `expanded` : `None` reproduit l'ensemble initial de Vue (`json_initial_expanded`), et une bascule est rapportée par `on_toggle` avec l'id du nœud. Les ids sont numérotés après la récursion (post-ordre) exactement comme Vue les numérote, donc un hôte qui veut pré-replier un nœud précis doit parcourir `JsonNode.children` plutôt que deviner un index. Une **longue chaîne** (plus de 72 caractères, `JSON_STR_PREVIEW_LEN`) est traitée comme un conteneur pour le repli : fermée, elle montre ses 72 premiers caractères et une indication `string (n)` ; ouverte, elle montre une ligne par ligne.

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

Les deux captures ci-dessus sont des images fixes : la forme Rust dessine l'état de repli qu'on lui remet et n'exécute rien.

## Copie, sélection et mouvement

Une pression sur une ligne **feuille** copie la charge utile en Vue et déclenche `on_copy` avec le JSON brut dans le miroir (il n'y a pas de presse-papiers sur la cible wasm). Une pression sur une ligne **parente** bascule à la place et ne copie jamais — le gestionnaire de pression de la racine saute tout `.s-jt-row[data-parent]`. `selectable` fait adhérer un hôte à la sélection de texte par ligne ; sans lui la feuille refuse la sélection pour qu'un clic destiné à basculer ou à copier ne laisse pas derrière lui une demi-charge sélectionnée, et un glisser de sélection commencé dans une arborescence opt-in est préservé au lieu de déclencher son gestionnaire.

Le miroir garde l'état de repli mais pas le mouvement : le chevron tourne depuis l'attribut natif `open` dans le miroir statique (les groupes div de Vue tournent depuis `data-open`), le **repli de hauteur n'existe qu'en Vue** (une transition mesurée en JS ; le moteur de rendu tairitsu n'a aucune machinerie de transition), et Vue enveloppe en plus chaque nœud dans `.s-jt-group` dans les deux états pour que sa transition de repli ait un logement stable. Le repli de Vue honore aussi le mouvement réduit et le commutateur global d'animation en sautant au lieu de s'animer. Un repli natif de `<details>` ne déplace que le chevron et montre ou masque les enfants : le badge ou l'aperçu tronqué du résumé reste tel qu'il a été rendu au départ (le miroir n'exécute aucun code pour le réécrire).

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## Ce que le miroir n'a pas

- **Pas d'`editable`.** L'édition par menu de Vue (`Editable` dans la table d'API) ouvre un menu contextuel par ligne, le bascule en éditeur en ligne et remet chaque validation par `update:value`. Le miroir n'a ni le prop ni l'émission `update:value` : ses seuls signaux sortants sont `on_toggle` et `on_copy`.
- **Pas de transition.** Rien ne se replie au fil du temps côté Rust ; l'état final est ce qui se rend.
- **Une charge de copie différente pour `value`.** Vue sérialise `value` avec une indentation de deux espaces (`JSON.stringify(value, null, 2)`) ; le miroir le sérialise **de façon compacte** avec `json_serialize`.
- **Un hôte de rendu différent.** La racine garde la classe héritée `s-tool-json-tree` parce que des hôtes la ciblent, et elle est bornée à 320 px de hauteur maximale avec son propre défileur en surcouche ; le miroir compile la même feuille, donc le plafond et les barres de défilement correspondent.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:value` | — |

### Rust

**Propriétés** — `JsonTree`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La racine est `role="tree"` et porte un `aria-label` pris d'`ariaLabel` / `aria_label` — une chaîne vide n'écrit aucun attribut dans l'une ou l'autre forme, donc nommez l'arborescence dès qu'il y en a plus d'une sur une page.
- **Les groupes pliables sont des `<details>/<summary>` natifs.** Leurs lignes sont des `summary.s-jt-row` (les lignes feuilles restent des `div.s-jt-row`), toujours sans `role="treeitem"` ni `aria-level` ; la structure annoncée reste « une arborescence contenant du texte ordinaire » et le lecteur d'écran obtient le texte de clé / valeur tandis que la position et l'état de repli vivent sur le groupe. L'état ouvert est sémantique : l'attribut `open` du `details` et le chevron tourné, tandis que la forme Vue marque les groupes ouverts avec `data-open`. Le repli natif ne réécrit pas le texte du résumé : le badge ou l'aperçu affiché est celui de l'état au moment du rendu.
- **Les groupes pliables fonctionnent au clavier d'emblée.** Conteneurs et groupes de chaînes longues sont des `summary.s-jt-row` — le navigateur prend nativement en charge le focus par Tab et le repli par Entrée/Espace ; le copy d'une ligne feuille reste réservé au pointeur, l'arbre n'a toujours ni `tabindex` ni curseur mobile, et un hôte qui veut une navigation ligne à ligne pilote `expanded` depuis ses propres contrôles.
- L'affordance de copie est une pression sur une ligne feuille, sans bouton, libellé ni annonce — un utilisateur de lecteur d'écran ne peut pas l'atteindre. Si la copie compte, mettez un vrai bouton à côté de l'arborescence et appelez le même chemin de code (`on_copy` dans le miroir est la couture pour cela).
- Les longues chaînes et les conteneurs sont **rognés à dessein** (`.s-jt-clamp` / `.s-jt-preview`) : le texte replié n'est pas la valeur entière, donc ne traitez jamais ce qui est visible comme la charge utile.
- La sélection est refusée par défaut, ce qui retire aussi la valeur à un lecteur qui veut copier un fragment ; `selectable` est l'opt-in délibéré et ne change rien de ce que les technologies d'assistance annoncent.
- La couleur est le seul signal du type d'une valeur (`.s-jv-null` / `bool` / `num` / `str`), donc le type est aussi écrit en texte ordinaire à côté de la valeur (`s-jt-type`), ce qui est la partie qui survit sans feuille de style.

## Composants associés

- [Tree](./tree.md) — la vue de lignes imbriquées générale avec libellés, icônes et statuts.
- [TreeNode](./tree-node.md) — le nœud hérité, reflété des deux moitiés (`HkTreeNode` / `TreeNode`) : une seule feuille avec son propre balisage flèche / contenu / libellé.
- `HkToolBlock` — le volet de sortie d'outil de discussion qui consomme cette visionneuse pour ses résultats JSON.
- [Collapse](./collapse.md) — le repli animé hérité, si un hôte veut une transition de hauteur que l'arborescence JSON Rust n'a pas.
