---
title: LoadMore Charger plus
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore Charger plus

`HkLoadMore` est l'indicateur de bas unifié d'une liste à chargement dynamique : une bande réglée avec un seul contrôle au milieu, et trois états qui partagent une seule hauteur. `idle` est un bouton « Load more » fantôme ; `loading` est le même bouton portant son propre indicateur ; `end` le remplace par une phrase atténuée (une chaîne fixe, sans compte dedans) et garde le compteur à côté. Il existe pour que les panneaux de croisière, les tableaux et les flux cessent chacun d'inventer leur propre ligne « il y en a encore », et pour que l'affordance ne saute pas quand l'état change sous le doigt de l'utilisateur.

- C'est l'**indicateur**, pas le chargeur. Il rend un contrôle et émet `loadMore` ; l'état de page, la requête et la liste d'éléments sont à vous.
- Le composant qui transforme l'indicateur en queue de liste infinie complète — des lignes squelette pendant qu'une page est en vol, une sentinelle invisible quand c'est le défilement qui décide au lieu d'un bouton — est [InfiniteTail](./infinite-tail.md). Cette queue compose ce composant dans son mode manuel et dans son état `end`, si bien que les deux pages décrivent la même bande de deux côtés.
- Pour une attente qui n'est pas « la suite de la même liste » — un premier chargement sans aucune ligne — utilisez plutôt [SkeletonList](./skeleton-list.md) ; la queue choisit déjà entre les deux pour vous.
- Le compteur à côté du bouton se lit `shown / total`. Quand vous n'avez pas de total faisant autorité, omettez-le : le compteur monospace avec un dénominateur deviné est pire que pas de compteur.

## Importation

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `LoadMore(LoadMoreProps { … })` ; dans `rsx!`, la forme élément est `LoadMore { … }` et chaque prop peut être omise. L'émission `loadMore` de Vue y est `on_load_more`, et la chaîne `state` est l'énumération `LoadMoreState` — `Idle` (par défaut), `Loading`, `End`.

## Les trois états

L'état est un prop, pas un état interne : le composant ne décide jamais de quitter `idle`. `idle` rend un bouton fantôme de taille `sm` avec un glyphe de chevron bas et émet `loadMore` à la pression. `loading` rend le **même** bouton avec son indicateur intégré — aucun second indicateur n'est échangé, l'affordance se transforme sur place et la bande garde une hauteur stable. `end` ne rend aucun bouton, seulement la note de fin, et la note est une région `role="status"` pour que le changement soit annoncé sans voler le focus.

`shown` et `total` sont les comptes livrés et complets. Les deux doivent être présents pour que le compteur se rende — un seul est ignoré plutôt qu'imprimé comme `3 / undefined`. Dans l'état `end`, le compteur reste : la phrase de fin du miroir est une chaîne fixe, donc `19 / 19` se rend à côté. Vue replie le total dans la phrase à la place (`[D]` — voir la dernière section).

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

Le `Button` Rust dans le miroir force `disabled` tant que `loading` est posé (le `disabled || loading` de Vue), si bien que l'état de chargement ne peut pas être pressé deux fois : la requête est déjà en vol et une seconde pression demanderait la même fenêtre.

## La note de fin et le compteur

Le texte de la note de fin dépend de ce que sait l'appelant. Avec un compte supérieur à zéro, c'est la phrase localisée « All {n} items listed » ; sans aucun compte, elle dégénère en « All items listed » simple. Vue retombe sur `shown` quand `total` est absent, si bien qu'une liste qui ne compte que ce qu'elle a livré obtient quand même un nombre — et elle laisse passer `0` comme « aucun compte », parce que « All 0 items listed » se lit comme une erreur plutôt que comme une fin.

Le compteur n'est délibérément pas le jumeau de la note de fin : il ne se rend qu'en `idle` et `loading`, où il est une progression (« 3 / 19 »), et c'est du texte ordinaire plutôt qu'une seconde région de statut, si bien qu'il est lu à la place du nom du bouton, pas en plus.

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** Le miroir Rust n'a pas de chaîne de repli `useI18n` : `load_more_label` lit les mêmes clés `components.hk.loadMore.*` avec les mêmes replis anglais que livre Vue, mais il n'a pas de substitution `{n}` pour la note de fin — le libellé `end` du miroir est fixe, si bien qu'un état `end` Rust annonce séparément la phrase de fin atteinte et le texte de son compteur (`19 / 19`) plutôt que de replier le total dans la phrase. Un hôte Rust qui veut la phrase de Vue la construit avec `load_more_count_text` et la rend dans son propre nœud.

## Le câbler à une page

En mode manuel, le bouton *est* le déclencheur : la page n'a pas de sentinelle de défilement, et l'utilisateur demande explicitement la fenêtre suivante. C'est la bonne forme quand la liste est courte, quand la requête est coûteuse, ou quand la page environnante a déjà un propriétaire du défilement qui ne doit pas être détourné.

Les deux mécanismes sont des alternatives, pas des couches — montez un `HkLoadMore` **ou** une queue automatique sous une liste, pas les deux, sinon une page qui défile jusqu'en bas déclenche à la fois la sentinelle et montre un bouton pour la même page suivante. Un couple de drapeaux suffit ici : l'exemple ci-dessous lit `end` quand tout est arrivé, `loading` tant que le minuteur tient lieu de requête, et `idle` sinon — la même dérivation que documente [InfiniteTail](./infinite-tail.md), avec `exhausted` l'emportant sur `busy` et un seul drapeau occupé couvrant la première page comme toutes les suivantes.

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

L'exemple Rust porte les deux mêmes lignes livrées et la bande lisant `2 / 5` ; la pression du bouton appartient à l'hôte, donc la capture montre l'état par lequel l'exemple Vue commence.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `loadMore` | — |

### Rust

**Propriétés** — `LoadMore`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## Accessibilité

- Le contrôle inactif et le contrôle en chargement sont un seul et même vrai `<button>` avec un `aria-label` qui suit son état — « Load more » ou « Loading… » — si bien qu'un indicateur qui a remplacé le libellé est encore décrit. Pendant le chargement, le bouton est aussi `disabled` et `aria-busy`, pour qu'il ne puisse pas être pressé deux fois et que l'état occupé soit annoncé.
- La note de fin est un élément `role="status"` : elle est annoncée à son apparition, sans déplacer le focus, ce qui est exactement ce qu'il faut pour « la liste est finie ». C'est sinon du texte atténué ordinaire — pas de bouton, pas d'étape de tabulation.
- Les deux règles qui flanquent la bande sont `aria-hidden`, donc le contenu accessible de la bande est le contrôle et le compteur et rien d'autre.
- Le compteur est du texte ordinaire (« 3 / 19 ») ; les lecteurs d'écran le lisent après le bouton. N'y mettez pas le seul nombre — un utilisateur qui ne voit pas la bande a besoin que la note de fin porte le total, ce qu'elle fait.
- Le composant n'ajoute aucune région live propre dans l'état inactif, donc une page qui ajoute des lignes après `loadMore` devrait annoncer l'arrivée sur la région de liste (`aria-busy` sur le conteneur qui la possède), pas ici.

## Composants associés

- [InfiniteTail](./infinite-tail.md) — la queue de liste infinie qui rend ce composant dans son mode manuel et dans son état de fin.
- [SkeletonList](./skeleton-list.md) — les lignes substituts qu'une queue dessine pendant qu'une page est en vol.
- [CardList](./card-list.md) — la surface de liste sous laquelle ces bandes se placent habituellement.
- [Table](./table.md) — l'autre hôte courant : un tableau à données fenêtrées place cette bande sous sa dernière ligne.
- [Spinner](./spinner.md) — l'indicateur d'occupation nu, pour les attentes qui ne sont pas « plus de lignes ».
