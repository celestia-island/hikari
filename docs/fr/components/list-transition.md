---
title: Transition de liste
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition Transition de liste

`HkListTransition` est la chorégraphie de liste indexée : les lignes apparaissent en fondu et à l'échelle, replient l'espace qu'elles occupaient au retrait, et laissent leurs voisines glisser vers les nouvelles places. C'est le conteneur de base de « les éléments de liste ont changé » dans la bibliothèque — lignes, cartes, cascades passent tous par lui leurs ajouts / retraits / réordonnancements plutôt que par une interpolation fabriquée à la main, pour que la chorégraphie, le rapport d'animation et le repli sous mouvement réduit soient écrits une seule fois.

- Recourez-y autour de toute liste indexée que vous rendez : donnez à chaque ligne une clé stable, enveloppez la liste, et l'ajout / retrait / déplacement obtient gratuitement le mouvement de la famille. Une liste rendue en masse qui doit apparaître en silence garde `appear` coupé, ce qui est le défaut.
- Le frère de liste de [Crossfade](./crossfade.md) : celui-là échange **une** génération de contenu sur place, celui-ci anime **beaucoup** de lignes à la fois et possède aussi l'espace qu'elles libèrent.
- Pour un seul volet qui doit garder son instance vivante, utilisez [PaneHolder](./pane-holder.md) ; pour un échange de contenu dont la boîte change, [TransitionContainer](./transition-container.md).

## Importation

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` est une fonction ordinaire, `ListTransition(ListTransitionProps { … })` ; dans `rsx!`, chaque prop peut être omise — un `items` vide et aucune ligne `leaving` est une liste vide légale qui ne rend aucune ligne et ne panique pas. La forme Vue prend ses lignes comme enfants indexés du slot par défaut ; le miroir les prend comme un vecteur `items` de `ListTransitionItem { key, content }`, plus un vecteur `leaving` pour les lignes que l'hôte tient encore.

## Variantes, durées et piste de déplacement

Cinq variantes d'entrée / sortie, toutes nommées `hk-list-{variant}` dans le DOM :

- `pop` (défaut), `slide`, `fade` — les fondus standards d'entrée / sortie ; une ligne sortante est sortie du flux (`position: absolute`) pour que l'espace se contracte instantanément.
- `grow` — une entrée à l'échelle avec un décalage d'un temps ; la sortie se replie sur place et les voisines referment l'écart après elle.
- `reveal` — une compression sensible à la hauteur : les lignes entrantes se déploient depuis 80 % de leur hauteur naturelle et les lignes sortantes s'y replient, si bien que c'est la hauteur du conteneur lui-même qui s'anime.
- `surface` — la chorégraphie de fenêtre : une ligne monte de 10 px en se posant depuis 97 % d'échelle et en apparaissant, et sort en s'y enfonçant ; les voisines glissent dans l'espace libéré.

Trois propriétés personnalisées portent l'horloge : la piste de déplacement (FLIP) utilise `--hk-list-duration` (0,3 s), et les pistes d'entrée et de sortie en utilisent la moitié (0,15 s) et démarrent **en même temps** que le déplacement — une ancienne ligne se contracte pendant que ses voisines glissent, rien n'attend rien. Un hôte supplante par instance avec `duration` / `enterDuration` / `leaveDuration` (des temps CSS, publiés comme les trois propriétés sur l'élément hôte), ou pose les propriétés sur n'importe quel ancêtre, puisque les propriétés personnalisées s'héritent.

`move` fait adhérer les voisines à la passe FLIP ; coupé, l'élément hôte porte `hk-list-move-disabled` à la place. Réservé à Vue : le miroir Rust écrit encore cette classe (son prop `move_enabled`), mais tairitsu patche sans passe FLIP, donc rien ne glisse d'un côté comme de l'autre.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**La capture est une image fixe ; la chorégraphie n'y est pas.** La carte Rust dessine un lot : trois lignes actives dans l'ordre d'`items` et un fantôme retenu en queue. La phase est l'`Idle` par défaut, donc aucune ligne ne porte de classe de transition et le fantôme est simplement une ligne de plus en queue — l'image d'un lot posé. Chaque étape qui le ferait bouger (une ligne placée à `-enter-from`, les voisines qui FLIPpent, le fantôme qui se contracte) est pilotée par le moteur d'exécution de l'hôte, et une capture rend du balisage sans en exécuter une seule.

## Le lot contrôlé (Rust) contre TransitionGroup (Vue)

Le `TransitionGroup` de Vue fait tourner le lot par des hooks par enfant : `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` comptent une fenêtre de transition rapportée, et c'est dans `beforeLeave` que la ligne sortante est épinglée à sa géométrie d'avant le patch pour que le fantôme en position absolue reste exactement où l'utilisateur l'a vue en dernier. tairitsu n'a pas de hooks de transition, donc le miroir transforme le lot en **`phase` contrôlée** :

- `enter` — le lot vient d'être armé : lignes entrantes à `*-enter-from`, lignes sortantes à `*-leave-from`.
- `entering` — en cours : lignes entrantes à `*-enter-to`, lignes sortantes à `*-leave-to`.
- `leaving` — queue : les lignes actives sont posées, seules les lignes sortantes s'animent encore.
- `idle` — rien en vol ; aucune classe du tout.

`list_transition_row_classes` est la table complète ; `list_transition_name` donne `hk-list-none` quand c'est `disabled` (et alors la projection de phase ne change pas, seul le préfixe bouge), `list_transition_ghost_keys` est la règle de rétention — une clé revenue dans `items` n'est jamais fantôme, les doublons se replient et les clés vides n'indexent jamais une ligne — et `list_transition_uses_absolute_leave` est l'ensemble des variantes dont la règle de sortie a besoin de l'épinglage de géométrie de l'hôte, et `list_transition_enter_ms` est le budget dont une variante a besoin, ce qui explique que chaque variante reste dans la fenêtre de rapport de 320 ms.

Deux écarts structurels qui se voient même sur une image fixe : le miroir **enveloppe chaque ligne dans un `div` ordinaire dont la liste de classes est exactement ce que renvoie `list_transition_row_classes()`** — `hk-list-{variant}-enter-active` avec `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`, ou `hk-list-{variant}-leave-active` avec `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`, et le préfixe `hk-list-none` quand `disabled` — portant la clé de patch et `data-list-key`, parce que tairitsu ne peut pas injecter de classe dans un élément fourni par l'appelant ; un hôte dont la mise en page est sensible à la boîte supplémentaire peut viser ses lignes par `[data-list-key]` ou styliser son propre contenu de ligne. Une ligne déjà posée (`Idle`) ne porte aucune classe, et il n'y a pas de seconde classe d'enveloppe stable : `.hk-list-item`, la boîte que peignait la feuille markdown retirée, n'a plus ni émetteur ni règle dans cet arbre. Et le miroir a cinq variantes, pas six : la variante `surface` de Vue (la chorégraphie de fenêtre) n'a pas de pendant, donc `ListTransitionVariant` offre `pop` / `slide` / `fade` / `grow` / `reveal` et un hôte Rust qui veut le mouvement de surface doit le bâtir, ou utiliser le composant Vue.

Les durées de ligne sont les propriétés personnalisées de la feuille en Rust, pas des props, donc le budget de rapport est la constante `LIST_TRANSITION_REPORT_MS` (320 ms) plutôt que l'élargissement par instance de Vue.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

Cette barrière fige l'image intéressante : `phase: Entering` pose `hk-list-slide-enter-to` sur les deux lignes survivantes et `hk-list-slide-leave-to` sur la `one` retenue, qui traîne en queue du lot — l'image où le fantôme s'en va et où les survivantes ont déjà atterri. `appear` n'existe qu'en Vue : un hôte contrôlé exprime l'entrée au montage en partant de `Enter`, et le miroir n'a simplement pas un tel prop.

## Mouvement réduit, et la géométrie que l'hôte doit

La feuille coupe le mouvement sous `prefers-reduced-motion: reduce` et sous le commutateur `html[data-css-animations="0"]` de l'hôte — une liste est exactement l'endroit où un repli ou un filtre peut retirer dix lignes d'un coup, et le repli ne doit pas devenir un diaporama pour un lecteur qui a demandé le contraire. Parce que l'abstention est écrite dans la feuille (pas comme une durée en ligne), une requête média l'atteint dans les deux formes.

La seule chose qu'un hôte Rust doit au miroir est l'épinglage : pour les variantes dont la règle de sortie extrait une ligne du flux (`pop` / `slide` / `fade` / `grow`), le fantôme est positionné contre la boîte de marge de l'hôte, et un hôte qui se dimensionne sur son contenu refixe son origine dès que le fantôme quitte le flux. Vue épingle la ligne à sa géométrie d'avant le patch dans `beforeLeave` et compense dans la même passe ; le miroir laisse cette mesure à l'hôte — `list_transition_uses_absolute_leave` nomme la classe de variantes qui la demandent, et c'est l'hôte qui dimensionne et positionne les lignes retenues.

Le rapport d'animation est compté à travers un lot dans les deux formes : un lot de N lignes arme N revendications sur la piste partagée, et la piste reste armée jusqu'à ce que la dernière ligne se pose — si bien qu'une chorégraphie JS qui doit survivre au travail CSS (une feuille qui se repositionne après la disparition d'une ligne) n'est pas coupée.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**Propriétés** — `ListTransition`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## Accessibilité

- Les lignes mourantes sont du contenu mort en Vue : une ligne sortante est mise `inert` avant d'être épinglée hors du flux, si bien qu'elle ne prend aucun clic et — plus important — aucun focus de tabulation. `pointer-events: none` seul ne le ferait pas ; une tabulation qui atterrit en pleine sortie focaliserait un contrôle condamné et ferait tomber le focus sur `body` à son démontage. Le miroir ne peut pas marquer une ligne inerte pour l'hôte (ses lignes sont de simples boîtes) ; un hôte qui garde des fantômes devrait faire de même.
- Annoncez le lot, pas les lignes : `TransitionGroup` n'ajoute ni région live ni rôle de liste, et le miroir non plus. Si des lignes apparaissent ou disparaissent sans action de l'utilisateur (un filtre, un rafraîchissement), le compte appartient à la ligne de statut propre à l'hôte.
- Les clés sont une identité, pas des libellés : c'est `data-list-key` d'une ligne que suit le mouvement. Réutiliser une clé pour un contenu différent fait ressembler la ligne déplacée à une édition ; changer la clé d'une même ligne la fait ressembler à un retrait plus une insertion.
- Sous mouvement réduit, les lignes apparaissent et disparaissent simplement — le repli de la feuille, aucune durée en ligne à supplanter — si bien qu'aucun contenu n'est jamais garé en pleine transition.
- L'élément hôte est un conteneur ordinaire sans rôle : la sémantique de liste (`ul` / `li`, ou une liste ARIA) revient à l'hôte, et ce composant ne l'ajoute ni ne la retire. Passez `tag="ul"` et des lignes `<li>` indexées quand la liste est une liste au sens du document.

## Composants associés

- [Crossfade](./crossfade.md) — une génération de contenu échangée sur place ; le frère à plusieurs lignes de ce composant.
- [TransitionContainer](./transition-container.md) — un échange de contenu dont la boîte se morphe, quand la « liste » est en fait un seul panneau.
- [DirectionalSwap](./directional-swap.md) — l'échange de volets sensible à la direction ; réservé à Vue, comme les écarts Vue restants de cette page.
- [PaneHolder](./pane-holder.md) — l'alternative gardant le montage quand les lignes ne doivent pas être rebâties.
