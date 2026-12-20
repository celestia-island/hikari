---
title: Table de données
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkDataTable
---

# Table de données

`HkDataTable` est la grille à champs typés — la forme Feishu/Airtable — **composée sur** [HkTable](./table.md) plutôt que dérivée. Les colonnes viennent d'un modèle de champs (`HkDataField` : texte, nombre, sélection, sélection multiple, date, booléen, statut, formule, relation), les lignes sont des enregistrements dotés d'un id stable, et les cellules sont adressées par clé de champ. La grille (rythme d'en-tête, bandes de section, enregistrement du défilement, accessibilité) reste dans HkTable ; ce composant ajoute l'en-tête de champ (slot `header-<key>`), le rendu typé des cellules (slot `cell-<key>`), le tri, l'édition et les coutures formule/relation.

Il est **Vue uniquement** — sans jumeau Rust, cette page ne porte donc pas de fences `hikari rust`. La couche de données est un ensemble de fonctions pures dans `HkDataTable.ops.ts` (tri, filtre, recherche, coercition, CSV, regroupement, pagination, résumés, fenêtre de virtualisation, helpers de relation) ; le composant en est une fine enveloppe.

### Champs typés

- `text` / `date` / `select` / `status` / `multi-select` s'affichent en texte ; l'éditeur est un champ texte (la sélection multiple se sépare sur les virgules, select/status sont trimmés).
- `number` affiche le nombre et s'édite via une entrée numérique ; une saisie illisible reste la chaîne brute au lieu de devenir silencieusement 0.
- `boolean` affiche une coche si vrai et s'édite par une valeur vrai/faux coercée.
- `formula` affiche la valeur calculée et n'est jamais éditable.
- `relation` s'affiche via le hook hôte ou les ids cibles bruts ; sous `editable` elle s'édite en texte brut (ids cibles séparés par des virgules) — un hôte qui veut un sélecteur fournit son propre slot `cell-<key>` .

### Tri, recherche et filtres

Chaque cellule d'en-tête porte un contrôle de tri qui boucle croissant → décroissant → désactivé et émet `sort-change`. `search` est une correspondance de sous-chaîne transversale ; `filters` associe les clés de champ à des valeurs attendues (exact pour select / status / boolean, sous-chaîne insensible à la casse sinon). Ce sont des props — le composant ne possède pas de barre d'outils.

### Formules

Un champ `formula` porte l'expression évaluée par le moteur hikari-wasm-formula via `useFormula`. Les enregistrements sont traités par lots via `evalFormulaBatch`, projetés sur le domaine de valeurs du moteur par `toFormulaCells` (les tableaux joignent par virgule, les objets lisent comme vide). Une erreur du moteur colore la cellule en avertissement et met `code` / `detail` dans son titre.

### Relations

Une cellule de relation ne stocke que le(s) id(s) de l'enregistrement cible. Le composant ne résout jamais une autre table : passez `relationDisplay(field, value)` et l'hôte fait sa propre recherche ; sans cela les ids bruts joignent par virgule.

### Édition

Entièrement **contrôlé** : double-cliquez une cellule, Entrée ou blur valide, Échap annule. Le composant émet `update:records` (un nouveau tableau) et `cell-change` et ne modifie jamais le tableau de l'hôte — un hôte qui ignore `update:records` garde l'ancienne valeur.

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

**Événements**

| Événement | Argument |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
