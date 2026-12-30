---
title: Tableau éditable
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# Editable Table Tableau éditable

`HkEditableTable` est la coquille d'édition en ligne **composée sur** [HkTable](./table.md) : la grille, le rythme d'en-tête, le survol de ligne, les bandes de section, l'enregistrement du défilement et chaque décision structurelle / d'accessibilité restent dans cet unique composant, et cette coquille ajoute la couche éditable par-dessus — quel slot rend une cellule, où va l'affordance de suppression, une ligne de validation par ligne invalide, et la bande d'ajout de ligne sous la grille. Un changement dans les internes d'`HkTable` atteint donc gratuitement les grilles éditables au lieu de les forker.

C'est **Vue uniquement** — il n'y a aucun jumeau Rust, donc cette page n'a aucune barrière `hikari rust` ; la famille de miroirs ne porte pas une seconde implémentation de la grille, et un hôte Rust éditable compose des éditeurs dans ses propres cellules ou utilise [Table](./table.md) en lecture seule.

Il est entièrement **contrôlé** : la coquille ne mute jamais `rows` et ne mute jamais un objet ligne. Elle émet une intention (`add`, `remove(row, index)`) et c'est l'hôte qui l'applique à son propre tableau réactif ; la validation est une fonction pure que la coquille appelle à chaque rendu. C'est ce qui garde possibles les piles d'annulation, les brouillons serveur et les gardes de modifications non enregistrées — et c'est pourquoi éditer une cellule, c'est *votre* éditeur émettant vers *vos* données, la coquille ne fournissant que la place et le câblage d'accessibilité.

- Quand les lignes sont en lecture seule et que le travail est la consultation ou la sélection en masse, utilisez [HkTable](./table.md) directement — il porte aussi les fonctions que cette coquille ne réexpose délibérément pas (tri, glisser, sélection).
- Quand chaque enregistrement se lit mieux comme une ligne de titre / sous-titre / contrôles de queue que comme une grille de colonnes, utilisez [HkCardList](./card-list.md).
- Les affordances d'ajout / suppression ici sont des boutons à icône nus ; une action « créer » au niveau de la page appartient à un [HkButton](./button.md) dans l'habillage de page.

## Importation

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## Colonnes, lignes et le contrat de slots

La forme de colonne est une copie allégée de celle d'`HkTable` : `key`, `title`, et facultativement `width`, `align` et `headerLabel` (le nom réservé aux lecteurs d'écran pour une colonne de glyphes). Les drapeaux de tri, de glisser et de sélection ne sont pas réexposés — la coquille ne les transmet pas.

Les cellules de la grille viennent de **paires de slots**, une paire par clé de colonne :

- `cell-<key>` — l'**affichage** de cette colonne. Omis, la coquille laisse `HkTable` rendre `row[key]` comme texte.
- `edit-<key>` — l'**éditeur** : n'importe quel élément que possède l'hôte (son propre input, son propre select, un `contenteditable` ordinaire). Un éditeur l'emporte sur le slot d'affichage **tant que le tableau est actif** ; avec `disabled` posé, la coquille retombe sur le slot d'affichage, si bien qu'un seul drapeau `disabled` transforme toute la grille en grille lisible en lecture seule sans que l'hôte ait à re-router les slots.
- `row-error` — une ligne de message pour une ligne invalide.

Les deux slots de cellule reçoivent la même charge, `{ row, value, index, error, errorId, disabled }`. `index` est la position d'**affichage** à base 0 (le même index que la coquille utilise pour sa propre recherche de ligne), `error` est le message de cette ligne ou `null`, et `errorId` est l'id de la ligne d'erreur rendue — `null` quand la ligne est propre, pour qu'un éditeur ne le lie à `aria-describedby` que quand il y a quelque chose à lire.

`rowKey` est obligatoire : c'est l'identité de ligne pour les clés de la grille et pour les lignes d'erreur. Une ligne dont le champ `rowKey` manque retombe sur son index d'affichage, exactement comme `HkTable`.

Les cellules sont données comme slots, et une fonction de slot reçoit la colonne comme clé d'objet, donc le nom s'écrit comme clé entre guillemets : `v-slots={{ "edit-name": … }}`. Sans aucun `cell-<key>` ni `edit-<key>` pour une colonne, cette colonne reste la cellule textuelle propre à `HkTable`.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

Deux détails à lire sur cette carte : la deuxième ligne démarre avec un nom vide, donc sa ligne de message est sous la grille **avant** que quiconque y touche — un champ obligatoire sur une ligne préexistante est invalide dès la première peinture, et c'est pourquoi la ligne par défaut nomme la ligne (« Row 2: … »). Et `canRemove` renvoie `false` dès qu'il ne reste qu'une ligne, donc la corbeille de la dernière ligne se rend désactivée plutôt que de disparaître.

## Lignes de validation et le commutateur en lecture seule

`validate(row, rows)` est appelée **par ligne à chaque rendu**, jamais mise en cache entre les changements : un hôte qui mute un champ imbriqué en place (un `v-model` sur `row.email`) obtient quand même des messages frais, parce que l'identité du tableau est la vérité. Un `null`, une chaîne vide ou un retour non textuel compte comme propre ; tout le reste est invalide.

La coquille possède *où* vont les messages et *quels ids ils portent*, pas leur formulation. Chaque ligne invalide obtient un `<li>` dans une région live polie sous la grille, indexé par l'identité de ligne et étiqueté avec l'id remis aux cellules comme `errorId` ; le texte par défaut est le « Row N: message » localisé (à base un, donc la première ligne est « Row 1 »), et le slot `row-error` le remplace par la copie de l'hôte. L'enveloppe du bouton de suppression porte aussi `data-row-invalid` pour cette ligne, pour qu'une feuille de style puisse teinter la cellule de queue — la grille elle-même n'a aucune peinture de ligne invalide.

`disabled` est un seul commutateur pour toute la grille : chaque slot d'éditeur retombe sur son slot d'affichage, les boutons de suppression et la bande d'ajout sont inertes, et la racine porte `data-disabled`. Rien n'a besoin d'être re-routé.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

Cette grille est désactivée de bout en bout, et elle montre encore tout ce dont un lecteur a besoin : les éditeurs se rendent dans leur état désactivé, `DATABASE_URL` annonce sa propre ligne de validation (réécrite par le slot `row-error`), et la bande d'ajout comme les boutons de suppression sont présents mais inertes. Notez la forme des lignes ici — `value` est la cellule qu'un hôte éditerait normalement, donc gardez un slot d'affichage à côté de l'éditeur : une grille sans `cell-value` retombe sur `row[key]` comme texte HkTable ordinaire à *n'importe quel* moment, et ce repli jette toute mise en forme que le slot d'affichage ajoutait.

## Ajouter, supprimer et la colonne de queue

`canAdd` rend le verbe d'ajout standard sous la grille — un bouton icône plus fantôme de 24 px (nom accessible de addLabel) ; une pression émet `add` sans charge et c'est l'hôte qui ajoute sa propre ligne brouillon. `canRemove` est une **barrière par ligne** : la fournir rend du tout une colonne de queue synthétique (48 px de large, alignée à droite, coiffée d'un libellé « Row actions » réservé aux lecteurs d'écran), et chaque ligne obtient un bouton corbeille ghost sauf si la barrière renvoie `false` pour elle. Le bouton de suppression est désactivé tant que tout le tableau est désactivé, arrête la propagation pour que la couche de copie et les gestionnaires de ligne d'`HkTable` ne voient jamais la pression, et émet `remove(row, index)` avec la ligne pour laquelle il a été rendu — un hôte peut filtrer par identité plutôt que de faire confiance à l'index.

`addLabel`, `emptyText`, `caption` et les chaînes par défaut sont localisés par la table i18n de la bibliothèque (`hikari::editableTable.*`) ; passer `emptyText` est la façon dont une grille dit quelque chose de plus précis que « No rows yet ».

Le troisième échantillon montre aussi le cycle de vie propre à la coquille : une grille vide garde son en-tête, donc l'état vide est une cellule plutôt qu'une surface blanche.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

La carte vide a encore son en-tête et sa légende ; presser la bande d'ajout dépose une ligne brouillon dont le libellé vide lève immédiatement la ligne de validation, et sans barrière `canRemove` la grille n'a aucune colonne de queue du tout — l'affordance de suppression est un opt-in, pas un défaut.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## Accessibilité

- La grille est `HkTable`, donc sa sémantique est celle du tableau : un vrai `<table>` avec un seul `<thead>`, des en-têtes de colonne par colonne, et la `caption` réservée aux lecteurs d'écran comme nom du tableau. Une grille vide rend encore sa rangée d'en-tête plus la cellule « no rows », que la coquille remplit avec `emptyText` plutôt qu'avec le défaut propre à HkTable.
- Le message de chaque ligne invalide est un `<li>` dans une région `aria-live="polite"` sous la grille, et chacun porte l'id généré remis aux slots de cellule comme `errorId`. Liez cet id à l'`aria-describedby` de l'éditeur et un utilisateur de lecteur d'écran entend le message avec le champ plutôt que seulement après avoir quitté un champ. L'id est `null` pour une ligne propre, donc liez-le conditionnellement.
- Le bouton de suppression de queue a le nom accessible « `Remove row` + numéro de ligne à base un », et la cellule d'en-tête de la colonne de queue porte « Row actions » comme `aria-label` (sans texte visible) — l'affordance de suppression est nommée dans les deux sens.
- Le verbe d'ajout est le bouton icône plus fantôme standard de 24 px libellé par `addLabel` (« Add row » localisé par défaut), donc il est atteignable dans l'ordre de tabulation naturel après la grille et annonce ce qu'il ajoute.
- `disabled` n'est pas un état uniquement visuel : les éditeurs ont disparu (les slots d'affichage prennent le relais), les boutons de suppression portent l'attribut natif `disabled` et sortent de l'ordre de tabulation, et le bouton d'ajout aussi. Ne désactivez pas une grille pour exprimer « pas encore éditable » pour une seule ligne — utilisez plutôt l'état d'éditeur propre à la ligne.

## Composants associés

- [HkTable](./table.md) — la grille que cette coquille compose ; le tri, le glisser, la sélection et les actions de ligne vivent là-bas.
- [HkInput](./input.md) — l'éditeur qu'utilisent la plupart des cellules, avec son propre câblage de libellé / indication / erreur.
- [HkButton](./button.md) — l'action de création au niveau de la page que la bande d'ajout n'est pas.
- [HkCardList](./card-list.md) — l'alternative en forme de lignes pour les enregistrements qui se lisent mieux en lignes qu'en colonnes.
