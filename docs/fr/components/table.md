---
title: Tableau
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table Tableau

`HkTable` est la seule grille de données de la bibliothèque, et c'est la base sur laquelle repose le reste de ce groupe. Vous décrivez le tableau par une **liste de colonnes** et vous lui passez un tableau de **lignes** ; il rend une enveloppe `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` dont l'en-tête de colonnes est dessiné exactement une fois en haut, et dont le corps est soit un `<tbody>` plat, soit un `<tbody>` par groupe (le mode `sections`). Tout le reste — une colonne de cases à cocher, une colonne de poignée de glisser, une colonne de queue ⋯, le tri au clic, des cellules en ligne, un état vide — est une couche optionnelle par-dessus ce couple.

- Une grille dont les cellules sont **modifiables** est [HkEditableTable](./editable-table.md) : c'est ce composant plus des éditeurs, une colonne de retrait et une validation par ligne, poussés par les slots de cellule documentés ci-dessous.
- Une liste verticale d'enregistrements qui se lit mieux en lignes qu'en colonnes est [HkCardList](./card-list.md) ; la pastille défilante qui compte une longue liste est [HkScrollProgressDock](./scroll-progress-dock.md).
- Les puces de filtre au-dessus d'un registre sont [HkFilterBar](./filter-bar.md) — ce composant n'a ni ligne de filtre ni paginateur dans son balisage.

## Importation

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Table(TableProps { … })`, et c'est le **même composant** dans sa forme contrôlée : les trois morceaux d'état que Vue garde dans des refs de fermeture (`sortKey` / `sortDirection` / `selectedRowKeys`) y sont des props (`sort_column` / `sort_direction` / `selected_keys`), et chaque transition sort par une fonction de rappel. Dans `rsx!`, chaque prop peut être omise sauf `columns`. `SortDirection`, `SortConfig` et `ColumnAlign` ne sont publiés que par la racine de la crate — ils ne sont **pas** dans le prelude, donc un hôte qui les nomme les importe depuis la racine de la crate (voir le bloc d'importation ci-dessus).

## Colonnes et lignes

Une colonne Vue est `{ key, title }` plus sept champs facultatifs (le tableau ci-dessous), et le côté lignes est la forme la plus simple de la bibliothèque : `rows` est n'importe quel tableau d'objets (`HkTableRow = object`, donc une interface fonctionne — l'indexer reste l'affaire du composant ; seules les charges utiles sortantes (`update:selectedRows`, `manage`) vous remettent un `Record<string, unknown>`). Une cellule est lue comme `row[column.key]`, et **la valeur est rendue telle quelle** : une chaîne ou un nombre s'imprime, tout le reste suit les règles normales d'enfants de Vue (une cellule `false` / `null` / `undefined` n'imprime rien). Pour rendre quelque chose de structuré — une pastille, une puce, des boutons —, prenez le contrôle de cette colonne avec un slot `cell-<key>` ; sa charge utile est `{ row, value, index }` où `index` est l'index **d'affichage** dans le corps courant (local à la section en mode groupé).

| Champ | Ce qu'il fait |
| --- | --- |
| `key` | le champ de ligne que la cellule lit ; aussi le nom du slot (`cell-<key>`) et la clé de tri |
| `title` | le libellé visible de l'en-tête |
| `headerLabel` | un `aria-label` sur la cellule d'en-tête, à côté du `title` visible qu'elle a (ou non) — son rôle documenté est de nommer la colonne de glyphes / de style ⋯ tandis que l'en-tête visible reste vide ; il ne rend jamais de texte et ne rejoint jamais le tri |
| `width` | écrit tel quel dans le `style="width: …"` de la cellule d'en-tête |
| `sortable` | active le tri au clic pour cette colonne même quand le `sortable` du tableau est désactivé |
| `align` | `left` / `center` / `right` ; émet l'utilitaire `hk-text-*` de la feuille sur l'en-tête et sur les cellules |
| `copyable` | `false` exclut cette colonne de la couche cliquer-pour-copier (colonnes de contrôles seuls, aperçus modifiables) |
| `singleLine` | les colonnes d'identité/nom tiennent sur UNE ligne — ce qui dépasse `width` est tronqué par des points de suspension au lieu de revenir à la ligne — le title au survol porte toujours la valeur complète (sans effet quand rien ne tronque) ; à associer à `width`, qui borne la troncature. Le miroir Rust accepte aussi une `width` de colonne écrite comme déclaration complète (`"width:12rem"` — l'orthographe legacy du passthrough) et la normalise en valeur nue. |
| `minWidth` | plancher d'une colonne `singleLine` (`min-width` sur son en-tête et ses cellules) pour que des valeurs courtes gardent la colonne lisible |
| `sticky` | `"start"` / `"end"` épingle cette colonne à un bord **logique** du port de défilement horizontal (un hôte RTL la reflète). Les épingles consécutives d'un même bord cumulent leur `width` (en `px` uniquement) ; donnez à `width` au moins la largeur du contenu le plus large de la colonne. Nécessite un conteneur hôte défilant dans les **deux** axes (voir la section sur l'épinglage) |

Les lignes du miroir sont des **cellules textuelles positionnelles**, pas des objets : `TableRow::new(vec!["Ada", "36"])` s'apparie par index avec la liste de colonnes, et une ligne courte laisse simplement ses cellules de queue vides. Deux constructeurs existent pour les champs que Vue porte sur la ligne : `.key("…")` est la valeur de `rowKey` de Vue et `.manage(TableManageMode::Disabled)` est le verdict par ligne vers lequel bascule la section ultérieure sur les actions de ligne.

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

La colonne `state` est une cellule textuelle des deux côtés — la face Rust n'a pas de slot par cellule dans cette vague, donc le miroir imprime `healthy` / `degraded` là où la carte TSX peint une pastille. C'est la plus grande différence entre les deux formes, et elle est structurelle plutôt qu'un manque de style : le seul contenu structuré que rend le miroir, ce sont les glyphes qu'il dessine lui-même (la coche de la case, le chevron de tri, la poignée de glisser et le déclencheur ⋯).

## Sélection

`selectable` ajoute une colonne de cases à cocher de 40 px en tête. La case **d'en-tête** sélectionne ou efface d'un coup toutes les lignes affichées ; une case de ligne bascule une clé. Vue garde cet état dans un `Set` local et le rapporte par `update:selectedRows` (les lignes, pas les clés), si bien qu'un hôte qui veut le piloter garde son propre tableau et renvoie le résultat. L'identité d'une ligne est la valeur du champ `rowKey` quand ce champ n'est pas nul, et l'index d'affichage sinon — un tableau sans clé *réidentifie* donc ses lignes à chaque changement d'ordre, ce qui compte dès qu'un tri est actif.

`v-model:selectedRows` est la liaison à utiliser : `HkTable` émet `update:selectedRows` et ne déclare aucun prop `selectedRows` propre, donc c'est la forme `v-model` qui se type — passer au composant un couple brut `selectedRows` / `onUpdate:selectedRows` produit une `TS2322`.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

Le miroir livre des **clés**, pas des lignes (`on_selected_change: Option<EventHandler<Vec<String>>>`), et il rend un état que Vue ne peint jamais : quand seule une *partie* des lignes affichées est cochée, l'input d'en-tête porte `aria-checked="mixed"`, là où Vue peint une case binaire. Une clé périmée détenue dans `selected_keys` ne peut pas non plus inverser la bascule d'en-tête — le miroir interroge l'état à trois valeurs, pas « l'ensemble a-t-il la même taille que le nombre de lignes ».

## Tri

Le tri au clic est à **trois états**, et le troisième clic en est tout l'intérêt : croissant → décroissant → non trié, ce qui rétablit l'ordre fourni par l'hôte. Une nouvelle colonne démarre toujours croissante, et une seule colonne trie à la fois. Une colonne prend les clics quand le `sortable` du tableau est actif **ou** que le `sortable` propre à cette colonne est vrai ; l'en-tête trié porte le glyphe `ChevronUp`, tourné d'un demi-tour dans l'état décroissant.

Le tri est *dérivé* — Vue ne réordonne jamais votre tableau. Le comparateur lit les valeurs brutes des cellules : les nombres se comparent numériquement, les chaînes lexicographiquement, et les valeurs de types différents passent par la coercition propre de `<` / `>` en JavaScript, si bien qu'une colonne numérique qui contient des nombres trie comme des nombres et que la même colonne contenant des **chaînes** numériques trie comme du texte. Une cellule manquante (`null` / `undefined`) descend en **bas dans les deux sens**, parce que les branches nulles s'exécutent avant le multiplicateur de direction.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

`sort_column` + `sort_direction` du miroir sont **contrôlés**, et le gestionnaire de clic appelle `on_sort_change` avec le prochain `SortConfig` — la valeur que le cycle à trois états *produirait* (`table_next_sort`), pas un état que le composant stocke. Une divergence documentée se cache dessous : les lignes Rust sont des chaînes, donc le comparateur du miroir analyse d'abord les deux cellules comme des nombres et ne retombe sur l'ordre textuel qu'ensuite. Dans l'exemple ci-dessus, cela donne dans le miroir l'ordre décroissant `1204, 311, 96` — tandis que la forme Vue, dont les cellules sont de vrais nombres, trie les mêmes trois lignes de la même façon ; les deux formes ne divergent que quand une colonne contient des **chaînes** d'apparence numérique, où Vue les compare comme du texte et le miroir comme des nombres.

## Corps groupés (sections)

`sections` remplace `rows` par une liste de groupes `{ key, label, rows }`, et le corps devient **un `<tbody>` par section**, chacun mené par une ligne de bande (`<th scope="rowgroup">`, `colspan` sur toutes les colonnes). L'en-tête de colonnes est encore dessiné une fois en haut. Le tri s'exécute *dans* chaque section et ne réordonne jamais les sections elles-mêmes ; la sélection couvre tout le tableau (la case d'en-tête atteint chaque section) ; le glisser-réordonner est borné à la section de la ligne pressée. Une section vide garde sa bande — c'est l'intérêt du mode — et quand toutes les sections sont vides, la ligne de fin « no data » se rend encore sous les bandes.

Les `key` de section doivent être uniques : ce sont les clés Vue des corps de section et la façon dont le moteur de glisser résout une bande bornée.

`collapsibleSections` transforme chaque bande en contrôle de pliage (un vrai `<button>` porteur d'`aria-expanded` et d'un chevron décoratif) : une section listée dans `collapsedSections` (`v-model:collapsedSections`) ou amorcée par `defaultCollapsedSections` garde sa bande mais cache ses lignes, tandis que l'espace d'indices à plat utilisé par la sélection et `reorder` (décalages de section compris) reste inchangé. `update:collapsedSections` transporte la liste complète des clés repliées suivante et `section-toggle` transporte `{ key, collapsed }`. `sectionCells` dessine la bande en une cellule par colonne alignée sous les en-têtes de colonnes au lieu d'une seule cellule d'en-tête `colspan` : la première colonne de données porte le contrôle de pliage + le libellé, sauf si son propre slot `section-<key>` prend la cellule. Chaque slot `section-<key>` reçoit `{ section, index, col, collapsed, toggle }` — la place d'un agrégat par colonne. Le contenu du libellé de bande est remplacé par le slot `band-label` (charge utile `{ section, index, collapsed }`) à l'intérieur du contrôle de pliage ; le slot `section` prend toute la bande en mode bande (charge utile `{ section, index, collapsed, toggle }`) ou la première cellule de bande en mode `sectionCells` (sa charge utile porte aussi `col` ; un slot `section-<key>` sur cette colonne l'emporte quand les deux sont fournis). Tant qu'une section repliée masque des lignes, le dénominateur de la pastille de progression est le nombre de lignes visibles. Gardez le contenu de `band-label` au niveau du phrasé — il chevauche le bouton de pliage quand la section est pliable.

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections` n'existe qu'en Vue. Le miroir l'omet, et la raison est consignée dans l'en-tête du fichier source : le rendu de bande n'est pas porté cette vague, et seule la bande *pointeur* bornée par section aurait eu besoin d'un état DOM par section — la moitié clavier émet déjà des index plats. Une page Rust qui a besoin de bandes rend plusieurs `Table` (ou du balisage d'hôte) à la place ; l'exemple plat ci-dessus est le miroir honnête des lignes, sans les deux bandes.

## Actions de ligne, poignées de glisser et cellules copiables

`manageable` ajoute une colonne de queue de 36 px contenant un déclencheur ⋯ par ligne (un `HkRowActions` dans son mode déclencheur), et une pression émet `manage(row, opener)` — l'élément ouvreur est là pour que le menu d'un hôte puisse restaurer le focus à la fermeture. Le prop prend aussi une **garde** : en fonction, elle renvoie `true` (le déclencheur se rend), `false` (cellule vide — la convention des registres : une ligne sans actions n'obtient pas de ⋯, pas un bouton mort) ou `"disabled"` (l'affordance reste visible mais refuse la pression, pour les lignes en lecture seule).

`draggable` ajoute une colonne de poignée en tête dont la poignée est un `span[role="button"]` — délibérément pas un `<button>`, parce qu'une pression sur un bouton est une activation et que le moteur de réordonnancement doit la lire comme un glisser. Le chemin clavier est de première classe : la poignée focalisée prend Flèche haut / Flèche bas et émet `reorder(from, to)` avec des **index dans vos `rows`** (la sémantique `moveTo` du champ d'étiquettes : l'entrée prend la place de la cible et tout ce qui est entre les deux glisse d'un cran). Le réordonnancement est **inerte tant qu'un tri de colonne est actif** — les poignées se rendent atténuées, refusent les pressions et abandonnent leur jumeau clavier — parce que deux index ne peuvent pas décrire un déplacement à l'intérieur d'un arrangement dérivé ; le troisième clic sur l'en-tête trié (retour au non trié) est la façon dont un hôte récupère le glisser.

`copyCells` (**activé par défaut**) est le contrat du 2026-10-18 « les cellules ne sont pas de la prose » : un clic sur le texte ordinaire d'une cellule le copie par le chemin presse-papiers-avec-notification de la bibliothèque, et la sélection en masse par glisser sur le tableau est morte (`data-copy-cells` délimite le style no-select). Il ne copie que les **feuilles de texte** — un clic sur une enveloppe de mise en page autour de puces ne fait rien plutôt que de balayer le texte de tous les descendants — et les descendants interactifs (boutons, liens, inputs, `[data-no-copy]`) gardent leurs propres clics.

Le miroir porte fidèlement les drapeaux de colonne (`copyable`, `align`, `width`, `sortable`, `singleLine`, `minWidth`) et les marqueurs `data-copy-cell` / `title`, mais son commutateur `copy_cells` **vaut `false` par défaut**, parce qu'aucun moteur d'exécution presse-papiers n'est câblé côté Rust cette vague : `True` donne à l'hôte l'affordance de Vue (les cellules no-select et l'indication `title`), et le comportement de copie réel revient alors à l'hôte. Les slots `cell-<key>` n'ont pas non plus de pendant ; seul le slot `empty` a été miré.

Le déclencheur ⋯ du miroir est l'`IconButton` miré (ghost, taille 28, `DotsHorizontal`) — le même bouton que rend `HkRowActions` — et `on_manage` remet à l'hôte la **clé** de ligne résolue plutôt que l'objet ligne plus l'ouvreur. Le moteur de glisser **pointeur** (le clone fantôme soulevé, le décalage FLIP des voisins, la mesure de bande en direct) n'est pas miré : il repose sur des refs par instance et une mesure de mise en page que le framework ne peut pas exprimer ici, donc la colonne de poignée Rust n'est que la moitié clavier. La garde de Vue — une *fonction* par ligne — ne peut pas non plus être un champ de props, d'où le déplacement du verdict sur la ligne.

## État vide et légende

L'état vide est une ligne couvrant toutes les colonnes (`colspan` = colonnes + les colonnes facultatives de sélection / glisser / gestion) et c'est la seule ligne que le corps rend quand il n'y a aucune ligne à afficher — un tableau trié jusqu'au vide ou filtré jusqu'au vide montre encore son en-tête. Le slot `empty` remplace le texte ; `emptyText` vaut `""` par défaut, et une chaîne vide retombe sur la chaîne « No data » localisée, pour que le défaut ne soit jamais une cellule blanche.

`caption` rend un `<caption>` réservé aux lecteurs d'écran — le bon endroit pour le nom du tableau dans un hôte qui n'a pas de titre voisin ; ce n'est pas un titre visible.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## Tailles, densité et défilement de l'hôte

`size` choisit le palier de densité (`sm` / `md` / `lg`, `md` par défaut) et c'est le seul réglage métrique : il écrit `hk-table-{size}` sur la racine `table.hk-table`, et la feuille possède la hauteur de ligne, la marge de cellule et le palier de police de chacun. `bordered` dessine les lignes de grille et la boîte extérieure, `striped` teinte les lignes alternées, et `hover` ajoute le voile de ligne — les trois sont des booléens indépendants, et le `HkTable.scss` livré est la feuille que compilent les deux faces, si bien qu'un tableau Vue et un tableau Rust avec les mêmes drapeaux se ressemblent.

Le défileur horizontal appartient au composant, pas à l'hôte : la racine est `div.hk-table-host` et le seul élément avec `overflow-x: auto` est `div.hk-table-wrapper` à l'intérieur, et c'est pourquoi un tableau large défile à son propre bord au lieu d'étirer la page. La pagination est un composant séparé. Les deux épinglages vivent dans le composant : `stickyHeader` garde la ligne d'en-tête en haut de l'ancêtre défilant, et `sticky: "start" | "end"` d'une colonne l'épingle à un bord logique (voir la section sur l'épinglage ci-dessus).

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```

Les deux cartes ne diffèrent que par les drapeaux de densité, et la longue première cellule est ce qui rend visible le défilement propre de l'enveloppe dans les deux — le cadre de 420 px ne s'élargit jamais. `total` sur le second tableau est une intégration réservée à Vue : il ne signifie quelque chose que sous un ancrage de progression de défilement englobant (voir ci-dessous).

### En-tête collant et colonnes fixes (décision utilisateur du 2026-12-19)

Les deux épinglages vivent dans le **composant** au lieu d'être recopiés par chaque feuille de style hôte : `stickyHeader` garde la ligne d'en-tête en haut du conteneur défilant, et `sticky: "start" | "end"` d'une colonne l'épingle à un bord **logique** (`inset-inline-start` / `inset-inline-end`, donc un hôte RTL est reflété sans changement côté appelant). Les colonnes épinglées consécutives d'un même bord **cumulent** leur `width` (en `px` uniquement), de sorte qu'un bloc d'identité se fixe d'un seul tenant ; l'ordre du bord `end` est inversé (la première colonne touche le bord droit). Le fond d'une cellule épinglée est opaque et `border-box` — la conséquence assumée est qu'elle ne montre pas la teinte de survol / zébrures de sa ligne.

Les deux épinglages ont besoin d'un conteneur défilant fourni par l'hôte et défilant dans **les deux** axes (un `HkScrollContainer axis="both"`, un panneau `overflow: auto`) : le wrapper propre au composant ne fait que défiler horizontalement et sa hauteur égale celle du tableau, un `top: 0` n'y voyagerait jamais. Un tableau à en-tête collant cède le rôle de défilement du wrapper à cet ancêtre (`overflow-x: visible` quand `:has(> .hk-table-sticky-header)`). Sans un tel ancêtre, l'option est inerte (et le défilement horizontal disparaît avec elle). Donnez aussi à `sticky` un `width` en `px` au moins égal au contenu le plus large de la colonne, sinon l'épingle suivante du même bord la recouvre.

### Lignes à cheval (2026-12-19, décision utilisateur)

Certaines lignes n'appartiennent pas au modèle de colonnes : la ligne « non applicable » d'une table de comparaison ou une ligne de résumé aéronautique replie tout un groupe de colonnes en une seule étiquette. Marquez l'objet ligne avec la constante exportée `HkTableRowSpanField` (valeur `true`) pour en faire une **ligne à cheval** : elle rend **toutes les colonnes `sticky: "start"`** (le bloc identité figé reste aligné et épinglé, cellules vides comprises) et replie le reste en UNE cellule `colspan` alimentée par le slot `span-row` (charge utile `{ row, index }`).

Une ligne à cheval est **inerte** : elle ne participe ni à la sélection, ni au réordonnancement par glisser, ni à la couche de copie ; avec `selectable` / `draggable` / `manageable` activés, elle rend quand même ces cellules d'en-tête **VIDES** pour garder l'alignement des colonnes sans promettre d'action. Le miroir Rust ne porte pas encore les lignes à cheval (delta Vue-only aux côtés de `sections`).

### En-têtes de colonne personnalisés (2026-12-20, décision utilisateur)

Un consommateur qui compose a parfois besoin d'une cellule d'en-tête que la table ne sait pas dessiner — icône de type de champ, menu par colonne, marqueur obligatoire. Le slot `header-<key>` ne prend que le **libellé** : tout le reste (le `<th>`, ses classes, l'encart collant, l'affordance de tri) reste à la table, donc la colonne continue d'être épinglée et triable pendant que le consommateur dessine ce qu'il veut.

Sa charge utile est `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }` ; `toggleSort()` déclenche le tri de la table et est inerte quand `canSort` est faux. `sortKey` / `sortDirection` sont l'état de tri **de la table** : un indicateur par colonne compare `sortKey` à `col.key` et ne lit `sortDirection` qu'alors. `colIndex` compte les **colonnes**, pas les cellules du DOM : les colonnes utilitaires (sélection, glisser, actions de ligne) peuvent précéder celles des données.

Un appui sur un contrôle **dans** le slot appartient à ce contrôle — il ne remonte pas aussi en tri (la même règle que la couche de copie applique au contenu des cellules). Un contenu non-contrôle qui veut son propre clic se marque `data-no-copy` et n'est pas absorbé non plus.

Le slot remplace l'enveloppe en ligne du libellé : un élément racine de niveau bloc peut repousser le chevron de tri de la table sur une deuxième ligne, et le texte du slot hérite du `uppercase` / `nowrap` / `user-select: none` de l'en-tête. Un en-tête en icône seule doit définir `Column.headerLabel` — le slot supprime le seul nom textuel du `<th>`, et `aria-label` porte alors le nom accessible (il l'emporte aussi sur le texte visible du slot quand les deux existent).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**Propriétés** — `Table`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

Trois choses que les tableaux générés ci-dessus ne peuvent pas montrer, parce qu'elles ne sont pas des déclarations de props :

- **Slots.** `cell-<key>`, `header-<key>` (charge utile `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row` (charge utile `{ row, index }`), `section` (charge utile `{ section, index, collapsed, toggle }`) et `empty` sont les slots Vue de ce composant : passez-les comme objet d'enfants (`{{ "cell-state": … , empty: () => … }}`), jamais comme props — aucun n'apparaît dans le tableau des props. Un slot `footer-<key>` rend la cellule de pied de colonne (charge utile `{ col, colIndex }`) : dès qu'un slot de pied existe, la table rend une ligne `<tfoot>` (les autres cellules restent vides). Un slot `band-label` (charge utile `{ section, index, collapsed }`) nomme le libellé du pliage ; un slot `section-<key>` (charge utile `{ section, index, col, collapsed, toggle }`, `<key>` = la clé de COLONNE) remplit une cellule de bande en mode `sectionCells`.
- **Champs de colonne.** L'interface `Column` (`key`, `title`, `headerLabel`, `width`, `sortable`, `align`, `copyable`, `singleLine`, `minWidth`) est le type d'élément de `columns` ; le tableau liste le prop, pas la forme de son élément — cette forme est la section `Columns and rows` ci-dessus.
- **Aucun prop `selectedRows`.** Le composant ne déclare que `update:selectedRows` dans `emits`, donc la liaison prise en charge est `v-model:selectedRows` ; un couple littéral `selectedRows` / `onUpdate:selectedRows` échoue au contrôle de type avec `TS2322` (testé contre l'exemple de cette page même).

## Accessibilité

- Le tableau est un vrai `<table>` avec `<thead>` / `<tbody>`, donc les en-têtes de colonne sont annoncés par colonne. `caption` devient un `<caption>` (style réservé aux lecteurs d'écran) et c'est le nom prévu pour un tableau dont la page hôte n'a pas son propre titre.
- Un en-tête triable est un `<th>` cliquable sans `aria-sort` dans aucune des deux formes : la direction courante est portée par le glyphe (`ChevronUp`, tourné en décroissant) et par la classe `hk-table-header-sorted`. Rien du changement n'est annoncé — l'en-tête n'est pas un bouton et n'a pas d'état pressé — donc un tableau trié côté serveur devrait rapporter son ordre en texte (une ligne de légende, une ligne d'état) plutôt que compter sur le chevron.
- Les cases de sélection sont des inputs natifs dans des `<label>`, si bien que la case d'en-tête et les cases de ligne sont atteintes et basculées comme n'importe quelle autre case. Le miroir ajoute `aria-checked="mixed"` pour l'état partiel ; la case d'en-tête de Vue est binaire, donc une sélection partielle s'y lit comme non cochée.
- Une colonne de glyphes seuls tient son nom accessible de `headerLabel` (Vue seulement — le `TableColumn` du miroir n'a pas un tel champ, donc un titre vide y est un en-tête réellement sans nom). L'en-tête de la colonne ⋯ est un span `sr-only` « Row actions » des deux côtés, et l'en-tête de la colonne de glisser est `aria-hidden`.
- La poignée de glisser est focalisable (`tabindex="0"`, `role="button"`), nommée « Reorder … » depuis la première cellule de la ligne, et annonce `aria-keyshortcuts="ArrowUp ArrowDown"`. Tant qu'un tri est actif, elle est `aria-disabled` et refuse le pointeur comme les touches, si bien que l'état inerte est annoncé plutôt que silencieux.
- Le clic-pour-copier est une amélioration sur les deux faces, et il a besoin du drapeau qui l'active : Vue active `copyCells` par défaut et marque une cellule copiable d'un curseur `pointer` plus d'une indication `title` localisée ; le `copy_cells` du miroir **vaut `false` par défaut** (aucun moteur d'exécution presse-papiers n'est câblé), donc un tableau Rust ne copie rien du tout jusqu'à ce que l'hôte l'active — `data-copy-cells`, le marqueur de cellule et l'indication `title` apparaissent alors tous avec le même prédicat que celui de Vue. Les descendants interactifs gardent leur propre activation sur les deux faces, donc un bouton dans une cellule copiée reste un bouton.
- L'enveloppe est une boîte en `overflow-x: auto` : ce n'est pas une région de défilement focalisable propre, si bien que le défilement clavier l'atteint par une cellule focalisée plutôt qu'en tant qu'étape de tabulation. La barre de défilement en surcouche de la forme Vue est de l'habillage de glisser-pointeur par-dessus.

## Composants associés

- [HkEditableTable](./editable-table.md) — ce composant plus des éditeurs, une colonne de retrait et des lignes de validation.
- [HkCardList](./card-list.md) — les mêmes enregistrements en lignes de liste plutôt qu'en colonnes, avec des puces d'icône et une voie de queue.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la pastille de fenêtre à laquelle ce tableau s'enregistre, et son dénominateur `total`.
- [HkFilterBar](./filter-bar.md) — la rangée de puces qui resserre un registre avant qu'il n'atteigne le tableau.
- [HkRowActions](./row-actions.md) — le déclencheur ⋯ que rend la colonne de gestion, dans ses modes déclencheur et menu.
