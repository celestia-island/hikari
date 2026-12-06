---
title: Page de tableau d'administration
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage Page de tableau d'administration

`HkAdminTablePage` est l'échafaudage de page de tableau CRUD auquel pendent les registres d'administration : [PageHeader](./page-header.md) plus l'habillage de filtre facultatif, un indicateur de chargement, une alerte d'erreur, un état vide et un [Table](./table.md), les trois états de corps s'échangeant par un fondu enchaîné et le tout enveloppé dans l'ancrage de progression de défilement propre à la page. Il ne livre **aucune feuille de style** — c'est de la pure composition, et l'habit vient des primitives qu'il dispose.

- Recourez-y quand une page est « une liste que l'on peut créer, éditer et parcourir ». Tout ce que l'échafaudage ne couvre pas (widgets de filtre, dialogues de création et d'édition, moteurs de rendu de cellule) arrive par des slots.
- Le modèle d'erreur est la partie qui vaut d'être apprise : `error` est l'échec **dur** et remplace le tableau ; `staleError` est une **bande au-dessus de lignes qui sont toujours à l'écran** après un rafraîchissement échoué, pour qu'un rechargement raté ne cache jamais des données que l'utilisateur avait déjà. Les deux s'excluent par construction.
- Une grille éditable plutôt qu'une page est [EditableTable](./editable-table.md) ; un registre qui se lit mieux en lignes qu'en colonnes est [MasterDetail](./master-detail.md).

## Importation

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` est une interface qui vit dans `HkAdminTablePage.tsx` et fait partie du barillet ; le côté Rust prend le `TableColumn` / `TableRow` propre au tableau miré. Dans `rsx!`, chaque prop peut être omise — un couple `rows` / `columns` vide rend l'état vide, ce qui est la forme documentée de « pas encore de données ».

## La bande d'en-tête, le filtre et la lecture de compte

`title` rend un [PageHeader](./page-header.md) avec `subtitle`, `icon` et `dense` transmis. Quand `title` est vide mais que le slot `actions` est rempli, l'en-tête dégénère en une rangée d'actions alignée à droite, pour qu'un échafaudage sans en-tête ait quand même une place pour son bouton de création — et un échafaudage sans ni l'un ni l'autre ne rend aucune bande du tout.

`countReadout` (`true` par défaut) met une lecture « N in total » à l'extrémité **la plus à droite** de la rangée d'actions de l'en-tête, après les actions propres à la page. Elle préfère `total` (le compte serveur derrière une liste paginée) et retombe sur le compte de lignes livrées, et elle est **cachée à zéro** pour qu'une liste neuve ne fasse pas clignoter « 0 in total » à côté de son propre état vide. Les pages qui rendent leur compte ailleurs la règlent à `false`.

Le slot `filter` repose entre l'en-tête et le corps, dans `div.hk-admin-table-page-filter` — une classe à portée d'hôte, pas une classe de composant, pour que l'hôte style son propre espacement.

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

La forme Rust n'a **aucun `total`** ni lecture de compte — sa bande d'en-tête, c'est le `PageHeader` miré plus les actions, point. Un compte est à rendre par l'hôte quand on utilise le miroir.

## Les trois générations de corps et la bande périmée

Le corps choisit l'une de cinq branches, et la clé de fondu les replie en trois générations (`error` / `placeholder` / `content`) parce que indicateur → vide est une arrivée de données, pas un changement d'identité de slot qui vaille une animation :

| Condition | Rendu | Clé de fondu |
| --- | --- | --- |
| `error` posé | une `Alert` avec le message | `error` |
| `loading` et **aucune** ligne | un `Spinner` centré | `placeholder` |
| aucune ligne | l'état vide (`emptyTitle` / `emptyDescription` / slot `empty-action`) | `placeholder` |
| slot `body` | le composé propre à l'hôte dans `div.hk-admin-table-page-body` | `content` |
| sinon | une `Card` (sans marge) enveloppant `Table` | `content` |

`loading` ne prend la main que tant qu'il n'y a **aucune ligne** : un rafraîchissement avec des données à l'écran garde le tableau et montre `staleError` au-dessus à la place. Cette seule règle est la différence entre une console qui se vide à chaque scrutation et une qui reste lisible.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## Lignes, clés, réordonnancement et la colonne d'actions de ligne

`rowKey` (`"id"` par défaut) nomme le champ que le tableau utilise comme identité de ligne ; le tableau miré n'a pas un tel prop, parce qu'une ligne Rust porte sa clé elle-même (`TableRow::key`). Sous cette différence, les deux côtés transmettent sinon les mêmes trois comportements au tableau :

- `draggable` ajoute la colonne de poignée à gauche et émet `reorder(from, to)` — des index plats dans `rows` — que l'échafaudage réémet tel quel.
- `manageable` ajoute la colonne ⋯ de queue. Vue accepte un booléen **ou** une fonction de barrière par ligne (`HkRowManageGate`) ; Rust prend un booléen et le verdict par ligne voyage sur `TableRow::manage`, parce qu'un prop fonction ne peut pas être un champ de props `PartialEq`. L'événement diffère aussi : Vue remet `(row, opener)`, Rust remet la clé de ligne résolue.
- Les slots `cell-<key>` vont au tableau en Vue seulement. Le tableau miré rend des **cellules textuelles**, donc la page Rust n'a aucun slot par cellule — le slot `body` est la soupape d'échappement pour un composé sur mesure.

### L'ancrage de progression

`progressDock` (`true` par défaut) monte l'`HkScrollProgressDock` propre à la page autour du fondu de corps, pour que le tableau se déclare lui-même auprès de lui et que la pastille flotte au-dessus de la fenêtre défilante. Il se résout **une fois** à la mise en place comme toute barrière d'ancrage : posez-le statiquement, et ne le basculez qu'avec un remontage. Le miroir Rust n'a aucun ancrage du tout.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**Propriétés** — `AdminTablePage`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## Accessibilité

- L'en-tête de page est un `h1` par le [PageHeader](./page-header.md) miré / instancié, donc l'échafaudage donne à la page exactement un titre de premier niveau — et c'est pourquoi un échafaudage sans titre n'existe que pour la rangée d'actions et pas comme forme par défaut.
- Les trois générations de corps s'échangent par le fondu, et aucune n'est une région live : un chargement qui finit pendant que le focus est ailleurs n'est **pas annoncé**. Un hôte qui veut que l'arrivée soit annoncée met à côté un contenu `role="status"` à lui.
- Les alertes d'erreur et de données périmées se rendent par `HkAlert` / `Alert` ; elles portent du texte visible, ce qui est le canal qui les rend atteignables — il n'y a aucun déplacement de focus vers la bande.
- L'état vide (`HkEmptyState`, `boxed`) porte l'`emptyTitle` résolu (retombant sur le « No data » localisé) plus `emptyDescription` ; l'action du slot `empty-action` est la seule issue, donc donnez-lui un vrai bouton (Réessayer, Créer).
- Le tableau lui-même est [Table](./table.md) : la sémantique d'en-tête de colonne, les bascules de tri au clic et le déclencheur d'actions de ligne sont tout son contrat, et l'échafaudage ne l'ajoute ni ne le supplante.

## Composants associés

- [Table](./table.md) — la grille que le corps par défaut enveloppe, et l'endroit où chercher les colonnes, la sélection et le comportement de tri.
