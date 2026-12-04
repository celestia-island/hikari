---
title: Card List Liste de cartes
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List Liste de cartes

`HkCardList` est la liste à filets standard : une carte sans marge intérieure dont le corps est une colonne `role="list"` de lignes séparées par des filets. Chaque ligne est un `HkListRow` — une puce d'icône teintée facultative, une colonne principale (titre, sous-titre, contenu libre) et une voie de queue pour pastilles, commutateurs ou contrôles. Il existe parce que cette anatomie avait été copiée-collée dans dix vues de console avant de devenir un composant : une surface bordée, des lignes à `px-4 py-3` avec une gouttière de 12 px et un filet entre elles.

- Quand les enregistrements *sont* une grille — des colonnes avec largeurs, tri, sélection, actions en masse — utilisez [HkTable](./table.md) ; une ligne de liste n'a ni colonnes ni en-tête.
- Quand les lignes ont besoin d'un éditeur et d'une ligne de validation par ligne, utilisez [HkEditableTable](./editable-table.md).
- Une liste d'enregistrements avec une icône, un titre et un état de queue est exactement le travail de ce composant ; pour une section titrée qui contient une telle liste, mettez-la dans un [HkSectionCard](./section-card.md).

## Importation

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

La forme Rust est deux fonctions ordinaires, `CardList(CardListProps { … })` et `ListRow(ListRowProps { … })`. `CardList` enveloppe ses enfants dans une `Card` à `padded: false`, exactement comme Vue ; la différence est la façon dont il décide s'il y a des lignes du tout, ce qui fait l'objet de la seconde section.

## Lignes : icône, titre, sous-titre et la voie de queue

`HkListRow` est la forme de ligne : `icon` (rendue comme un `HkIconChip`), `iconTone` (`primary` par défaut, la palette de `HkStatCard`), `title`, `subtitle`, le slot par défaut pour tout le reste de la colonne principale, et un slot `trailing` épinglé au bord droit pour des pastilles, des commutateurs ou un petit bouton. Chaque pièce est facultative — une ligne avec un seul titre est légitime, et une ligne avec un seul slot par défaut est le cas libre.

La ligne est un **élément de liste, pas un bouton**. Posez `clickable` quand toute la ligne approfondit : cela ajoute `tabindex="0"`, la classe `hk-list-row-clickable` (contrat de curseur, de focus et de survol) et une émission `click` qui se déclenche sur un clic de pointeur *et* sur Entrée / Espace tant que la ligne elle-même est focalisée — les touches qui remontent d'un enfant focalisable sont laissées tranquilles. Dans la forme Vue, les clics dans la voie de queue s'arrêtent à leur enveloppe, donc un commutateur ou un bouton de suppression dans cette voie possède sa pression et ne double jamais l'approfondissement de la ligne ; le miroir Rust enveloppe aussi la voie (`div.hk-list-row-trailing`, stylé dans la feuille de liste de cartes), mais cette enveloppe ne porte aucun arrêt de clic : une pression de queue remonte encore au gestionnaire de ligne et déclencherait aussi l'approfondissement, là où la forme Vue l'arrête à l'enveloppe. [ListRow](./list-row.md) consigne la même séparation.

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

Les glyphes diffèrent à dessein : le côté Vue a tout le jeu lucide (`Server`, `Database`), tandis que `MdiIcon` est une énumération fixe sans glyphe de base de données ni de bouclier, donc les substituts publiés les plus proches sont utilisés (`CubeOutline`, `Package`, `Layers`) — la même liste, trois pictogrammes différents. Deux notes structurelles pour le miroir. D'abord, `has_rows` est un drapeau explicite : un `Element` Rust est toujours présent, donc la sonde « le slot par défaut a-t-il rendu quelque chose ? » que Vue exécute ne peut pas exister — passez `has_rows: true` chaque fois que vous passez des lignes, sinon la liste rend la branche vide. Ensuite, le `ListRow` du miroir **exige** `children` (il n'a pas de défaut), et `empty_vnode()` — le nœud de texte vide du prelude — est la façon d'écrire le slot par défaut vide (`rsx! {}` n'a ni élément ni expression entre accolades, et la macro le rejette avec `Expected element, braced expression, or control flow`) ; `trailing` est un slot `Some(rsx! { … })` que cet échantillon omet, et c'est pourquoi la carte Rust ne montre aucune pastille tandis que la carte TSX en montre.

## L'état vide, et ce qui compte comme « aucune ligne »

La branche vide est le point auquel le prop de Vue n'a pas d'équivalent : le composant inspecte les vnodes **rendus** du slot par défaut, pas la fonction de slot, et traite un espace réservé de commentaire, un tableau d'enfants vide ou un fragment d'entrées fausses comme *rien de rendu*. C'est ce qui fait marcher l'idiome canonique — `<HkListRow v-for="row in rows">` sur un tableau vide et les lignes sous `v-if` se lisent tous deux comme vides, si bien que la liste se replie sur la voie vide au lieu de montrer une carte bordée vide.

Le slot `empty` remplace **toute la surface de liste** (aucune enveloppe `role="list"`, aucun filet) ; sans slot `empty` et sans lignes, le corps est simplement vide dans la carte. La liste est dans une carte sans marge intérieure dans les deux cas, donc une voie d'état vide fournit son propre retrait.

`total` est le dénominateur de la progression de défilement : il est transmis au [HkScrollProgressDock](./scroll-progress-dock.md) actif englobant le plus proche, et l'omettre fait compter au dock les lignes DOM livrées — juste pour une liste entièrement livrée, et dérive vers le bas pour une liste fenêtrée.

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

La carte TSX démarre vide et montre la voie `empty` ; supprimer la dernière ligne d'une liste peuplée la ferait revenir à la même voie sans aucun `v-if` côté hôte. La carte Rust est la même branche, pilotée par `has_rows: false` — et son `children` est entièrement omis, ce dont le `CardList` du miroir n'a pas besoin (seul `ListRow` exige des enfants).

## Actions de ligne : la voie en surcouche et le menu tactile

`actions` transforme une ligne en enregistrement à commandes nommées. Sur un appareil à pointeur, le tableau se rend comme une voie en ligne de boutons à icône, chacun nommé par son `name` (cette chaîne est le nom accessible du bouton *et* son infobulle), `danger` le peint de façon destructrice et `disabled` refuse une pression ; la voie est enveloppée dans un `role="toolbar"` nommé par `actionsLabel` et révélée au survol / focus-within — elle ne coûte aucune largeur à la ligne tant qu'elle est cachée. `actionsMode: "persistent"` déplace la voie dans le flux pour qu'elle reste visible.

Sur un client tactile d'abord (`hover: none` ou `pointer: coarse`), le même tableau `actions` devient un seul déclencheur ⋯ qui ouvre un popup `HkMenu`, parce que les infobulles ne se déclenchent jamais là. Ce basculement est automatique ; `actionsMenuLabel` nomme le déclencheur et le titre du menu (retombant sur `actionsLabel`). Une tape dans la ligne révèle la voie en surcouche ; une tape ailleurs la ferme.

Chaque action a besoin d'un `name`. C'est la clé par laquelle la sélection du menu se remappe, donc deux actions de même nom sont la même entrée — gardez-les uniques par ligne.

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

La voie d'actions est réservée à Vue. Le miroir porte la coquille de ligne, la puce d'icône, le titre / sous-titre / slot par défaut et le slot de queue — mais pas `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`, donc une liste Rust qui a besoin de commandes par ligne les rend **dans** `trailing` ou dans le slot par défaut et possède elle-même la gestion du clic (et le menu tactile). Si les commandes doivent se comporter identiquement sur les deux faces, un hôte Rust est mieux servi par la colonne `manageable` de [HkTable](./table.md), que le miroir porte.

La liste de props Vue propre à `HkCardList` est courte — `total` seulement. Le reste de l'API Vue que décrit cette page vit sur `HkListRow` (ses props, son émission `click` et ses slots), que la table générée ci-dessus ne couvre pas : elle est générée pour les noms `component.vue` / `component.rust` de la page, et la ligne est un second export.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**Propriétés** — `CardList`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- La liste de lignes est un vrai `role="list"` dont les enfants sont des `role="listitem"`, donc un lecteur d'écran annonce le compte d'éléments. La puce d'icône est décorative par contrat (`aria-hidden`), donc le sens de la ligne doit vivre dans son texte de titre / sous-titre — ne mettez pas le seul libellé dans la puce.
- Une ligne `clickable` est un `<div role="listitem" tabindex="0">` avec un gestionnaire Entrée / Espace : elle est atteignable et activable, mais ce n'est **pas** un lien ni un bouton, donc elle s'annonce comme un élément de liste sans rôle propre — un approfondissement qui doit s'annoncer comme une navigation devrait envelopper un `<button>` ou un `<a>` dans le contenu principal de la ligne à la place. Dans la forme Vue, les touches pressées sur un enfant focalisable (un commutateur, un bouton de voie) sont laissées à cet enfant ; le gestionnaire de touches du miroir n'a pas un tel contrôle de cible, donc un Entrée sur un contrôle focalisé dans une ligne Rust cliquable exécute aussi l'`onclick` de la ligne.
- La voie d'actions du pointeur est un `role="toolbar"` nommé par `actionsLabel`, avec un bouton nommé par action ; sans `actionsLabel` la barre d'outils est sans nom. La forme tactile est un seul déclencheur `aria-haspopup="menu"` dont l'`aria-expanded` suit le popup.
- Les clics dans la voie de queue et la voie d'actions sont arrêtés à leurs enveloppes, donc un bouton dans ces voies ne déclenche jamais l'approfondissement de la ligne — y compris le clic qu'un Entrée clavier synthétise.
- `total` n'est qu'un dénominateur de progression ; il n'est pas annoncé par la liste elle-même, et c'est la pastille du dock qui rapporte la progression.

## Composants associés

- [HkTable](./table.md) — la grille à colonnes, quand les enregistrements ont besoin de largeurs, de tri, de sélection ou d'actions de ligne en masse.
- [HkEditableTable](./editable-table.md) — la grille éditable pour l'édition en ligne avec validation.
- [HkSectionCard](./section-card.md) — la section titrée qui encadre une liste avec un titre, une indication et une note de pied.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la pastille que `total` alimente, et qui compte les lignes d'une longue liste.
- [HkEmptyState](./empty-state.md) — la voie vide standard que le slot `empty` de cette liste rend habituellement.
