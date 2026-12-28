---
title: Table de données
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# Table de données

`HkDataTable` est la grille à champs typés — la forme Feishu/Airtable — **composée sur** [HkTable](./table.md) plutôt que dérivée. Les colonnes viennent d'un modèle de champs (`HkDataField` : texte, nombre, sélection, sélection multiple, date, booléen, statut, formule, relation), les lignes sont des enregistrements dotés d'un id stable, et les cellules sont adressées par clé de champ. La grille (rythme d'en-tête, bandes de section, enregistrement du défilement, accessibilité) reste dans HkTable ; ce composant ajoute l'en-tête de champ (slot `header-<key>`), le rendu typé des cellules (slot `cell-<key>`), le tri, l'édition et les coutures formule/relation.

Le côté Rust est un **miroir en lecture seule** composé sur le `Table` Rust : il rend les enregistrements typés avec les mêmes en-têtes à glyphe de type, dans l'ordre où l'hôte les fournit. Il n'évalue jamais de formules (une cellule de formule montre la valeur que l'hôte a déjà calculée) et ne porte ni édition, ni tri, ni recherche, ni filtres — ceux-ci vivent dans le composant Vue. La couche de données est un ensemble de fonctions pures dans `HkDataTable.ops.ts`. Le composant Vue branche les helpers de tri, filtre, recherche, coercition et projection de formule, plus le regroupement (`groupBy`), la pagination (`pageSize` / `page`), les résumés de colonne (`summaries`) et une fenêtre virtuelle à hauteur de ligne fixe (`virtual`). Seuls les helpers CSV restent côté hôte — il n'y a pas de barre d'outils d'import/export.

## Démarrage
Une table a besoin d'un modèle de champs et d'une liste d'enregistrements. L'édition est contrôlée : l'hôte possède `records` et applique `update:records` (s'il l'ignore, la cellule garde son ancienne valeur).

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## Champs typés

Les trois sections ci-dessous décrivent le composant **Vue**. Le miroir Rust rend les mêmes cellules mais ne porte aucun comportement d'édition, de tri, de recherche ou de filtre — voir [Le miroir Rust](#le-miroir-rust) pour sa limite.

- `text` / `date` / `select` / `status` / `multi-select` s'affichent en texte ; l'éditeur est un champ texte (la sélection multiple se sépare sur les virgules, select/status sont trimmés).
- `number` affiche le nombre et s'édite via une entrée numérique ; une saisie illisible reste la chaîne brute au lieu de devenir silencieusement 0.
- `boolean` affiche une coche si vrai et s'édite par une valeur vrai/faux coercée.
- `formula` affiche la valeur calculée et n'est jamais éditable.
- `relation` s'affiche via le hook hôte ou les ids cibles bruts ; sous `editable` elle s'édite en texte brut (ids cibles séparés par des virgules) — un hôte qui veut un sélecteur fournit son propre slot `cell-<key>` .

Un champ peut aussi porter `width` (une longueur CSS quelconque) et `align` (`"left" | "center" | "right"`). Les deux vont directement au modèle de colonnes de la table, si bien qu'une colonne numérique peut être étroite et alignée à droite sans feuille de style côté client ; un `width` omis laisse la colonne s'ajuster à son contenu.

## Tri, recherche et filtres

Chaque cellule d'en-tête porte un contrôle de tri qui boucle croissant → décroissant → désactivé et émet `sort-change` (qui rapporte la colonne primaire de la pile). Sans l'une ni l'autre des props de tri, la table reste mono-colonne : une nouvelle colonne REMPLACE la colonne active.

`defaultSort` amorce une pile de priorité non contrôlée de `{ field, direction }` (`index 0` = primaire) et bascule la table en tri multi-colonnes ; `multiSort` en est la forme contrôlée (`v-model:multiSort`), l'hôte possède donc le tableau et reçoit `update:multiSort`. Toute la pile s'applique lexicographiquement : chaque en-tête garde son propre croissant → décroissant → désactivé sans effacer les autres colonnes, et `sorts-change` rapporte la pile entière après chaque bascule. `search` est une correspondance de sous-chaîne transversale ; `filters` associe les clés de champ à des valeurs attendues (exact pour select / status / boolean, sous-chaîne insensible à la casse sinon). Ce sont des props — le composant ne possède pas de barre d'outils.

## Regroupement, pages et grandes tables

`groupBy` place les lignes sous des bandes nommées par ce champ (regroupées par la valeur AFFICHÉE — le résultat d'une formule, le texte d'une relation, la même valeur que lisent la recherche, les filtres et le tri ; le libellé de la bande est cette valeur, dans l'ordre de première apparition). `pageSize` avec `page` (`v-model:page`) rend une pagination sous la grille ; l'hôte possède la page et reçoit `update:page`. `virtual` prend `{ height, rowHeight, overscan }` : une hauteur positive fait de la table sa propre zone de défilement à hauteur fixe, et seule la tranche visible est rendue entre des espaceurs. `groupBy` ne coupe que cette FENÊTRE, pas la zone de défilement : une table regroupée garde la même fenêtre à hauteur fixe et rend toutes les lignes regroupées, car une bande de section doit rester attachée à ses lignes. `scrollDock` monte [HkScrollProgressDock](./scroll-progress-dock.md) au-dessus de cette fenêtre (sa pastille compte les lignes chargées — ou seulement les lignes visibles tant qu'une section repliée masque des lignes) et le laisse prendre en charge le sous-arbre de la table même sous un ancrage de coque de document. `summaries` associe les champs numériques à un mode et rend une ligne de pied de tableau sur toutes les lignes laissées par la recherche et les filtres (toutes les pages) ; un slot `footer-<key>` en remplace une cellule. `collapsibleSections`, `collapsedSections` (`v-model:collapsedSections`), `defaultCollapsedSections` et `sectionCells` sont transmis à HkTable, de même que les slots `section` / `band-label` / `section-<key>` ; `update:collapsedSections` et `section-toggle` sont ré-émis.

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`visible-range` (`{ r1, r2 }`, lignes globales) est émis quand une fenêtre virtuelle montre une NOUVELLE bande de lignes ; un défilement qui reste dans la même bande n'émet rien, une fenêtre vide non plus. Indépendant de `rangeSelect` : il sert un hôte qui charge une grande feuille à la demande et précharge la bande nommée.

## Formules

Un champ `formula` porte l'expression évaluée par le moteur hikari-wasm-formula via `useFormula`. Les enregistrements sont traités par lots via `evalFormulaBatch`, projetés sur le domaine de valeurs du moteur par `toFormulaCells` (les tableaux joignent par virgule, les objets lisent comme vide). Une erreur du moteur colore la cellule en avertissement et met `code` / `detail` dans son titre.

## Le miroir Rust

Un `DataTable` Rust en lecture seule compose le `Table` Rust : enregistrements typés, mêmes en-têtes à glyphe de type, dans l'ordre donné. Une cellule de formule montre la valeur que l'hôte a déjà calculée ; une cellule de relation joint ses ids (ou un tiret cadratin quand elle n'a aucun membre) ; un booléen dit le mot localisé. Pas d'édition, de tri, de recherche ni de filtre de ce côté — arrangez les enregistrements avant de les fournir.

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## Relations

Une cellule de relation ne stocke que le(s) id(s) de l'enregistrement cible. Le composant ne résout jamais une autre table : passez `relationDisplay(field, value)` et l'hôte fait sa propre recherche ; sans cela les ids bruts joignent par virgule.

## Édition

Entièrement **contrôlé** : double-cliquez une cellule (ou focalisez-la et pressez Entrée / F2), Entrée ou blur valide, Échap annule. L'éditeur prend le focus dès qu'il s'ouvre. Entrée et Échap sont consommés par l'éditeur — un formulaire hôte autour du tableau ne se soumet pas et une boîte de dialogue englobante ne se ferme pas. Le composant émet `update:records` (un nouveau tableau) et `cell-change` et ne modifie jamais le tableau de l'hôte — un hôte qui ignore `update:records` garde l'ancienne valeur. Les copies sont superficielles : l'enregistrement modifié et ses `cells` sont de nouveaux objets, les autres gardent leur référence, les tableaux imbriqués sont partagés.

## Sélection par plage

`rangeSelect` transforme la grille en sélecteur de plage pour qu'un hôte remappe la sélection dans ses propres coordonnées (une note de tableau sur `Sheet1!B2:D5`, par exemple). Passez `{ mode }` où `mode` vaut `cells`, `rows`, `cols` ou `any` ; la sélection est rendue par `v-model:range` sous forme d'un `HkDataRange` — `{ r1, c1, r2, c2, kind }`, inclusif et normalisé, dans l'**espace d'index affiché** : lignes sur toutes les pages dans l'ordre trié et filtré, colonnes dans l'ordre des `fields`. Un appui sur une cellule ancre un rectangle qu'un glissement étend — un glissement qui quitte la table reprend quand le pointeur revient, et un relâchement n'importe où termine le geste ; Shift+appui sur un en-tête choisit des colonnes entières (un appui simple trie, un choix de colonne ne trie jamais) ; un appui sur la bande d'en-tête de ligne — présente quand les lignes sont sélectionnables — choisit des lignes entières. Shift+appui sur une cellule étend depuis l'ancre. La cellule ancre prend le focus : les flèches la déplacent, Shift+flèches étendent le rectangle, Escape efface ; lignes et colonnes se choisissent au pointeur. Le double-clic d'une cellule éditable garde son sens. Un hôte qui trie ou filtre par lui-même efface la sélection. Sur une table paginée ou fenêtrée, un déplacement clavier au-delà des lignes rendues tourne la page (`update:page` — l'hôte l'applique) ou fait défiler la fenêtre avant que l'ancre ne prenne le focus ; un hôte qui ignore `update:page` garde la sélection mais laisse l'ancre non rendue.

## Slots et charge utile

Un slot `header-<key>` du consommateur remplace le contrôle de tri par défaut et reçoit `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` — l'état de tri **vivant de CE tableau** (le tri propre de HkTable n'est jamais activé ici) : `sortKey`/`sortDirection` parlent pour cette colonne, tandis que `sorts` est la pile de priorité entière et `sortIndex` sa position à partir de 0 (-1 quand la colonne est inactive). Un slot `cell-<key>` reçoit le `{ row, value, index }` de HkTable, où `row` est les cellules de l'enregistrement plus une clé interne `__id` (l'identité de la ligne) ; un champ littéralement nommé `__id` est donc réservé et écrasé. Les ids d'enregistrement doivent être uniques et non vides — ce sont les clés de ligne. `colIndex` est l'indice dans `fields`. Un slot `footer-<key>` du consommateur remplace une cellule de résumé (charge utile `{ col, colIndex }`) et — comme sur HkTable — une ligne de pied est rendue dès qu'UN slot de pied existe, avec ou sans `summaries`.

## Accessibilité

Le nom du contrôle de tri est localisé et porte son état (tri croissant / décroissant) ; quand plusieurs colonnes trient, chaque en-tête actif nomme sa propre direction et le glyphe de rang de priorité est décoratif. Une cellule booléenne vraie est une icône avec du texte caché ; une cellule éditable est focalisable et ouvre l'éditeur au clavier ; l'éditeur a un nom. Une erreur de formule s'affiche en glyphe d'avertissement avec `code: detail` dans le titre de la cellule (survol uniquement).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**Propriétés** — `DataTable`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## Limites connues
- Les helpers CSV vivent dans la couche de données, pas dans une barre d'outils : l'hôte câble son propre import/export. L'enregistrement entièrement vide d'une table à une seule colonne ne peut pas faire l'aller-retour (indiscernable d'une ligne vide dans le texte).
